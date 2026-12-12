# Predictions & Brier Score Calibration

Predictions are calibrated strictly to implemented router behavior and observed evaluation runs (`p_i` in `[0, 1]`, realized binary outcome `y_i` in `{0, 1}`).

## Binary Calibration Table
Brier score formula: `BS = (1 / N) * sum((p_i - y_i)^2)`

| # | Prediction | `p_i` | `y_i` | `(p_i - y_i)^2` |
| --- | --- | --- | --- | --- |
| 1 | `onCompaction()` sets `reasonCacheCold = "compaction_reset"` when `compactedSinceLastCall` is true | `0.95` | `1` | `0.0025` |
| 2 | Sub-task call (`level === "subtask"`) sets `cacheWarm = false` with `"subtask_fresh_context"` | `0.95` | `1` | `0.0025` |
| 3 | `/route-off` (`disableRoutingAndPin`) sets `policy.enabled = false` | `0.95` | `1` | `0.0025` |
| 4 | Unpatched `jobs_routed_best` held-out trials achieve non-zero reward (`1`) without fixing turn-1 errors | `0.10` | `0` | `0.0100` |
| 5 | Free-tier `nvidia/nemotron-3.5-lightning:free` trials report non-zero cost in `result.json` | `0.15` | `0` | `0.0225` |

- **Sample count (`N`):** `5`
- **Sum of squared errors:** `0.0025 + 0.0025 + 0.0025 + 0.0100 + 0.0225 = 0.0400`
- **Brier Score (`BS`):** `0.0400 / 5 = 0.0080`
