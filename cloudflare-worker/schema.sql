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


-- Live facility duty contacts, rate-limit counters, public reports and app-wide contacts.
CREATE TABLE IF NOT EXISTS facility_duty (
  facility_id TEXT PRIMARY KEY,
  facility_name TEXT NOT NULL,
  facility_category TEXT NOT NULL DEFAULT 'health' CHECK (facility_category IN ('health', 'pharmacy')),
  facility_location TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  duty_status TEXT NOT NULL DEFAULT 'unknown'
    CHECK (duty_status IN ('unknown', 'on_duty', 'available', 'closed')),
  pin_hash TEXT NOT NULL DEFAULT '',
  updated_at TEXT,
  updated_by TEXT NOT NULL DEFAULT '',
  pin_updated_at TEXT NOT NULL DEFAULT '',
  pin_updated_by TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_facility_duty_updated ON facility_duty(updated_at DESC);

CREATE TABLE IF NOT EXISTS facility_duty_attempts (
  scope_key TEXT PRIMARY KEY,
  window_start INTEGER NOT NULL,
  hit_count INTEGER NOT NULL DEFAULT 0 CHECK (hit_count >= 0)
);

CREATE TABLE IF NOT EXISTS facility_duty_reports (
  id TEXT PRIMARY KEY,
  facility_id TEXT NOT NULL,
  facility_name TEXT NOT NULL,
  reason TEXT NOT NULL,
  reported_phone TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed')),
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_facility_duty_reports_status
  ON facility_duty_reports(status, created_at DESC);

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key TEXT PRIMARY KEY,
  setting_value TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL
);

INSERT OR IGNORE INTO app_settings (setting_key, setting_value, updated_at, updated_by)
VALUES ('adminWhatsapp', '905365648731', '2026-12-13T00:00:00.000Z', 'system-default');

-- Seed existing health facilities. Their duty state remains unknown until a facility owner updates it.
INSERT OR IGNORE INTO facility_duty
  (facility_id, facility_name, facility_category, facility_location, phone, duty_status, pin_hash, created_at)
VALUES
  ('wb-ehcp-hobeish-district-center-hc-2022', 'مركز المديرية الصحي', 'health', 'مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('geonames-7447548-markaz-sihhi-hubaysh', 'المركز الصحي حبيش', 'health', 'حبيش، مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('geonames-7448590-wahdah-sihhiyah-suq-ar-rubu', 'الوحدة الصحية سوق الربوع', 'health', 'سوق الربوع، مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('geonames-7448587-wahdah-sihhiyah-milkan', 'الوحدة الصحية ملكان', 'health', 'ملكان، مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('health-jaafara-2025', 'المركز الصحي في الجعافرة', 'health', 'عزلة الجعافرة، مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('saeed-medical-2024', 'مركز السعيد الطبي', 'health', 'سوق العودي، خط مفرق حبيش/ظُلمة، مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z'),
  ('dhulmah-health-2026', 'المركز الصحي بظُلمة', 'health', 'ظُلمة، مركز مديرية حبيش، محافظة إب', '', 'unknown', '', '2026-12-13T00:00:00.000Z');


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



CREATE TABLE IF NOT EXISTS community_reports (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','reviewed','dismissed')),
  reviewed_at TEXT,
  reviewed_by TEXT
);
CREATE INDEX IF NOT EXISTS idx_community_reports_status ON community_reports(status,created_at DESC);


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


CREATE TABLE IF NOT EXISTS account_content_blocks (
  user_id TEXT NOT NULL REFERENCES account_users(id) ON DELETE CASCADE,
  content_type TEXT NOT NULL CHECK (content_type IN ('marketplace','shop','product','service','job','media_directory','landmark','library')),
  content_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  PRIMARY KEY(user_id,content_type,content_id)
);
CREATE INDEX IF NOT EXISTS idx_account_content_blocks_user ON account_content_blocks(user_id,created_at DESC);


ALTER TABLE media_directory_requests ADD COLUMN publish_consent INTEGER NOT NULL DEFAULT 0 CHECK (publish_consent IN (0,1));
ALTER TABLE media_directory_requests ADD COLUMN consented_at TEXT NOT NULL DEFAULT '';

-- Additive persistence for direct requests. Legacy KV records are imported lazily.
CREATE TABLE IF NOT EXISTS direct_requests (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','removed','expired')),
  category TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  expires_at TEXT NOT NULL DEFAULT '',
  pinned_until TEXT,
  data_json TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_direct_requests_public
  ON direct_requests(status, expires_at, pinned_until, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_direct_requests_filter
  ON direct_requests(status, district, category, created_at DESC);

-- Permanent gallery deletion tombstones prevent legacy KV or stale GitHub snapshots from re-publishing removed media.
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
