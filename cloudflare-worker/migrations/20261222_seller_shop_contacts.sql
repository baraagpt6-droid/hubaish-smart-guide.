-- Additive extension for the existing seller_shops record. No duplicate shop table.
-- contacts_json holds up to five labelled department phone numbers.
-- social_links_json holds the approved Facebook, Instagram and WhatsApp channel links.
ALTER TABLE seller_shops
  ADD COLUMN contacts_json TEXT NOT NULL DEFAULT '[]';

ALTER TABLE seller_shops
  ADD COLUMN social_links_json TEXT NOT NULL DEFAULT '[]';

-- Legacy clients continue to read the existing contact column.
-- New clients read contacts_json and social_links_json.
