# Sim Hours Admission Results

- **World ID:** `software/copperline-routing` (Sim Hours namespace: `software/yordanosgirmay902526-copperline-routing`)
- **World Version:** `1.0.0`
- **Domain:** `software`
- **Components:** 15 (minimum required: 6)
- **Observability:** `audit-log`, `cost-dashboard`, `routing-events`
- **Submission Status:** Submitted on Sim Hours (`Attempt 1`, 2026-12-09)

## Admitted Scenarios (3 of 3)

| Scenario ID | Title | Version | Target Component | Failure Mechanism | Admission Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `budget-gate-bypass` | The leaky budget gate | `1.0.0` | `budget-gate` | `gate-bypassed-by-mislabelled-source` | **admitted** |
| `router-rate-limit` | Frontier 429 storm | `1.0.0` | `pi-router` | `rate-limit-per-process` | **admitted** |
| `schema-drift-routing` | Silent low-effort fallback | `1.0.0` | `pi-router` | `renamed-field-read-as-default` | **admitted** |

All three scenarios passed world compilation, observability checks, component count checks, sealed-half completeness checks, and oracle simulation verification.
