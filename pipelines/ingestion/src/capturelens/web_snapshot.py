"""Export a compact, source-linked view for the static CaptureLens dashboard."""

from __future__ import annotations

import argparse
import json
from datetime import UTC, date, datetime, timedelta
from pathlib import Path

import duckdb


def build_snapshot(transactions: Path, awards: Path, output: Path, as_of: date) -> dict:
    if not transactions.is_file() or not awards.is_file():
        raise FileNotFoundError(
            "normalized HHS NAICS 54 Parquet inputs are required; run normalize-hhs first"
        )
    con = duckdb.connect()
    tx = str(transactions.resolve()).replace("'", "''")
    aw = str(awards.resolve()).replace("'", "''")
    totals = con.execute(
        f"""SELECT count(*), count(distinct recipient_uei), count(distinct naics_code),
        count(*) FILTER (WHERE obligation_cents < 0), min(action_date), max(action_date)
        FROM read_parquet('{tx}')"""
    ).fetchone()
    fiscal = con.execute(
        f"SELECT fiscal_year, sum(obligation_cents) FROM read_parquet('{tx}') GROUP BY fiscal_year ORDER BY fiscal_year"
    ).fetchall()
    end = as_of + timedelta(days=90)
    candidates = con.execute(
        f"""SELECT count(*) FROM read_parquet('{aw}')
        WHERE latest_reported_period_end BETWEEN ? AND ?""",
        [as_of, end],
    ).fetchone()[0]
    reconstructed_awards = con.execute(
        f"SELECT count(*) FROM read_parquet('{aw}')"
    ).fetchone()[0]
    rows = con.execute(
        f"""SELECT award_id_piid,recipient_name,naics_code,naics_description,
        net_obligations_cents,latest_reported_period_end,last_action_date,source_url,action_count,
        source_award_key,recipient_uei
        FROM read_parquet('{aw}') WHERE latest_reported_period_end BETWEEN ? AND ?
        ORDER BY latest_reported_period_end,last_action_date DESC,source_award_key""",
        [as_of, end],
    ).fetchall()
    records = [
        {
            "award": award,
            "title": description or "Federal professional services award",
            "agency": "Department of Health and Human Services",
            "naics": naics,
            "incumbent": recipient,
            "obligationsCents": amount,
            "periodEnd": period_end.isoformat() if period_end else None,
            "lastAction": action_date.isoformat() if action_date else None,
            "sourceUrl": url,
            "actionCount": action_count,
            "sourceAwardKey": source_award_key,
            "recipientUei": recipient_uei,
            "historyComplete": False,
            "freshness": "Unrefreshed",
        }
        for award, recipient, naics, description, amount, period_end, action_date, url, action_count, source_award_key, recipient_uei in rows
    ]
    manifest_path = Path("data/manifests")
    manifest = latest_normalization_manifest(manifest_path)
    result = {
        "source": "Hugging Face USAspending bulk award transactions",
        "dataset": "abigailhaddad/usaspending-bulk-awards",
        "sourceRevision": manifest.get("source_revision"),
        "sourceManifest": manifest.get("run_id"),
        "retrievedAt": manifest.get("retrieved_at"),
        "asOf": as_of.isoformat(),
        "agency": "Department of Health and Human Services",
        "agencyCode": "075",
        "naicsPrefix": "54",
        "fiscalYears": [2024, 2025, 2026],
        "coverageStart": str(totals[4]),
        "coverageEnd": str(totals[5]),
        "historyComplete": False,
        "actions": totals[0],
        "reconstructedAwards": reconstructed_awards,
        "recipients": totals[1],
        "naicsCodes": totals[2],
        "negativeObligationActions": totals[3],
        "reportedEndDatesInNext90Days": candidates,
        "obligationsByFiscalYear": [
            {"fiscalYear": year, "obligationsCents": amount} for year, amount in fiscal
        ],
        "records": records,
        "limitations": [
            f"Source action coverage ends {totals[5]}; refresh tracked awards before relying on reported dates.",
            "Reported contract end dates are not confirmed solicitations.",
            "Award histories can omit actions before FY2024.",
            "Obligations reflect recorded federal actions, not submitted bid prices.",
        ],
    }
    output.parent.mkdir(parents=True, exist_ok=True)
    temporary = output.with_suffix(output.suffix + ".tmp")
    temporary.write_text(json.dumps(result, indent=2) + "\n")
    temporary.replace(output)
    return result


def latest_normalization_manifest(manifest_path: Path) -> dict:
    """Choose a materialization manifest, never a newer inspect-only run."""
    candidates = []
    for path in manifest_path.glob("*.json"):
        manifest = json.loads(path.read_text())
        if manifest.get("status") == "materialized_local" and manifest.get("outputs"):
            candidates.append((path, manifest))
    return (
        max(candidates, key=lambda item: item[0].stat().st_mtime)[1]
        if candidates
        else {}
    )


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Export a source-linked dashboard snapshot"
    )
    parser.add_argument(
        "--transactions",
        type=Path,
        default=Path("data/normalized/hhs-naics54-fy2024-2026-transactions.parquet"),
    )
    parser.add_argument(
        "--awards",
        type=Path,
        default=Path("data/normalized/hhs-naics54-fy2024-2026-awards.parquet"),
    )
    parser.add_argument(
        "--output", type=Path, default=Path("apps/web/app/data_snapshot.json")
    )
    parser.add_argument(
        "--as-of", type=date.fromisoformat, default=datetime.now(UTC).date()
    )
    args = parser.parse_args()
    result = build_snapshot(args.transactions, args.awards, args.output, args.as_of)
    print(
        json.dumps(
            {
                key: result[key]
                for key in (
                    "sourceManifest",
                    "actions",
                    "recipients",
                    "reportedEndDatesInNext90Days",
                    "coverageEnd",
                )
            },
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
