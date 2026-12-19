CREATE TABLE IF NOT EXISTS media_directory_requests (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  media_id TEXT REFERENCES account_media(id) ON DELETE SET NULL,
  display_name TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  platform TEXT NOT NULL CHECK (platform IN ('facebook','instagram','youtube','whatsapp')),
  url TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'page' CHECK (kind IN ('page','group')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','hidden')),
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_media_directory_status ON media_directory_requests(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_media_directory_owner ON media_directory_requests(owner_id,created_at DESC);
