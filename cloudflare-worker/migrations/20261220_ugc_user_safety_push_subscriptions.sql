-- Link newly registered push subscriptions to the signed-in account.
-- Existing rows receive NULL and remain valid for the pre-account 1.0.418/436 clients.
ALTER TABLE push_subscriptions ADD COLUMN user_id TEXT NULL REFERENCES account_users(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_push_user_updated ON push_subscriptions(user_id, updated_at DESC);
