.PHONY: setup migrate dev ingest ingest-initial refresh-awards refresh-opportunities materialize reconcile replay test test-e2e lint format build publish-edge verify
export GOCACHE ?= /tmp/capturelens-go-cache
export UV_CACHE_DIR ?= /tmp/capturelens-uv-cache
setup:
	corepack enable
	pnpm install
	uv sync --project pipelines/ingestion
	cd apps/api && go mod download
migrate:
	psql "$(DATABASE_URL)" -v ON_ERROR_STOP=1 -f database/postgres/migrations/000001_initial.sql
dev:
	./scripts/dev.sh
ingest: ingest-initial
ingest-initial:
	uv run --project pipelines/ingestion capturelens-ingest fetch contracts/fiscal_year=2024/agency=075/part.parquet
	uv run --project pipelines/ingestion capturelens-ingest fetch contracts/fiscal_year=2025/agency=075/part.parquet
	uv run --project pipelines/ingestion capturelens-ingest fetch contracts/fiscal_year=2026/agency=075/part.parquet
	uv run --project pipelines/ingestion capturelens-ingest normalize-hhs data/raw/huggingface/contracts/fiscal_year=2024/agency=075/part.parquet data/raw/huggingface/contracts/fiscal_year=2025/agency=075/part.parquet data/raw/huggingface/contracts/fiscal_year=2026/agency=075/part.parquet
refresh-awards:
	@echo "USAspending API award refresh is not implemented; only the bulk HHS snapshot is available."; exit 2
refresh-opportunities:
	@echo "SAM.gov API refresh is not implemented. Add opportunities manually in the web app."; exit 2
materialize:
	uv run --project pipelines/ingestion python -m capturelens.web_snapshot
reconcile:
	@echo "Automated source reconciliation is not implemented; see docs/data-quality.md for current limitations."; exit 2
replay:
	@echo "Full analytical replay is not implemented; see docs/deterministic-replay.md for current limitations."; exit 2
test:
	cd apps/api && go test ./...
	uv run --project pipelines/ingestion pytest
	pnpm --dir apps/web typecheck
test-e2e:
	@echo "Browser end-to-end and accessibility checks are not implemented yet."; exit 2
lint:
	@test -z "$$(gofmt -l $$(find apps/api -name '*.go'))" || (echo "Go files need gofmt."; exit 1)
	cd apps/api && go vet ./...
	uv run --project pipelines/ingestion ruff check pipelines/ingestion/src
	pnpm --dir apps/web lint
format:
	cd apps/api && gofmt -w .
build:
	cd apps/api && go build ./...
	pnpm --dir apps/web build
publish-edge:
	pnpm --dir apps/edge deploy
verify: test build
