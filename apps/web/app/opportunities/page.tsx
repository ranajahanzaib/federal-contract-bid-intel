"use client";

import { ArrowLeft, ExternalLink, Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  OPPORTUNITIES_KEY,
  Opportunity,
  saveStoredValue,
  useStoredValue,
} from "../../lib/workspace";

const empty: Opportunity[] = [];

export default function OpportunitiesPage() {
  const opportunities = useStoredValue(OPPORTUNITIES_KEY, empty);
  const [error, setError] = useState("");

  function createOpportunity(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = new FormData(event.currentTarget);
    const sourceUrl = String(form.get("sourceUrl") || "").trim();
    try {
      if (new URL(sourceUrl).protocol !== "https:") throw new Error();
    } catch {
      setError("Enter a valid HTTPS source link for this notice.");
      return;
    }
    const item: Opportunity = {
      id: crypto.randomUUID(),
      title: String(form.get("title") || "").trim(),
      solicitationNumber: String(form.get("solicitationNumber") || "").trim(),
      noticeType: String(form.get("noticeType") || ""),
      agency: String(form.get("agency") || "").trim(),
      naics: String(form.get("naics") || "").trim(),
      setAside: String(form.get("setAside") || "").trim(),
      responseDeadline: String(form.get("responseDeadline") || ""),
      sourceUrl,
      description: String(form.get("description") || "").trim(),
      createdAt: new Date().toISOString(),
    };
    if (
      opportunities.some(
        (x) => x.solicitationNumber === item.solicitationNumber,
      )
    ) {
      setError("That solicitation number is already in this local workspace.");
      return;
    }
    saveStoredValue(OPPORTUNITIES_KEY, [item, ...opportunities]);
    event.currentTarget.reset();
  }

  function removeOpportunity(id: string) {
    saveStoredValue(
      OPPORTUNITIES_KEY,
      opportunities.filter((item) => item.id !== id),
    );
  }

  return (
    <main className="content workflow-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={15} /> Back to market overview
      </Link>
      <div className="page-heading workflow-heading">
        <div>
          <div className="eyebrow">LOCAL WORKSPACE · MANUAL NOTICE INTAKE</div>
          <h1>Opportunity intake</h1>
          <p>
            Add a sourced notice without SAM.gov credentials. This does not
            fetch or verify the notice.
          </p>
        </div>
        <Link className="button primary" href="/workbench">
          <Plus size={15} /> Open bid workbench
        </Link>
      </div>

      <div className="fixture-banner">
        <span>MANUAL RECORD</span> Verify notice terms, amendments, set-aside
        restrictions, and deadlines at the linked official source.
      </div>

      <div className="workflow-grid">
        <form className="panel workflow-form" onSubmit={createOpportunity}>
          <h2>Add an opportunity</h2>
          <p>Fields marked required are needed to save a sourced notice.</p>
          <label>
            Notice title
            <input name="title" required maxLength={240} />
          </label>
          <label>
            Solicitation number
            <input name="solicitationNumber" required maxLength={100} />
          </label>
          <div className="form-two">
            <label>
              Notice type
              <select name="noticeType" defaultValue="Solicitation">
                <option>Solicitation</option>
                <option>Combined synopsis / solicitation</option>
                <option>Presolicitation</option>
                <option>Sources sought</option>
                <option>Award notice</option>
              </select>
            </label>
            <label>
              Response deadline
              <input name="responseDeadline" type="date" />
            </label>
          </div>
          <label>
            Agency or contracting office
            <input name="agency" required maxLength={180} />
          </label>
          <div className="form-two">
            <label>
              NAICS
              <input
                name="naics"
                inputMode="numeric"
                pattern="[0-9]{6}"
                title="Enter a six-digit NAICS code"
              />
            </label>
            <label>
              Set-aside as stated
              <input
                name="setAside"
                maxLength={120}
                placeholder="Unknown if not stated"
              />
            </label>
          </div>
          <label>
            Official source URL
            <input
              name="sourceUrl"
              type="url"
              required
              placeholder="https://sam.gov/..."
            />
          </label>
          <label>
            Research notes
            <textarea name="description" rows={4} maxLength={5000} />
          </label>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <button className="button primary" type="submit">
            <Plus size={15} /> Save sourced notice
          </button>
        </form>

        <section className="panel opportunity-list">
          <div className="panel-heading">
            <div>
              <div className="section-label">LOCAL RECORDS</div>
              <h2>Saved opportunities</h2>
            </div>
            <span className="count">{opportunities.length}</span>
          </div>
          {opportunities.length === 0 ? (
            <div className="workflow-empty">
              No opportunities saved yet. Add a notice with its official source
              link.
            </div>
          ) : (
            opportunities.map((item) => (
              <article className="local-record" key={item.id}>
                <div>
                  <span className="section-label">
                    {item.noticeType} · {item.solicitationNumber}
                  </span>
                  <h3>{item.title}</h3>
                  <p>
                    {item.agency}
                    {item.naics ? ` · NAICS ${item.naics}` : ""}
                  </p>
                  <p>
                    {item.responseDeadline
                      ? `Deadline ${item.responseDeadline}`
                      : "Deadline unknown"}{" "}
                    · {item.setAside || "Set-aside unknown"}
                  </p>
                </div>
                <div className="record-actions">
                  <a
                    href={item.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Open official source"
                  >
                    <ExternalLink size={15} />
                  </a>
                  <button
                    onClick={() => removeOpportunity(item.id)}
                    aria-label="Remove local opportunity"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))
          )}
          <div className="modal-note">
            Saved in this browser only. No account, shared workspace, or
            server-side backup is configured.
          </div>
        </section>
      </div>
    </main>
  );
}
