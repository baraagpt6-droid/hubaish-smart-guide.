-- Metadata-only index for private visitor media stored outside D1.
-- Binary image/video payloads remain in the media provider; D1 keeps references and moderation state only.
CREATE TABLE IF NOT EXISTS visitor_media_submissions (
  id TEXT PRIMARY KEY,
  media_type TEXT NOT NULL CHECK (media_type IN ('photo','video')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  storage_provider TEXT NOT NULL,
  storage_file_id TEXT NOT NULL DEFAULT '',
  storage_path TEXT NOT NULL DEFAULT '',
  mime_type TEXT NOT NULL DEFAULT '',
  byte_size INTEGER NOT NULL DEFAULT 0 CHECK (byte_size >= 0),
  metadata_json TEXT NOT NULL DEFAULT '{}',
  submitted_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by TEXT
);

CREATE INDEX IF NOT EXISTS idx_visitor_media_review
  ON visitor_media_submissions(status, submitted_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_media_provider
  ON visitor_media_submissions(storage_provider, storage_file_id);
