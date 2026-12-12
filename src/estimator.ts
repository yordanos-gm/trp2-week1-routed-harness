import type { ModelSpec, SessionSignals, SwitchCostEstimate } from "./types.ts";

export function estimateStayVsSwitch(
  signals: SessionSignals,
  currentModel: ModelSpec | null,
  candidateModel: ModelSpec,
  activeCacheTokensForCandidate: number,
  lastUsedCandidateAtMs: number | null,
  nowMs: number
): SwitchCostEstimate {
  const prefix = Math.max(0, Math.floor(signals.prefixTokens));
  const outTokens = Math.max(1, Math.floor(signals.estimatedOutputTokens));

  let reasonCacheCold: SwitchCostEstimate["reasonCacheCold"] | undefined;
  let cacheWarm = true;

  if (signals.level === "subtask") {
    cacheWarm = false;
    reasonCacheCold = "subtask_fresh_context";
  } else if (signals.compactedSinceLastCall) {
    cacheWarm = false;
    reasonCacheCold = "compaction_reset";
  } else if (prefix < candidateModel.minCacheTokens) {
    cacheWarm = false;
    reasonCacheCold = "below_min_tokens";
  } else if (lastUsedCandidateAtMs === null || activeCacheTokensForCandidate <= 0) {
    cacheWarm = false;
    reasonCacheCold = "never_used";
  } else if ((nowMs - lastUsedCandidateAtMs) / 1000 > candidateModel.cacheTtlSeconds) {
    cacheWarm = false;
    reasonCacheCold = "ttl_expired";
  }

  const effectiveCurrent = currentModel ?? candidateModel;
  const stayWarm =
    signals.level !== "subtask" &&
    !signals.compactedSinceLastCall &&
    prefix >= effectiveCurrent.minCacheTokens &&
    signals.secondsSinceLastCall <= effectiveCurrent.cacheTtlSeconds;

  const stayInputCostUsd = stayWarm
    ? (prefix * effectiveCurrent.cacheReadMultiplier * effectiveCurrent.inputPer1mUsd) / 1_000_000
    : (prefix * effectiveCurrent.cacheWriteMultiplier * effectiveCurrent.inputPer1mUsd) / 1_000_000;
  const stayOutputCostUsd = (outTokens * effectiveCurrent.outputPer1mUsd) / 1_000_000;
  const stayCostUsd = stayInputCostUsd + stayOutputCostUsd;

  const switchInputCostUsd = cacheWarm
    ? (prefix * candidateModel.cacheReadMultiplier * candidateModel.inputPer1mUsd) / 1_000_000
    : (prefix * candidateModel.cacheWriteMultiplier * candidateModel.inputPer1mUsd) / 1_000_000;
  const switchOutputCostUsd = (outTokens * candidateModel.outputPer1mUsd) / 1_000_000;
  const switchCostUsd = switchInputCostUsd + switchOutputCostUsd;

  const stayRefCostUsd =
    ((stayWarm ? prefix * effectiveCurrent.cacheReadMultiplier : prefix * effectiveCurrent.cacheWriteMultiplier) *
      effectiveCurrent.referenceInputPer1mUsd +
      outTokens * effectiveCurrent.referenceOutputPer1mUsd) /
    1_000_000;

  const switchRefCostUsd =
    ((cacheWarm ? prefix * candidateModel.cacheReadMultiplier : prefix * candidateModel.cacheWriteMultiplier) *
      candidateModel.referenceInputPer1mUsd +
      outTokens * candidateModel.referenceOutputPer1mUsd) /
    1_000_000;

  return {
    prefixTokens: prefix,
    estimatedOutputTokens: outTokens,
    cacheWarmBeforeCall: cacheWarm,
    reasonCacheCold,
    stayCostUsd,
    switchCostUsd,
    netSavingsUsd: stayCostUsd - switchCostUsd,
    stayRefCostUsd,
    switchRefCostUsd,
  };
}
