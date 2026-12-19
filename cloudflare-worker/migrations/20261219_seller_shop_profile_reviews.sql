CREATE TABLE IF NOT EXISTS seller_shop_profile_reviews (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES seller_shops(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  proposed_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_seller_shop_profile_reviews_status ON seller_shop_profile_reviews(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_shop_profile_reviews_seller ON seller_shop_profile_reviews(seller_id,status);
