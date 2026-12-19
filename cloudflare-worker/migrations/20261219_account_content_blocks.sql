CREATE TABLE IF NOT EXISTS account_content_blocks (
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK (content_type IN ('marketplace','shop','product','service','job','media_directory','landmark','library')),
  content_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY(user_id,content_type,content_id)
);
CREATE INDEX IF NOT EXISTS idx_account_content_blocks_user ON account_content_blocks(user_id,created_at DESC);
