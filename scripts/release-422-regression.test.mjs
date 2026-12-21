import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = relative => readFile(resolve(root, relative), 'utf8');
const [media, liveClient, liveWorker, accountEnhancements, identity, community, worker, lifeTools, market, html, controlsCss, accountCss, sw] = await Promise.all([
  read('www/media-directory.js'),
  read('www/live-app-config.js'),
  read('cloudflare-worker/live-app-config.js'),
  read('www/account-422-enhancements.js'),
  read('cloudflare-worker/account-identity.js'),
  read('www/community.js'),
  read('cloudflare-worker/worker.js'),
  read('www/life-tools.js'),
  read('www/market.js'),
  read('www/index.html'),
  read('www/assets/release-422-controls.css'),
  read('www/assets/account-422-enhancements.css'),
  read('www/sw.js')
]);

test('owner media reference is unique and supports X and safe mailto destinations', () => {
  assert.match(media, /id:\s*['"]owner-media-reference['"]/);
  assert.match(media, /x\.com/);
  assert.match(media, /mailto:/);
  assert.match(media, /case ['"]x['"]/);
  assert.match(media, /case ['"]email['"]/);
  assert.match(media, /email:\s*['"]/);
});

test('live content accepts validated image galleries and email links without broken placeholders', () => {
  assert.match(liveClient, /renderAttachmentGallery/);
  assert.match(liveClient, /mailto:/);
  assert.match(liveWorker, /validMailto/);
  assert.match(liveWorker, /validContentLinks/);
  assert.match(liveClient, /row\.attachments/);
  assert.match(liveClient, /image\.remove\(\)/);
});

test('seller shop adds validated department contacts while preserving legacy contact', () => {
  assert.match(identity, /contacts_json/);
  assert.match(identity, /normalizeShopContacts/);
  assert.match(identity, /SHOP_CONTACT_KEYS/);
  assert.match(identity, /Shop department contacts are invalid/);
  assert.match(accountEnhancements, /shop_contact_/);
  assert.match(accountEnhancements, /customer_service/);
  assert.match(accountEnhancements, /inquiries/);
  assert.match(accountEnhancements, /mobiles/);
  assert.match(accountEnhancements, /accessories/);
  assert.match(accountEnhancements, /solar_energy/);
  assert.match(accountEnhancements, /electronics/);
  assert.match(accountEnhancements, /phones/);
  assert.match(accountEnhancements, /solar/);
});

test('service faults are separate, remain pending and never auto-publish as lost-found', () => {
  assert.match(worker, /["']\/api\/service-faults["']\s*:\s*["']service_fault["']/);
  assert.match(worker, /type==="service_fault"/);
  assert.match(worker, /faultCategory/);
  assert.match(worker, /serialNumber/);
  assert.match(worker, /autoPublished=type==="lost_found"/);
  assert.match(community, /renderServiceFaults/);
  assert.match(community, /communityServiceFaultReports/);
  assert.match(community, /service_fault/);
  assert.match(html, /أعطال الخدمات/);
  assert.match(html, /199/);
  assert.match(html, /191/);
});

test('lost-found includes solar equipment categories and an optional serial number', () => {
  assert.match(html, /name=["']serialNumber["']/);
  assert.match(html, /solar_panel/);
  assert.match(html, /solar_equipment/);
  assert.match(community, /serialNumber/);
  assert.match(community, /solar_panel/);
});

test('the existing exchange calculator supports EUR, TRY and admin-sourced gold grades', () => {
  assert.match(lifeTools, /EUR/);
  assert.match(lifeTools, /TRY/);
  assert.match(lifeTools, /goldPurity/);
  assert.match(html, /gold24Price/);
  assert.match(html, /gold21Price/);
  assert.match(html, /gold18Price/);
  const goldHeading = html.indexOf('أسعار الذهب بحسب العيار');
  const goldCards = html.indexOf('class="gold-rate-grid"');
  const commodityDetails = html.indexOf('id="commodityRatesDetails"');
  assert.ok(goldHeading >= 0 && goldCards > goldHeading && commodityDetails > goldCards,
    'gold grades must be visible outside the collapsed commodity details');
  assert.match(controlsCss, /\.gold-rate-grid\{display:grid;grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(sw, /assets\/release-422-controls\.css/);
  assert.match(worker, /usd\.eur/);
  assert.match(worker, /usd\.try/);
  assert.match(market, /HubaishOpenDailyTool/);
  assert.match(html, /marketExchangeShortcut/);
});

test('WebView selects and account contacts have readable, responsive theme styling', () => {
  assert.match(controlsCss, /\.account-input:is\(select\)/);
  assert.match(controlsCss, /color-scheme/);
  assert.match(accountCss, /\.account-status\.is-connected/);
  assert.match(accountCss, /\.account-shop-contacts/);
});
