CREATE TABLE IF NOT EXISTS visitor_media_tombstones (
  gallery_item_id TEXT PRIMARY KEY,
  media_id TEXT NOT NULL,
  media_url TEXT NOT NULL DEFAULT '',
  deleted_at TEXT NOT NULL,
  deleted_by TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}'
);
CREATE INDEX IF NOT EXISTS idx_visitor_media_tombstones_media_id
  ON visitor_media_tombstones(media_id);
CREATE INDEX IF NOT EXISTS idx_visitor_media_tombstones_deleted_at
  ON visitor_media_tombstones(deleted_at DESC);
