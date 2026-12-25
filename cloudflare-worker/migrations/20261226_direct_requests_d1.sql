-- Additive persistence for direct requests. Existing KV rows are imported lazily by the Worker.
CREATE TABLE IF NOT EXISTS direct_requests (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','removed','expired')),
  category TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT NOT NULL DEFAULT '',
  pinned_until TEXT,
  data_json TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_direct_requests_public
  ON direct_requests(status, expires_at, pinned_until, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_direct_requests_filter
  ON direct_requests(status, district, category, created_at DESC);
