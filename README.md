# CaptureLens

CaptureLens helps federal contractors review procurement history, reported contract end dates, and sourced opportunities before making a bid decision. Historical obligations describe recorded federal actions; they are not bid prices. A reported end date is not a confirmed solicitation.

![CaptureLens HHS Market Overview](docs/screenshots/overview.png)

## Current coverage

The included public-data snapshot covers HHS prime contract actions with NAICS codes beginning with `54` for fiscal years 2024–2026. It contains 77,979 normalized actions, 36,994 reconstructed award groups, and 1,400 records with reported period end dates within 90 days of the snapshot date. Source action coverage ends September 30, 2026. Award histories may omit earlier actions, and reported dates should be checked against current source records.

The snapshot is derived from the [USAspending bulk awards dataset](https://huggingface.co/datasets/abigailhaddad/usaspending-bulk-awards). The ingestion process selects agency-specific partitions and rejects `agency=All`, which duplicates those partitions.

## Features

- Search, paginate, filter by horizon, and export the filtered HHS reported end-date candidates as CSV.
- Add manually sourced opportunity notices without SAM.gov credentials.
- Save a self-reported company capability profile.
- Score opportunities using an explainable weighted scorecard and explicit eligibility gates via the Go scoring API.
- Inspect source links, coverage dates, and data-quality limitations.
- Discover, inspect, download, normalize, and materialize selected Parquet files with the Python CLI.

Opportunity records, company profiles, and assessment versions are stored in browser `localStorage`. They are not encrypted, access-controlled, synchronized, or backed up. Do not use shared devices or store confidential company information in this local workflow.

## Screenshots

The opportunity and company details shown below are illustrative local workspace entries. They are not verified solicitation records, contractor credentials, or eligibility determinations; check official sources before relying on any opportunity information.

### Opportunity intake

Add manually sourced notices with solicitation numbers, NAICS codes, deadlines, and official source URLs.

![Opportunity intake](docs/screenshots/opportunities.png)

### Company capability profile

Maintain a browser-local company profile with NAICS/PSC codes, past performance, and set-aside declarations.

![Company capability profile](docs/screenshots/company-profile.png)

### Bid workbench (scorecard & assessment result)

Enter analyst ratings across 8 weighted dimensions and 7 mandatory eligibility gates, then calculate deterministic `BID` / `NO_BID` / `TEAM` recommendations with versioned results.

![Bid workbench scorecard](docs/screenshots/workbench-scorecard.png)

![Bid workbench assessment result](docs/screenshots/workbench-result.png)

## Local setup

Requirements: Go 1.25 or later, Node.js 24 or later with Corepack and pnpm 10.6.3, Python 3.12 or later, and uv.

```bash
make setup
make dev
```

`make dev` builds and serves the web app with the Go scoring API. Open the URL printed by the command; it uses the next available port if port 3000 is occupied. Re-run `make dev` after code changes. A local preview does not require Docker or PostgreSQL.

Docker Compose also starts PostgreSQL for schema development. The current API does not read or write PostgreSQL. Before using Compose, copy `.env.example` to `.env` and set `POSTGRES_PASSWORD` to a local-only value:

```bash
cp .env.example .env
# Set POSTGRES_PASSWORD in .env before starting Compose.
docker compose up --build
```

## Data ingestion

The CLI does not download the full dataset by default. Choose a specific agency and file:

```bash
uv sync --project pipelines/ingestion
uv run --project pipelines/ingestion capturelens-ingest discover
uv run --project pipelines/ingestion capturelens-ingest fetch 'contracts/fiscal_year=2025/agency=075/part.parquet'
uv run --project pipelines/ingestion capturelens-ingest inspect data/raw/huggingface/contracts/fiscal_year=2025/agency=075/part.parquet
```

For the initial HHS slice, run `make ingest`. To regenerate the dashboard snapshot after normalization, run `make materialize`. The ingestion pipeline records file hashes, source revision, selected filters, row counts, and processing metadata in `data/manifests/`. Raw and normalized Parquet files remain local and are excluded from Git.

See [data sources and coverage](docs/data-sources.md), [data quality](docs/data-quality.md), and [award reconstruction](docs/award-reconstruction.md) for source definitions and limitations.

## Scoring API

Start the API with `cd apps/api && go run ./cmd/api`. It listens on port 8080 by default. The web workbench calls it through the Next.js `/api/score` route.

```bash
curl -X POST http://localhost:8080/v1/assessments/score \
  -H 'Content-Type: application/json' \
  -d '{"capability_alignment":80,"eligibility_access":70,"past_performance":60,"agency_familiarity":50,"competition_incumbency":50,"pricing_feasibility":65,"delivery_capacity":70,"proposal_readiness":60,"gates":{"set_aside_eligibility":"PASS","contract_vehicle":"PASS","submission_deadline":"PASS","certifications":"PASS","security_clearance":"NOT_APPLICABLE","geographic_restrictions":"PASS","mandatory_capabilities":"PASS"}}'
```

The score is a configurable product heuristic, not a win probability. Analysts enter scores and gate states; the API does not fetch notice facts or determine legal eligibility. The endpoint does not persist assessments.

## Development checks

```bash
make test
make lint
make build
```

## Product boundaries

This release does not include authentication, server-side company or opportunity persistence, PostgreSQL-backed API queries, live USAspending refresh, live SAM.gov search, nationwide award exploration, or Cloudflare snapshot publishing. It also does not provide complete transaction histories, verified entity resolution, or full recompete and pricing intelligence. `make refresh-awards`, `make refresh-opportunities`, `make reconcile`, and `make replay` report these unavailable workflows rather than returning fabricated results.

The Go scoring API is stateless. The optional Cloudflare Worker reads published snapshots only; it does not run ingestion or bulk analytics. See [architecture](docs/architecture.md), [deployment](docs/deployment.md), and [security and privacy](docs/security.md) for details.

## Attribution

The included snapshot is derived from public USAspending records distributed through the [USAspending bulk awards dataset](https://huggingface.co/datasets/abigailhaddad/usaspending-bulk-awards), whose dataset card identifies the data license as `us-government-works`. See that card and the relevant source-agency terms for attribution and data-use details.

## License & Custom Work

[![Hire me](https://img.shields.io/badge/Open%20to%20work-work%40withrana.com-brightgreen)](mailto:work@withrana.com) [![LinkedIn](https://img.shields.io/badge/LinkedIn-workwithrana-0A66C2?style=flat&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/workwithrana)
[![Upwork](https://img.shields.io/badge/Upwork-Hire%20Me-14A800?style=flat&logo=upwork&logoColor=white)](https://www.upwork.com/freelancers/~01bbcf6edb91a8df5f)
[![Contra](https://img.shields.io/badge/Contra-Hire%20Me-000000?style=flat)](https://contra.com/ranajahanzaib/)

**License:** MIT, see [LICENSE](LICENSE). Free for personal, academic, and commercial use.

**Author:** Rana Jahanzaib

**Need this built for your stack?** Email me what you're working on: work@withrana.com
