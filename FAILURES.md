# Observed Failures & Calibration Analysis

## Why Predictions #1–3 Did Not Manifest as Failures
- **Prediction #1 (`onCompaction()` sets `reasonCacheCold = "compaction_reset"` when `compactedSinceLastCall` is true; `p = 0.95`, `y = 1`):**
  - *Why it did not fail:* This behavior is deterministic unit-level logic implemented directly in `src/index.ts` and `src/estimator.ts`. Because `onCompaction()` explicitly clears `cacheTokensByModel` and flips `compactedSinceLastCall = true`, the estimator reliably marks the cache cold on the next call.
  - *Mental model vs. reality:* High confidence (`0.95`) matched reality because the state transition is local and deterministic, with no external provider dependency.
- **Prediction #2 (Sub-task call `level === "subtask"` sets `cacheWarm = false` with `"subtask_fresh_context"`; `p = 0.95`, `y = 1`):**
  - *Why it did not fail:* Sub-task routing intentionally isolates context by replacing `messages` with a fresh spec-based prompt (`src/subtask.ts`). `estimateStayVsSwitch` explicitly checks `level === "subtask"` before any prefix-cache lookup, so it cannot inherit a warm parent cache.
  - *Mental model vs. reality:* Matched reality (`0.95` vs. `1`); the only residual uncertainty (`0.05`) was integration drift, which did not occur.
- **Prediction #3 (`/route-off` via `disableRoutingAndPin` sets `policy.enabled = false`; `p = 0.95`, `y = 1`):**
  - *Why it did not fail:* Operator override is a synchronous state mutation in `src/index.ts` that pins the active model and disables dynamic routing immediately.
  - *Mental model vs. reality:* Matched reality cleanly without runtime interference.

## Confirmed Failures & Underlying Mechanisms
- **Failure 1 — Turn-1 HTTP `400` (`Input required: specify "prompt" or "messages"`) on routed/free-tier runs:**
  - *Prediction link:* **Confirms Prediction #4** (`p = 0.10` for non-zero reward, `y = 0`).
  - *Mechanism:* Free-tier `openrouter/nvidia/nemotron-3.5-lightning:free` requests returned HTTP `400` (`4` hits per non-exception `jobs_routed_best` trial) before productive tool calls could run. Because the harness did not treat provider HTTP `400` payload errors as an automatic escalation trigger to `google/gemini-4-hydrogen`, tasks terminated with `0.0` reward.
  - *Mental model vs. reality:* Initially expected cheap-tier runs to complete basic exploration turns; in reality, provider-side request validation failed on turn 1, making unpatched routed runs non-viable.
- **Failure 2 — Trial exceptions (`exception.txt`) in `eQjCAvG`, `6UrcwgN`, `WvtY6UV`, `2WErveK`, and `4Eg3z8b`:**
  - *Prediction link:* **Confirms Prediction #4** (`p = 0.10`, `y = 0`).
  - *Mechanism:* Container setup or runtime timeouts/exceptions aborted execution before verifier tests could pass (`reward = none` on `eQjCAvG`, `WvtY6UV`; `reward = 0.0` with `exc = True` on `6UrcwgN`, `2WErveK`, `4Eg3z8b`).
  - *Mental model vs. reality:* Infrastructure and environment fragility dominated harness routing quality on these trials.
- **Failure 3 — Zero tokens and missing dollar cost (`null` -> `$0.00`) on free-tier `nvidia/nemotron-3.5-lightning:free` trials:**
  - *Prediction link:* **Confirms Prediction #5** (`p = 0.15` for non-zero cost, `y = 0`).
  - *Mechanism:* OpenRouter `:free` endpoints do not bill USD, so Harbor's `result.json` records `null` `cost_usd` (`$0.00` effective spend) and `0` tokens on failed `400` runs (only outlier `RNrvw6r` logged `3,657,540` input / `39,591` output tokens, still at `$0.00` billed cost). Paid Gemini runs (`5s4Sek7`, `hKc6d2e`, `Hycppew`) logged explicit USD spend (`$0.045154`, `$0.035106`, `$0.039153`).
  - *Mental model vs. reality:* Confirmed that free-tier telemetry cannot be used to claim dollar savings without pricing tokens via an explicit cost model.
- **Failure 4 — Testbed environment mismatches (`HERMES_WEBUI_PYTHON` unset causing HTTP `500`, and base `/opt/conda/bin/python3 -m pytest` missing `pytest`):**
  - *Prediction link:* **Confirms Prediction #4** (`p = 0.10`, `y = 0`).
  - *Mechanism:* Commands executed against the base conda interpreter instead of `/opt/conda/envs/testbed/bin/pytest`, preventing test verification even when the model generated valid reasoning.
  - *Mental model vs. reality:* Showed that environment-path discovery is a prerequisite before routing optimizations can lift pass rates.
