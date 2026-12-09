# API

`GET /healthz` returns API health. `POST /v1/assessments/score` accepts the eight weighted score dimensions, mandatory gate states, and optional compliant team-gap evidence. It returns a provisional decision, score range, completeness, gates, factor explanations, next steps, and a heuristic disclaimer. The endpoint is stateless and does not persist assessments. Invalid score values and gate states receive 422; malformed JSON receives 400. Requests are limited to 1 MiB. The edge Worker exposes read-only snapshot/award/report routes after D1 and R2 are configured.

Example request:

```json
{
  "capability_alignment": 80,
  "eligibility_access": 70,
  "past_performance": 60,
  "agency_familiarity": 50,
  "competition_incumbency": 50,
  "pricing_feasibility": 65,
  "delivery_capacity": 70,
  "proposal_readiness": 60,
  "gates": {
    "set_aside_eligibility": "PASS",
    "contract_vehicle": "UNKNOWN"
  }
}
```

Omitted gate entries remain `UNKNOWN`. Scores and gates are analyst inputs; the endpoint does not fetch opportunity evidence or determine legal eligibility.
