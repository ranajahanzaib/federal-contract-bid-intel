"use client";

import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  ASSESSMENTS_KEY,
  CompanyProfile,
  OPPORTUNITIES_KEY,
  Opportunity,
  PROFILE_KEY,
  saveStoredValue,
  useStoredValue,
} from "../../lib/workspace";
import snapshot from "../data_snapshot.json";

const dimensions = [
  ["capability_alignment", "Capability and scope alignment", 20],
  ["eligibility_access", "Eligibility and contracting access", 20],
  ["past_performance", "Relevant past performance", 15],
  ["agency_familiarity", "Agency familiarity", 10],
  ["competition_incumbency", "Competition and incumbency", 10],
  ["pricing_feasibility", "Pricing feasibility", 10],
  ["delivery_capacity", "Resource and delivery capacity", 10],
  ["proposal_readiness", "Proposal preparation readiness", 5],
] as const;
const gateNames = [
  ["set_aside_eligibility", "Set-aside eligibility"],
  ["contract_vehicle", "Required contract vehicle"],
  ["submission_deadline", "Submission deadline"],
  ["certifications", "Required certifications"],
  ["security_clearance", "Security clearance"],
  ["geographic_restrictions", "Geographic restrictions"],
  ["mandatory_capabilities", "Mandatory capabilities"],
] as const;
const emptyOpportunities: Opportunity[] = [];
const emptyAssessments: SavedAssessment[] = [];

type SavedAssessment = {
  id: string;
  version: number;
  opportunityId: string;
  opportunity: Opportunity;
  companyProfile: CompanyProfile | null;
  input: Record<string, unknown>;
  evidenceNotes: string;
  result: ScoreResult;
  sourceManifest: string;
  calculatedAt: string;
  scoreModelVersion: string;
};
type ScoreResult = {
  decision: string;
  score: number;
  score_range: [number, number];
  confidence: string;
  completeness: number;
  gates: { name: string; status: string }[];
  factors: {
    name: string;
    weight: number;
    value: number | null;
    points: number;
    evidence: string;
  }[];
  next_steps: string[];
  disclaimer: string;
};

export default function WorkbenchPage() {
  const opportunities = useStoredValue(OPPORTUNITIES_KEY, emptyOpportunities);
  const profile = useStoredValue<CompanyProfile | null>(PROFILE_KEY, null);
  const assessments = useStoredValue(ASSESSMENTS_KEY, emptyAssessments);
  const [selectedId, setSelectedId] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const selected =
    opportunities.find((item) => item.id === selectedId) || opportunities[0];
  const latest =
    selected &&
    assessments
      .filter((item) => item.opportunityId === selected.id)
      .sort((a, b) => b.version - a.version)[0];

  async function assess(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setError("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const input: Record<string, unknown> = {};
    for (const [key] of dimensions) {
      const value = String(form.get(key) || "").trim();
      input[key] = value === "" ? null : Number(value);
    }
    const gates: Record<string, string> = {};
    for (const [key] of gateNames)
      gates[key] = String(form.get(key) || "UNKNOWN");
    input.gates = gates;
    input.teamable_gap = String(form.get("teamable_gap") || "").trim();
    const teamCompliant = String(form.get("team_path_compliant") || "");
    input.team_path_compliant =
      teamCompliant === "" ? null : teamCompliant === "true";

    try {
      const response = await fetch("/api/score", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(input),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(body.error || "Assessment could not be scored.");
      const history = assessments.filter(
        (item) => item.opportunityId === selected.id,
      );
      const saved: SavedAssessment = {
        id: crypto.randomUUID(),
        version: history.length + 1,
        opportunityId: selected.id,
        opportunity: selected,
        companyProfile: profile,
        input,
        evidenceNotes: String(form.get("evidence_notes") || "").trim(),
        result: body as ScoreResult,
        sourceManifest: snapshot.sourceManifest,
        calculatedAt: new Date().toISOString(),
        scoreModelVersion: body.model_version || "product-heuristic-v1",
      };
      saveStoredValue(ASSESSMENTS_KEY, [saved, ...assessments]);
    } catch (cause) {
      setError(
        cause instanceof Error
          ? cause.message
          : "Assessment could not be scored.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="content workflow-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={15} /> Back to market overview
      </Link>
      <div className="page-heading workflow-heading">
        <div>
          <div className="eyebrow">EVIDENCE-LED · DETERMINISTIC SCORECARD</div>
          <h1>Bid workbench</h1>
          <p>
            Score a manually sourced notice against analyst-entered evidence and
            mandatory gates.
          </p>
        </div>
        <Link className="button secondary" href="/opportunities">
          Manage opportunities <ArrowRight size={14} />
        </Link>
      </div>
      {!profile && (
        <div className="fixture-banner">
          <span>PROFILE MISSING</span> Capability and eligibility evidence may
          be incomplete.{" "}
          <Link href="/company-profile">Configure a self-reported profile</Link>
          .
        </div>
      )}
      {opportunities.length === 0 ? (
        <section className="panel workflow-empty large-empty">
          <ClipboardCheck size={24} />
          <h2>No opportunity to assess</h2>
          <p>
            Add a notice with an official source link. This workbench never
            invents live solicitations.
          </p>
          <Link className="button primary" href="/opportunities">
            Add a manual opportunity
          </Link>
        </section>
      ) : (
        <div className="workbench-layout">
          <section className="panel opportunity-brief">
            <div className="section-label">OPPORTUNITY</div>
            <label>
              Select notice
              <select
                value={selected?.id || ""}
                onChange={(event) => setSelectedId(event.target.value)}
              >
                {opportunities.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.solicitationNumber} · {item.title}
                  </option>
                ))}
              </select>
            </label>
            {selected && (
              <div className="brief-details">
                <span className="status-pill">{selected.noticeType}</span>
                <h2>{selected.title}</h2>
                <p>{selected.agency}</p>
                <dl>
                  <div>
                    <dt>Solicitation</dt>
                    <dd>{selected.solicitationNumber}</dd>
                  </div>
                  <div>
                    <dt>NAICS</dt>
                    <dd>{selected.naics || "Unknown"}</dd>
                  </div>
                  <div>
                    <dt>Set-aside</dt>
                    <dd>{selected.setAside || "Unknown"}</dd>
                  </div>
                  <div>
                    <dt>Deadline</dt>
                    <dd>{selected.responseDeadline || "Unknown"}</dd>
                  </div>
                </dl>
                <a
                  href={selected.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Open source notice <ExternalLink size={13} />
                </a>
                {selected.description && (
                  <details>
                    <summary>Local research notes</summary>
                    <p>{selected.description}</p>
                  </details>
                )}
              </div>
            )}
            <div className="modal-note">
              Notice fields are manually entered and have not been checked
              against SAM.gov.
            </div>
            {profile && (
              <div className="profile-presence">
                <b>{profile.legalName}</b>
                <span>
                  Self-reported profile · {profile.naics.length} NAICS codes ·
                  not verified
                </span>
                <Link href="/company-profile">Edit profile</Link>
              </div>
            )}
          </section>

          <form className="panel score-form" onSubmit={assess}>
            <div className="panel-heading">
              <div>
                <div className="section-label">VERSIONED SCORECARD</div>
                <h2>Evidence and fit</h2>
              </div>
              <span className="status-pill">8 dimensions · 100 points</span>
            </div>
            <p>
              Enter a 0–100 analyst rating only when you have supporting
              evidence. Leave unknown dimensions blank.
            </p>
            <div className="dimension-list">
              {dimensions.map(([key, label, weight]) => (
                <label className="dimension-row" key={key}>
                  <span>
                    <b>{label}</b>
                    <small>Weight {weight}</small>
                  </span>
                  <input
                    type="number"
                    name={key}
                    min={0}
                    max={100}
                    step={1}
                    aria-label={`${label} score`}
                    placeholder="Unknown"
                  />
                </label>
              ))}
            </div>
            <h3>Mandatory requirements</h3>
            <div className="gate-list">
              {gateNames.map(([key, label]) => (
                <label key={key}>
                  {label}
                  <select name={key} defaultValue="UNKNOWN">
                    <option value="UNKNOWN">Unknown</option>
                    <option value="PASS">Pass</option>
                    <option value="FAIL">Fail</option>
                    <option value="NOT_APPLICABLE">Not applicable</option>
                  </select>
                </label>
              ))}
            </div>
            <h3>Potential team path</h3>
            <label>
              Addressable capability or access gap
              <textarea
                name="teamable_gap"
                rows={2}
                placeholder="Required to consider TEAM; describe the specific gap"
              />
            </label>
            <label>
              Have you verified this path is compliant with notice restrictions?
              <select name="team_path_compliant" defaultValue="">
                <option value="">Unknown</option>
                <option value="true">Yes, reviewed</option>
                <option value="false">No</option>
              </select>
            </label>
            <label>
              Evidence and unresolved questions
              <textarea
                name="evidence_notes"
                rows={4}
                required
                maxLength={5000}
                placeholder="Summarize source evidence, assumptions, and what could change the decision."
              />
            </label>
            {error && (
              <div className="form-error" role="alert">
                {error}
              </div>
            )}
            <button className="button primary" type="submit" disabled={busy}>
              {busy ? "Scoring…" : "Calculate and save assessment"}
            </button>
            <div className="modal-note">
              Scores are decision-support heuristics, not win probabilities.
              Saved versions and profile data live in this browser only.
            </div>
          </form>
        </div>
      )}

      {latest && (
        <section className="panel assessment-result">
          <div className="panel-heading">
            <div>
              <div className="section-label">
                LATEST SAVED · VERSION {latest.version}
              </div>
              <h2>Assessment result</h2>
            </div>
            <span
              className={`decision-pill decision-${latest.result.decision.toLowerCase()}`}
            >
              {latest.result.decision.replaceAll("_", " ")}
            </span>
          </div>
          <div className="result-summary">
            <strong>{latest.result.score}</strong>
            <span>
              / 100 · possible range {latest.result.score_range[0]}–
              {latest.result.score_range[1]}
            </span>
            <span>
              {latest.result.completeness}% complete ·{" "}
              {latest.result.confidence} evidence completeness
            </span>
            <time>{new Date(latest.calculatedAt).toLocaleString()}</time>
          </div>
          <div className="result-grid">
            <div>
              <h3>Weighted factors</h3>
              {latest.result.factors.map((factor) => (
                <div className="factor-row" key={factor.name}>
                  <span>
                    {factor.name}
                    <small>
                      {factor.value === null
                        ? "Unknown"
                        : `${factor.value}/100`}{" "}
                      · weight {factor.weight}
                    </small>
                  </span>
                  <b>{factor.points.toFixed(1)}</b>
                </div>
              ))}
            </div>
            <div>
              <h3>Mandatory gates</h3>
              {latest.result.gates.map((gate) => (
                <div className="factor-row" key={gate.name}>
                  <span>
                    {gate.name.replaceAll("_", " ")}
                    <small>Requirement status</small>
                  </span>
                  <b>{gate.status}</b>
                </div>
              ))}
              {latest.result.next_steps.map((step) => (
                <p className="next-step" key={step}>
                  {step}
                </p>
              ))}
            </div>
          </div>
          <p className="disclaimer">{latest.result.disclaimer}</p>
          <p className="evidence-copy">
            <b>Assessment notes:</b> {latest.evidenceNotes}
          </p>
        </section>
      )}
    </main>
  );
}
