-- Apply once to the existing Cloudflare D1 database before deploying account-identity.js.
-- Do not run against a database that already contains these two columns.
ALTER TABLE seller_shops ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE seller_shops ADD COLUMN description TEXT NOT NULL DEFAULT '';
