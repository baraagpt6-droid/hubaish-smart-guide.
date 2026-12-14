-- Additive identity and seller marketplace schema for Hubaish Smart Guide.
-- Existing CMS, moderation and administrator tables are intentionally untouched.
CREATE TABLE IF NOT EXISTS account_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('buyer','seller')),
  email_verified INTEGER NOT NULL DEFAULT 0 CHECK (email_verified IN (0,1)),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','suspended')),
  google_subject TEXT UNIQUE,
  password_salt TEXT,
  password_hash TEXT,
  hash_iterations INTEGER NOT NULL DEFAULT 120000,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_account_users_role_status ON account_users(role,status,created_at DESC);
CREATE TABLE IF NOT EXISTS account_otps (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  purpose TEXT NOT NULL CHECK (purpose IN ('register','login','reset')),
  code_hash TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_account_otps_email ON account_otps(email,purpose,created_at DESC);
CREATE TABLE IF NOT EXISTS account_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_account_sessions_user ON account_sessions(user_id,expires_at);
CREATE TABLE IF NOT EXISTS account_favorites (
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  item_id TEXT NOT NULL,
  item_type TEXT NOT NULL,
  item_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY(user_id,item_id,item_type)
);
CREATE TABLE IF NOT EXISTS account_job_applications (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  job_id TEXT NOT NULL,
  message TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted',
  created_at TEXT NOT NULL,
  UNIQUE(user_id,job_id)
);
CREATE INDEX IF NOT EXISTS idx_account_job_applications_job ON account_job_applications(job_id,status,created_at DESC);
CREATE TABLE IF NOT EXISTS seller_shops (
  id TEXT PRIMARY KEY,
  seller_id TEXT NOT NULL UNIQUE REFERENCES account_users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  uzlah_name TEXT NOT NULL,
  maps_url TEXT NOT NULL DEFAULT '',
  contact TEXT NOT NULL DEFAULT '',
  images_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seller_shops_public ON seller_shops(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_seller_shops_uzlah ON seller_shops(uzlah_name,status);
CREATE TABLE IF NOT EXISTS seller_products (
  id TEXT PRIMARY KEY,
  shop_id TEXT NOT NULL REFERENCES seller_shops(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL CHECK (price >= 0),
  currency TEXT NOT NULL DEFAULT 'YER',
  image_ids_json TEXT NOT NULL DEFAULT '[]',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seller_products_public ON seller_products(shop_id,status,created_at DESC);
CREATE TABLE IF NOT EXISTS seller_discounts (
  id TEXT PRIMARY KEY,
  product_id TEXT NOT NULL REFERENCES seller_products(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  percent REAL NOT NULL CHECK (percent > 0 AND percent < 90),
  valid_from TEXT NOT NULL DEFAULT '',
  valid_until TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_seller_discounts_public ON seller_discounts(product_id,status,valid_until);
CREATE TABLE IF NOT EXISTS account_media (
  id TEXT PRIMARY KEY,
  owner_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('tourism','shop','product','memory','contribution')),
  mime_type TEXT NOT NULL,
  byte_size INTEGER NOT NULL CHECK (byte_size > 0 AND byte_size <= 184320),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  kv_key TEXT NOT NULL,
  metadata_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_account_media_review ON account_media(status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_account_media_owner ON account_media(owner_id,created_at DESC);
