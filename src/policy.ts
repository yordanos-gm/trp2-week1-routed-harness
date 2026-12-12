import type {
  EngineSuggestion,
  ModelSpec,
  ReasoningEffort,
  SessionSignals,
  SwitchCostEstimate,
} from "./types.ts";

export interface SensitiveFloorRule {
  prefix: string;
  minTier: "cheap" | "medium" | "strong";
}

export interface RouterPolicy {
  version: string;
  enabled: boolean;
  costCeilingUsdPerTask: number;
  latencyTargetMs: number;
  baselineModelId: string;
  allowedModels: ModelSpec[];
  sensitivePathFloors: SensitiveFloorRule[];
  stepUpOnFailedCommands: number;
  stepUpOnFailingTests: number;
  stepUpOnRepeatedFileEdits: number;
  stepUpOnStagnantTurns: number;
  stepDownAfterCleanTurns: number;
  minNetSavingsRatioToSwitchDown: number;
  alwaysAllowSwitchWhenCacheCold: boolean;
  resetCacheOnCompaction: boolean;
  dropForeignThinkingBlocksOnSwitch: boolean;
}

export interface PolicyEvaluation {
  selectedModel: ModelSpec;
  selectedEffort: ReasoningEffort;
  firedRule: string;
  floorApplied: boolean;
  switchedModel: boolean;
  switchedEffort: boolean;
  droppedForeignThinkingBlocks: boolean;
}

export function evaluatePolicy(
  policy: RouterPolicy,
  signals: SessionSignals,
  suggestion: EngineSuggestion,
  currentModel: ModelSpec | null,
  currentEffort: ReasoningEffort | null,
  estimate: SwitchCostEstimate,
  taskSpendSoFarUsd: number,
  cleanTurnsStreak: number
): PolicyEvaluation {
  const strongModel = policy.allowedModels.find((m) => m.tier === "strong") ?? policy.allowedModels[0];
  const cheapModel = policy.allowedModels.find((m) => m.tier === "cheap") ?? policy.allowedModels[0];
  const requestedModel =
    policy.allowedModels.find((m) => m.id === suggestion.suggestedModelId) ?? cheapModel;

 const matchedSensitive = signals.touchedPaths.find((p) =>
    policy.sensitivePathFloors.some((f) => p.replace(/\\/g, "/").startsWith(f.prefix))
  );
  if (matchedSensitive) {
    const target = strongModel;
    const effort: ReasoningEffort =
      suggestion.suggestedEffort === "high" || suggestion.suggestedEffort === "xhigh"
        ? suggestion.suggestedEffort
        : "medium";
    return {
      selectedModel: target,
      selectedEffort: effort,
      firedRule: `P2_SENSITIVE_PATH_FLOOR:${matchedSensitive}`,
      floorApplied: true,
      switchedModel: currentModel?.id !== target.id,
      switchedEffort: currentEffort !== effort,
      droppedForeignThinkingBlocks:
        policy.dropForeignThinkingBlocksOnSwitch &&
        currentModel !== null &&
        currentModel.id !== target.id &&
        currentModel.provider !== target.provider,
    };
  }


  if (taskSpendSoFarUsd >= policy.costCeilingUsdPerTask) {
    const target = cheapModel;
    return {
      selectedModel: target,
      selectedEffort: "low",
      firedRule: "P1_TASK_COST_CEILING_REACHED",
      floorApplied: true,
      switchedModel: currentModel?.id !== target.id,
      switchedEffort: currentEffort !== "low",
      droppedForeignThinkingBlocks:
        policy.dropForeignThinkingBlocksOnSwitch &&
        currentModel !== null &&
        currentModel.id !== target.id &&
        currentModel.provider !== target.provider,
    };
  }

 
  const stepUpTriggered =
    signals.failedCommandStreak >= policy.stepUpOnFailedCommands ||
    signals.failingTestCount >= policy.stepUpOnFailingTests ||
    signals.repeatedEditCount >= policy.stepUpOnRepeatedFileEdits ||
    signals.turnsWithoutProgress >= policy.stepUpOnStagnantTurns;

  if (stepUpTriggered) {
    const target = strongModel;
    const effort: ReasoningEffort = signals.failingTestCount >= 1 ? "high" : "medium";
    return {
      selectedModel: target,
      selectedEffort: effort,
      firedRule: "P3_STEP_UP_RUNTIME_SIGNAL",
      floorApplied: false,
      switchedModel: currentModel?.id !== target.id,
      switchedEffort: currentEffort !== effort,
      droppedForeignThinkingBlocks:
        policy.dropForeignThinkingBlocksOnSwitch &&
        currentModel !== null &&
        currentModel.id !== target.id &&
        currentModel.provider !== target.provider,
    };
  }

  const lastLatencyMs = (signals as { lastLatencyMs?: number }).lastLatencyMs ?? 0;
  if (policy.latencyTargetMs > 0 && lastLatencyMs > policy.latencyTargetMs && requestedModel.tier === "strong") {
    const target = cheapModel;
    return {
      selectedModel: target,
      selectedEffort: "low",
      firedRule: "P3B_LATENCY_TARGET_EXCEEDED",
      floorApplied: false,
      switchedModel: currentModel?.id !== target.id,
      switchedEffort: currentEffort !== "low",
      droppedForeignThinkingBlocks: policy.dropForeignThinkingBlocksOnSwitch && currentModel !== null && currentModel.id !== target.id && currentModel.provider !== target.provider,
    };
  }

  const wantsCheap = requestedModel.tier === "cheap";
  if (wantsCheap && currentModel && currentModel.tier !== "cheap") {
    const cacheCold = !estimate.cacheWarmBeforeCall || Boolean(estimate.reasonCacheCold);
    const economicallySound =
      estimate.switchCostUsd <= estimate.stayCostUsd / policy.minNetSavingsRatioToSwitchDown;
    const enoughCleanTurns = cleanTurnsStreak >= policy.stepDownAfterCleanTurns;

    if (!cacheCold && !economicallySound) {
      const stayEffort = currentEffort ?? "medium";
      return {
        selectedModel: currentModel,
        selectedEffort: stayEffort,
        firedRule: "P4_HOLD_WARM_CACHE_SWITCH_UNECONOMICAL",
        floorApplied: false,
        switchedModel: false,
        switchedEffort: false,
        droppedForeignThinkingBlocks: false,
      };
    }

    if (!enoughCleanTurns && signals.level === "call") {
      const stayEffort = currentEffort ?? "medium";
      return {
        selectedModel: currentModel,
        selectedEffort: stayEffort,
        firedRule: "P4_HOLD_UNTIL_CLEAN_TURNS_MET",
        floorApplied: false,
        switchedModel: false,
        switchedEffort: false,
        droppedForeignThinkingBlocks: false,
      };
    }
  }

  const effort = suggestion.suggestedEffort;
  return {
    selectedModel: requestedModel,
    selectedEffort: effort,
    firedRule: signals.level === "subtask" ? "P5_SUBTASK_SPEC_ROUTED" : "P5_ENGINE_SUGGESTION_ACCEPTED",
    floorApplied: false,
    switchedModel: currentModel !== null && currentModel.id !== requestedModel.id,
    switchedEffort: currentEffort !== null && currentEffort !== effort,
    droppedForeignThinkingBlocks:
      policy.dropForeignThinkingBlocksOnSwitch &&
      currentModel !== null &&
      currentModel.id !== requestedModel.id &&
      currentModel.provider !== requestedModel.provider,
  };
}

export function formatRouteExplanation(records: DecisionRecord[], limit = 5): string {
  const slice = records.slice(-limit);
  if (slice.length === 0) return "No routing decisions recorded yet.";
  return slice
    .map(
      (r) =>
        `[turn ${r.turnIndex} | ${r.level}] -> ${r.selectedModelId} (${r.selectedEffort}) | rule=${r.firedRule} | ` +
        `stay=$${r.estimate.stayCostUsd.toFixed(6)} vs switch=$${r.estimate.switchCostUsd.toFixed(6)} | ${r.engine.rationale}`
    )
    .join("\n");
}

export function formatTaskReceipt(
  taskId: string,
  records: DecisionRecord[],
  actualCostUsd: number,
  baselineModel: ModelSpec
): string {
  const mix: Record<string, number> = {};
  let cacheRead = 0;
  let totalInput = 0;
  let estimatedPinnedBaselineUsd = 0;

  for (const r of records) {
    mix[r.selectedModelId] = (mix[r.selectedModelId] ?? 0) + 1;
    if (r.actualUsage) {
      cacheRead += r.actualUsage.cacheReadTokens;
      totalInput += r.actualUsage.inputTokens + r.actualUsage.cacheReadTokens + r.actualUsage.cacheWriteTokens;
      estimatedPinnedBaselineUsd +=
        ((r.actualUsage.inputTokens + r.actualUsage.cacheWriteTokens) * baselineModel.inputPer1mUsd +
          r.actualUsage.cacheReadTokens * baselineModel.inputPer1mUsd * baselineModel.cacheReadMultiplier +
          r.actualUsage.outputTokens * baselineModel.outputPer1mUsd) /
        1_000_000;
    } else {
      estimatedPinnedBaselineUsd += r.estimate.stayCostUsd;
    }
  }

  const cacheHitRate = totalInput > 0 ? ((cacheRead / totalInput) * 100).toFixed(1) : "0.0";
  const mixStr = Object.entries(mix)
    .map(([k, v]) => `${k}=${v}`)
    .join(", ");

  return [
    `=== TASK RECEIPT (${taskId}) ===`,
    `Model mix (decisions): ${mixStr || "none"}`,
    `Actual routed cost: $${actualCostUsd.toFixed(6)}`,
    `Cache hit rate: ${cacheHitRate}% (${cacheRead}/${totalInput} input tokens)`,
    `Estimated cost if pinned to ${baselineModel.id} [ESTIMATE]: $${estimatedPinnedBaselineUsd.toFixed(6)}`,
  ].join("\n");
}


