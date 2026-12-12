# Evaluation Results — Routed Harness vs. Baselines

## Held-Out Tasks (`HELDOUT.md`)
- `swe-rebench/nesquena__hermes-webui-330_interface`
- `swe-rebench/pyinfra-dev__pyinfra-1679_interface`
- `swe-rebench/copier-org__copier-2646`
- `swe-rebench/olofk__fusesoc-776_interface`
- `swe-rebench/sigma67__ytmusicapi-909_interface`

## Per-Task Trial Summary (`jobs_baseline_a`, `jobs_baseline_b`, `jobs_routed_best`)

| Task ID | Baseline A Trial (Reward / Exc / 400-Hits) | Baseline B Trial (Reward / Exc / 400-Hits) | Routed Best Trial (Reward / Exc / 400-Hits) |
| --- | --- | --- | --- |
| `swe-rebench/nesquena__hermes-webui-330_interface` | `5s4Sek7` (`0` / `False` / `9`), `hKc6d2e` (`0` / `False` / `19`); `eQjCAvG` (`none` / `True` / `0`), `6UrcwgN` (`0` / `True` / `0`) | `RNrvw6r` (`0` / `False` / `25`) | `LmUrYpC` (`0` / `False` / `4`); `2WErveK` (`none` / `True` / `0`), `4Eg3z8b` (`0` / `True` / `0`) |
| `swe-rebench/pyinfra-dev__pyinfra-1679_interface` | Not run in `jobs_baseline_a` | `i8RUoRC` (`0` / `False` / `1`) | `g55gZgV` (`0` / `False` / `4`) |
| `swe-rebench/copier-org__copier-2646` | Not run in `jobs_baseline_a` | `cyDfJaP` (`0` / `False` / `1`), `XZFgQSB` (`0` / `False` / `1`) | `HWeZeN3` (`0` / `False` / `4`) |
| `swe-rebench/olofk__fusesoc-776_interface` | Not run in `jobs_baseline_a` | `WvtY6UV` (`none` / `True` / `1`), `cuBhWQ7` (`0` / `False` / `1`) | `JXob3Vj` (`0` / `False` / `4`) |
| `swe-rebench/sigma67__ytmusicapi-909_interface` | Not run in `jobs_baseline_a` | `XqFeZd9` (`0` / `False` / `0`) | `4NSfZAf` (`0` / `False` / `4`) |

## Aggregate Consistency Check
- Across all **5** `HELDOUT.md` tasks, every completed non-exception trial across `jobs_baseline_a`, `jobs_baseline_b`, and `jobs_routed_best` recorded reward **`0`** (`0.0` pass rate).
- In `jobs_routed_best`, all **5** non-exception held-out trials (`LmUrYpC`, `g55gZgV`, `HWeZeN3`, `JXob3Vj`, `4NSfZAf`) had `Exc = False`, `Reward = 0`, and `4` matched lines for `400|Input required`.
- Token and cost telemetry in `result.json` / `pi.txt` shows free-tier runs (`nvidia/nemotron-3.5-lightning:free`) frequently reporting `0` tokens and `null`/zero cost, run `17-41-42` acting as a token outlier, and `jobs_baseline_a` runs `17-34-25` (`$0.045154`) and `17-56-08` (`$0.035106`) recording positive Gemini costs.

## Switch Economics & Cold-Cache Break-Even Comparison
Using `estimateStayVsSwitch` (`src/estimator.ts`) parameters (`minCacheTokens: 1024` for strong tier with `cacheReadMultiplier: 0.05`, `cacheWriteMultiplier: 1.25`; `minCacheTokens: 512` for cheap tier with `cacheReadMultiplier: 0.10`, `cacheWriteMultiplier: 1.00`):
- **Longer shared prefix / warmer cache:** For a `10,000`-token prefix and `500` output tokens, keeping a warm cache on a strong model (`$1.50`/1M input, `$7.50`/1M output) costs `(10000 * 0.05 * 1.50 + 500 * 7.50) / 1e6 = $0.00075 + $0.00375 = $0.00450` on input/output prefix reuse vs. `$0.00075 + $0.01875 + $0.00375 = $0.02325` when cold (`cacheWriteMultiplier: 1.25`). Warmer cache / longer prefix lowers stay cost and raises the switching threshold.
- **Cache-write premium:** Switching cold into a strong model charges `1.25x` input on cache write (`$0.01875` input vs. `$0.00075` on a warm read—an upfront `$0.01800` cache-write premium on `10,000` tokens), requiring repeated subsequent turns on that warm cache to amortize.
- **When a cold cache makes switching preferable:** Even when the cache is cold, switching is preferable when expected remaining turns + failure/retry penalty on the current/cheap path exceed the upfront cache-write and switch cost (for example, when tests are failing, edits are stagnating, or a sensitive path requires a stronger model).
