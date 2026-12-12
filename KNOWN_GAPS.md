# Known Gaps

- **Zero held-out task reward (`0`):** None of the 5 `HELDOUT.md` tasks achieved a positive verifier reward in `jobs_baseline_a`, `jobs_baseline_b`, or `jobs_routed_best`.
- **Turn-1 HTTP `400` / error hits on routed trials:** Non-exception `jobs_routed_best` held-out trials (`LmUrYpC`, `g55gZgV`, `HWeZeN3`, `JXob3Vj`, `4NSfZAf`) recorded 4 matches for `400|Input required`.
- **Incomplete free-tier usage telemetry:** Free-tier (`nvidia/nemotron-3.5-lightning:free`) runs frequently report `0` tokens and `null`/zero cost in `result.json` / `pi.txt`, making empirical free-tier token accounting incomplete (`17-41-42` appears as a token outlier).
- **Cache tracking vs. actual provider prefix cache:** Compaction and cache warmth are tracked in router/estimator state (`cacheTokensByModel`, `compactedFlag`) rather than directly inspecting or mutating upstream provider KV/prefix cache internals.
