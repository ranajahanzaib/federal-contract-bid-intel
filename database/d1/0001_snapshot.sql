CREATE TABLE IF NOT EXISTS snapshot_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS awards_public (award_id TEXT PRIMARY KEY, agency TEXT, recipient TEXT, naics TEXT, description TEXT, obligations_cents INTEGER, period_end TEXT, history_complete INTEGER NOT NULL DEFAULT 0, source_url TEXT, snapshot_id TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS awards_public_naics_idx ON awards_public(naics,agency);
CREATE INDEX IF NOT EXISTS awards_public_end_idx ON awards_public(period_end);
