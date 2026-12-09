# Data quality and limitations

The included snapshot covers HHS agency code 075, NAICS prefix 54, and FY2024–2026. The materialization scanned 167,363 source rows, retained 77,979 matching transactions, collapsed no duplicate transaction keys, and reconstructed 36,994 award groups. All award histories are marked incomplete. Source action coverage ends September 30, 2026.

The source obligation field is a floating-point value. Ingestion rounds it deterministically to integer cents; that preserves cent-level calculations but cannot recover precision absent from the source. Negative obligations are retained. Cumulative reported values and ceilings are not summed across transactions.

The dashboard's 90-day candidates use reported current performance end dates in the source snapshot. Those dates are unrefreshed and stale relative to the snapshot date. They are not confirmed solicitations. Earlier award actions, corrected records, later extensions, and amendments may be absent.

Recipient UEIs are preserved where supplied. Similar company names are not merged. The current local view does not verify current business size, set-aside eligibility, clearance, or contract vehicle access. Historical obligations are not bid prices, and public award records do not reveal unsuccessful offers or an incumbent's submission decision.

The `capturelens.analytics.expiration_candidates` helper takes an explicit analysis date, horizon, and coverage end. It returns freshness and interpretation labels with each candidate. No nationwide coverage, DoD reporting-lag analysis, source reconciliation, or live award refresh is available in this release.
