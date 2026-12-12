export type Tier = "cheap" | "medium" | "strong";
export type ReasoningEffort = "off" | "minimal" | "low" | "medium" | "high" | "xhigh" | "max";
export type RoutingLevel = "call" | "subtask";

export interface ModelSpec {
  id: string;
  provider: string;
  tier: Tier;
  inputPer1mUsd: number;
  outputPer1mUsd: number;
  referenceInputPer1mUsd: number;
  referenceOutputPer1mUsd: number;
  cacheReadMultiplier: number;
  cacheWriteMultiplier: number;
  cacheTtlSeconds: number;
  minCacheTokens: number;
}

export interface SubtaskSpec {
  objective: string;
  scopePaths: string[];
  acceptanceCriteria: string[];
  priorFindings: string;
  freshContextOnly: true;
}

export interface SessionSignals {
  taskId: string;
  turnIndex: number;
  prefixTokens: number;
  estimatedOutputTokens: number;
  secondsSinceLastCall: number;
  compactedSinceLastCall: boolean;
  failedCommandStreak: number;
  failingTestCount: number;
  repeatedEditCount: number;
  turnsWithoutProgress: number;
  touchedPaths: string[];
  taskText: string;
  level: RoutingLevel;
  subtaskSpec?: SubtaskSpec;
}

export interface EngineSuggestion {
  engineName: string;
  suggestedModelId: string;
  suggestedEffort: ReasoningEffort;
  confidence: number;
  rationale: string;
}

export interface DecisionEngine {
  readonly name: string;
  suggest(signals: SessionSignals, allowedModels: ModelSpec[]): Promise<EngineSuggestion> | EngineSuggestion;
}

export interface SwitchCostEstimate {
  prefixTokens: number;
  estimatedOutputTokens: number;
  cacheWarmBeforeCall: boolean;
  reasonCacheCold?: "never_used" | "ttl_expired" | "compaction_reset" | "subtask_fresh_context" | "below_min_tokens";
  stayCostUsd: number;
  switchCostUsd: number;
  netSavingsUsd: number;
  stayRefCostUsd: number;
  switchRefCostUsd: number;
}

export interface ActualUsageReport {
  inputTokens: number;
  cacheReadTokens: number;
  cacheWriteTokens: number;
  outputTokens: number;
  reportedCostUsd: number;
  referenceCostUsd: number;
  latencyMs: number;
}

export interface DecisionRecord {
  timestamp: string;
  taskId: string;
  turnIndex: number;
  level: RoutingLevel;
  engine: EngineSuggestion;
  policyVersion: string;
  firedRule: string;
  floorApplied: boolean;
  previousModelId: string | null;
  selectedModelId: string;
  selectedEffort: ReasoningEffort;
  switchedModel: boolean;
  switchedEffort: boolean;
  droppedForeignThinkingBlocks: boolean;
  contextSummary: {
    contextMode: "full_session_history" | "written_subtask_spec";
    approxContextTokens: number;
    specFieldsIncluded: string[];
  };
  estimate: SwitchCostEstimate;
  actualUsage?: ActualUsageReport;
  taskOutcome?: {
    passed: boolean | null;
    totalTaskCostUsd: number;
  };
}
