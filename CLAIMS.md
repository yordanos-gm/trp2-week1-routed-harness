# Claims & Evidence

1. **Dual-level routing and policy-engine separation are implemented (`src/index.ts`, `src/policy.ts`, `src/estimator.ts`, `src/subtask.ts`):** Verified by `RoutedHarnessController`, `evaluatePolicy`, `estimateStayVsSwitch`, and `buildSubtaskSpec`/`renderSubtaskPrompt`.
2. **Compaction resets tracked cache state (`src/index.ts`, `src/estimator.ts`, `policy/policy.yaml`):** Verified by `onCompaction()` clearing `cacheTokensByModel` when `resetCacheOnCompaction` is true and `estimateStayVsSwitch` setting `reasonCacheCold = "compaction_reset"`.
3. **Held-out task reward was `0` across all evaluated suites (`HELDOUT.md`, `jobs_baseline_a`, `jobs_baseline_b`, `jobs_routed_best`):** Verified across all 5 held-out task IDs (`verifier/reward.txt` = `0` on non-exception trials; `none` where exceptions occurred).
4. **Command and receipt hooks exist (`src/index.ts`, `src/policy.ts`):** Verified by `routerFactory` default export, `/route-off` (`disableRoutingAndPin`), `/route-on`, `finalizeTask`, `formatRouteExplanation`, and `formatTaskReceipt`.
