package scoring

import "testing"

func intp(v int) *int    { return &v }
func boolp(v bool) *bool { return &v }

func passedGates() map[string]string {
	g := map[string]string{}
	for _, name := range requiredGates {
		g[name] = "PASS"
	}
	return g
}

func fullScore(value int) Input {
	return Input{CapabilityAlignment: intp(value), EligibilityAccess: intp(value), PastPerformance: intp(value), AgencyFamiliarity: intp(value), CompetitionIncumbency: intp(value), PricingFeasibility: intp(value), DeliveryCapacity: intp(value), ProposalReadiness: intp(value), Gates: passedGates()}
}

func TestUnknownMandatoryGateRequiresReview(t *testing.T) {
	in := fullScore(100)
	delete(in.Gates, "set_aside_eligibility")
	r, err := Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "REVIEW_REQUIRED" || r.Gates[0].Status != "UNKNOWN" {
		t.Fatalf("unexpected result: %+v", r)
	}
}

func TestScoreThresholdsAndWeights(t *testing.T) {
	r, err := Score(fullScore(75))
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "BID" || r.Score != 75 || r.Completeness != 100 {
		t.Fatalf("unexpected result: %+v", r)
	}
	r, err = Score(fullScore(50))
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "REVIEW_REQUIRED" {
		t.Fatalf("medium score without evidenced team gap should require review: %+v", r)
	}
}

func TestTeamRequiresAddressableGapAndCompliantPath(t *testing.T) {
	in := fullScore(50)
	in.TeamableGap = "No access to required vehicle"
	in.TeamPathCompliant = boolp(true)
	r, err := Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "TEAM" {
		t.Fatalf("expected team: %+v", r)
	}
	in.TeamPathCompliant = boolp(false)
	r, err = Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision == "TEAM" {
		t.Fatalf("noncompliant team path must not pass: %+v", r)
	}
}

func TestMissedSubmissionDeadlineCannotBecomeTeam(t *testing.T) {
	in := fullScore(100)
	in.Gates["submission_deadline"] = "FAIL"
	in.TeamableGap = "Access to required vehicle"
	in.TeamPathCompliant = boolp(true)
	r, err := Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "NO-BID" {
		t.Fatalf("teaming cannot fix a missed deadline: %+v", r)
	}
}

func TestUnknownScoreDimensionsAreRangeNotZeroDecision(t *testing.T) {
	in := fullScore(0)
	in.ProposalReadiness = nil
	r, err := Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.ScoreRange != [2]int{0, 5} || r.Completeness >= 100 {
		t.Fatalf("unknown factor not represented correctly: %+v", r)
	}
}

func TestPositiveDecisionRequiresCompleteScorecard(t *testing.T) {
	in := fullScore(100)
	in.ProposalReadiness = nil
	r, err := Score(in)
	if err != nil {
		t.Fatal(err)
	}
	if r.Decision != "REVIEW_REQUIRED" {
		t.Fatalf("incomplete scorecard produced a definitive positive decision: %+v", r)
	}
}

func TestInvalidScoreAndGateRejected(t *testing.T) {
	in := fullScore(101)
	if _, err := Score(in); err == nil {
		t.Fatal("expected invalid dimension error")
	}
	in = fullScore(50)
	in.Gates["set_aside_eligibility"] = "MAYBE"
	if _, err := Score(in); err == nil {
		t.Fatal("expected invalid gate error")
	}
}
