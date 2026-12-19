ALTER TABLE media_directory_requests ADD COLUMN publish_consent INTEGER NOT NULL DEFAULT 0 CHECK (publish_consent IN (0,1));
ALTER TABLE media_directory_requests ADD COLUMN consented_at TEXT NOT NULL DEFAULT '';
