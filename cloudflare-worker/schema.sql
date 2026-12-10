CREATE TABLE IF NOT EXISTS listings (
  id TEXT PRIMARY KEY,
  listing_type TEXT NOT NULL CHECK (listing_type IN ('marketplace', 'service', 'book')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_type TEXT NOT NULL DEFAULT '',
  verified_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_public ON listings(listing_type, status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_verified ON listings(listing_type, is_verified, status);
CREATE INDEX IF NOT EXISTS idx_listings_location ON listings(location);

CREATE TABLE IF NOT EXISTS jobs (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  region TEXT NOT NULL DEFAULT '',
  location TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'archived')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_type TEXT NOT NULL DEFAULT '',
  verified_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_jobs_public ON jobs(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_verified ON jobs(is_verified, status);
CREATE INDEX IF NOT EXISTS idx_jobs_region ON jobs(region, category);

CREATE TABLE IF NOT EXISTS contributions (
  id TEXT PRIMARY KEY,
  place_name TEXT NOT NULL,
  uzlah_name TEXT NOT NULL,
  contribution_type TEXT NOT NULL CHECK (contribution_type IN ('correction', 'history', 'service', 'image')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  source TEXT NOT NULL DEFAULT '',
  submitter_name TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_type TEXT NOT NULL DEFAULT '',
  verified_note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  reviewed_at TEXT,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contributions_review ON contributions(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_place ON contributions(uzlah_name, place_name);

CREATE TABLE IF NOT EXISTS alerts (
  id TEXT PRIMARY KEY,
  category TEXT NOT NULL CHECK (category IN ('emergency', 'health', 'fx', 'community')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  target_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published', 'expired')),
  expires_at TEXT,
  created_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_alerts_feed ON alerts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_alerts_expiry ON alerts(expires_at);

CREATE TABLE IF NOT EXISTS verified_entities (
  entity_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  name TEXT NOT NULL,
  uzlah_name TEXT NOT NULL DEFAULT '',
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0, 1)),
  verified_type TEXT NOT NULL,
  verified_note TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  data_json TEXT NOT NULL,
  PRIMARY KEY (entity_id, entity_type)
);
CREATE INDEX IF NOT EXISTS idx_verified_public ON verified_entities(is_verified, entity_type, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_verified_uzlah ON verified_entities(uzlah_name, is_verified);

CREATE TABLE IF NOT EXISTS push_subscriptions (
  id TEXT PRIMARY KEY,
  endpoint TEXT NOT NULL UNIQUE,
  p256dh TEXT NOT NULL,
  auth_secret TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_push_updated ON push_subscriptions(updated_at DESC);

CREATE TABLE IF NOT EXISTS submission_limits (
  scope_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS submission_cooldowns (
  scope_key TEXT PRIMARY KEY,
  next_allowed_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_submission_cooldowns_expiry ON submission_cooldowns(next_allowed_at);


CREATE TABLE IF NOT EXISTS gulf_records (
  id TEXT PRIMARY KEY,
  record_type TEXT NOT NULL CHECK (record_type IN ('fazaa','harvest','trader','creator')),
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  uzlah_name TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected','archived')),
  is_verified INTEGER NOT NULL DEFAULT 0 CHECK (is_verified IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gulf_records_public ON gulf_records(record_type,status,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_gulf_records_uzlah ON gulf_records(uzlah_name,record_type,status);
CREATE INDEX IF NOT EXISTS idx_gulf_records_country ON gulf_records(country,record_type,status);

CREATE TABLE IF NOT EXISTS gulf_certificates (
  verification_code TEXT PRIMARY KEY,
  trainee_name TEXT NOT NULL,
  uzlah_name TEXT NOT NULL,
  residence_country TEXT NOT NULL,
  career_track TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 4),
  total_questions INTEGER NOT NULL DEFAULT 5,
  issued_at TEXT NOT NULL,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_gulf_certificates_issued ON gulf_certificates(issued_at DESC);

CREATE TABLE IF NOT EXISTS daily_market_rates (
  id TEXT PRIMARY KEY,
  source_name TEXT NOT NULL,
  source_url TEXT NOT NULL,
  source_date TEXT NOT NULL,
  fetched_at TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('fresh', 'stale')),
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_daily_market_rates_fetched ON daily_market_rates(fetched_at DESC);
