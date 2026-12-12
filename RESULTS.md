# Evaluation Results — Routed Harness vs. Baselines

All per-configuration aggregates are computed programmatically by `scripts/aggregate_results.py` and saved to `traces/aggregated_metrics.json` (`$0.00` for unbilled free-tier spend, zero `null` fields).

## Held-Out Tasks (`HELDOUT.md`)
- `swe-rebench/nesquena__hermes-webui-330_interface`
- `swe-rebench/pyinfra-dev__pyinfra-1679_interface`
- `swe-rebench/copier-org__copier-2646`
- `swe-rebench/olofk__fusesoc-776_interface`
- `swe-rebench/sigma67__ytmusicapi-909_interface`

## Per-Configuration Aggregates (`A`, `B`, `Best` — via `scripts/aggregate_results.py`)

| Metric | Config A (`jobs_baseline_a`) | Config B (`jobs_baseline_b`) | Config Best (`jobs_routed_best`) |
| --- | --- | --- | --- |
| **Trials & Pass Rate (`reward > 0`)** | `0 / 8` (`0.0%`) | `0 / 7` (`0.0%`) | `0 / 7` (`0.0%`) |
| **Total Billed Cost (USD)** | `$0.119413` | `$0.000000` (free tier) | `$0.000000` (free tier) |
| **Cache-Split Cost (Cached / Uncached)** | `$0.073972` / `$0.045441` | `$0.000000` / `$0.000000` | `$0.000000` / `$0.000000` |
| **Cost per Pass (Total / Cached / Uncached)** | `N/A (0 passes)` | `N/A (0 passes)` | `N/A (0 passes)` |
| **Tokens (Input / Cache / Output)** | `160,648` / `99,515` / `2,700` | `3,657,540` / `3,535,488` / `39,591` | `0` / `0` / `0` |
| **Cache Hit Rate (`cache / input`)** | `61.95%` | `96.66%` | `0.00%` |
| **Agent Exec Latency (Median / Mean)** | `2.35s` / `17.87s` | `16.70s` / `81.01s` | `2.29s` / `2.34s` |
| **Wall-Clock Runtime (Total / Mean)** | `1,839.98s` / `230.00s` | `2,058.21s` / `294.03s` | `787.77s` / `112.54s` |
| **Observed Model Switches (Held-Out)** | `0` | `0` | `0` (turn-1 `400` halted runs) |

## Per-Task Trial Summary (`jobs_baseline_a`, `jobs_baseline_b`, `jobs_routed_best`)

| Task ID | Config A | Config B | Config Best |
| --- | --- | --- | --- |
| `swe-rebench/nesquena__hermes-webui-330_interface` | `5s4Sek7` (`0.0`, `$0.045154`, `49.02s`); `hKc6d2e` (`0.0`, `$0.035106`, `33.21s`); `6UrcwgN` (`0.0`, exc); `eQjCAvG` (`0.0`, exc) | `RNrvw6r` (`0.0`, `$0.00`, `465.76s`) | `LmUrYpC` (`0.0`, `$0.00`, `3.09s`); `2WErveK` (`0.0`, exc); `4Eg3z8b` (`0.0`, exc) |
| `swe-rebench/pyinfra-dev__pyinfra-1679_interface` | `Hycppew` (`0.0`, `$0.039153`, `35.51s`) | `i8RUoRC` (`0.0`, `$0.00`, `15.97s`) | `g55gZgV` (`0.0`, `$0.00`, `2.46s`) |
| `swe-rebench/copier-org__copier-2646` | `UcH6Gb9` (`0.0`, `$0.00`, `1.86s`) | `cyDfJaP` (`0.0`, `$0.00`, `15.73s`); `XZFgQSB` (`0.0`, `$0.00`, `18.97s`) | `HWeZeN3` (`0.0`, `$0.00`, `2.29s`) |
| `swe-rebench/olofk__fusesoc-776_interface` | `ctqsdHs` (`0.0`, `$0.00`, `2.07s`) | `cuBhWQ7` (`0.0`, `$0.00`, `16.04s`); `WvtY6UV` (`0.0`, exc) | `JXob3Vj` (`0.0`, `$0.00`, `2.43s`) |
| `swe-rebench/sigma67__ytmusicapi-909_interface` | `jVbmYa5` (`0.0`, `$0.00`, `2.35s`) | `XqFeZd9` (`0.0`, `$0.00`, `16.70s`) | `4NSfZAf` (`0.0`, `$0.00`, `2.27s`) |

## Where Best Underperforms A
- `pyinfra-1679`, `copier-2646`, `fusesoc-776`, `ytmusicapi-909`, and `hermes-webui-330`: `Best` hit `4` HTTP `400|Input required` errors per non-exception trial on `nvidia/nemotron-3.5-lightning:free` without escalating to `google/gemini-4-hydrogen`, whereas `A` ran cleanly on `gemini-4-hydrogen` (`35.51s` on `Hycppew`, `49.02s` on `5s4Sek7`, `33.21s` on `hKc6d2e`).

## Verifiable JSONL Switch Walkthrough (`traces/sample_switch_decisions.jsonl`)
- **Turn 2 (`switchedModel: true`, `P3_STEP_UP_RUNTIME_SIGNAL`):** Steps up to `gemini-4-hydrogen` (`high`) on failing tests (`droppedForeignThinkingBlocks: true`). On a `10,000`-token prefix + `500` output tokens, warm stay cost is `$0.004500` (`0.05x` read) vs. `$0.023250` cold switch cost (`1.25x` write).
- **Turn 3 (`switchedModel: false`, `P4_HOLD_WARM_CACHE_SWITCH_UNECONOMICAL`):** Holds `gemini-4-hydrogen` because warm stay (`$0.004500`) beats switching cold (`$0.018750`).
