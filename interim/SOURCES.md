# Failure Mechanism Sources and Observations

Each scenario mechanism in `interim/world/` is grounded in the references from the Week 1 brief (cited by alias below) and direct observations from Week 1 API and harness testing.

## 1. `budget-gate-bypass` — The leaky budget gate
- **Component & Mechanism:** `budget-gate` / `gate-bypassed-by-mislabelled-source` (`pi-router` tags automated tasks as `manual` after release, bypassing the budget hold onto `frontier-llm`).
- **Cited Sources:**
  - **Pi extensions:** Pi's Extension API (`before_provider_request`, `pi.setModel`, `model_select`) allows plugins to inspect and modify outgoing request metadata before provider dispatch, meaning an unguarded router release can overwrite source or tier tags.
  - **LiteLLM Auto Router** and **Routing in the harness 2026:** Gateway and harness routers rely on session/request metadata to enforce budget ceilings and session affinity; when source labels are trusted without policy verification, automated traffic leaks to expensive frontier endpoints.
  - **Prompt caching prices A** and **Prompt caching prices B:** Unheld automated bursts routed to `frontier-llm` incur full uncached input token charges rather than warm cache-read rates, multiplying platform spend.
- **Observed Behaviour:** During Sim Hours world assembly and Pi plugin design testing (`2026-12-09`), we verified that routing advice must be decoupled from policy enforcement so that upstream metadata mutations cannot push requests past a cost ceiling or bypass a hold gate.

## 2. `router-rate-limit` — Frontier 429 storm
- **Component & Mechanism:** `pi-router` / `rate-limit-per-process` (scaling `pi-router` to 4 replicas with independent per-process rate limiters multiplies aggregate traffic past `frontier-llm`'s `12/min` cap, triggering HTTP 429 bursts).
- **Cited Sources:**
  - **Gateway free-tier limits:** OpenRouter API limits enforce strict per-minute and daily request caps on free-tier routes (`20 requests/min` and `50 requests/day`), and extra keys or parallel worker processes sharing an upstream quota still trigger provider-level `HTTP 429` rejections.
  - **Prompt caching prices A** and **Prompt caching prices B:** Provider documentation specifies per-minute request and token rate ceilings alongside prompt cache lifetimes.
- **Observed Behaviour (Directly Observed):** Confirmed in Week 1 provider connectivity tests and tutor benchmark logs (`2026-12-08` to `2026-12-09`): OpenRouter `:free` endpoints rejected unthrottled bursts with `HTTP 429` above `20 req/min` (and `50 req/day`), and Google AI Studio enforced rate limits at the project level rather than per API key—demonstrating that per-process/per-key counters without shared coordination cause immediate `429` storms.

## 3. `schema-drift-routing` — Silent low-effort fallback
- **Component & Mechanism:** `pi-router` / `renamed-field-read-as-default` (`task-api` publishes schema v2 with a renamed complexity/effort field while `pi-router`'s reader remains pinned to v1, silently defaulting complex frontier tasks to `low` reasoning effort).
- **Cited Sources:**
  - **Auto routers:** OpenRouter Auto and Auto Code routers adjust reasoning effort alongside model selection to preserve prompt caches; silent effort degradation lowers solve quality without throwing an HTTP error.
  - **Pi extensions:** Pi's `pi.setModel` and `before_provider_request` hooks attach model and reasoning-effort parameters to outgoing requests, where missing or unrecognized fields silently fall back to provider defaults.
  - **Jev injection report 2026:** Demonstrates how fragile feature/input parsing inside a routing layer silently shifts model or effort selection while requests continue returning `HTTP 200`.
- **Observed Behaviour (Directly Observed):** Observed during local YAML/JSON schema validation in `trp2-week1-routed-harness` (`2026-12-09`), where renamed or nested keys in configuration payloads silently fell back to default values or failed downstream assertions without raising an immediate parse error at ingestion.
