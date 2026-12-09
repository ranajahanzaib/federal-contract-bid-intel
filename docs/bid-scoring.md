# Bid scoring

`POST /v1/assessments/score` applies deterministic product heuristics. Eight analyst-scored dimensions use the plan weights: capability and scope (20), eligibility and contracting access (20), past performance (15), agency familiarity (10), competition and incumbency (10), pricing feasibility (10), delivery capacity (10), and proposal readiness (5). A dimension is an integer from 0 to 100; factor points are `weight × value / 100`, and the total score is the weighted sum rounded down once to an integer.

The seven mandatory gates are set-aside eligibility, contract vehicle, submission deadline, certifications, security clearance, geographic restrictions, and mandatory capabilities. Each gate is `PASS`, `FAIL`, `UNKNOWN`, or `NOT_APPLICABLE`. A failed gate prevents BID. Unknown gates return `REVIEW_REQUIRED`. A TEAM decision requires a named capability or access gap and an explicit `team_path_compliant: true`; this field does not establish legal eligibility and must be reviewed against the solicitation.

The decision thresholds are BID at 75 or above, TEAM review at 50–74 only with a compliant, addressable gap, and NO-BID below 50. A score range shows the current earned score and maximum reachable score when dimensions are unknown. If missing dimensions could change the outcome, the engine returns `REVIEW_REQUIRED`. Completeness counts known dimensions and non-unknown gates. Confidence is a completeness indicator, not statistical confidence or win probability.

The endpoint is stateless: it does not persist assessment versions or evidence. Analysts must supply the score inputs and retain their source references separately. Results are configurable heuristics, not validated win probabilities.
