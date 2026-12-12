# Architecture & Design — Routed Harness

## Core Components
- `src/index.ts`: Implements `RoutedHarnessController`, exports `default routerFactory`, registers `/route-off` (`{ handler }` calling `disableRoutingAndPin`) and `/route-on`, exposes `finalizeTask` and `explainRoute`, and writes decision traces to `traces/decisions.jsonl` (or `/testbed/traces/decisions.jsonl` in testbed runs).
- `src/policy.ts`: Implements `evaluatePolicy`, `formatRouteExplanation`, and `formatTaskReceipt`.
- `src/estimator.ts`: Implements `estimateStayVsSwitch` (`cacheWarm`, `reasonCacheCold`, `stayWarm`, `stayCostUsd`, `switchCostUsd`, `netSavingsUsd`).
- `src/subtask.ts`: Implements `buildSubtaskSpec` and `renderSubtaskPrompt` (`"SUB-TASK SPEC (FRESH CONTEXT — NO PRIOR CONVERSATION HISTORY)"`).
- `src/engines/*` & `policy/policy.yaml`: Signal engines (`HeuristicSignalEngine`, `FeatureScoringEngine`) and policy thresholds (`cost_ceiling_usd_per_task`, `sensitive_path_floors`, `switch_economics`).

## Estimator-to-Policy Handoff & Policy Ordering
1. `estimateStayVsSwitch` computes `stayCostUsd`, `switchCostUsd`, `netSavingsUsd`, `cacheWarmBeforeCall`, and `reasonCacheCold` (`subtask_fresh_context`, `compaction_reset`, `below_min_tokens`, `never_used`, `ttl_expired`).
2. `evaluatePolicy` starts from the engine's suggested model and reasoning effort as a candidate, evaluates runtime signals (`failingTestCount`, `failedCommandStreak`, `touchedPaths`, `compactedSinceLastCall`, `level`) and policy rules, and steps model/effort up or down before applying final policy bounds/state.
3. Sensitive-path checks (`P2_SENSITIVE_PATH_FLOOR`) are ordered ahead of task cost-ceiling downgrades (`P1_TASK_COST_CEILING_REACHED`) so sensitive paths are not prematurely downgraded when a cost ceiling is reached.

## Context & Cache Behavior Across Compaction, Switches, and Sub-Tasks
- **Compaction:** `onCompaction()` (`src/index.ts`) sets `compactedFlag = true` and, when `resetCacheOnCompaction` is true, clears `cacheTokensByModel`. `estimateStayVsSwitch` sets `cacheWarm = false` (`reasonCacheCold = "compaction_reset"`) and `stayWarm = false`, and `compactedFlag` resets after the call. This clears the router's tracked cache state rather than directly mutating raw prompt text.
- **Ordinary switches:** Switching models updates `currentModel` and `lastUsedByModel`, evaluates `cacheWarm` for the candidate model's cache state/TTL/minimum tokens, and applies cache-read vs. cache-write multipliers.
- **Sub-tasks:** Calls with `signals.level === "subtask"` set `cacheWarm = false` (`reasonCacheCold = "subtask_fresh_context"`), `stayWarm = false`, use `"written_subtask_spec"` in `contextSummary`, and format prompts via `buildSubtaskSpec` and `renderSubtaskPrompt`.
