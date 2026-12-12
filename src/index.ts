import * as fs from "node:fs";
import * as path from "node:path";
import { HeuristicSignalEngine } from "./engines/heuristic.ts";
import { FeatureScoringEngine } from "./engines/featureScorer.ts";
import { estimateStayVsSwitch } from "./estimator.ts";
import { evaluatePolicy, formatRouteExplanation, formatTaskReceipt } from "./policy.ts";
import type { RouterPolicy } from "./policy.ts";
import { buildSubtaskSpec, renderSubtaskPrompt } from "./subtask.ts";
import type {
  ActualUsageReport,
  DecisionEngine,
  DecisionRecord,
  ModelSpec,
  ReasoningEffort,
  SessionSignals,
} from "./types.ts";

export interface PiHookContext {
  registerHook?: (event: string, handler: (...args: any[]) => any) => void;
  on?: (event: string, handler: (...args: any[]) => any) => void;
  registerCommand?: (name: string, handler: (args?: string) => string | void) => void;
  setModel?: (modelId: string, effort?: ReasoningEffort) => Promise<void> | void;
  notify?: (message: string) => void;
}

const DEFAULT_ALLOWED_MODELS: ModelSpec[] = [
  {
    id: "gemini-4-hydrogen",
    provider: "google",
    tier: "strong",
    inputPer1mUsd: 1.5,
    outputPer1mUsd: 7.5,
    referenceInputPer1mUsd: 1.5,
    referenceOutputPer1mUsd: 7.5,
    cacheReadMultiplier: 0.05,
    cacheWriteMultiplier: 1.25,
    cacheTtlSeconds: 1800,
    minCacheTokens: 1024,
  },
  {
    id: "nvidia/nemotron-3.5-lightning:free",
    provider: "openrouter",
    tier: "cheap",
    inputPer1mUsd: 0.0,
    outputPer1mUsd: 0.0,
    referenceInputPer1mUsd: 0.3,
    referenceOutputPer1mUsd: 0.9,
    cacheReadMultiplier: 0.1,
    cacheWriteMultiplier: 1.0,
    cacheTtlSeconds: 300,
    minCacheTokens: 512,
  },
];

export class RoutedHarnessController {
  public policy: RouterPolicy;
  public engine: DecisionEngine;
  public records: DecisionRecord[] = [];
  private tracePath: string;
  private currentModel: ModelSpec | null = null;
  private currentEffort: ReasoningEffort | null = null;
  private lastCallAtMs: number | null = null;
  private compactedFlag = false;
  private failedCommandStreak = 0;
  private failingTestCount = 0;
  private editCountsByPath = new Map<string, number>();
  private turnsWithoutProgress = 0;
  private cleanTurnsStreak = 0;
  private actualCostUsd = 0;
  private cacheTokensByModel = new Map<string, number>();
  private lastUsedByModel = new Map<string, number>();

  constructor(
    engine: DecisionEngine = new HeuristicSignalEngine(),
    policyOverrides: Partial<RouterPolicy> = {},
    traceFilePath = path.join(process.cwd(), "traces", "decisions.jsonl")
  ) {
    this.engine = engine;
    this.tracePath = traceFilePath;
    this.policy = {
      version: "1.0.0",
      enabled: true,
      costCeilingUsdPerTask: 0.25,
      latencyTargetMs: 8000,
      baselineModelId: "gemini-4-hydrogen",
      allowedModels: DEFAULT_ALLOWED_MODELS,
      sensitivePathFloors: [
        { prefix: "payments/", minTier: "strong" },
        { prefix: "auth/", minTier: "strong" },
        { prefix: "billing/", minTier: "strong" },
      ],
      stepUpOnFailedCommands: 2,
      stepUpOnFailingTests: 1,
      stepUpOnRepeatedFileEdits: 3,
      stepUpOnStagnantTurns: 3,
      stepDownAfterCleanTurns: 2,
      minNetSavingsRatioToSwitchDown: 1.15,
      alwaysAllowSwitchWhenCacheCold: true,
      resetCacheOnCompaction: true,
      dropForeignThinkingBlocksOnSwitch: true,
      ...policyOverrides,
    };
  }

  public setEngine(engine: DecisionEngine): void {
    this.engine = engine;
  }

  public disableRoutingAndPin(modelId: string, effort: ReasoningEffort = "medium"): string {
    const found = this.policy.allowedModels.find((m) => m.id === modelId) ?? this.policy.allowedModels[0];
    this.policy.enabled = false;
    this.currentModel = found;
    this.currentEffort = effort;
    return `Routing OFF — pinned to ${found.id} (${effort})`;
  }

  public enableRouting(): string {
    this.policy.enabled = true;
    return `Routing ON — using engine ${this.engine.name} (policy v${this.policy.version})`;
  }

  public onCompaction(): void {
    this.compactedFlag = true;
    if (this.policy.resetCacheOnCompaction) {
      this.cacheTokensByModel.clear();
    }
  }

  public recordToolOutcome(toolName: string, ok: boolean, targetPath?: string, madeProgress = true): void {
    if (ok) {
      this.failedCommandStreak = 0;
      if (toolName.toLowerCase().includes("test")) {
        this.failingTestCount = Math.max(0, this.failingTestCount - 1);
      }
    } else {
      this.failedCommandStreak += 1;
      if (toolName.toLowerCase().includes("test")) {
        this.failingTestCount += 1;
      }
    }

    if (targetPath) {
      const normalized = targetPath.replace(/\\/g, "/");
      const nextCount = (this.editCountsByPath.get(normalized) ?? 0) + 1;
      this.editCountsByPath.set(normalized, nextCount);
    }

    if (madeProgress) {
      this.turnsWithoutProgress = 0;
      this.cleanTurnsStreak += 1;
    } else {
      this.turnsWithoutProgress += 1;
      this.cleanTurnsStreak = 0;
    }
  }

  public async beforeNextCall(signals: SessionSignals, nowMs = Date.now()): Promise<DecisionRecord> {
    const secondsSinceLastCall =
      this.lastCallAtMs === null ? 999_999 : Math.max(0, (nowMs - this.lastCallAtMs) / 1000);
    const enriched: SessionSignals = {
      ...signals,
      secondsSinceLastCall,
      compactedSinceLastCall: this.compactedFlag,
      failedCommandStreak: Math.max(signals.failedCommandStreak, this.failedCommandStreak),
      failingTestCount: Math.max(signals.failingTestCount, this.failingTestCount),
      repeatedEditCount: Math.max(
        signals.repeatedEditCount,
        ...Array.from(this.editCountsByPath.values(), (v) => v)
      ),
      turnsWithoutProgress: Math.max(signals.turnsWithoutProgress, this.turnsWithoutProgress),
      touchedPaths: Array.from(new Set([...signals.touchedPaths, ...this.editCountsByPath.keys()])),
    };

    const baseline =
      this.policy.allowedModels.find((m) => m.id === this.policy.baselineModelId) ??
      this.policy.allowedModels[0];

    let record: DecisionRecord;

    if (!this.policy.enabled) {
      const pinned = this.currentModel ?? baseline;
      const effort = this.currentEffort ?? "medium";
      const est = estimateStayVsSwitch(
        enriched,
        this.currentModel,
        pinned,
        this.cacheTokensByModel.get(pinned.id) ?? 0,
        this.lastUsedByModel.get(pinned.id) ?? null,
        nowMs
      );
      record = {
        timestamp: new Date(nowMs).toISOString(),
        taskId: enriched.taskId,
        turnIndex: enriched.turnIndex,
        level: enriched.level,
        engine: {
          engineName: "disabled-pinned",
          suggestedModelId: pinned.id,
          suggestedEffort: effort,
          confidence: 1.0,
          rationale: "Routing disabled by engineer off-switch",
        },
        policyVersion: this.policy.version,
        firedRule: "P0_ROUTING_DISABLED_PINNED",
        floorApplied: false,
        previousModelId: this.currentModel?.id ?? null,
        selectedModelId: pinned.id,
        selectedEffort: effort,
        switchedModel: false,
        switchedEffort: false,
        droppedForeignThinkingBlocks: false,
        contextSummary: {
          contextMode: enriched.level === "subtask" ? "written_subtask_spec" : "full_session_history",
          approxContextTokens: enriched.prefixTokens,
          specFieldsIncluded:
            enriched.level === "subtask" && enriched.subtaskSpec
              ? Object.keys(enriched.subtaskSpec)
              : ["system_prompt", "tools", "session_history"],
        },
        estimate: est,
      };
    } else {
      const suggestion = await this.engine.suggest(enriched, this.policy.allowedModels);
      const candidate =
        this.policy.allowedModels.find((m) => m.id === suggestion.suggestedModelId) ??
        this.policy.allowedModels[0];
      const est = estimateStayVsSwitch(
        enriched,
        this.currentModel,
        candidate,
        this.cacheTokensByModel.get(candidate.id) ?? 0,
        this.lastUsedByModel.get(candidate.id) ?? null,
        nowMs
      );
      const evalRes = evaluatePolicy(
        this.policy,
        enriched,
        suggestion,
        this.currentModel,
        this.currentEffort,
        est,
        this.actualCostUsd,
        this.cleanTurnsStreak
      );

      record = {
        timestamp: new Date(nowMs).toISOString(),
        taskId: enriched.taskId,
        turnIndex: enriched.turnIndex,
        level: enriched.level,
        engine: suggestion,
        policyVersion: this.policy.version,
        firedRule: evalRes.firedRule,
        floorApplied: evalRes.floorApplied,
        previousModelId: this.currentModel?.id ?? null,
        selectedModelId: evalRes.selectedModel.id,
        selectedEffort: evalRes.selectedEffort,
        switchedModel: evalRes.switchedModel,
        switchedEffort: evalRes.switchedEffort,
        droppedForeignThinkingBlocks: evalRes.droppedForeignThinkingBlocks,
        contextSummary: {
          contextMode: enriched.level === "subtask" ? "written_subtask_spec" : "full_session_history",
          approxContextTokens: enriched.prefixTokens,
          specFieldsIncluded:
            enriched.level === "subtask" && enriched.subtaskSpec
              ? Object.keys(enriched.subtaskSpec)
              : ["system_prompt", "tools", "session_history"],
        },
        estimate: est,
      };
      this.currentModel = evalRes.selectedModel;
      this.currentEffort = evalRes.selectedEffort;
    }

    this.compactedFlag = false;
    this.lastCallAtMs = nowMs;
    this.lastUsedByModel.set(record.selectedModelId, nowMs);
    this.records.push(record);
    this.appendTrace(record);
    return record;
  }

  public recordActualUsage(turnIndex: number, usage: ActualUsageReport, nowMs = Date.now()): void {
    this.actualCostUsd += usage.reportedCostUsd;
    this.cacheTokensByModel.set(
      this.currentModel?.id ?? "default",
      usage.cacheReadTokens + usage.cacheWriteTokens
    );
    this.lastUsedByModel.set(this.currentModel?.id ?? "default", nowMs);

    const target = [...this.records].reverse().find((r) => r.turnIndex === turnIndex);
    if (target) {
      target.actualUsage = usage;
    }
  }

  public finalizeTask(passed: boolean | null): string {
    for (const r of this.records) {
      r.taskOutcome = {
        passed,
        totalTaskCostUsd: this.actualCostUsd,
      };
    }
    const baseline =
      this.policy.allowedModels.find((m) => m.id === this.policy.baselineModelId) ??
      this.policy.allowedModels[0];
    const taskId = this.records[0]?.taskId ?? "unknown-task";
    return formatTaskReceipt(taskId, this.records, this.actualCostUsd, baseline);
  }

  public explainRoute(limit = 5): string {
    return formatRouteExplanation(this.records, limit);
  }

  private appendTrace(record: DecisionRecord): void {
    fs.mkdirSync(path.dirname(this.tracePath), { recursive: true });
    fs.appendFileSync(this.tracePath, JSON.stringify(record) + "\n", "utf8");
  }
}

export function registerPiExtension(api: PiHookContext, controller = new RoutedHarnessController()): void {
  const bind = (event: string, fn: (...args: any[]) => any) => {
    if (typeof api.registerHook === "function") api.registerHook(event, fn);
    else if (typeof api.on === "function") api.on(event, fn);
  };

  bind("session_compact", () => {
    controller.onCompaction();
  });

  bind("before_provider_request", async (payload: any = {}) => {
    const rec = await controller.beforeNextCall({
      taskId: String(payload.taskId ?? process.env.HARBOR_TASK_ID ?? "session"),
      turnIndex: Number(payload.turnIndex ?? controller.records.length + 1),
      prefixTokens: Number(payload.prefixTokens ?? payload.estimatedInputTokens ?? 4000),
      estimatedOutputTokens: Number(payload.estimatedOutputTokens ?? 512),
      secondsSinceLastCall: 0,
      compactedSinceLastCall: false,
      failedCommandStreak: 0,
      failingTestCount: 0,
      repeatedEditCount: 0,
      turnsWithoutProgress: 0,
      touchedPaths: Array.isArray(payload.touchedPaths) ? payload.touchedPaths : [],
      taskText: String(payload.taskText ?? ""),
      level: payload.subtaskSpec ? "subtask" : "call",
      subtaskSpec: payload.subtaskSpec,
    });

    if (typeof api.setModel === "function") {
      await api.setModel(rec.selectedModelId, rec.selectedEffort);
    }

    if (payload.subtaskSpec) {
      const spec = buildSubtaskSpec(
        payload.subtaskSpec.objective ?? "Execute sub-task",
        payload.subtaskSpec.scopePaths ?? [],
        payload.subtaskSpec.acceptanceCriteria ?? [],
        payload.subtaskSpec.priorFindings ?? ""
      );
      return {
        ...payload,
        model: rec.selectedModelId,
        reasoningEffort: rec.selectedEffort,
        messages: [{ role: "user", content: renderSubtaskPrompt(spec) }],
      };
    }

    return {
      ...payload,
      model: rec.selectedModelId,
      reasoningEffort: rec.selectedEffort,
    };
  });

  if (typeof api.registerCommand === "function") {
    api.registerCommand("route", {
      description: "Show recent routing decisions",
      handler: async () => controller.explainRoute(5),
    });
    api.registerCommand("route-off", {
      description: "Disable routing and pin model",
      handler: async (args?: string) =>
        controller.disableRoutingAndPin(args?.trim() || controller.policy.baselineModelId),
    });
    api.registerCommand("route-on", {
      description: "Re-enable dynamic routing",
      handler: async () => controller.enableRouting(),
    });
  }
}

export { HeuristicSignalEngine, FeatureScoringEngine, buildSubtaskSpec, renderSubtaskPrompt };

export default function routerFactory(pi: PiHookContext) {
  return registerPiExtension(pi);
}

