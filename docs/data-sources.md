# Data sources and coverage

## USAspending bulk awards

The initial source is the [Hugging Face USAspending bulk awards dataset](https://huggingface.co/datasets/abigailhaddad/usaspending-bulk-awards). CaptureLens uses prime contract transaction partitions, not financial assistance records. The included materialization selects HHS agency code `075`, NAICS prefix `54`, and FY2024–2026.

The inspected partitions use `contracts/fiscal_year=YYYY/agency=CODE/part.parquet`. Source transaction and award keys, action obligations, dates, recipient UEI/name, NAICS, PSC, and USAspending permalinks are present in the selected schema. The CLI rejects `agency=All` because those rows duplicate agency-specific partitions.

The source files inspected for the included run contain 66,808 FY2024 rows, 54,347 FY2025 rows, and 46,208 FY2026 rows. The combined slice yielded 77,979 transactions with NAICS 54 and 36,994 reconstructed award groups. The dashboard materialization includes 1,400 reported current end-date candidates within 90 days of December 9, 2026. Source action coverage ends September 30, 2026.

The local CLI supports source discovery, Parquet schema/row inspection, selective file download, SHA-256 manifests, normalization of the initial HHS slice, and dashboard materialization. Use `make ingest` to fetch the three HHS fiscal-year partitions when they are not already cached. Raw and normalized Parquet files are excluded from Git.

## USAspending API

The [official USAspending API endpoint index](https://api.usaspending.gov/docs/endpoints) documents award detail, transaction, and recipient endpoints. Live award refresh and source reconciliation are not connected to this release.

## SAM.gov

The [SAM.gov Opportunities API guide](https://open.gsa.gov/api/get-opportunities-public-api/) documents live notice search. The application does not call this API. Users can enter notice details and an HTTPS source link manually; CaptureLens does not fetch or verify the notice. No live opportunity records are bundled.

## Reference data

The inspected dataset includes agency and data-dictionary reference Parquet files. The application does not currently version or apply NAICS, PSC, SBA size-standard, or set-aside reference updates. Historical business eligibility is not inferred from award records.
