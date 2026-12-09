# Deployment

## Local preview

`make dev` builds the web application, starts the Go scoring API, and serves the generated standalone web server. It selects the next available local web port starting at 3000. The service uses the included materialized HHS snapshot and does not require Docker or PostgreSQL.

## Docker Compose

Copy `.env.example` to `.env`, set a local-only `POSTGRES_PASSWORD`, and run `docker compose up --build`. Compose starts the web app, stateless scoring API, and PostgreSQL schema service. The API does not currently connect to PostgreSQL; profiles, manual notices, and assessments stay in browser `localStorage`.

## Cloudflare snapshot mode

The Worker has read-only routes for health, published snapshot metadata, D1 award rows, and R2 report listings. Deployment requires a Cloudflare account, a D1 database, an R2 bucket, resource IDs in `apps/edge/wrangler.jsonc`, and the D1 schema. Snapshot publishing from the ingestion pipeline or PostgreSQL is not included. The Worker does not run bulk ingestion or DuckDB analysis.

No hosted service or Cloudflare resource is provisioned by this repository. Platform limits and costs depend on the account configuration; no hosted performance or cost benchmark is claimed.
