# Week 1 Failure Predictions

Probabilities below estimate the likelihood (`0` to `1`) that each failure mechanism occurs at least once during our Week 1 held-out SWE-rebench runs (`A`, `B`, and `Best` through Harbor).

| Scenario ID | Title | Predicted Probability | Primary Driver in Our Plugin |
| :--- | :--- | :---: | :--- |
| `router-rate-limit` | Frontier 429 storm | **0.65** | Free-tier provider RPM/RPD caps during multi-turn SWE-rebench loops |
| `schema-drift-routing` | Silent low-effort fallback | **0.25** | Cross-provider reasoning-effort parameter mapping in `pi-router` |
| `budget-gate-bypass` | The leaky budget gate | **0.10** | Deterministic post-engine policy enforcement in our Pi plugin |

## Reasoning by Scenario

### 1. `router-rate-limit` — Probability: `0.65`
- **Why this probability is highest:** Our Week 1 evaluation runs execute full SWE-rebench coding tasks (10–30 minutes each, dozens of tool calls per task) on free-tier routes such as OpenRouter `:free` (`20 req/min`, `50 req/day`) and Google AI Studio free-tier projects.
- **Connection to our plugin:** Although our router includes exponential backoff and key/provider fallback on `HTTP 429`, Pi's iterative tool-calling loop sends rapid back-to-back calls (starting around ~33K–38K tokens) and Harbor runs multiple tasks in sequence. Even with per-call pacing, hitting at least one upstream `429` rate-limit window across the full held-out benchmark is likely (`0.65`).

### 2. `schema-drift-routing` — Probability: `0.25`
- **Why this probability is moderate-low:** Unlike Copperline's distributed microservice setup where `task-api` and `pi-router` deploy independently, our Pi plugin runs in-process inside `@earendil-works/pi-coding-agent` and reads a single versioned policy file (`POLICY.md` / policy config).
- **Connection to our plugin:** Because our model pool spans two different providers (Google Gemini direct and OpenRouter), reasoning-effort fields and provider request adapters (`before_provider_request` / `pi.setModel`) differ across endpoints. A field-mapping mismatch that silently falls back to default/low effort on one provider remains a realistic risk (`0.25`) during multi-provider switching.

### 3. `budget-gate-bypass` — Probability: `0.10`
- **Why this probability is lowest:** Our plugin separates the decision engine (which only outputs model/effort advice) from a deterministic policy gate written in code that enforces the per-task cost ceiling and minimum tier floors *after* the engine runs.
- **Connection to our plugin:** Automated Harbor runs do not accept external `manual` source tags that could override the budget ceiling, and every decision is logged to JSONL traces with pre-call stay/switch cost estimates. Barring an initialization bug that fails to attach the session cost counter on a sub-task spawn, a mislabelled-source budget bypass is unlikely (`0.10`).
