"""Deterministic procurement analytics over normalized award records.

These functions preserve unknowns and expose evidence inputs. An inferred
similarity is always a candidate; it never confirms a procurement relationship.
"""

from __future__ import annotations

import math
import re
from collections.abc import Iterable
from datetime import date
from typing import Any


def expiration_candidates(
    awards: Iterable[dict[str, Any]],
    *,
    as_of: date,
    horizon_days: int = 90,
    coverage_end: date | None = None,
) -> list[dict[str, Any]]:
    """Return awards with a reported end date in range and explicit freshness."""
    if horizon_days < 0:
        raise ValueError("horizon_days must be non-negative")
    result = []
    for award in awards:
        end = award.get("latest_reported_period_end")
        if end is None or not isinstance(end, date):
            continue
        days = (end - as_of).days
        if days < 0 or days > horizon_days:
            continue
        result.append(
            {
                **award,
                "days_to_reported_end": days,
                "freshness": "stale"
                if coverage_end is not None and coverage_end < as_of
                else "current_to_cutoff",
                "interpretation": "reported_end_candidate_not_confirmed_solicitation",
            }
        )
    return sorted(
        result,
        key=lambda item: (
            item["days_to_reported_end"],
            str(item.get("source_award_key") or ""),
        ),
    )


def percentile_cont(values: Iterable[int | float], percentile: float) -> float | None:
    """Continuous type-7 percentile with stable, documented interpolation."""
    if not 0 <= percentile <= 1:
        raise ValueError("percentile must be between 0 and 1")
    ordered = sorted(float(value) for value in values if value is not None)
    if not ordered:
        return None
    position = (len(ordered) - 1) * percentile
    lower = math.floor(position)
    upper = math.ceil(position)
    return ordered[lower] + (ordered[upper] - ordered[lower]) * (position - lower)


def pricing_benchmark(
    awards: Iterable[dict[str, Any]],
    *,
    measure: str,
    minimum_sample: int = 5,
    filters: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Summarize one explicitly named value measure within an exact cohort."""
    if minimum_sample < 1:
        raise ValueError("minimum_sample must be at least 1")
    cohort = [
        item
        for item in awards
        if item.get(measure) is not None
        and all(item.get(key) == value for key, value in (filters or {}).items())
    ]
    values = [float(item[measure]) for item in cohort]
    q1, median, q3 = (percentile_cont(values, p) for p in (0.25, 0.5, 0.75))
    if not values:
        return {
            "measure": measure,
            "sample_size": 0,
            "published": False,
            "reason": "no comparable values",
        }
    iqr = q3 - q1  # type: ignore[operator]
    low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr  # type: ignore[operator]
    return {
        "measure": measure,
        "sample_size": len(values),
        "published": len(values) >= minimum_sample,
        "reason": None
        if len(values) >= minimum_sample
        else "below minimum cohort size",
        "minimum": min(values),
        "p25": q1,
        "median": median,
        "p75": q3,
        "maximum": max(values),
        "iqr": iqr,
        "outlier_award_keys": sorted(
            str(item.get("source_award_key"))
            for item in cohort
            if float(item[measure]) < low or float(item[measure]) > high
        ),
        "filters": filters or {},
        "percentile_method": "Hyndman-Fan type 7 (continuous linear interpolation)",
        "warning": "Award values and obligations are historical scale indicators, not submitted bid prices or guaranteed revenue.",
    }


def _tokens(text: str | None) -> set[str]:
    words = set(re.findall(r"[a-z0-9]{2,}", (text or "").lower()))
    return words - {"the", "and", "for", "with", "services", "other", "all"}


def recompete_candidate(
    predecessor: dict[str, Any], successor: dict[str, Any]
) -> dict[str, Any]:
    """Return an explainable candidate score; never label it confirmed."""
    left, right = (
        _tokens(predecessor.get("description")),
        _tokens(successor.get("description")),
    )
    union = left | right
    lexical = len(left & right) / len(union) if union else 0.0
    factors = {
        "same_naics": bool(
            predecessor.get("naics_code")
            and predecessor.get("naics_code") == successor.get("naics_code")
        ),
        "same_agency": bool(
            predecessor.get("agency_code")
            and predecessor.get("agency_code") == successor.get("agency_code")
        ),
        "lexical_jaccard": round(lexical, 6),
        "explicit_reference": bool(
            predecessor.get("award_id_piid")
            and predecessor["award_id_piid"] in str(successor.get("description") or "")
        ),
    }
    score = (
        (0.25 if factors["same_naics"] else 0)
        + (0.20 if factors["same_agency"] else 0)
        + 0.35 * lexical
        + (0.20 if factors["explicit_reference"] else 0)
    )
    if factors["explicit_reference"]:
        classification = "high_confidence_candidate_requires_authoritative_review"
    elif score >= 0.65:
        classification = "high_confidence_potential_recompete"
    elif score >= 0.4:
        classification = "moderate_confidence_potential_recompete"
    elif score >= 0.2:
        classification = "weak_candidate"
    else:
        classification = "insufficient_evidence"
    return {
        "predecessor": predecessor.get("source_award_key"),
        "successor": successor.get("source_award_key"),
        "score": round(score, 6),
        "classification": classification,
        "confirmed": False,
        "factors": factors,
        "rule_version": "lexical-candidate-v1",
    }
