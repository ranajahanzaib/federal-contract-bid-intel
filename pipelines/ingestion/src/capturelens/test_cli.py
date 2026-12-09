from pathlib import Path

import duckdb
import pytest

from capturelens.cli import inspect, normalize


def test_inspect_reads_real_parquet_schema(tmp_path: Path):
    p = tmp_path / "tiny.parquet"
    con = duckdb.connect()
    con.execute(
        f"COPY (SELECT 'award-1' AS award_id, 12.50::DECIMAL(10,2) AS obligation) TO '{p}' (FORMAT PARQUET)"
    )
    info = inspect(p)
    assert info["rows"] == 1
    assert [c["name"] for c in info["schema"]] == ["award_id", "obligation"]


def make_source(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    con = duckdb.connect()
    con.execute(f"""COPY (SELECT * FROM (VALUES
      ('tx-1','award-1','PIID-1', 'mod1','1',100.00::DOUBLE,DATE '2024-01-02',DATE '2023-10-01',DATE '2025-09-30',DATE '2026-09-30','UEI1','Synthetic Test Recipient','075','HHS','541511','IT services','D302','IT support','A','Definitive Contract', 'https://example.gov/award/1',1000.00::DOUBLE,2000.00::DOUBLE,DATE '2024-01-03',2024),
      ('tx-1','award-1','PIID-1', 'mod1','1',100.00::DOUBLE,DATE '2024-01-02',DATE '2023-10-01',DATE '2025-09-30',DATE '2026-09-30','UEI1','Synthetic Test Recipient','075','HHS','541511','IT services','D302','IT support','A','Definitive Contract', 'https://example.gov/award/1',1000.00::DOUBLE,2000.00::DOUBLE,DATE '2024-01-04',2024),
      ('tx-2','award-1','PIID-1', 'mod2','2',-25.25::DOUBLE,DATE '2024-02-01',DATE '2023-10-01',DATE '2025-09-30',DATE '2026-09-30','UEI1','Synthetic Test Recipient','075','HHS','541511','IT services','D302','IT support','A','Definitive Contract', 'https://example.gov/award/1',974.75::DOUBLE,1974.75::DOUBLE,DATE '2024-02-02',2024),
      ('tx-3','award-2','PIID-2', 'mod0','3',55.00::DOUBLE,DATE '2024-03-01',DATE '2024-03-01',DATE '2025-03-01',DATE '2026-03-01','UEI2','Another Recipient','075','HHS','541512','IT services','D302','IT support','A','Definitive Contract', 'https://example.gov/award/2',55.00::DOUBLE,100.00::DOUBLE,DATE '2024-03-01',2024)
    ) AS t(contract_transaction_unique_key,contract_award_unique_key,award_id_piid,modification_number,transaction_number,federal_action_obligation,action_date,period_of_performance_start_date,period_of_performance_current_end_date,period_of_performance_potential_end_date,recipient_uei,recipient_name,awarding_agency_code,awarding_agency_name,naics_code,naics_description,product_or_service_code,product_or_service_code_description,award_type_code,award_type,usaspending_permalink,current_total_value_of_award,potential_total_value_of_award,last_modified_date,fiscal_year)) TO '{path}' (FORMAT PARQUET)""")


def test_normalization_deduplicates_and_preserves_signed_obligations(
    tmp_path: Path, monkeypatch
):
    source = tmp_path / "contracts/fiscal_year=2024/agency=075/part.parquet"
    make_source(source)
    monkeypatch.chdir(tmp_path)
    result = normalize([source], tmp_path / "normalized")
    con = duckdb.connect()
    awards = result["outputs"][1]
    assert result["source_rows_processed"] == 4
    assert result["duplicate_transaction_keys_collapsed"] == 1
    assert result["normalized_transaction_rows"] == 3
    assert (
        con.execute(
            f"SELECT net_obligations_cents FROM read_parquet('{awards}') WHERE source_award_key='award-1'"
        ).fetchone()[0]
        == 7475
    )
    assert (
        con.execute(
            f"SELECT history_complete FROM read_parquet('{awards}') WHERE source_award_key='award-1'"
        ).fetchone()[0]
        is False
    )
    # Cumulative award value is a latest source attribute, never a sum across actions.
    assert (
        con.execute(
            f"SELECT latest_reported_current_value FROM read_parquet('{awards}') WHERE source_award_key='award-1'"
        ).fetchone()[0]
        == 974.75
    )


def test_agency_all_is_rejected(tmp_path: Path):
    with pytest.raises(ValueError, match="agency=All"):
        normalize(
            [tmp_path / "contracts/fiscal_year=2024/agency=All/part.parquet"],
            tmp_path / "normalized",
        )
