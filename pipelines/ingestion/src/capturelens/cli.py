from __future__ import annotations

import argparse
import hashlib
import json
import os
import uuid
from datetime import UTC, datetime
from pathlib import Path

import duckdb
from huggingface_hub import HfApi, hf_hub_download
from huggingface_hub.errors import HfHubHTTPError

REPO = "abigailhaddad/usaspending-bulk-awards"


def discover(repo: str = REPO) -> list[dict]:
    """Inspect dataset repository metadata; never downloads the full dataset."""
    return [
        {"path": f.path, "size": getattr(f, "size", None), "type": type(f).__name__}
        for f in HfApi().list_repo_tree(repo, repo_type="dataset", recursive=True)
        if getattr(f, "path", "").endswith((".parquet", ".json", ".md"))
    ]


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def portable_path(path: Path) -> str:
    """Keep manifests independent of the machine's absolute checkout path."""
    try:
        return path.resolve().relative_to(Path.cwd().resolve()).as_posix()
    except ValueError:
        return path.name


def inspect(path: Path) -> dict:
    con = duckdb.connect()
    # Describing a single parquet establishes actual source columns before transformation.
    escaped = str(path).replace("'", "''")
    schema = con.execute(f"DESCRIBE SELECT * FROM read_parquet('{escaped}')").fetchall()
    return {
        "path": str(path),
        "schema": [{"name": r[0], "type": r[1]} for r in schema],
        "rows": con.execute(
            f"SELECT count(*) FROM read_parquet('{escaped}')"
        ).fetchone()[0],
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Selective USAspending bulk award discovery and inspection"
    )
    sub = parser.add_subparsers(dest="command", required=True)
    d = sub.add_parser("discover", help="List available source parquet files")
    d.add_argument("--repo", default=REPO)
    i = sub.add_parser(
        "inspect", help="Inspect a local parquet file schema and row count"
    )
    i.add_argument("path", type=Path)
    f = sub.add_parser("fetch", help="Download one selected file from the dataset")
    f.add_argument("path")
    f.add_argument("--repo", default=REPO)
    f.add_argument("--cache", type=Path, default=Path("data/raw/huggingface"))
    n = sub.add_parser(
        "normalize-hhs", help="Normalize HHS NAICS-54 FY2024–26 agency partitions"
    )
    n.add_argument("paths", nargs="+", type=Path)
    n.add_argument("--output", type=Path, default=Path("data/normalized"))
    args = parser.parse_args()
    if args.command == "discover":
        files = discover(args.repo)
        print(
            json.dumps(
                [{"path": x.get("path"), "size": x.get("size")} for x in files],
                indent=2,
            )
        )
    elif args.command == "inspect":
        print(json.dumps(inspect(args.path), indent=2))
    elif args.command == "normalize-hhs":
        print(json.dumps(normalize(args.paths, args.output), indent=2))
    else:
        # Reject the duplicated aggregate representation at the boundary.
        if "/agency=All/" in f"/{args.path.strip('/')}/":
            raise SystemExit(
                "agency=All partitions duplicate agency partitions; choose a specific agency partition"
            )
        cache = args.cache
        cache.mkdir(parents=True, exist_ok=True)
        downloaded = Path(
            hf_hub_download(
                repo_id=args.repo,
                filename=args.path,
                repo_type="dataset",
                local_dir=cache,
                resume_download=True,
            )
        )
        result = inspect(downloaded)
        run_id = str(uuid.uuid4())
        now = datetime.now(UTC).isoformat()
        manifest = {
            "run_id": run_id,
            "source": f"hf://datasets/{args.repo}",
            "dataset_revision": HfApi()
            .repo_info(repo_id=args.repo, repo_type="dataset")
            .sha,
            "file_path": args.path,
            "local_path": portable_path(downloaded),
            "sha256": sha256(downloaded),
            "retrieved_at": now,
            "rows_processed": result["rows"],
            "rows_rejected": None,
            "duplicate_records": None,
            "schema": result["schema"],
            "status": "inspected",
            "note": "Inspection only; transaction normalization and publication must follow validated source mapping.",
        }
        out = Path("data/manifests") / f"{run_id}.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        temporary = out.with_suffix(".json.tmp")
        temporary.write_text(json.dumps(manifest, indent=2) + "\n")
        temporary.replace(out)
        print(json.dumps(manifest, indent=2))


def normalize(paths: list[Path], output: Path) -> dict:
    """Build a deterministic NAICS-54 HHS FY2024–26 transaction slice.

    The source partitions are agency-specific (HHS code 075), never agency=All.
    Amounts arrive as IEEE-754 DOUBLE and are rounded to cents before storage.
    """
    import subprocess
    import time

    started = time.monotonic()
    if not paths:
        raise ValueError("at least one input parquet file is required")
    for path in paths:
        if "agency=All" in path.as_posix():
            raise ValueError("agency=All duplicates agency partitions")
        if not path.is_file():
            raise FileNotFoundError(path)
        if "/agency=075/" not in f"/{path.as_posix().strip('/')}/":
            raise ValueError(f"expected HHS agency=075 partition: {path}")
    con = duckdb.connect()
    sources = (
        "["
        + ", ".join("'" + str(p.resolve()).replace("'", "''") + "'" for p in paths)
        + "]"
    )
    required = {
        "contract_transaction_unique_key",
        "contract_award_unique_key",
        "award_id_piid",
        "federal_action_obligation",
        "action_date",
        "period_of_performance_start_date",
        "period_of_performance_current_end_date",
        "recipient_uei",
        "recipient_name",
        "naics_code",
        "product_or_service_code",
        "usaspending_permalink",
        "fiscal_year",
    }
    schema = {
        row[0]
        for row in con.execute(
            f"DESCRIBE SELECT * FROM read_parquet({sources}, union_by_name=true)"
        ).fetchall()
    }
    missing = required - schema
    if missing:
        raise ValueError(f"source schema missing required columns: {sorted(missing)}")
    stats = con.execute(f"""SELECT count(*) AS rows_in,
        count(*) FILTER (WHERE naics_code LIKE '54%') AS rows_selected,
        count(*) FILTER (WHERE naics_code LIKE '54%' AND (contract_transaction_unique_key IS NULL OR trim(contract_transaction_unique_key)='')) AS rows_rejected,
        count(*) FILTER (WHERE naics_code LIKE '54%' AND contract_transaction_unique_key IS NOT NULL) - count(DISTINCT contract_transaction_unique_key) FILTER (WHERE naics_code LIKE '54%' AND contract_transaction_unique_key IS NOT NULL) AS duplicates,
        min(action_date) FILTER (WHERE naics_code LIKE '54%') AS date_start,
        max(action_date) FILTER (WHERE naics_code LIKE '54%') AS date_end
      FROM read_parquet({sources}, union_by_name=true)""").fetchone()
    tx_sql = f"""SELECT * EXCLUDE (rn) FROM (
      SELECT contract_transaction_unique_key AS source_transaction_id,
        contract_award_unique_key AS source_award_key, award_id_piid,
        modification_number, transaction_number, action_date,
        CAST(fiscal_year AS INTEGER) AS fiscal_year,
        CAST(ROUND(federal_action_obligation * 100) AS BIGINT) AS obligation_cents,
        period_of_performance_start_date AS period_start,
        period_of_performance_current_end_date AS reported_period_end,
        period_of_performance_potential_end_date AS potential_period_end,
        recipient_uei, recipient_name, awarding_agency_code, awarding_agency_name,
        naics_code, naics_description, product_or_service_code,
        product_or_service_code_description, award_type_code, award_type,
        usaspending_permalink AS source_url,
        current_total_value_of_award AS reported_current_award_value,
        potential_total_value_of_award AS reported_potential_award_value,
        row_number() OVER (PARTITION BY contract_transaction_unique_key ORDER BY last_modified_date DESC NULLS LAST, hash(contract_transaction_unique_key, contract_award_unique_key, award_id_piid, modification_number, transaction_number, federal_action_obligation, action_date, recipient_uei, recipient_name, naics_code, usaspending_permalink) DESC) AS rn
      FROM read_parquet({sources}, union_by_name=true)
      WHERE naics_code LIKE '54%' AND contract_transaction_unique_key IS NOT NULL
    ) WHERE rn=1"""
    award_sql = f"""SELECT source_award_key,
      arg_max(award_id_piid, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS award_id_piid,
      arg_max(recipient_uei, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS recipient_uei,
      arg_max(recipient_name, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS recipient_name,
      arg_max(naics_code, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS naics_code,
      arg_max(naics_description, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS naics_description,
      arg_max(product_or_service_code, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS product_or_service_code,
      min(period_start) AS period_start,
      arg_max(reported_period_end, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS latest_reported_period_end,
      sum(obligation_cents) AS net_obligations_cents,
      count(*) AS action_count,
      max(action_date) AS last_action_date,
      false AS history_complete,
      arg_max(reported_current_award_value, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS latest_reported_current_value,
      arg_max(reported_potential_award_value, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS latest_reported_potential_value,
      arg_max(source_url, (CAST(action_date AS VARCHAR) || '|' || source_transaction_id)) AS source_url
      FROM ({tx_sql}) tx WHERE source_award_key IS NOT NULL GROUP BY source_award_key"""
    output.mkdir(parents=True, exist_ok=True)
    run_id = str(uuid.uuid4())
    tx_tmp = output / f".{run_id}.transactions.parquet"
    award_tmp = output / f".{run_id}.awards.parquet"
    con.execute(f"COPY ({tx_sql}) TO '{tx_tmp}' (FORMAT PARQUET, COMPRESSION ZSTD)")
    con.execute(
        f"COPY ({award_sql}) TO '{award_tmp}' (FORMAT PARQUET, COMPRESSION ZSTD)"
    )
    tx_path = output / "hhs-naics54-fy2024-2026-transactions.parquet"
    award_path = output / "hhs-naics54-fy2024-2026-awards.parquet"
    os.replace(tx_tmp, tx_path)
    os.replace(award_tmp, award_path)
    transaction_count = con.execute(
        f"SELECT count(*) FROM read_parquet('{tx_path}')"
    ).fetchone()[0]
    award_count = con.execute(
        f"SELECT count(*) FROM read_parquet('{award_path}')"
    ).fetchone()[0]
    files = []
    for path in paths:
        files.append(
            {
                "path": portable_path(path),
                "bytes": path.stat().st_size,
                "sha256": sha256(path),
            }
        )
    try:
        revision = HfApi().repo_info(repo_id=REPO, repo_type="dataset").sha
    except (HfHubHTTPError, OSError):
        revision = None
    application_commit = (
        subprocess.run(
            ["git", "rev-parse", "HEAD"], capture_output=True, text=True, check=False
        ).stdout.strip()
        or None
    )
    worktree_status = subprocess.run(
        ["git", "status", "--porcelain"], capture_output=True, text=True, check=False
    ).stdout
    manifest = {
        "run_id": run_id,
        "source": "hf://datasets/abigailhaddad/usaspending-bulk-awards",
        "source_revision": revision,
        "source_publication_timestamp": None,
        "agency_filter": {
            "code": "075",
            "name": "Department of Health and Human Services",
        },
        "naics_prefix": "54",
        "fiscal_years": [2024, 2025, 2026],
        "dataset_layout": "contracts/fiscal_year=YYYY/agency=CODE/part.parquet (agency-specific only)",
        "source_schema_columns": sorted(schema),
        "schema_change_detection": "not implemented; required selected columns are validated",
        "files": files,
        "retrieved_at": datetime.now(UTC).isoformat(),
        "coverage_dates": {"start": str(stats[4]), "end": str(stats[5])},
        "source_rows_processed": stats[0],
        "rows_matching_naics": stats[1],
        "rows_rejected_missing_transaction_key": stats[2],
        "duplicate_transaction_keys_collapsed": stats[3],
        "normalized_transaction_rows": transaction_count,
        "reconstructed_awards": award_count,
        "history_complete_awards": 0,
        "application_commit": os.getenv("GITHUB_SHA") or application_commit,
        "application_worktree_dirty": bool(worktree_status),
        "processing_seconds": round(time.monotonic() - started, 3),
        "outputs": [str(tx_path), str(award_path)],
        "money_precision": "Source obligation fields are DOUBLE; values are deterministically rounded to cents and stored as signed integer cents.",
        "status": "materialized_local",
        "limitations": [
            "FY2024–2026 slice may omit earlier actions; all history_complete flags are false.",
            "Reported end dates may be stale and are not solicitations.",
            "Ceilings and award values are retained as latest reported attributes, never summed.",
        ],
    }
    mpath = Path("data/manifests") / f"{run_id}.json"
    mpath.parent.mkdir(parents=True, exist_ok=True)
    tmp = mpath.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(manifest, indent=2) + "\n")
    os.replace(tmp, mpath)
    return manifest


if __name__ == "__main__":
    main()
