# Performance

The browser loads a materialized list of up to 1,400 end-date candidates and paginates ten rows at a time. Search and filtering run in the browser. The full 36,994-award Parquet dataset is not sent to the browser.

The latest local HHS normalization manifest records 1.283 seconds for reading 167,363 source rows and writing the normalized Parquet outputs. This is one cached local run, not a benchmark or a nationwide performance guarantee. No API latency, PostgreSQL query, or multi-user load benchmark has been measured.

DuckDB scans selected Parquet columns; expanding the source scope requires cohort-size and response-time measurements. Award search is not currently backed by server-side pagination because PostgreSQL queries are not connected to the API.
