# Recompete methodology

A reported contract end date is a historical attribute, not a confirmed solicitation. The current deterministic helper compares two caller-selected award records using description-token Jaccard similarity, matching NAICS, matching agency, and a solicitation PIID reference found in the successor description.

The rule version is `lexical-candidate-v1`. It returns its score and factors for inspection and always sets `confirmed=false`, including when an explicit reference is found. A candidate requires authoritative source review. The helper does not resolve extensions, match split or consolidated contracts, link SAM.gov notices, or calculate recompete frequency, extension duration, or incumbent retention metrics.

Public award histories do not identify every unsuccessful offeror or establish whether an incumbent bid. Any future retention metric must be calculated only for supported predecessor-successor pairs with known outcomes; it must not be described as an incumbent win rate.
