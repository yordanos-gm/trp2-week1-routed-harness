# Observed Failures

- **HTTP `400` / `Input required` errors during evaluation runs:** Observed in `agent/pi.txt` across baseline and `jobs_routed_best` trials (4 hits per non-exception held-out trial in `jobs_routed_best`, and higher counts such as 19 in `hKc6d2e` and 25 in `RNrvw6r`).
- **Trial exceptions (`exception.txt`):** Observed in trials including `eQjCAvG`, `6UrcwgN`, `WvtY6UV`, `2WErveK`, and `4Eg3z8b`.
- **Environment/testbed command & test issues:** Observed inside baseline agent logs (`tests/test_onboarding_mvp.py` returning HTTP `500` when `HERMES_WEBUI_PYTHON` was not set, and `python3 -m pytest` missing `pytest` in `/opt/conda/bin/python3` when `/opt/conda/envs/testbed/bin/pytest` was the testbed binary).
