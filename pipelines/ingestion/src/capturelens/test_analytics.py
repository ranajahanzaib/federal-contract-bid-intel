from datetime import date

import pytest

from capturelens.analytics import (
    expiration_candidates,
    percentile_cont,
    pricing_benchmark,
    recompete_candidate,
)
from capturelens.web_snapshot import latest_normalization_manifest


def test_expiration_candidates_use_explicit_as_of_and_label_staleness():
    records = [
        {"source_award_key": "due", "latest_reported_period_end": date(2026, 12, 10)},
        {"source_award_key": "past", "latest_reported_period_end": date(2026, 12, 8)},
        {"source_award_key": "unknown", "latest_reported_period_end": None},
    ]
    result = expiration_candidates(
        records, as_of=date(2026, 12, 9), coverage_end=date(2026, 9, 30)
    )
    assert [item["source_award_key"] for item in result] == ["due"]
    assert result[0]["days_to_reported_end"] == 1
    assert result[0]["freshness"] == "stale"
    assert (
        result[0]["interpretation"]
        == "reported_end_candidate_not_confirmed_solicitation"
    )


def test_percentile_cont_uses_type_seven_interpolation():
    assert percentile_cont([0, 10, 20, 30], 0.25) == 7.5
    assert percentile_cont([], 0.5) is None
    with pytest.raises(ValueError):
        percentile_cont([1], 1.1)


def test_pricing_keeps_measure_and_exact_cohort_separate():
    awards = [
        {
            "source_award_key": str(n),
            "net_obligations_cents": n * 100,
            "agency_code": "075",
        }
        for n in range(1, 6)
    ] + [
        {
            "source_award_key": "ceiling",
            "latest_reported_potential_value": 10**12,
            "agency_code": "075",
        }
    ]
    result = pricing_benchmark(
        awards, measure="net_obligations_cents", filters={"agency_code": "075"}
    )
    assert result["published"] is True
    assert result["sample_size"] == 5
    assert result["median"] == 300
    assert "ceiling" not in result["outlier_award_keys"]
    assert result["percentile_method"].startswith("Hyndman-Fan type 7")


def test_recompete_similarity_is_never_confirmation():
    result = recompete_candidate(
        {
            "source_award_key": "old",
            "award_id_piid": "ABC-1",
            "description": "ABC-1 clinical research support",
            "naics_code": "541715",
            "agency_code": "075",
        },
        {
            "source_award_key": "new",
            "description": "clinical research support ABC-1",
            "naics_code": "541715",
            "agency_code": "075",
        },
    )
    assert result["confirmed"] is False
    assert result["factors"]["explicit_reference"] is True
    assert result["score"] == 1.0


def test_snapshot_uses_latest_materialization_not_latest_inspection(tmp_path):
    import json

    normalized = tmp_path / "normalized.json"
    inspected = tmp_path / "inspected.json"
    normalized.write_text(
        json.dumps(
            {
                "run_id": "normalize",
                "status": "materialized_local",
                "outputs": ["awards.parquet"],
            }
        )
    )
    inspected.write_text(json.dumps({"run_id": "inspect", "status": "inspected"}))
    normalized.touch()
    inspected.touch()
    assert latest_normalization_manifest(tmp_path)["run_id"] == "normalize"
