-- Additive live application config and content registry.
-- Apply locally for verification with: wrangler d1 migrations apply hubaish-smart-guide --local
-- Production D1 remains unchanged until an explicit review and approval.
CREATE TABLE IF NOT EXISTS app_config (
  config_key TEXT PRIMARY KEY CHECK (config_key = 'default'),
  schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version = 1),
  config_version INTEGER NOT NULL DEFAULT 1 CHECK (config_version >= 1),
  config_json TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  updated_by TEXT NOT NULL DEFAULT 'migration'
);

CREATE TABLE IF NOT EXISTS app_content_items (
  id TEXT PRIMARY KEY,
  section TEXT NOT NULL,
  slug TEXT NOT NULL,
  content_type TEXT NOT NULL DEFAULT 'custom',
  title TEXT NOT NULL,
  body TEXT NOT NULL DEFAULT '',
  summary TEXT NOT NULL DEFAULT '',
  icon_url TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  data_json TEXT NOT NULL DEFAULT '{}',
  attachments_json TEXT NOT NULL DEFAULT '[]',
  links_json TEXT NOT NULL DEFAULT '[]',
  is_active INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0,1)),
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','archived')),
  sort_order INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 1 CHECK (version >= 1),
  publish_at TEXT,
  expires_at TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  UNIQUE(section, slug)
);

CREATE INDEX IF NOT EXISTS idx_app_content_public
  ON app_content_items(section, status, is_active, sort_order, updated_at);

CREATE INDEX IF NOT EXISTS idx_app_content_expiry
  ON app_content_items(status, publish_at, expires_at);

INSERT OR IGNORE INTO app_config (
  config_key, schema_version, config_version, config_json, updated_at, updated_by
) VALUES (
  'default', 1, 1,
  '{"schema_version":1,"min_app_version":"1.0.420","latest_version":"1.0.426","min_supported_version":"1.0.420","store_url":"https://play.google.com/store/apps/details?id=com.hubaish.guide","ambassador":{"play_store_url":"https://play.google.com/store/apps/details?id=com.hubaish.guide","invite_template":"دليل حبيش الذكي\nكود السفير: {code}\nرابط التطبيق: {app_link}"},"admin_whatsapp":"","copy":{},"feature_flags":{},"sections":{},"banners":[],"dynamic_icons":{},"welcome_audio_enabled":false,"welcome_audio_url":"","welcome_audio_version":"","welcome_audio_text":"مَرْحَباً بِكُمْ فِي دَلِيلِ حُبَيْش الذَّكِيّ"}',
  strftime('%Y-%m-%dT%H:%M:%fZ','now'), 'migration:20261221'
);
