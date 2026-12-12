# Engineering Memo — TRP2 Week 1 Routed Harness

## Recommendation
**Hold on promoting the routed harness as a reward-improving default until turn-1 free-tier request errors (`400`) and held-out task pass rates (`0/5` reward `0`) are resolved, while keeping the routing harness, `/route-off` kill switch, and `decisions.jsonl` observability for controlled benchmarking.** As documented in `RESULTS.md`, all completed non-exception held-out trials across `jobs_baseline_a`, `jobs_baseline_b`, and `jobs_routed_best` scored `0` reward, and `jobs_routed_best` trials showed 4 error/`400` hits per non-exception held-out task.

## Savings & Tradeoffs
- **Cost & Cache Tradeoffs:** Longer shared prefixes and warm caches reduce stay cost, whereas cold caches and cache-write premiums (`1.25x` on strong-model cache writes in `policy/policy.yaml`) add upfront switch cost unless offset by remaining turns, failure escalation, or sensitive-path requirements.
- **Telemetry & Reliability Tradeoffs:** Free-tier `nvidia/nemotron-3.5-lightning:free` runs often log `0` tokens and `null`/zero cost, whereas Gemini runs in `jobs_baseline_a` (`17-34-25` at `$0.045154`, `17-56-08` at `$0.035106`) report explicit token and cost figures.

## Observability & Off Switch
- **Observability:** Routing decisions, fired rules, cache warmth/reasons, and task summaries are captured in `traces/decisions.jsonl` (and `/testbed/traces/decisions.jsonl` in testbed environments) alongside `formatRouteExplanation` and `formatTaskReceipt` in `finalizeTask`.
- **Off Switch:** Engineers can immediately disable dynamic routing and pin a model/effort via `/route-off` (`disableRoutingAndPin` in `src/index.ts`), and re-enable via `/route-on`.
