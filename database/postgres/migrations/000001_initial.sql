CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE TABLE source_snapshots (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, source_revision text,
 retrieved_at timestamptz NOT NULL, source_published_at timestamptz, checksum_sha256 char(64) NOT NULL,
 path text NOT NULL, coverage_start date, coverage_end date, metadata jsonb NOT NULL DEFAULT '{}',
 UNIQUE(source, checksum_sha256)
);
CREATE TABLE ingestion_runs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, status text NOT NULL CHECK(status IN ('running','succeeded','failed','rejected')),
 started_at timestamptz NOT NULL DEFAULT now(), completed_at timestamptz, snapshot_id uuid REFERENCES source_snapshots(id),
 agency_filter text, naics_prefix text, fiscal_years int[] NOT NULL DEFAULT '{}', rows_processed bigint,
 rows_rejected bigint, duplicate_records bigint, application_commit text, error_summary text,
 metadata jsonb NOT NULL DEFAULT '{}'
);
CREATE TABLE agencies (id text PRIMARY KEY, name text NOT NULL, parent_id text REFERENCES agencies(id));
CREATE TABLE naics_codes (code text NOT NULL, title text NOT NULL, version text NOT NULL, effective_from date, effective_to date, PRIMARY KEY(code,version));
CREATE TABLE psc_codes (code text NOT NULL, title text NOT NULL, version text NOT NULL, effective_from date, effective_to date, PRIMARY KEY(code,version));
CREATE TABLE set_aside_types (code text PRIMARY KEY, title text NOT NULL, source_version text, effective_from date, effective_to date);
CREATE TABLE recipients (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), canonical_name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE recipient_identifiers (recipient_id uuid NOT NULL REFERENCES recipients(id), scheme text NOT NULL, value text NOT NULL, valid_from date, valid_to date, source_snapshot_id uuid REFERENCES source_snapshots(id), PRIMARY KEY(scheme,value));
CREATE TABLE recipient_aliases (recipient_id uuid NOT NULL REFERENCES recipients(id), alias text NOT NULL, valid_from date, valid_to date, source_snapshot_id uuid REFERENCES source_snapshots(id), PRIMARY KEY(recipient_id,alias));
CREATE TABLE recipient_relationships (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), from_recipient uuid NOT NULL REFERENCES recipients(id), to_recipient uuid NOT NULL REFERENCES recipients(id), relationship text NOT NULL, confidence text NOT NULL CHECK(confidence IN ('verified','inferred','unresolved')), evidence jsonb NOT NULL DEFAULT '{}', observed_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE awards (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, source_award_id text NOT NULL, award_type text NOT NULL, agency_id text REFERENCES agencies(id), recipient_id uuid REFERENCES recipients(id), naics_code text, psc_code text, vehicle_id text, description text, period_start date, period_end date, end_date_status text NOT NULL DEFAULT 'unknown' CHECK(end_date_status IN ('reported','estimated','unknown')), history_complete boolean NOT NULL DEFAULT false, last_refreshed_at timestamptz, source_snapshot_id uuid REFERENCES source_snapshots(id), UNIQUE(source,source_award_id));
CREATE TABLE award_transactions (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), award_id uuid NOT NULL REFERENCES awards(id), source text NOT NULL, source_transaction_id text NOT NULL, action_date date, fiscal_year int, action_type text, obligation numeric(20,2), cumulative_value numeric(20,2), ceiling numeric(20,2), modification_number text, source_snapshot_id uuid REFERENCES source_snapshots(id), UNIQUE(source,source_transaction_id));
CREATE TABLE award_snapshots (award_id uuid NOT NULL REFERENCES awards(id), snapshot_at timestamptz NOT NULL, period_end date, current_obligations numeric(20,2), source_snapshot_id uuid REFERENCES source_snapshots(id), PRIMARY KEY(award_id,snapshot_at));
CREATE TABLE opportunities (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), source text NOT NULL, source_notice_id text, title text NOT NULL, agency_id text REFERENCES agencies(id), naics_code text, psc_code text, set_aside_code text REFERENCES set_aside_types(code), posted_at timestamptz, response_deadline timestamptz, source_url text, raw jsonb NOT NULL DEFAULT '{}', imported_at timestamptz NOT NULL DEFAULT now(), UNIQUE(source,source_notice_id));
CREATE TABLE evidence (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), subject_type text NOT NULL, subject_id uuid NOT NULL, claim text NOT NULL, source_snapshot_id uuid REFERENCES source_snapshots(id), source_url text, source_record_key text, observed_at timestamptz, freshness text NOT NULL DEFAULT 'unknown', details jsonb NOT NULL DEFAULT '{}');
CREATE INDEX award_end_date_idx ON awards(period_end) WHERE period_end IS NOT NULL;
CREATE INDEX award_naics_agency_idx ON awards(naics_code, agency_id);
CREATE INDEX tx_award_date_idx ON award_transactions(award_id,action_date);
CREATE INDEX recipient_name_idx ON recipients USING gin(to_tsvector('english',canonical_name));
CREATE INDEX evidence_subject_idx ON evidence(subject_type,subject_id);
CREATE TABLE workspaces (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE workspace_members (workspace_id uuid NOT NULL REFERENCES workspaces(id), user_id uuid NOT NULL, role text NOT NULL CHECK(role IN ('owner','admin','analyst','viewer')), created_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(workspace_id,user_id));
CREATE TABLE company_profiles (workspace_id uuid PRIMARY KEY REFERENCES workspaces(id), legal_name text, uei text, naics_codes text[] NOT NULL DEFAULT '{}', set_aside_status jsonb, capabilities jsonb NOT NULL DEFAULT '{}', past_performance jsonb NOT NULL DEFAULT '{}', updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE capture_opportunities (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id), opportunity_id uuid REFERENCES opportunities(id), title text NOT NULL, stage text NOT NULL DEFAULT 'qualifying', decision text CHECK(decision IN ('BID','NO-BID','TEAM')), notes text, owner_id uuid, updated_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE bid_assessments (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id), opportunity_id uuid REFERENCES opportunities(id), input jsonb NOT NULL, result jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE watchlists (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid NOT NULL REFERENCES workspaces(id), subject_type text NOT NULL, subject_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(workspace_id,subject_type,subject_key));
CREATE TABLE audit_logs (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), workspace_id uuid REFERENCES workspaces(id), actor_id uuid, action text NOT NULL, subject_type text, subject_id uuid, created_at timestamptz NOT NULL DEFAULT now(), details jsonb NOT NULL DEFAULT '{}');
