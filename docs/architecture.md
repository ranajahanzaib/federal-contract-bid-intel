# Architecture

CaptureLens separates bulk source processing from request-time scoring and presentation.

```mermaid
flowchart LR
  HF[USAspending bulk Parquet] --> ING[Python discovery, inspection, download]
  ING --> DU[DuckDB normalization and award reconstruction]
  DU --> PQ[Local normalized Parquet]
  PQ --> MAT[Python dashboard materialization]
  MAT --> WEB[Next.js web application]
  WEB -->|score request| API[Go Chi scoring API]
  API -->|decision response| WEB
```

The current ingestion path selects agency-specific Hugging Face Parquet partitions, records hashes and a processing manifest, normalizes HHS NAICS 54 transactions for FY2024–2026, reconstructs award groups from the selected history slice, and materializes reported end-date candidates for the web app. Award histories are marked incomplete because earlier actions may be absent.

The web application includes manual opportunity intake, a self-reported company profile, a local scorecard workflow, and a searchable view of the materialized end-date records. Browser-local opportunities, profiles, notes, and assessments are not stored in PostgreSQL.

PostgreSQL migrations define an operational schema but are not connected to the Go API. The optional Cloudflare Worker reads D1 snapshots and R2 report listings; snapshot publication is not included. Bulk ingestion and DuckDB processing run outside Cloudflare Workers.
