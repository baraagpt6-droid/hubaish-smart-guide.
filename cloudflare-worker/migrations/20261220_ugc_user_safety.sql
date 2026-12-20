-- User-level safety controls and versioned community terms acceptance.
-- Apply only after 1.0.420 has been released. Worker enforcement remains opt-in.
CREATE TABLE IF NOT EXISTS account_user_blocks (
  blocker_user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  blocked_user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL,
  PRIMARY KEY (blocker_user_id, blocked_user_id),
  CHECK (blocker_user_id <> blocked_user_id)
);

CREATE INDEX IF NOT EXISTS idx_account_user_blocks_blocker
  ON account_user_blocks(blocker_user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_account_user_blocks_target
  ON account_user_blocks(blocked_user_id, created_at DESC);

CREATE TABLE IF NOT EXISTS account_ugc_consents (
  user_id TEXT PRIMARY KEY REFERENCES account_users(id) ON DELETE CASCADE,
  terms_version TEXT NOT NULL,
  accepted_at TEXT NOT NULL,
  accepted_client_version TEXT NOT NULL DEFAULT '',
  accepted_client_code INTEGER
);

CREATE INDEX IF NOT EXISTS idx_account_ugc_consents_version
  ON account_ugc_consents(terms_version, accepted_at DESC);
