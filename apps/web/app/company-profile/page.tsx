"use client";

import { ArrowLeft, Save } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import {
  CompanyProfile,
  PROFILE_KEY,
  saveStoredValue,
  useStoredValue,
} from "../../lib/workspace";

export default function CompanyProfilePage() {
  const profile = useStoredValue<CompanyProfile | null>(PROFILE_KEY, null);
  const [notice, setNotice] = useState("");

  function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const profile: CompanyProfile = {
      legalName: String(form.get("legalName") || "").trim(),
      companySize: String(form.get("companySize") || ""),
      uei: String(form.get("uei") || "")
        .trim()
        .toUpperCase(),
      naics: String(form.get("naics") || "")
        .split(/[\s,;]+/)
        .filter(Boolean),
      capabilities: String(form.get("capabilities") || "").trim(),
      pastPerformance: String(form.get("pastPerformance") || "").trim(),
      psc: String(form.get("psc") || "")
        .split(/[\s,;]+/)
        .filter(Boolean),
      certifications: String(form.get("certifications") || "").trim(),
      geographicCoverage: String(form.get("geographicCoverage") || "").trim(),
      contractVehicles: String(form.get("contractVehicles") || "").trim(),
      capacityNotes: String(form.get("capacityNotes") || "").trim(),
      setAsideDeclarations: String(
        form.get("setAsideDeclarations") || "",
      ).trim(),
      reviewedAt: new Date().toISOString(),
    };
    saveStoredValue(PROFILE_KEY, profile);
    setNotice(
      "Self-reported profile saved in this browser. Eligibility is not verified.",
    );
  }

  return (
    <main className="content workflow-page">
      <Link className="back-link" href="/">
        <ArrowLeft size={15} /> Back to market overview
      </Link>
      <div className="page-heading workflow-heading">
        <div>
          <div className="eyebrow">PRIVATE TO THIS BROWSER · SELF-REPORTED</div>
          <h1>Company capability profile</h1>
          <p>
            Describe your company’s capabilities for analyst-assisted
            qualification.
          </p>
        </div>
        <Link className="button secondary" href="/workbench">
          Go to bid workbench
        </Link>
      </div>
      <div className="fixture-banner">
        <span>NOT VERIFIED</span> Company declarations are stored in this
        browser and are not encrypted or access-controlled. This profile does
        not certify size, set-aside status, clearance, or contract vehicle
        access.
      </div>
      <form
        key={profile?.reviewedAt || "empty"}
        className="panel workflow-form profile-form"
        onSubmit={saveProfile}
      >
        <h2>Company details</h2>
        <div className="form-two">
          <label>
            Legal business name
            <input
              name="legalName"
              required
              maxLength={200}
              defaultValue={profile?.legalName || ""}
            />
          </label>
          <label>
            Company size
            <select
              name="companySize"
              defaultValue={profile?.companySize || ""}
            >
              <option value="">Unknown</option>
              <option>Small</option>
              <option>Other than small</option>
              <option>Not sure</option>
            </select>
          </label>
        </div>
        <div className="form-two">
          <label>
            UEI (optional)
            <input
              name="uei"
              maxLength={12}
              minLength={12}
              pattern="[A-Z0-9]{12}"
              title="UEI is 12 letters or numbers"
              defaultValue={profile?.uei || ""}
            />
          </label>
          <label>
            Supported NAICS codes
            <input
              name="naics"
              placeholder="541511, 541512"
              defaultValue={profile?.naics.join(", ") || ""}
            />
          </label>
        </div>
        <label>
          Capabilities
          <textarea
            name="capabilities"
            rows={3}
            maxLength={5000}
            defaultValue={profile?.capabilities || ""}
          />
        </label>
        <label>
          Relevant past performance
          <textarea
            name="pastPerformance"
            rows={3}
            maxLength={5000}
            defaultValue={profile?.pastPerformance || ""}
          />
        </label>
        <div className="form-two">
          <label>
            PSC codes
            <input
              name="psc"
              placeholder="D302, R408"
              defaultValue={profile?.psc.join(", ") || ""}
            />
          </label>
          <label>
            Contract vehicles
            <input
              name="contractVehicles"
              defaultValue={profile?.contractVehicles || ""}
              placeholder="List known vehicles; not independently checked"
            />
          </label>
        </div>
        <div className="form-two">
          <label>
            Certifications and clearances
            <textarea
              name="certifications"
              rows={2}
              defaultValue={profile?.certifications || ""}
            />
          </label>
          <label>
            Geographic coverage
            <textarea
              name="geographicCoverage"
              rows={2}
              defaultValue={profile?.geographicCoverage || ""}
            />
          </label>
        </div>
        <div className="form-two">
          <label>
            Set-aside eligibility declarations
            <textarea
              name="setAsideDeclarations"
              rows={2}
              defaultValue={profile?.setAsideDeclarations || ""}
              placeholder="Self-reported only"
            />
          </label>
          <label>
            Delivery capacity notes
            <textarea
              name="capacityNotes"
              rows={2}
              defaultValue={profile?.capacityNotes || ""}
            />
          </label>
        </div>
        <div className="profile-form-footer">
          <div className="modal-note">
            Stored in browser localStorage. Avoid shared devices for
            confidential business details.
            {profile?.reviewedAt
              ? ` Last saved ${new Date(profile.reviewedAt).toLocaleString()}.`
              : ""}
          </div>
          <button className="button primary" type="submit">
            <Save size={15} /> Save profile
          </button>
        </div>
        {notice && (
          <div className="form-success" role="status">
            {notice}
          </div>
        )}
      </form>
    </main>
  );
}
