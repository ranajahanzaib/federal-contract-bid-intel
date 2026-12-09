package scoring

import (
	"fmt"
	"strings"
)

// Dimension scores are analyst supplied, evidence-backed values from 0 to 100.
// A nil dimension remains unknown and contributes nothing to the earned score.
type Input struct {
	CapabilityAlignment   *int              `json:"capability_alignment"`
	EligibilityAccess     *int              `json:"eligibility_access"`
	PastPerformance       *int              `json:"past_performance"`
	AgencyFamiliarity     *int              `json:"agency_familiarity"`
	CompetitionIncumbency *int              `json:"competition_incumbency"`
	PricingFeasibility    *int              `json:"pricing_feasibility"`
	DeliveryCapacity      *int              `json:"delivery_capacity"`
	ProposalReadiness     *int              `json:"proposal_readiness"`
	Gates                 map[string]string `json:"gates"`
	TeamableGap           string            `json:"teamable_gap,omitempty"`
	TeamPathCompliant     *bool             `json:"team_path_compliant,omitempty"`
}

type Factor struct {
	Name     string  `json:"name"`
	Weight   int     `json:"weight"`
	Value    *int    `json:"value"`
	Points   float64 `json:"points"`
	Evidence string  `json:"evidence"`
}

type Gate struct {
	Name   string `json:"name"`
	Status string `json:"status"`
}

type Result struct {
	ModelVersion string   `json:"model_version"`
	Decision     string   `json:"decision"`
	Score        int      `json:"score"`
	ScoreRange   [2]int   `json:"score_range"`
	Confidence   string   `json:"confidence"`
	Completeness int      `json:"completeness"`
	Gates        []Gate   `json:"gates"`
	Factors      []Factor `json:"factors"`
	NextSteps    []string `json:"next_steps"`
	Disclaimer   string   `json:"disclaimer"`
}

type dimension struct {
	name   string
	weight int
	value  *int
}

var requiredGates = []string{
	"set_aside_eligibility", "contract_vehicle", "submission_deadline",
	"certifications", "security_clearance", "geographic_restrictions", "mandatory_capabilities",
}

// Score applies version-1 product heuristics. Scores are not win probabilities.
func Score(in Input) (Result, error) {
	if in.Gates == nil {
		in.Gates = map[string]string{}
	}
	for name := range in.Gates {
		known := false
		for _, required := range requiredGates {
			if name == required {
				known = true
				break
			}
		}
		if !known {
			return Result{}, fmt.Errorf("unknown gate %s", name)
		}
	}
	dimensions := []dimension{
		{"Capability and scope alignment", 20, in.CapabilityAlignment},
		{"Eligibility and contracting access", 20, in.EligibilityAccess},
		{"Relevant past performance", 15, in.PastPerformance},
		{"Agency familiarity", 10, in.AgencyFamiliarity},
		{"Competition and incumbency", 10, in.CompetitionIncumbency},
		{"Pricing feasibility", 10, in.PricingFeasibility},
		{"Resource and delivery capacity", 10, in.DeliveryCapacity},
		{"Proposal preparation readiness", 5, in.ProposalReadiness},
	}
	var score, known, weightedPoints int
	factors := make([]Factor, 0, len(dimensions))
	maxScore := 0
	for _, d := range dimensions {
		if d.value != nil && (*d.value < 0 || *d.value > 100) {
			return Result{}, fmt.Errorf("%s must be between 0 and 100", d.name)
		}
		points := 0.0
		if d.value != nil {
			known++
			weightedPoints += d.weight * *d.value
			points = float64(d.weight**d.value) / 100
			maxScore += d.weight
		}
		factors = append(factors, Factor{d.name, d.weight, d.value, points, evidenceStatus(d.value)})
	}
	score = weightedPoints / 100
	for _, name := range requiredGates {
		status := strings.ToUpper(strings.TrimSpace(in.Gates[name]))
		if status == "" {
			status = "UNKNOWN"
		}
		if status != "PASS" && status != "FAIL" && status != "UNKNOWN" && status != "NOT_APPLICABLE" {
			return Result{}, fmt.Errorf("gate %s must be PASS, FAIL, UNKNOWN, or NOT_APPLICABLE", name)
		}
		if status != "UNKNOWN" {
			known++
		}
		in.Gates[name] = status
	}
	gates := make([]Gate, 0, len(requiredGates))
	failed, unknown := false, false
	for _, name := range requiredGates {
		status := in.Gates[name]
		gates = append(gates, Gate{name, status})
		failed = failed || status == "FAIL"
		unknown = unknown || status == "UNKNOWN"
	}
	completeness := known * 100 / (len(dimensions) + len(requiredGates))
	decision := "NO-BID"
	next := []string{}
	teamGap := strings.TrimSpace(in.TeamableGap)
	teamCompliant := in.TeamPathCompliant != nil && *in.TeamPathCompliant
	upperBound := score + (100 - maxScore)
	switch {
	case in.Gates["submission_deadline"] == "FAIL":
		decision = "NO-BID"
		next = append(next, "The response deadline is recorded as passed; teaming cannot restore a missed submission window.")
	case failed:
		if teamGap != "" && teamCompliant {
			decision = "TEAM"
			next = append(next, "Verify the proposed team structure against the solicitation and applicable restrictions.")
		} else {
			next = append(next, "Resolve failed mandatory gates; do not treat teaming as a way around eligibility restrictions.")
		}
	case unknown:
		decision = "REVIEW_REQUIRED"
		next = append(next, "Verify every unknown mandatory requirement before making a bid decision.")
	case completeness < 100 && score >= 50:
		decision = "REVIEW_REQUIRED"
		next = append(next, "Complete the scorecard evidence before finalizing a positive assessment.")
	case score >= 75:
		decision = "BID"
	case upperBound >= 75:
		decision = "REVIEW_REQUIRED"
		next = append(next, "Resolve unknown score dimensions because they could change the decision threshold.")
	case score >= 50 && teamGap != "" && teamCompliant:
		decision = "TEAM"
	case score >= 50:
		decision = "REVIEW_REQUIRED"
		next = append(next, "Identify and evidence a specific capability or access gap before considering a team path.")
	default:
		decision = "NO-BID"
	}
	if completeness < 100 {
		next = append(next, "Collect evidence for unscored dimensions; unknown factors are not negative findings.")
	}
	confidence := "low"
	if completeness >= 80 {
		confidence = "high"
	} else if completeness >= 50 {
		confidence = "medium"
	}
	return Result{
		ModelVersion: "product-heuristic-v1",
		Decision:     decision,
		Score:        score,
		ScoreRange:   [2]int{score, upperBound},
		Confidence:   confidence,
		Completeness: completeness,
		Gates:        gates,
		Factors:      factors,
		NextSteps:    next,
		Disclaimer:   "Configurable product heuristic, not a statistically validated win probability. Validate solicitation terms and source evidence before committing bid resources.",
	}, nil
}

func evidenceStatus(value *int) string {
	if value == nil {
		return "unknown"
	}
	return "analyst_scored"
}
