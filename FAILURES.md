# Observed Failures

- **HTTP `400` (`Input required: specify "prompt" or "messages"`) errors during evaluation runs:**
  - *Prediction link:* **Confirms Prediction #4** (unpatched `jobs_routed_best` held-out trials do not achieve non-zero reward without fixing turn-1 errors).
  - *Why it occurred:* Free-tier `nvidia/nemotron-3.5-lightning:free` calls hit `400` errors during execution (`4` hits per non-exception held-out trial in `jobs_routed_best`, plus higher counts such as `19` in `hKc6d2e` and `25` in `RNrvw6r`) without resolving tasks to a positive reward.
- **Trial exceptions (`exception.txt`) in `eQjCAvG`, `6UrcwgN`, `WvtY6UV`, `2WErveK`, and `4Eg3z8b`:**
  - *Prediction link:* **Confirms Prediction #4** (unpatched runs do not yield positive held-out reward).
  - *Why it occurred:* Environment/setup or execution errors disrupted trial completion (`reward = none` on `eQjCAvG` and `WvtY6UV`; `reward = 0.0` with `exc = True` on `6UrcwgN`, `2WErveK`, and `4Eg3z8b`).
- **Zero tokens and `null` cost reported on free-tier `nvidia/nemotron-3.5-lightning:free` trials (`result.json`):**
  - *Prediction link:* **Confirms Prediction #5** (free-tier `nvidia/nemotron-3.5-lightning:free` trials do not report non-zero `cost_usd` in `result.json`).
  - *Why it occurred:* Free-tier runs logged `0` tokens and `null` `cost_usd` in `result.json` (with `RNrvw6r` in `17-41-42` logging `3,657,540` input tokens and `39,591` output tokens with `null` cost), whereas non-zero Gemini `cost_usd` appeared only in `jobs_baseline_a` trials `5s4Sek7` (`$0.045154`), `hKc6d2e` (`$0.035106`), and `Hycppew` (`$0.039153`).
- **Testbed command and environment errors (`HERMES_WEBUI_PYTHON` unset causing HTTP `500`, and `/opt/conda/bin/python3 -m pytest` missing `pytest` vs. `/opt/conda/envs/testbed/bin/pytest`):**
  - *Prediction link:* **Confirms Prediction #4** (unpatched task runs produce `0.0` reward on held-out tasks).
  - *Why it occurred:* Commands inside the container ran without required environment variables or used the base conda Python instead of the `testbed` environment binary.
