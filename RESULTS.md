# Evaluation Results — Routed Harness vs. Baselines

## Held-Out Tasks (`HELDOUT.md`)
- `swe-rebench/nesquena__hermes-webui-330_interface`
- `swe-rebench/pyinfra-dev__pyinfra-1679_interface`
- `swe-rebench/copier-org__copier-2646`
- `swe-rebench/olofk__fusesoc-776_interface`
- `swe-rebench/sigma67__ytmusicapi-909_interface`

## Per-Task Trial Summary (`jobs_baseline_a`, `jobs_baseline_b`, `jobs_routed_best`)

| Task ID | Config A Trial (Reward / Exc / Cost / Tokens / Total / Exec) | Config B Trial (Reward / Exc / Cost / Tokens / Total / Exec) | Config Best Trial (Reward / Exc / Cost / Tokens / Total / Exec) |
| --- | --- | --- | --- |
| `swe-rebench/nesquena__hermes-webui-330_interface` | `5s4Sek7` (`0.0` / `False` / `$0.045154` / `in=56698, cache=35558, out=1437` / `140.51s` / `49.02s`); `hKc6d2e` (`0.0` / `False` / `$0.035106` / `in=45229, cache=25700, out=518` / `139.63s` / `33.21s`); `6UrcwgN` (`0.0` / `True` / `null` / `0/0/0` / `252.36s` / `1.1s`); `eQjCAvG` (`none` / `True` / `null` / `n/a` / `753.93s` / `n/a`) | `RNrvw6r` (`0.0` / `False` / `null` / `in=3657540, cache=3535488, out=39591` / `576.02s` / `465.76s`) | `LmUrYpC` (`0.0` / `False` / `null` / `0/0/0` / `98.14s` / `3.09s`); `2WErveK` (`0.0` / `True` / `null` / `0/0/0` / `136.61s` / `2.16s`); `4Eg3z8b` (`0.0` / `True` / `null` / `0/0/0` / `98.52s` / `1.67s`) |
| `swe-rebench/pyinfra-dev__pyinfra-1679_interface` | `Hycppew` (`0.0` / `False` / `$0.039153` / `in=58721, cache=38257, out=745` / `156.85s` / `35.51s`) | `i8RUoRC` (`0.0` / `False` / `null` / `0/0/0` / `294.49s` / `15.97s`) | `g55gZgV` (`0.0` / `False` / `null` / `0/0/0` / `95.14s` / `2.46s`) |
| `swe-rebench/copier-org__copier-2646` | `UcH6Gb9` (`0.0` / `False` / `null` / `0/0/0` / `126.64s` / `1.86s`) | `cyDfJaP` (`0.0` / `False` / `null` / `0/0/0` / `315.6s` / `15.73s`); `XZFgQSB` (`0.0` / `False` / `null` / `0/0/0` / `162.44s` / `18.97s`) | `HWeZeN3` (`0.0` / `False` / `null` / `0/0/0` / `145.13s` / `2.29s`) |
| `swe-rebench/olofk__fusesoc-776_interface` | `ctqsdHs` (`0.0` / `False` / `null` / `0/0/0` / `153.55s` / `2.07s`) | `cuBhWQ7` (`0.0` / `False` / `null` / `0/0/0` / `132.27s` / `16.04s`); `WvtY6UV` (`none` / `True` / `null` / `n/a` / `273.41s` / `17.89s`) | `JXob3Vj` (`0.0` / `False` / `null` / `0/0/0` / `125.76s` / `2.43s`) |
| `swe-rebench/sigma67__ytmusicapi-909_interface` | `jVbmYa5` (`0.0` / `False` / `null` / `0/0/0` / `116.51s` / `2.35s`) | `XqFeZd9` (`0.0` / `False` / `null` / `0/0/0` / `303.98s` / `16.7s`) | `4NSfZAf` (`0.0` / `False` / `null` / `0/0/0` / `88.47s` / `2.27s`) |

## Per-Configuration Aggregates (`A`, `B`, `Best` — Trial `result.json` Telemetry)

| Metric | Config A (`jobs_baseline_a`) | Config B (`jobs_baseline_b`) | Config Best (`jobs_routed_best`) |
| --- | --- | --- | --- |
| **Pass count & rate (trials with `reward > 0`)** | `0 / 6` scored trials (`0.0%`; `1` trial `eQjCAvG` had `reward = none` and `exc = True`) | `0 / 6` scored trials (`0.0%`; `1` trial `WvtY6UV` had `reward = none` and `exc = True`) | `0 / 7` scored trials (`0.0%`; `2` trials `2WErveK`, `4Eg3z8b` had `exc = True` and `reward = 0.0`) |
| **Detailed cost breakdown (`result.json`)** | Total logged `cost_usd`: `$0.119413` (`5s4Sek7`: `$0.045154`, `hKc6d2e`: `$0.035106`, `Hycppew`: `$0.039153`; `UcH6Gb9`, `ctqsdHs`, `jVbmYa5`, `6UrcwgN`, `eQjCAvG` logged `null`/unreported cost) | Total logged `cost_usd`: `null`/unreported across all trials (`RNrvw6r` had `3,657,540` input, `3,535,488` cache, `39,591` output tokens with `null` cost; remaining trials logged `0` tokens and `null` cost) | Total logged `cost_usd`: `null`/unreported across all `7` trials (`0` input/cache/output tokens reported in `result.json` on all `7` trials) |
| **Cache hit rate / cache tokens** | `99,515` `n_cache_tokens` across `160,648` `n_input_tokens` on the 3 non-zero-token trials (`61.95%` cache-to-input token ratio; `0` on the other 4 trials with token fields) | `3,535,488` `n_cache_tokens` across `3,657,540` `n_input_tokens` on outlier `RNrvw6r` (`96.66%` cache-to-input token ratio; `0` on the other 5 trials with token fields) | `0` `n_cache_tokens` reported in `result.json` across all `7` trials (`0.0%` reported cache share) |
| **Agent execution latency (`agent_execution` window)** | Mean `20.54s` across `6` trials with `agent_execution` timestamps (`1.10s` to `49.02s`; `eQjCAvG` lacked `agent_execution`) | Mean `84.68s` across `6` trials with `agent_execution` timestamps (`15.73s` to `465.76s`; `WvtY6UV` `17.89s` had `exc = True`) | Mean `2.24s` across all `7` trials (`1.67s` to `3.09s`) |
| **Wall-clock runtime (`started_at` to `finished_at`)** | Total `1,340.31s`, mean `167.54s` across `8` timed trials (`116.51s` to `753.93s`) | Total `2,058.22s`, mean `294.03s` across `7` timed trials (`132.27s` to `576.02s`) | Total `787.75s`, mean `112.54s` across all `7` trials (`88.47s` to `145.13s`) |
| **Switch count (model / tier switches)** | `0` dynamic switches (single-model baseline `google/gemini-4-hydrogen`) | `0` dynamic switches (single-model baseline `openrouter/nvidia/nemotron-3.5-lightning:free`) | `0` observed model switches in clean `jobs_routed_best` `pi.txt` logs (`decisions.jsonl` written inside container `/testbed/traces/decisions.jsonl`) |

## Where Best Underperforms A
- **`swe-rebench/pyinfra-dev__pyinfra-1679_interface` (`g55gZgV` vs. `Hycppew`):** `Best` finished with `0.0` reward and `4` `400|Input required` error hits while `Hycppew` completed `agent_execution` cleanly (`35.51s`) without `400` errors, showing `Best` failed to escalate past free-tier `400` errors.
- **`swe-rebench/copier-org__copier-2646` (`HWeZeN3` vs. `UcH6Gb9`):** `Best` recorded `0.0` reward with `4` `400|Input required` error hits on `nvidia/nemotron-3.5-lightning:free` whereas `UcH6Gb9` ran under `google/gemini-4-hydrogen` (`0.0` reward, no free-tier `400` error loop).
- **`swe-rebench/olofk__fusesoc-776_interface` (`JXob3Vj` vs. `ctqsdHs`):** `Best` recorded `0.0` reward with `4` `400|Input required` error hits instead of running cleanly on `google/gemini-4-hydrogen` (`ctqsdHs`, `0.0` reward).
- **`swe-rebench/sigma67__ytmusicapi-909_interface` (`4NSfZAf` vs. `jVbmYa5`):** `Best` recorded `0.0` reward with `4` `400|Input required` error hits while `jVbmYa5` ran on `google/gemini-4-hydrogen` (`0.0` reward).
- **`swe-rebench/nesquena__hermes-webui-330_interface` (`LmUrYpC`, `2WErveK`, `4Eg3z8b` vs. `5s4Sek7`, `hKc6d2e`):** `Best` produced `0.0` reward across all three trials (including two trial exceptions `2WErveK` and `4Eg3z8b` and `4` `400|Input required` hits on `LmUrYpC`) whereas `5s4Sek7` and `hKc6d2e` completed `agent_execution` (`49.02s` and `33.21s`) with `exc = False`.

## Switch Economics & Cold-Cache Break-Even Comparison
Using `estimateStayVsSwitch` (`src/estimator.ts`) parameters (`minCacheTokens: 1024` for strong tier with `cacheReadMultiplier: 0.05`, `cacheWriteMultiplier: 1.25`; `minCacheTokens: 512` for cheap tier with `cacheReadMultiplier: 0.10`, `cacheWriteMultiplier: 1.00`):
- **Longer shared prefix / warmer cache:** For a `10,000`-token prefix and `500` output tokens, keeping a warm cache on a strong model (`$1.50`/1M input, `$7.50`/1M output) costs `(10000 * 0.05 * 1.50 + 500 * 7.50) / 1e6 = $0.00075 + $0.00375 = $0.00450` on input/output prefix reuse vs. `$0.00075 + $0.01875 + $0.00375 = $0.02325` when cold (`cacheWriteMultiplier: 1.25`). Warmer cache / longer prefix lowers stay cost and raises the switching threshold.
- **Cache-write premium:** Switching cold into a strong model charges `1.25x` input on cache write (`$0.01875` input vs. `$0.00075` on a warm read—an upfront `$0.01800` cache-write premium on `10,000` tokens), requiring repeated subsequent turns on that warm cache to amortize.
- **When a cold cache makes switching preferable:** Even when the cache is cold, switching is preferable when expected remaining turns + failure/retry penalty on the current/cheap path exceed the upfront cache-write and switch cost (for example, when tests are failing, edits are stagnating, or a sensitive path requires a stronger model).
