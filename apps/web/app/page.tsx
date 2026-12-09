"use client";
import {
  Activity,
  ArrowUpRight,
  Bell,
  BriefcaseBusiness,
  Building2,
  CalendarClock,
  ChevronDown,
  CircleHelp,
  Compass,
  Download,
  Filter,
  Gauge,
  LayoutDashboard,
  Search,
  Settings2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Target,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import snapshot from "./data_snapshot.json";

const nav = [
  { label: "Workspace", items: [{ name: "Overview", icon: LayoutDashboard }] },
  {
    label: "Intelligence",
    items: [{ name: "Expiration radar", icon: CalendarClock }],
  },
];
const rows = snapshot.records.map((r) => ({
  agency: r.agency,
  bureau: r.agency,
  title: r.title,
  naics: r.naics,
  incumbent: r.incumbent ?? "Recipient unknown",
  value: new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(r.obligationsCents / 100),
  end: new Date(`${r.periodEnd}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    timeZone: "UTC",
  }),
  days: Math.max(
    0,
    Math.round(
      (new Date(`${r.periodEnd}T00:00:00Z`).getTime() -
        new Date(`${snapshot.asOf}T00:00:00Z`).getTime()) /
        86400000,
    ),
  ),
  signal: "Source",
  initials: "H",
  sourceUrl: r.sourceUrl,
  lastAction: r.lastAction,
  actionCount: r.actionCount,
  freshness: r.freshness,
  obligationsCents: r.obligationsCents,
  recipientUei: r.recipientUei,
  sourceAwardKey: r.sourceAwardKey,
  award: r.award,
}));
const obligations = snapshot.obligationsByFiscalYear;
const totalObligations = obligations.reduce(
  (sum, item) => sum + item.obligationsCents,
  0,
);
const maxObligations = Math.max(...obligations.map((x) => x.obligationsCents));
const bars = obligations.map((item) => ({
  year: item.fiscalYear,
  height: Math.max(
    8,
    Math.round((item.obligationsCents / maxObligations) * 83),
  ),
}));
const moneyBillions = (cents: number) =>
  `$${(cents / 100 / 1_000_000_000).toFixed(2)}B`;
const csvCell = (value: string | number) => {
  const text = String(value);
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
};
export default function Home() {
  const [active, setActive] = useState("Overview");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [horizonDays, setHorizonDays] = useState(90);
  const [showProfile, setShowProfile] = useState(false);
  const [notice, setNotice] = useState("");
  const filtered = rows.filter(
    (r) =>
      r.days <= horizonDays &&
      (
        r.title +
        " " +
        r.agency +
        " " +
        r.incumbent +
        " " +
        r.award +
        " " +
        r.naics
      )
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const pageSize = 10;
  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visible = filtered.slice(page * pageSize, (page + 1) * pageSize);
  const exportCsv = () => {
    const header = [
      "award_id",
      "source_award_key",
      "agency",
      "recipient",
      "recipient_uei",
      "description",
      "naics",
      "net_obligations_usd",
      "reported_end_date",
      "days_to_reported_end",
      "action_count",
      "source_url",
      "history_complete",
      "data_coverage_end",
    ];
    const lines = [
      header,
      ...filtered.map((r) => [
        r.award,
        r.sourceAwardKey,
        r.agency,
        r.incumbent,
        r.recipientUei,
        r.title,
        r.naics,
        r.obligationsCents / 100,
        r.end,
        r.days,
        r.actionCount,
        r.sourceUrl,
        "false",
        snapshot.coverageEnd,
      ]),
    ].map((row) => row.map(csvCell).join(","));
    const blob = new Blob([`\uFEFF${lines.join("\r\n")}`], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "capturelens-reported-end-date-candidates.csv";
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">
            <span />
          </div>
          <div>
            <b>CaptureLens</b>
            <small>INTELLIGENCE WORKSPACE</small>
          </div>
        </div>
        <div className="workspace-switch">
          <div className="ws-icon">L</div>
          <div>
            <b>Local workspace</b>
            <small>Browser-local profile</small>
          </div>
          <ChevronDown size={15} />
        </div>
        <nav>
          {nav.map((group) => (
            <div className="nav-group" key={group.label}>
              <p>{group.label}</p>
              {group.items.map((item) => (
                <button
                  onClick={() => setActive(item.name)}
                  className={
                    "nav-item " + (active === item.name ? "selected" : "")
                  }
                  key={item.name}
                >
                  <item.icon size={17} />
                  <span>{item.name}</span>
                </button>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="data-health">
            <div className="health-dot" />
            <div>
              <b>Historical data</b>
              <small>HHS · FY2024–26 snapshot</small>
            </div>
            <ShieldCheck size={15} />
          </div>
          <button
            className="nav-item"
            onClick={() =>
              setNotice("Settings are available in your workspace profile.")
            }
          >
            <Settings2 size={17} />
            <span>Settings</span>
          </button>
          <button
            className="nav-item"
            onClick={() =>
              setNotice(
                "Source documentation: USAspending bulk awards · HHS agency 075.",
              )
            }
          >
            <CircleHelp size={17} />
            <span>Help center</span>
          </button>
          <div className="user-card">
            <div className="avatar">L</div>
            <div>
              <b>Local workspace</b>
              <small>Profile not configured</small>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
      </aside>
      <section className="main-area">
        <header className="topbar">
          <div className="breadcrumbs">
            Workspace <span>/</span> <b>{active}</b>
          </div>
          <div className="top-actions">
            <div className="data-pill">
              <span /> HHS · NAICS 54 <ChevronDown size={13} />
            </div>
            <button
              className="icon-button"
              aria-label="Notifications"
              onClick={() =>
                setNotice("Alerts are not configured for this local snapshot.")
              }
            >
              <Bell size={18} />
              <i />
            </button>
            <div className="top-avatar">L</div>
          </div>
        </header>
        <div className="content">
          <div className="page-heading">
            <div>
              <div className="eyebrow">
                <span className="live-dot" /> SNAPSHOT AS OF{" "}
                {new Date(`${snapshot.asOf}T00:00:00Z`)
                  .toLocaleDateString("en-US", {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                    timeZone: "UTC",
                  })
                  .toUpperCase()}{" "}
                <span className="eyebrow-sep">·</span>{" "}
                {active === "Expiration radar"
                  ? "REPORTED END DATES"
                  : "HHS MARKET OVERVIEW"}
              </div>
              <h1>
                {active === "Expiration radar"
                  ? "Expiration radar"
                  : "HHS market overview"}
                <span className="wave">✳</span>
              </h1>
              <p>
                {active === "Expiration radar"
                  ? "Review reported HHS contract end dates in the selected window."
                  : "Explore historical HHS contract activity and reported end dates."}
              </p>
            </div>
            <div className="heading-actions">
              <button
                className="button secondary"
                onClick={() => setShowProfile(true)}
              >
                <SlidersHorizontal size={15} /> Market settings
              </button>
              <Link className="button secondary" href="/opportunities">
                Add opportunity
              </Link>
              <Link className="button primary" href="/workbench">
                <Sparkles size={15} /> Bid workbench <span>⌘ K</span>
              </Link>
            </div>
          </div>
          <div className="fixture-banner">
            <span>HISTORICAL SNAPSHOT · STALE</span> Retrieved{" "}
            {new Date(snapshot.retrievedAt).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              timeZone: "UTC",
            })}
            ; source actions end{" "}
            {new Date(`${snapshot.coverageEnd}T00:00:00Z`).toLocaleDateString(
              "en-US",
              {
                month: "short",
                day: "numeric",
                year: "numeric",
                timeZone: "UTC",
              },
            )}
            . Source history may be incomplete; verify reported end dates
            against current records. These dates are not confirmed
            solicitations.
          </div>
          <div className="market-context">
            <div className="context-icon">
              <Compass size={17} />
            </div>
            <div>
              <b>Market scope</b>
              <span>HHS · Professional services · Federal prime contracts</span>
            </div>
            <button onClick={() => setShowProfile(true)}>
              Edit scope <ArrowUpRight size={14} />
            </button>
            <div className="context-note">
              <span className="mini-check">✓</span> USAspending bulk · agency
              075 · source-linked records
            </div>
          </div>
          <div className="kpi-grid">
            <article className="metric-card">
              <div className="metric-head">
                <span>FY24–26 award actions</span>
                <span className="metric-icon lavender">
                  <Target size={16} />
                </span>
              </div>
              <div className="metric-value">
                {snapshot.actions.toLocaleString()}
              </div>
              <div className="metric-foot">
                HHS · NAICS 54 <span>source transaction records</span>
              </div>
              <div className="sparkline">
                {bars.map((bar) => (
                  <i
                    style={{ height: `${bar.height}%` }}
                    key={bar.year}
                    title={`FY${bar.year} HHS NAICS 54 obligations`}
                  />
                ))}
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-head">
                <span>Reported ends ≤ 90 days</span>
                <span className="metric-icon amber">
                  <CalendarClock size={16} />
                </span>
              </div>
              <div className="metric-value">
                {snapshot.reportedEndDatesInNext90Days.toLocaleString()}
              </div>
              <div className="metric-foot">
                Unrefreshed reported dates <span>not solicitations</span>
              </div>
              <div className="progress-track">
                <i
                  style={{
                    width: `${Math.min(100, (snapshot.reportedEndDatesInNext90Days / snapshot.reconstructedAwards) * 100)}%`,
                  }}
                />
              </div>
              <div className="metric-caption">
                Candidates in the filtered HHS award slice
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-head">
                <span>Known recipient UEIs</span>
                <span className="metric-icon blue">
                  <Building2 size={16} />
                </span>
              </div>
              <div className="metric-value">
                {snapshot.recipients.toLocaleString()}
              </div>
              <div className="metric-foot">
                Distinct UEIs in the filtered transaction slice
              </div>
              <div className="metric-caption">
                Recipient name matching is not used to merge identities.
              </div>
            </article>
            <article className="metric-card">
              <div className="metric-head">
                <span>Award histories incomplete</span>
                <span className="metric-icon mint">
                  <Gauge size={16} />
                </span>
              </div>
              <div className="metric-value">
                {snapshot.reconstructedAwards.toLocaleString()}
              </div>
              <div className="metric-foot">
                Awards reconstructed from the FY24–26 slice
              </div>
              <div className="metric-caption">
                Earlier actions may be missing; no history is marked complete.
              </div>
            </article>
          </div>
          <div className="main-grid">
            <section className="panel opportunity-panel">
              <div className="panel-heading">
                <div>
                  <div className="section-label">
                    PRIORITY QUEUE{" "}
                    <span className="count">
                      {snapshot.reportedEndDatesInNext90Days.toLocaleString()}
                    </span>
                  </div>
                  <h2>Reported end dates to verify</h2>
                  <p>
                    Historical dates within the selected {horizonDays}-day
                    window · source history may be incomplete
                  </p>
                </div>
                <button
                  className="text-button"
                  onClick={() => setActive("Expiration radar")}
                >
                  Open radar <ArrowUpRight size={15} />
                </button>
              </div>
              <div className="table-toolbar">
                <div className="table-search">
                  <Search size={15} />
                  <input
                    value={query}
                    onChange={(e) => {
                      setQuery(e.target.value);
                      setPage(0);
                    }}
                    placeholder="Search awards, recipients, NAICS"
                  />
                </div>
                <span className="filter-button">
                  <Filter size={14} /> HHS · NAICS 54 · {horizonDays} days
                </span>
                <button
                  className="filter-button"
                  onClick={exportCsv}
                  disabled={filtered.length === 0}
                >
                  <Download size={14} /> Export CSV
                </button>
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>AWARD / AGENCY</th>
                      <th>RECIPIENT</th>
                      <th>OBSERVED OBLIGATIONS</th>
                      <th>REPORTED END DATE</th>
                      <th>DATA STATUS</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r, i) => (
                      <tr key={r.sourceUrl}>
                        <td>
                          <div className="award-cell">
                            <div className={"agency-mark agency-" + i}>
                              {r.initials}
                            </div>
                            <div>
                              <b>{r.title}</b>
                              <small>
                                {r.award} <span>·</span> NAICS {r.naics}
                              </small>
                            </div>
                          </div>
                        </td>
                        <td>
                          <div className="incumbent">
                            <span className="vendor-avatar">
                              {r.incumbent === "Recipient unknown"
                                ? "?"
                                : r.incumbent.slice(0, 1)}
                            </span>
                            {r.incumbent}
                          </div>
                        </td>
                        <td>
                          <b className="money">{r.value}</b>
                          <small className="subcell">
                            FY24–26 action obligations
                          </small>
                        </td>
                        <td>
                          <b className="date">{r.end}</b>
                          <small className="subcell">
                            {r.days} days · unrefreshed
                          </small>
                        </td>
                        <td>
                          <a
                            className="signal monitor"
                            href={r.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <i />
                            {r.signal}
                          </a>
                        </td>
                        <td>
                          <a
                            className="row-arrow"
                            aria-label={`Open source record ${r.award}`}
                            href={r.sourceUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            ↗
                          </a>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filtered.length === 0 && (
                  <div className="empty-state">
                    No awards match “{query}”. Try another search.
                  </div>
                )}
              </div>
              <div className="table-footer">
                <span>
                  Showing{" "}
                  <b>
                    {filtered.length === 0 ? 0 : page * pageSize + 1}–
                    {Math.min((page + 1) * pageSize, filtered.length)}
                  </b>{" "}
                  of {filtered.length.toLocaleString()} matching reported-date
                  records
                </span>
                <div className="pagination">
                  <button
                    disabled={page === 0}
                    onClick={() => setPage(Math.max(0, page - 1))}
                  >
                    Previous
                  </button>
                  <span>
                    {page + 1} / {pageCount}
                  </span>
                  <button
                    disabled={page + 1 >= pageCount}
                    onClick={() => setPage(Math.min(pageCount - 1, page + 1))}
                  >
                    Next
                  </button>
                </div>
              </div>
            </section>
            <aside className="insight-column">
              <section className="panel trend-panel">
                <div className="panel-heading compact">
                  <div>
                    <div className="section-label">MARKET MOMENTUM</div>
                    <h2>NAICS 54 obligations</h2>
                  </div>
                  <span className="period-select">3 FY · FY24–26</span>
                </div>
                <div className="chart-total">
                  {moneyBillions(totalObligations)}{" "}
                  <span className="trend neutral">FY24–26 net</span>
                </div>
                <div className="chart-subtitle">
                  Observed HHS actions · negative obligations included · not bid
                  prices
                </div>
                <div className="chart">
                  <div className="chart-y">
                    <span>
                      {moneyBillions(
                        Math.max(...obligations.map((x) => x.obligationsCents)),
                      )}
                    </span>
                    <span>⅔ scale</span>
                    <span>⅓ scale</span>
                    <span>$0</span>
                  </div>
                  <div className="chart-plot">
                    <div className="gridline g1" />
                    <div className="gridline g2" />
                    <div className="gridline g3" />
                    <div className="bar-set">
                      {bars.map((bar, i) => (
                        <div className="bar-col" key={bar.year}>
                          <i
                            style={{ height: `${bar.height}%` }}
                            className={i === bars.length - 1 ? "current" : ""}
                          />
                          <small>FY{String(bar.year).slice(-2)}</small>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="chart-legend">
                  <span>
                    <i /> NAICS 54 · action obligations
                  </span>
                  <button
                    onClick={() =>
                      setNotice(
                        "Source: USAspending award transaction records. Values are reported obligations, not bid prices.",
                      )
                    }
                  >
                    View source <ArrowUpRight size={13} />
                  </button>
                </div>
              </section>
              <section className="panel next-panel">
                <div className="panel-heading compact">
                  <div>
                    <div className="section-label">RESEARCH ACTIONS</div>
                    <h2>Recommended checks</h2>
                  </div>
                </div>
                <div className="task-list">
                  <Link href="/company-profile">
                    <span className="task-icon task-amber">
                      <BriefcaseBusiness size={15} />
                    </span>
                    <span>
                      <b>Configure a company profile</b>
                      <small>
                        Required for capability and eligibility assessment
                      </small>
                    </span>
                    <span className="task-chevron">›</span>
                  </Link>
                  <button
                    onClick={() =>
                      setNotice(
                        "The bulk snapshot ends Sep 30, 2026. Refresh an award directly at its USAspending source before relying on a reported end date.",
                      )
                    }
                  >
                    <span className="task-icon task-lilac">
                      <Activity size={15} />
                    </span>
                    <span>
                      <b>Verify a reported end date</b>
                      <small>
                        Check the linked source record for later actions
                      </small>
                    </span>
                    <span className="task-chevron">›</span>
                  </button>
                  <Link href="/opportunities">
                    <span className="task-icon task-blue">
                      <Search size={15} />
                    </span>
                    <span>
                      <b>Add a sourced opportunity</b>
                      <small>
                        Manual intake works without SAM.gov credentials
                      </small>
                    </span>
                    <span className="task-chevron">›</span>
                  </Link>
                </div>
                <Link className="all-tasks" href="/workbench">
                  Open bid workbench <ArrowUpRight size={14} />
                </Link>
              </section>
            </aside>
          </div>
          <div className="bottom-strip">
            <div className="bottom-icon">
              <ShieldCheck size={17} />
            </div>
            <div>
              <b>Source links are available for every listed award.</b>
              <span>
                Review the underlying USAspending record; this FY24–26 slice can
                omit earlier actions.
              </span>
            </div>
            <button
              onClick={() =>
                setNotice(
                  "Coverage is HHS agency 075, NAICS prefix 54, FY2024–2026. The latest source action date is Sep 30, 2026.",
                )
              }
            >
              Data coverage <ArrowUpRight size={14} />
            </button>
            <div className="strip-side">
              <Users size={15} /> Local snapshot
            </div>
          </div>
          <footer>
            <span>
              CAPTURELENS <b>·</b> MARKET INTELLIGENCE
            </span>
            <span>
              PUBLIC RECORDS · DECISION SUPPORT · ALWAYS VERIFY BEFORE PURSUING
            </span>
            <button
              onClick={() =>
                setNotice(
                  "Data methodology: award end dates are historical source values and may be stale or later modified.",
                )
              }
            >
              Methodology & limitations <ArrowUpRight size={12} />
            </button>
          </footer>
        </div>
      </section>
      {notice && (
        <div className="toast" role="status">
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            <X size={15} />
          </button>
        </div>
      )}
      {showProfile && (
        <div className="modal-backdrop" onClick={() => setShowProfile(false)}>
          <section
            className="profile-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-top">
              <div>
                <span className="section-label">WORKSPACE CONFIGURATION</span>
                <h2>Market settings</h2>
              </div>
              <button
                className="icon-button"
                onClick={() => setShowProfile(false)}
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>
            <label>
              Agency
              <input
                value="HHS · Department of Health and Human Services"
                readOnly
              />
            </label>
            <label>
              NAICS scope
              <input
                value="54 · Professional, Scientific, and Technical Services"
                readOnly
              />
            </label>
            <label>
              Reported end-date window
              <select
                value={horizonDays}
                onChange={(e) => setHorizonDays(Number(e.target.value))}
              >
                <option value={30}>30 days</option>
                <option value={60}>60 days</option>
                <option value={90}>90 days</option>
              </select>
            </label>
            <div className="modal-note">
              <ShieldCheck size={16} /> The source snapshot contains HHS NAICS
              54 awards only. The window filters reported dates; it does not
              confirm future solicitations.
            </div>
            <button
              className="button primary modal-save"
              onClick={() => {
                setPage(0);
                setShowProfile(false);
                setNotice("Reported end-date window applied for this session.");
              }}
            >
              Save window
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
