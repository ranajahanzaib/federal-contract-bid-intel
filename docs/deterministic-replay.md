# Deterministic replay

Each ingestion manifest identifies the source repository revision, selected fiscal years and filters, input file paths and SHA-256 hashes, processing timestamp, row counts, application commit, worktree status, and normalization outputs. The manifest supports identifying the inputs to the HHS NAICS 54 materialization.

The scoring API is deterministic for the same score dimensions and gate states. It returns `product-heuristic-v1` with the score, factors, score range, gates, and calculation limitations.

The repository does not yet provide a command to replay a complete materialization from a manifest, verify a report checksum, or reproduce historical opportunity evidence at a past observation cutoff. The current manifest also records that schema change detection is not implemented. Current outputs should therefore be treated as reproducible local calculations, not a complete point-in-time replay system.
