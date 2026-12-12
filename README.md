# trp2-week1-routed-harness
## Held-Out Evaluation Summary (HELDOUT.md)

### Tasks Evaluated
- `nesquena__hermes-webui-330_interface`
- `pyinfra-dev__pyinfra-1679_interface`
- `copier-org__copier-2646`
- `olofk__fusesoc-776_interface`
- `sigma67__ytmusicapi-909_interface`

### Rewards, Errors, and Wall-Clock Runtimes
- **Mean reward:** `0.0` across clean completed trials.
- **`jobs_routed_best` (clean runs, `0` errored trials, mean `110.7s`):**
  - `2026-12-12__18-29-39` (`LmUrYpC`): `98.3s`, reward `0.0`, `0` errors
  - `2026-12-12__18-56-38` (`g55gZgV`): `95.3s`, reward `0.0`, `0` errors
  - `2026-12-12__18-58-28` (`HWeZeN3`): `145.3s`, reward `0.0`, `0` errors
  - `2026-12-12__19-01-07` (`JXob3Vj`): `125.9s`, reward `0.0`, `0` errors
  - `2026-12-12__19-03-26` (`4NSfZAf`): `88.6s`, reward `0.0`, `0` errors
- **`jobs_baseline_b` (per-task completions, `0` errored trials on clean runs, mean `294.1s`):**
  - `2026-12-12__17-41-42` (`RNrvw6r`): `576.3s`, reward `0.0`, `0` errors
  - `2026-12-12__18-34-58` (`i8RUoRC`): `294.7s`, reward `0.0`, `0` errors
  - `2026-12-12__18-50-37` (`XqFeZd9`): `304.2s`, reward `0.0`, `0` errors
  - `2026-12-12__19-06-18` (`XZFgQSB`): `162.6s`, reward `0.0`, `0` errors
  - `2026-12-12__19-09-13` (`cuBhWQ7`): `132.4s`, reward `0.0`, `0` errors

### Engineering Fixes Applied
- Exported `routerFactory` as `default` in `src/index.ts` and passed `{ handler }` to `api.registerCommand` so `pi` loads the extension cleanly.
- Set `PYTHONUTF8=1` on Windows so Harbor's post-run `pi.py` parser decodes UTF-8 logs without `cp1252` `UnicodeDecodeError` failures.

### Honest Routing & Telemetry Limitations
- In clean `jobs_routed_best` `pi.txt` logs, runs remained on `nvidia/nemotron-3.5-lightning:free` with HTTP `400` (`Input required: specify "prompt" or "messages"`) on the first turn rather than switching to `gemini-4-hydrogen`.
- Most `nvidia/nemotron-3.5-lightning:free` runs reported `0` input/output tokens and `null` cost in `result.json` (with `17-41-42` as a token outlier at `3,657,540` input and `39,591` output tokens), whereas clean `jobs_baseline_a` runs `17-34-25` and `17-56-08` recorded `.045154` and `.035106`.
- Routing trace logs (`decisions.jsonl`) were written inside the container at `/testbed/traces/decisions.jsonl` rather than the host workspace.



## Evaluation & Design Artifacts
- [RESULTS.md](./RESULTS.md) — Held-out per-task results (`HELDOUT.md`), trial telemetry, and switch economics/break-even comparison.
- [DESIGN.md](./DESIGN.md) — Router architecture, estimator-to-policy handoff, policy ordering, and context/cache behavior.
- [MEMO.md](./MEMO.md) — Decision memo with recommendation, savings/tradeoffs, observability, and `/route-off`.
- [CLAIMS.md](./CLAIMS.md) — Evidence-backed claims aligned with code and evaluation artifacts.
- [KNOWN_GAPS.md](./KNOWN_GAPS.md) — Documented gaps in task reward, turn-1 `400` errors, telemetry, and cache tracking.
- [FAILURES.md](./FAILURES.md) — Observed failures across routed runs, baseline runs, and testbed execution.
- [PREDICTIONS.md](./PREDICTIONS.md) — Calibrated predictions and numerical Brier score (`0.0080`).
