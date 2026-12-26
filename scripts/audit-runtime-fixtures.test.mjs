import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

test('runtime audit uses reproducible tracked fixtures instead of ignored qa-output files', async () => {
  const packageJson = JSON.parse(await readFile(resolve(root, 'package.json'), 'utf8'));
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const html = await readFile(resolve(root, 'www/index.html'), 'utf8');
  const gallery = await readFile(resolve(root, 'www/gallery.js'), 'utf8');
  const imagePath = resolve(root, 'scripts/fixtures/gallery-runtime-photo.png');
  const image = await readFile(imagePath);

  assert.equal(packageJson.devDependencies?.glightbox, undefined);
  assert.doesNotMatch(html, /glightbox/i, 'the app shell must not load the retired external viewer');
  assert.doesNotMatch(gallery, /window\.GLightbox/);
  assert.doesNotMatch(auditSource, /node_modules\/glightbox|GLightbox/);
  assert.match(auditSource, /scripts\/fixtures\/gallery-runtime-photo\.png/);
  assert.doesNotMatch(auditSource, /qa-output\/(?:gallery-runtime-photo|glightbox-3\.3\.1)/);
  const introNavigation = auditSource.indexOf("await page.goto(baseUrl + '/?intro-test=1'");
  const foregroundPage = auditSource.lastIndexOf('await page.bringToFront()', introNavigation);
  assert.ok(introNavigation > 0 && foregroundPage >= 0 && foregroundPage < introNavigation, 'the cinematic intro test must foreground its page before waiting for the splash animation');
  const introVisibilityShim = auditSource.lastIndexOf('await page.addInitScript(() => {', introNavigation);
  assert.ok(introVisibilityShim >= 0 && introVisibilityShim < introNavigation, 'the cinematic intro audit must model a visible foreground document in headless Chrome');
  assert.match(auditSource.slice(introVisibilityShim, introNavigation), /Object\.defineProperty\(document,\s*['"]visibilityState['"],\s*\{\s*configurable:true,\s*value:['"]visible['"]\s*\}\)/);
  const visibleSignal = auditSource.indexOf("document.dispatchEvent(new Event('visibilitychange'))", introVisibilityShim);
  const splashReadyWait = auditSource.indexOf("splash.classList.contains('is-ready')", introVisibilityShim);
  assert.ok(visibleSignal > introVisibilityShim && visibleSignal < splashReadyWait, 'the intro audit must dispatch visibilitychange before waiting for the splash ready state');
  const introWorkerStub = auditSource.indexOf("new URLSearchParams(location.search).has('intro-test')");
  const registrationStub = auditSource.indexOf("Object.defineProperty(navigator.serviceWorker,'register'", introWorkerStub);
  assert.ok(introWorkerStub >= 0 && introWorkerStub < introNavigation && registrationStub > introWorkerStub && registrationStub < introNavigation, 'the intro-only audit route must avoid first-install Service Worker reloads');
  assert.deepEqual(image.subarray(0, 8), Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));

});

test('floating Speed Dial observes the current Services entry instead of the removed tab bar', async () => {
  const accountSource = await readFile(resolve(root, 'www/account.js'), 'utf8');
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');

  assert.match(accountSource, /const entry=\$\('#view-services \.ux-services-entry'\)/);
  assert.match(accountSource, /observer\.observe\(entry\)/);
  assert.doesNotMatch(accountSource, /const nav=\$\('#view-services \.ux-services-tabs'\)/);
  assert.match(auditSource, /\.ux-services-entry-grid > \.ux-services-entry-card\[data-services-open\]/);
  assert.match(auditSource, /#view-services \.ux-services-entry-card\[data-services-open="facilities"\]/);
  assert.match(auditSource, /#view-home \.flagship-shortcut\[data-community-action="health"\]/);
  assert.doesNotMatch(auditSource, /#view-services \.ux-services-tabs \[data-ux-tab=/);
});

test('Home runtime audit follows the visible welcome card and eleven-card dashboard', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const dashboardSource = await readFile(resolve(root, 'www/home-dashboard.css'), 'utf8');
  const dashboardTests = await readFile(resolve(root, 'scripts/home-dashboard.test.mjs'), 'utf8');

  assert.match(auditSource, /:scope > \.hero-card\.smart-hero/);
  assert.match(auditSource, /:scope > #homeDashboard/);
  assert.match(auditSource, /dashboardCards === 11/);
  assert.match(auditSource, /legacyPortalsHidden/);
  assert.match(auditSource, /legacyDiscoverHidden/);
  assert.doesNotMatch(auditSource, /homeOrder\.hero < homeOrder\.portals/);
  assert.match(dashboardSource, /#view-home > :not\(\.hero-card\):not\(\.home-dashboard\) \{display:none!important\}/);
  assert.ok(dashboardTests.includes('class="hero-shortcuts"[^>]*hidden'));
});

test('Home share audit clicks the visible dashboard control and treats the legacy trigger as hidden', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const dashboardSource = await readFile(resolve(root, 'www/home-dashboard.js'), 'utf8');
  const dashboardMarkup = await readFile(resolve(root, 'www/index.html'), 'utf8');

  assert.match(auditSource, /#homeDashboard \.home-share-action/);
  assert.match(auditSource, /legacyShareTrigger\)\.toBeHidden\(\)/);
  assert.match(dashboardSource, /dashboard\.querySelector\('\.home-share-action'\)\?\.addEventListener\('click',\(\)=>document\.querySelector\('\[data-home-share\]'\)\?\.click\(\)\)/);
  assert.match(dashboardMarkup, /class="home-share-action"[^>]*aria-label="مشاركة التطبيق"/);
});

test('Home navigation audit uses visible dashboard cards and the current Speed Dial assistant action', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const dashboardSource = await readFile(resolve(root, 'www/home-dashboard.js'), 'utf8');
  const accountSource = await readFile(resolve(root, 'www/account.js'), 'utf8');
  const communitySource = await readFile(resolve(root, 'www/community.js'), 'utf8');
  const facilitiesSource = await readFile(resolve(root, 'www/assets/ux-polish.js'), 'utf8');

  assert.match(auditSource, /#homeDashboard \[data-home-destination="services"\]/);
  assert.match(auditSource, /#homeDashboard \[data-home-destination="districts"\]/);
  assert.match(auditSource, /#hubaishQuickFabMenu \[data-speed-dial-action="assistant"\]/);
  assert.match(auditSource, /window\.HubaishCloseQuickFab\?\.\(\)/);
  assert.match(auditSource, /expect\(speedDialWrap\)\.not\.toHaveClass\(\/is-open\/\)/);
  assert.match(auditSource, /speedDialOpenDiagnostics\.wrapClasses\.includes\('is-open'\)/);
  assert.match(auditSource, /speedDialOpenDiagnostics\.menuVisibility!=='visible'/);
  assert.match(auditSource, /speedDialOpenDiagnostics\.menuRect\?\.width/);
  assert.match(auditSource, /#view-services \[data-facilities-panel="health"\]/);
  assert.match(auditSource, /compatibilityTrigger\.click\(\)/);
  assert.doesNotMatch(auditSource, /#view-home \[data-hubaish-portal=/);
  assert.doesNotMatch(auditSource, /await page\.locator\('#view-home \.flagship-shortcut/);
  assert.match(dashboardSource, /dashboard\.querySelectorAll\('\[data-home-destination\]'\)/);
  assert.match(accountSource, /item\.dataset\.speedDialAction='assistant'/);
  assert.match(accountSource, /menu\.append\(toolsGrid,makeAssistantItem\(labels\.assistant\)\)/);
  assert.match(communitySource, /showNearby\('health'\)/);
  assert.match(facilitiesSource, /\['health', 'صحة ومناوبة', 'Health and on-call'\]/);
});

test('runtime audit header colors match the fixed emerald-and-gold palette in both themes', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const refinementCss = await readFile(resolve(root, 'www/light-mode-refinement.css'), 'utf8');
  const dashboardCss = await readFile(resolve(root, 'www/home-dashboard.css'), 'utf8');

  assert.match(refinementCss, /#appHeader\.app-header\s*\{[^}]*background:linear-gradient\(115deg,#063B2C 0%,#084735 100%\)!important/);
  assert.match(refinementCss, /#appHeader :is\(\.app-header-title,\.app-header-subtitle,\.app-header-copy,\.app-header-copy strong,\.app-header-copy small\)\{color:#F5E2A6!important\}/);
  assert.match(refinementCss, /border-bottom:1px solid rgba\(217,180,90,\.38\)!important/);
  assert.match(dashboardCss, /html\[data-theme="dark"\] #appHeader \.app-header-copy \.app-header-subtitle \{color:#E2C578!important\}/);
  assert.match(dashboardCss, /html\[data-theme="light"\] #appHeader \.app-header-copy \.app-header-subtitle \{color:#F5E2A6!important\}/);
  assert.match(auditSource, /palette\.title!=='rgb\(245, 226, 166\)'/);
  assert.match(auditSource, /name==='dark'\?'rgb\(226, 197, 120\)':'rgb\(245, 226, 166\)'/);
  assert.match(auditSource, /palette\.borderBottom\.includes\('217, 180, 90'\)/);
});

test('runtime audit closes the notification overlay before interacting with the floating Speed Dial', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const overlayCss = await readFile(resolve(root, 'www/app-experience-controls.css'), 'utf8');
  const closePanel = auditSource.indexOf("await page.locator('#updatesPanelClose').click()");
  const hiddenPanel = auditSource.indexOf("await page.locator('#updatesPanel').waitFor({state:'hidden',timeout:5000})", closePanel);
  const returnHome = auditSource.indexOf("await page.locator('.nav-btn[data-tab=\"home\"]').click()", hiddenPanel);
  const openFab = auditSource.indexOf("await page.evaluate(() => document.getElementById('hubaishQuickFabToggle')?.click())", returnHome);

  assert.ok(closePanel >= 0);
  assert.ok(hiddenPanel > closePanel);
  assert.ok(returnHome > hiddenPanel);
  assert.ok(openFab > returnHome);
  const fabGeometry = auditSource.indexOf('const fabBox = initialFabDiagnostics.fabRect', returnHome);
  const diagnostics = auditSource.indexOf('const initialFabDiagnostics = await page.evaluate', returnHome);
  const visiblePoll = auditSource.indexOf("await expect(page.locator('#hubaishQuickFabWrap')).toBeVisible", returnHome);
  assert.ok(diagnostics > returnHome && fabGeometry > diagnostics && openFab > fabGeometry && visiblePoll < 0, 'the runtime audit must sample Speed Dial visibility and bounds synchronously before opening the menu');
  assert.match(auditSource, /page\.evaluate\(\(\) => document\.getElementById\('hubaishQuickFabToggle'\)\?\.click\(\)\)/);
  assert.match(auditSource, /speedDialOpenDiagnostics\.ariaExpanded!=='true'/);
  assert.match(overlayCss, /body\.hubaish-overlay-open #hubaishQuickFabWrap/);
});

test('marketplace Playwright publication uses a local authenticated buyer fixture without weakening guest protection', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const marketSource = await readFile(resolve(root, 'www/market.js'), 'utf8');
  const accountSource = await readFile(resolve(root, 'www/account.js'), 'utf8');

  assert.match(marketSource, /const account = window\.HubaishAccount;[\s\S]*?if \(!account\?\.requireLogin\?\.\(\)\)/);
  assert.match(accountSource, /function requireLogin\(\)\{if\(currentUser&&session\)return true;openDialog\(\);return false;\}/);
  assert.match(auditSource, /page\.route\(workerUrl \+ '\/identity\/me'/);
  assert.match(auditSource, /localStorage\.setItem\('hubaish_identity_session_v1','runtime-test-session'\)/);
  assert.match(auditSource, /localStorage\.setItem\('hubaish_identity_user_v1'/);
  assert.match(auditSource, /user\?\.email==='seller@playwright\.invalid'&&user\.type==='seller'&&user\.role==='seller'&&user\.authenticated===true/);
  assert.match(auditSource, /mockedMarketplaceSubmissions\[0\]\.path !== '\/api\/marketplace'/);
  const secondMarketplaceSubmission = auditSource.indexOf("await expect.poll(() => mockedMarketplaceSubmissions.length).toBe(2)");
  const closedDrawer = auditSource.indexOf("await expect(page.locator('dialog.ux-drawer[open]')).toHaveCount(0)", secondMarketplaceSubmission);
  const clearedOverlay = auditSource.indexOf("node.classList.contains('hubaish-overlay-open'))).toBe(false)", secondMarketplaceSubmission);
  const returnHome = auditSource.indexOf("await page.locator('.nav-btn[data-tab=\"home\"]').click()", clearedOverlay);
  const servicesRootReset = auditSource.indexOf("window.HubaishUXServicesBack?.();", returnHome);
  const noVisibleServiceChild = auditSource.indexOf("await expect.poll(() => page.locator('#view-services .ux-services-screen:not([hidden])').count()).toBe(0)", servicesRootReset);
  const contextRestored = auditSource.indexOf("node.classList.contains('is-speed-dial-context-hidden'))).toBe(true)", servicesRootReset);
  const scrollRevealWait = auditSource.indexOf("await expect.poll(() => page.locator('#hubaishQuickFabWrap').evaluate(node =>", contextRestored);
  const fabMeasurement = auditSource.indexOf("const visibleServicesSpeedDial = await page.evaluate", scrollRevealWait);
  assert.ok(secondMarketplaceSubmission >= 0);
  assert.ok(closedDrawer > secondMarketplaceSubmission);
  assert.ok(clearedOverlay > closedDrawer);
  assert.ok(returnHome > clearedOverlay);
  assert.ok(servicesRootReset > returnHome);
  assert.ok(noVisibleServiceChild > servicesRootReset);
  assert.ok(contextRestored > noVisibleServiceChild);
  assert.ok(scrollRevealWait > contextRestored);
  assert.ok(fabMeasurement > scrollRevealWait);
  assert.match(auditSource, /!node\.classList\.contains\('is-scroll-hidden'\)/);
  const scrollStart = auditSource.indexOf("const servicesShortcutScrollTop = await page.locator('#view-services .ux-services-entry')");
  const scrollHideWait = auditSource.indexOf("node.classList.contains('is-scroll-hidden')", scrollStart);
  const scrollReveal = auditSource.indexOf("!node.classList.contains('is-scroll-hidden')", scrollHideWait);
  const restoredSpeedDialCheck = auditSource.indexOf("const restoredServicesSpeedDial = await page.evaluate", scrollReveal);
  assert.ok(scrollStart > fabMeasurement);
  assert.ok(scrollHideWait > scrollStart);
  assert.ok(scrollReveal > scrollHideWait);
  assert.ok(restoredSpeedDialCheck > scrollReveal);
  const normalizeExistingOpen = auditSource.indexOf("if (await servicesSpeedDial.evaluate(node => node.classList.contains('is-open'))) {", restoredSpeedDialCheck);
  const fullyRevealedSpeedDial = auditSource.indexOf("Number(style.opacity) >= 0.99", normalizeExistingOpen);
  assert.ok(normalizeExistingOpen > restoredSpeedDialCheck);
  const openSpeedDialClick = auditSource.indexOf("await servicesSpeedDialToggle.click()", fullyRevealedSpeedDial);
  const expandedSpeedDial = auditSource.indexOf("toHaveAttribute('aria-expanded', 'true')", openSpeedDialClick);
  const speedDialClickProbe = auditSource.indexOf("window.__servicesFabClickProbe", openSpeedDialClick);
  const speedDialProbeAssertion = auditSource.indexOf("servicesFabClickProbe?.buttonClicks !== 1", speedDialClickProbe);
  assert.ok(speedDialClickProbe > openSpeedDialClick);
  assert.ok(speedDialProbeAssertion > speedDialClickProbe);
  const closeSpeedDialClick = auditSource.indexOf("await servicesSpeedDialToggle.click()", expandedSpeedDial);
  const collapsedSpeedDial = auditSource.indexOf("toHaveAttribute('aria-expanded', 'false')", closeSpeedDialClick);
  assert.ok(fullyRevealedSpeedDial > restoredSpeedDialCheck);
  assert.ok(openSpeedDialClick > fullyRevealedSpeedDial);
  assert.ok(expandedSpeedDial > openSpeedDialClick);
  assert.ok(closeSpeedDialClick > expandedSpeedDial);
  assert.ok(collapsedSpeedDial > closeSpeedDialClick);
  assert.ok(auditSource.includes("await expect(servicesSpeedDial).toHaveClass(/is-open/)"));
  assert.ok(auditSource.includes("await expect(servicesSpeedDial).not.toHaveClass(/is-open/)"));
  assert.match(auditSource, /node\.classList\.contains\('is-scroll-hidden'\)\s*\)\)\.toBe\(true\)/);
  assert.match(auditSource, /!node\.classList\.contains\('is-scroll-hidden'\)\s*\)\)\.toBe\(true\)/);
  assert.match(auditSource, /window\.HubaishUXServicesBack\?\.\(\)/);
  assert.match(auditSource, /window\.HubaishCloseQuickFab\?\.\(\)/);
});

test('runtime audit selects the Community activity subtab before checking ReliefWeb', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const openCommunity = auditSource.indexOf("window.HubaishUXOpenServices('community')");
  const communityVisible = auditSource.indexOf("await expect(page.locator('#view-services [data-service-screen=\"community\"]')).toBeVisible()", openCommunity);
  const activityTabClick = auditSource.indexOf("await page.locator('#view-services [data-community-service-tab=\"activity\"]').click()", communityVisible);
  const activityPanelVisible = auditSource.indexOf("await expect(page.locator('#view-services [data-community-service-panel=\"activity\"]')).toBeVisible()", activityTabClick);
  const reliefWebCardVisible = auditSource.indexOf("await page.locator('#reliefwebItems .book-store-card').first().waitFor", activityPanelVisible);
  assert.ok(openCommunity >= 0);
  assert.ok(communityVisible > openCommunity);
  assert.ok(activityTabClick > communityVisible);
  assert.ok(activityPanelVisible > activityTabClick);
  assert.ok(reliefWebCardVisible > activityPanelVisible);
});

test('runtime audit opens the Skills panel before using the job-seeker custom region filter', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const hiddenNativeSelect = auditSource.indexOf("await page.locator('#jobSeekerRegionFilter').selectOption('hubaish_ibb')");
  const openSkills = auditSource.indexOf("window.HubaishJobsSwitchView('skills')");
  const skillsPanelVisible = auditSource.indexOf("data-job-view-panel=\"skills\"]')).toBeVisible()", openSkills);
  const customSelectReady = auditSource.indexOf("await expect(jobSeekerRegion).toHaveAttribute('data-custom-select-ready','true')", skillsPanelVisible);
  const triggerClick = auditSource.indexOf("await jobSeekerRegion.locator('xpath=..').locator('.custom-select-trigger').click()", customSelectReady);
  const optionClick = auditSource.indexOf("await page.locator('.custom-select-backdrop:not([hidden]) .custom-select-option').filter({hasText:'حبيش وإب'}).click()", triggerClick);
  const selectedValue = auditSource.indexOf("await expect(jobSeekerRegion).toHaveValue('hubaish_ibb')", optionClick);
  const openJobs = auditSource.indexOf("window.HubaishJobsSwitchView('jobs')", selectedValue);
  const jobsPanelVisible = auditSource.indexOf("data-job-view-panel=\"jobs\"]')).toBeVisible()", openJobs);
  const officialJobsAssertion = auditSource.indexOf("await expect(page.locator('#officialJobListings .job-open-source-card')).toHaveCount(0)", jobsPanelVisible);
  assert.equal(hiddenNativeSelect, -1);
  assert.ok(openSkills >= 0);
  assert.ok(skillsPanelVisible > openSkills);
  assert.ok(customSelectReady > skillsPanelVisible);
  assert.ok(triggerClick > customSelectReady);
  assert.ok(optionClick > triggerClick);
  assert.ok(selectedValue > optionClick);
  assert.ok(openJobs > selectedValue);
  assert.ok(jobsPanelVisible > openJobs);
  assert.ok(officialJobsAssertion > jobsPanelVisible);
});

test('runtime audit opens the Add panel before hit-testing the announce-job CTA', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const openJobs = auditSource.indexOf("window.HubaishJobsSwitchView('jobs')");
  const openAdd = auditSource.indexOf("window.HubaishJobsSwitchView('add')", openJobs);
  const addPanelVisible = auditSource.indexOf(`data-job-view-panel="add"]')).toBeVisible()`, openAdd);
  const buttonHitTest = auditSource.indexOf('const jobButtonHit', addPanelVisible);
  const buttonClick = auditSource.indexOf('await jobAddButton.click()', buttonHitTest);

  assert.ok(openJobs >= 0);
  assert.ok(openAdd > openJobs);
  assert.ok(addPanelVisible > openAdd);
  assert.ok(buttonHitTest > addPanelVisible);
  assert.ok(buttonClick > buttonHitTest);
});

test('runtime audit checks the current localized mobile header subtitle', async () => {
  const appSource = await readFile(resolve(root, 'www/assets/app.js'), 'utf8');
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const currentSubtitle = '\u062e\u062f\u0645\u0627\u062a \u2022 \u062a\u0631\u0627\u062b \u2022 \u0645\u062c\u062a\u0645\u0639';

  assert.ok(appSource.includes(`appSub: '${currentSubtitle}'`));
  assert.ok(auditSource.includes(`topbarState.subtitle.includes('${currentSubtitle}')`));
});

test('runtime audit opens the visible Heritage places route instead of the hidden legacy subnav', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const openHeritage = auditSource.indexOf(`await page.locator('.nav-btn[data-tab="heritage"]').click()`);
  const heritageVisible = auditSource.indexOf("await page.locator('#view-heritage.active').waitFor", openHeritage);
  const visiblePlacesRoute = auditSource.indexOf(`await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="places"]').click()`, heritageVisible);
  const placesVisible = auditSource.indexOf("await page.locator('#heritagePlacesContent #view-places.active').waitFor", visiblePlacesRoute);
  const hiddenLegacySubnav = auditSource.indexOf(`await page.locator('#view-heritage [data-heritage-pane="places"]').click()`, heritageVisible);

  assert.ok(openHeritage >= 0);
  assert.ok(heritageVisible > openHeritage);
  assert.equal(hiddenLegacySubnav, -1);
  assert.doesNotMatch(auditSource, /await page\.locator\('#view-heritage \[data-heritage-pane=/);
  assert.ok(visiblePlacesRoute > heritageVisible);
  assert.ok(placesVisible > visiblePlacesRoute);
});

test('runtime audit opens More Explore before counting the deferred landmark knowledge cards', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const homeVisible = auditSource.indexOf("await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 10000 });", auditSource.indexOf("await page.locator('#placeFilters [data-pcat=\"all\"]').click()"));
  const openExplore = auditSource.indexOf("await openMorePage(page, 'explore');", homeVisible);
  const exploreVisible = auditSource.indexOf("await expect(page.locator('#view-more [data-more-panel=\"explore\"].active')).toBeVisible()", openExplore);
  const deferredCount = auditSource.indexOf("await expect.poll(() => page.locator('#knowledgeLandmarksList .knowledge-card').count()).toBeGreaterThanOrEqual(15)", exploreVisible);
  const knowledgeCount = auditSource.indexOf("const knowledgeCardCount = await page.locator('#knowledgeLandmarksList .knowledge-card').count()", deferredCount);
  const returnHome = auditSource.indexOf(`await page.locator('.nav-btn[data-tab="home"]').click()`, knowledgeCount);
  const homeRestored = auditSource.indexOf("await page.locator('#view-home.active').waitFor({ state: 'visible', timeout: 5000 })", returnHome);
  const globalSearch = auditSource.indexOf("await globalSearch.fill(query)", homeRestored);

  assert.ok(homeVisible >= 0);
  assert.ok(openExplore > homeVisible);
  assert.ok(exploreVisible > openExplore);
  assert.ok(deferredCount > exploreVisible);
  assert.ok(knowledgeCount > deferredCount);
  assert.ok(returnHome > knowledgeCount);
  assert.ok(homeRestored > returnHome);
  assert.ok(globalSearch > homeRestored);
});

test('runtime audit follows the separate library catalog and interactive reader routes', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const openLibrary = auditSource.indexOf("const libraryTab =");
  const catalogEntry = auditSource.indexOf(`data-library-entry="catalog"`, openLibrary);
  const catalogVisible = auditSource.indexOf("await expect(page.locator('#hubaishDigitalLibrary')).toBeVisible()", catalogEntry);
  const catalogBack = auditSource.indexOf("await libraryCatalogBack.click()", catalogVisible);
  const entryHubRestored = auditSource.indexOf("await expect(libraryEntryHub).toBeVisible()", catalogBack);
  const readerEntry = auditSource.indexOf(`data-library-entry="reader"`, entryHubRestored);
  const readerVisible = auditSource.indexOf("await expect(page.locator('#libraryReader')).toBeVisible()", readerEntry);
  const readerTabsVisible = auditSource.indexOf("await page.locator('#librarySectionTabs [data-library-section]').first().waitFor", readerVisible);

  assert.ok(openLibrary >= 0);
  assert.ok(catalogEntry > openLibrary);
  assert.ok(catalogVisible > catalogEntry);
  assert.ok(catalogBack > catalogVisible);
  assert.ok(entryHubRestored > catalogBack);
  assert.ok(readerEntry > entryHubRestored);
  assert.ok(readerVisible > readerEntry);
  assert.ok(readerTabsVisible > readerVisible);
});


test('Heritage library child routes keep their shared shell visible and hide only inactive sections', async () => {
  const appSource = await readFile(resolve(root, 'www/app.js'), 'utf8');
  const start = appSource.indexOf("const library = document.getElementById('heritageLibraryContent');");
  const end = appSource.indexOf("if (route === 'gallery') mountHeritageGallery();", start);
  const routeBlock = appSource.slice(start, end);

  assert.ok(start >= 0);
  assert.ok(end > start);
  assert.match(routeBlock, /const shell = library\.querySelector\('\.library-shell'\);/);
  assert.match(routeBlock, /const catalog = shell\?\.querySelector\(':scope > \.library-section:first-child'\);/);
  assert.match(routeBlock, /if \(shell\) shell\.hidden = !isLibraryChild;/);
  assert.match(routeBlock, /if \(catalog\) catalog\.hidden = route !== 'library-catalog';/);
  assert.match(routeBlock, /if \(reader\) reader\.hidden = route !== 'library-reader';/);
  assert.match(routeBlock, /if \(districtSection\) districtSection\.hidden = route !== 'library-districts';/);
  assert.doesNotMatch(routeBlock, /const catalog = document\.getElementById\('hubaishDigitalLibrary'\)/);
});


test('runtime audit opens the Atlas subroute before scrolling its deferred factbook panel', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const districtsRoute = auditSource.indexOf(`await page.locator('#view-heritage .heritage-shortcut[data-heritage-route="districts"]').click()`);
  const districtsVisible = auditSource.indexOf("await page.locator('#heritageDistrictsContent:not([hidden])').waitFor", districtsRoute);
  const openAtlas = auditSource.indexOf("await page.locator('#heritageDistrictsContent [data-heritage-open-atlas]').click()", districtsVisible);
  const atlasVisible = auditSource.indexOf("await page.locator('#districtAtlas').waitFor({ state: 'visible', timeout: 5000 })", openAtlas);
  const atlasScroll = auditSource.indexOf("await page.locator('#districtAtlas').scrollIntoViewIfNeeded()", atlasVisible);

  assert.ok(districtsRoute >= 0);
  assert.ok(districtsVisible > districtsRoute);
  assert.ok(openAtlas > districtsVisible);
  assert.ok(atlasVisible > openAtlas);
  assert.ok(atlasScroll > atlasVisible);
});

test('openMorePage clicks Back only inside the currently active More child panel', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const helperStart = auditSource.indexOf('async function openMorePage');
  const helperEnd = auditSource.indexOf('\nasync function checkWorker', helperStart);
  const helper = auditSource.slice(helperStart, helperEnd);

  assert.ok(helperStart >= 0);
  assert.ok(helperEnd > helperStart);
  assert.match(helper, /const backButton = view\.locator\('\[data-more-panel="' \+ current \+ '"\] \.more-page-back'\);/);
  assert.match(helper, /await backButton\.click\(\);/);
  assert.doesNotMatch(helper, /view\.locator\('\.more-page-back'\)\.click\(\)/);
});

test('runtime audit restores the Services entry state before opening Facilities after prior nested navigation', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const servicesNav = auditSource.indexOf(`await page.locator('.nav-btn[data-tab="services"]').click()`);
  const servicesVisible = auditSource.indexOf("await servicesPane.waitFor({state:'visible',timeout:5000})", servicesNav);
  const resetNestedScreen = auditSource.indexOf("window.HubaishUXServicesBack?.()", servicesVisible);
  const entryVisible = auditSource.indexOf("await expect(page.locator('#view-services .ux-services-entry')).toBeVisible()", resetNestedScreen);
  const facilitiesVisible = auditSource.indexOf("await expect(facilitiesEntry).toBeVisible()", entryVisible);
  const facilitiesClick = auditSource.indexOf("await facilitiesEntry.click()", facilitiesVisible);
  const facilitiesScreen = auditSource.indexOf(`await expect(page.locator('#view-services [data-service-screen="facilities"]')).toBeVisible()`, facilitiesClick);

  assert.ok(servicesNav >= 0);
  assert.ok(servicesVisible > servicesNav);
  assert.ok(resetNestedScreen > servicesVisible);
  assert.ok(entryVisible > resetNestedScreen);
  assert.ok(facilitiesVisible > entryVisible);
  assert.ok(facilitiesClick > facilitiesVisible);
  assert.ok(facilitiesScreen > facilitiesClick);
});

test('runtime audit switches to the Education facilities tab before opening its service contribution trigger', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const mapChecks = auditSource.indexOf("for(const [id,coordinates] of expectedFacilityPoints)");
  const educationTab = auditSource.indexOf(`await page.locator('#view-services [data-facilities-tab="education"]').click()`, mapChecks);
  const educationVisible = auditSource.indexOf(`await expect(page.locator('#view-services [data-facilities-panel="education"]')).toBeVisible()`, educationTab);
  const contributionVisible = auditSource.indexOf("await expect(page.locator('#openServiceContribution')).toBeVisible()", educationVisible);
  const contributionClick = auditSource.indexOf("await page.locator('#openServiceContribution').click()", contributionVisible);

  assert.ok(mapChecks >= 0);
  assert.ok(educationTab > mapChecks);
  assert.ok(educationVisible > educationTab);
  assert.ok(contributionVisible > educationVisible);
  assert.ok(contributionClick > contributionVisible);
});

test('openMorePage dismisses the visible header language menu before tapping More Back', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const helperStart = auditSource.indexOf('async function openMorePage');
  const helperEnd = auditSource.indexOf('\nasync function checkWorker', helperStart);
  const helper = auditSource.slice(helperStart, helperEnd);
  const languageVisible = helper.indexOf("if (await languageMenu.isVisible())");
  const closeLanguage = helper.indexOf("await page.locator('#languagePickerButton').click()", languageVisible);
  const languageHidden = helper.indexOf("await languageMenu.waitFor({ state: 'hidden', timeout: 3000 })", closeLanguage);
  const backClick = helper.indexOf("await backButton.click()", languageHidden);

  assert.ok(helperStart >= 0);
  assert.ok(helperEnd > helperStart);
  assert.ok(languageVisible >= 0);
  assert.ok(closeLanguage > languageVisible);
  assert.ok(languageHidden > closeLanguage);
  assert.ok(backClick > languageHidden);
});

test('openMorePage centers the nested Back control in the viewport before a real click', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const helperStart = auditSource.indexOf('async function openMorePage');
  const helperEnd = auditSource.indexOf('\nasync function checkWorker', helperStart);
  const helper = auditSource.slice(helperStart, helperEnd);
  const backControl = helper.indexOf('const backButton = view.locator(');
  const centerScroll = helper.indexOf("node.scrollIntoView({ block: 'start', inline: 'nearest', behavior: 'instant' })", backControl);
  const realClick = helper.indexOf("await backButton.click()", centerScroll);

  assert.ok(helperStart >= 0);
  assert.ok(helperEnd > helperStart);
  assert.ok(backControl >= 0);
  assert.ok(helper.indexOf("node.style.scrollMarginTop = (headerHeight + 24) + 'px'", backControl) > backControl);
  assert.ok(centerScroll > backControl);
  assert.ok(realClick > centerScroll);
  assert.doesNotMatch(helper, /backButton\.click\(\{\s*force:\s*true/);
});

test('runtime audit restores the Services root before opening community contribution cards from a nested service screen', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const cardClickPattern = /await page\.locator\('#view-services \.ux-services-entry-card\[data-services-open="community"\]'\)\.click\(\);/g;
  const cardClicks = [...auditSource.matchAll(cardClickPattern)];

  assert.equal(cardClicks.length, 2, 'both community contribution routes should be covered');
  for (const match of cardClicks) {
    const preceding = auditSource.slice(Math.max(0, match.index - 650), match.index);
    const backReset = preceding.lastIndexOf('window.HubaishUXServicesBack?.()');
    const rootVisible = preceding.lastIndexOf("await expect(page.locator('#view-services .ux-services-entry')).toBeVisible()");

    assert.ok(backReset >= 0, 'nested Services pages are returned to the entry grid');
    assert.ok(rootVisible > backReset, 'entry grid visibility is checked after returning');
  }
});

test('runtime audit selects the Contributions subtab before opening community forms', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const routeMarker = '// Exercise four fast modal submissions from the community service tab. Requests are mocked.';
  const routeStart = auditSource.indexOf(routeMarker);
  const routeEnd = auditSource.indexOf("await page.locator('#view-more.active')", routeStart);
  const route = auditSource.slice(routeStart, routeEnd);
  const communityOpens = [...route.matchAll(/await page\.locator\('#view-services \.ux-services-entry-card\[data-services-open="community"\]'\)\.click\(\);/g)];
  const contributeSelects = [...route.matchAll(/await page\.locator\('#view-services \[data-community-service-tab="contribute"\]'\)\.click\(\);/g)];
  const contributeVisible = [...route.matchAll(/await expect\(page\.locator\('#view-services \[data-community-service-panel="contribute"\]'\)\)\.toBeVisible\(\);/g)];

  assert.ok(routeStart >= 0);
  assert.ok(routeEnd > routeStart);
  assert.equal(communityOpens.length, 2);
  assert.equal(contributeSelects.length, 2);
  assert.equal(contributeVisible.length, 2);

  for (let index = 0; index < communityOpens.length; index += 1) {
    const openAt = communityOpens[index].index;
    const selectAt = contributeSelects[index].index;
    const visibleAt = contributeVisible[index].index;
    assert.ok(selectAt > openAt, 'Contributions is selected after opening the Community service');
    assert.ok(visibleAt > selectAt, 'the Contributions panel is confirmed visible before using its form controls');
  }
});

test('final Speed Dial runtime audit measures the active page, the real toggle and a guaranteed scroll event', async () => {
  const auditSource = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const start = auditSource.indexOf('  const fabScrollPrep = await page.evaluate(() => {');
  const end = auditSource.indexOf('  const fabRestored=await page.locator', start);
  const restoreEnd = auditSource.indexOf('  const instantTabs=', end);
  const block = auditSource.slice(start, end);
  const restoreBlock = auditSource.slice(end, restoreEnd);

  assert.ok(start >= 0);
  assert.ok(end > start);
  assert.ok(restoreEnd > end);
  assert.match(auditSource, /const fabScrollPrep = await page\.evaluate\(\(\) =>/);
  assert.match(block, /const activeView=main\?\.querySelector\('\.view-section\.active'\)/);
  assert.match(block, /getComputedStyle\(activeView\)\.paddingBottom/);
  assert.match(block, /getElementById\('hubaishQuickFabToggle'\)/);
  assert.match(block, /data-runtime-scroll-spacer/);
  assert.match(block, /await expect\.poll\(\(\) => page\.evaluate\(\(\) => window\.scrollY > 0\)\)\.toBe\(true\)/);
  assert.match(block, /await expect\.poll\(\(\) => page\.locator\('#hubaishQuickFabWrap'\)\.evaluate\(node => \{[\s\S]*?node\.classList\.contains\('is-scroll-hidden'\)[\s\S]*?wrapStyle\.visibility==='hidden'[\s\S]*?wrapStyle\.pointerEvents==='none'[\s\S]*?toggleStyle\?\.pointerEvents==='none'[\s\S]*?\}\)\)\.toBe\(true\)/);
  assert.match(block, /toggleStyle\?\.pointerEvents==='none'/);
  assert.match(block, /data-runtime-scroll-spacer/);
  assert.match(block, /getComputedStyle\(toggle\)\.pointerEvents==='auto'/);
  assert.doesNotMatch(block, /fab\?\.querySelector\('button'\)/);
  assert.doesNotMatch(block, /getComputedStyle\(main\)\.paddingBottom/);
  assert.match(restoreBlock, /node\.querySelector\('\.hubaish-quick-fab-toggle'\)/);
  assert.match(restoreBlock, /togglePointerEvents/);
  assert.match(restoreBlock, /data-runtime-scroll-spacer/);
});

test('runtime audit returns to Home before measuring the initial Speed Dial after restored-tab startup', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const boot = source.indexOf('const assistantBoot = await page.evaluate(() => ({');
  const diagnostics = source.indexOf('const initialFabDiagnostics = await page.evaluate', boot);
  const fabVisible = source.indexOf('fabVisible:Boolean(wrap&&style?.visibility===\'visible\'', diagnostics);
  const homeNav = source.indexOf("await page.locator('.nav-btn[data-tab=\"home\"]').click();", boot);
  const homeReady = source.indexOf("await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});", homeNav);
  const scrollReset = source.indexOf("window.scrollTo({top:0,behavior:'instant'})", homeReady);
  const scrollEndSignal = source.indexOf("window.dispatchEvent(new Event('scrollend'))", scrollReset);
  const fabSettled = source.indexOf("getComputedStyle(wrap).visibility==='visible'", scrollEndSignal);
  assert.ok(boot >= 0 && homeNav > boot && homeReady > homeNav &&
    scrollReset > homeReady && scrollEndSignal > scrollReset &&
    fabSettled > scrollEndSignal && fabVisible > fabSettled,
    'restored nested-tab state must finish scrollend auto-hide before initial Speed Dial checks');
});

test('initial Speed Dial geometry is sampled synchronously instead of polling through auto-hide', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const diagnostics = source.indexOf("const initialFabDiagnostics = await page.evaluate");
  const geometry = source.indexOf("const fabBox = initialFabDiagnostics.fabRect", diagnostics);
  const firstFabPoll = source.indexOf("await expect(page.locator('#hubaishQuickFabWrap')).toBeVisible", diagnostics);
  assert.ok(diagnostics >= 0 && geometry > diagnostics && firstFabPoll < 0,
    'initial visibility and bounds must be sampled in one browser frame because the auto-hide timer may hide the FAB during a Playwright visibility poll');
});

test('runtime audit dismisses the first-run Hoopoe guide before Speed Dial geometry checks', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const helperStart = source.indexOf('async function dismissHoopoeGuide(page)');
  const helperClose = source.indexOf("activeLayer.locator('.hoopoe-guide-bubble:not([hidden]) .hoopoe-guide-close')", helperStart);
  const helperWait = source.indexOf('await page.waitForFunction(()=>{', helperClose);
  assert.ok(source.includes("layer.classList.contains('is-interactive')"), 'guide dismissal must track the pointer-intercepting overlay state');
  assert.ok(source.includes('performance.now()-window.__qaHoopoeInactiveSince>=900'));
  assert.ok(source.includes('timeout:2500,polling:100'));
  assert.match(source, /for\(let attempt=0;attempt<4;attempt\+\+\)/);
  assert.match(source, /await dismissHoopoeGuide\(page\);\s*const size = await page\.evaluate/);
  assert.match(source, /window\.HubaishHoopoeGuide\?\.back\?\.\(\)/);
  const homeReady = source.indexOf("await page.locator('#view-home.active').waitFor({state:'visible',timeout:5000});");
  const firstDismiss = source.indexOf('await dismissHoopoeGuide(page);', homeReady);
  const fabDiagnostics = source.indexOf('const initialFabDiagnostics = await page.evaluate', firstDismiss);
  const serviceClose = source.indexOf("await expect(serviceDrawer).toHaveCount(0);");
  const serviceDismiss = source.indexOf('await dismissHoopoeGuide(page);', serviceClose);
  const moreNavigation = source.indexOf("await page.locator('.nav-btn[data-tab=\"more\"]').click();", serviceDismiss);
  assert.ok(helperStart>=0 && helperClose>helperStart && helperWait>helperClose &&
    homeReady>0 && firstDismiss>homeReady && fabDiagnostics>firstDismiss &&
    serviceClose>0 && serviceDismiss>serviceClose && moreNavigation>serviceDismiss,
    'the runtime audit must dismiss first-run and service-context Hoopoe bubbles before FAB and tab-navigation checks');
});

test('runtime audit explicitly stubs ImageKit upload-auth as not configured so visitor photos use the local Worker fallback', async () => {
  const audit = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const cloud = await readFile(resolve(root, 'www/github-cms.js'), 'utf8');
  assert.ok(audit.includes("page.route(workerUrl + '/public/photo-submissions/upload-auth'"));
  assert.match(audit, /code:\s*'IMAGEKIT_SETUP_REQUIRED'/);
  assert.ok(audit.includes("page.route(workerUrl + '/public/photo-submissions'"));
  assert.match(cloud, /if\(authBody\.code==='IMAGEKIT_SETUP_REQUIRED'\)return null/);
  assert.match(cloud, /const url=DEFAULT_WORKER_URL\+'\/public\/photo-submissions'/);
});

test('runtime audit dismisses the gallery-context Hoopoe bubble before changing language', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const galleryOpen = source.indexOf("await openMorePage(page, 'gallery');");
  const guideDismiss = source.indexOf('await dismissHoopoeGuide(page);', galleryOpen);
  const languagePicker = source.indexOf("await page.locator('#languagePickerButton').click();", guideDismiss);
  assert.ok(galleryOpen >= 0 && guideDismiss > galleryOpen && languagePicker > guideDismiss,
    'the gallery-context Hoopoe tutorial must be dismissed before language-picker clicks');
});

test('runtime audit selects video mode and expects a safe rejection when ImageKit is not configured', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const videoStart = source.indexOf("const visitorVideoForm = page.locator('#photoContributionForm')");
  const videoEnd = source.indexOf("await page.locator('#contributionModalClose').click();", videoStart);
  const videoBlock = source.slice(videoStart, videoEnd);
  assert.ok(videoBlock.includes(".selectOption('video')"));
  assert.match(videoBlock, /toContainText\('[^']+',\s*\{timeout:10000\}\)/);
  assert.match(source, /const videoPayload=mockedVisitorMedia\.find\(item=>item\.mediaType==='video'\);[\s\S]*?if\(!videoPayload\?\.attachment\?\.dataUrl\?\.startsWith\('data:video\/'\)[\s\S]*?Visitor video must be submitted as an attributed, rights-cleared item for moderator review/);
  assert.doesNotMatch(source, /expectedVisitorVideo/);
});

test('runtime audit dismisses the English-context Hoopoe bubble before switching the gallery back to Arabic', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const englishReady = source.indexOf("await page.waitForFunction(()=>document.documentElement.lang.toLowerCase()==='en'");
  const guideDismiss = source.indexOf('await dismissHoopoeGuide(page);', englishReady);
  const arabicPicker = source.indexOf("await page.locator('#languagePickerButton').click();", guideDismiss);
  assert.ok(englishReady >= 0 && guideDismiss > englishReady && arabicPicker > guideDismiss,
    'the localized Hoopoe tour must be dismissed before the second language-picker interaction');
});

test('gallery visitor media audit resets the shared form to photo before checking its accepted file type', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const start = source.indexOf('const galleryVisitorForm = page.locator');
  const photoSelection = source.indexOf(`await galleryVisitorForm.locator('[name="mediaType"]').selectOption('photo')`, start);
  const photoAccept = source.indexOf("toHaveAttribute('accept', 'image/jpeg,image/png,image/webp')", start);
  assert.ok(start >= 0 && photoSelection > start && photoAccept > photoSelection,
    'a shared visitor form must select photo mode before asserting the photo file filter after a prior video-mode test');
});

test('runtime UI audit seeds the documented completed Hoopoe tour state so layout checks are not blocked by first-run onboarding', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  assert.ok(source.includes("localStorage.setItem('hubaish_hoopoe_tour_v1','completed')"));
  assert.ok(source.includes('behavior is covered separately by the dedicated Hoopoe tests.'));
});

test('runtime audit drains offline request events after reconnect and ignores the expected missing ImageKit setup response', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const reconnect = source.indexOf('await context.setOffline(false);');
  const grace = source.indexOf('await page.waitForTimeout(1500);', reconnect);
  const errors = source.indexOf('const unexpectedRequestFailures', grace);
  assert.ok(reconnect >= 0 && grace > reconnect && errors > grace,
    'offline request listeners must remain in intentionalOffline mode until delayed Chromium events drain');
  assert.match(source, /endsWith\('\/public\/photo-submissions\/upload-auth'\)&&response\.status\(\)===503/);
});

test('runtime UI audit stubs ancillary CMS reads and client-error telemetry while preserving direct live Worker checks', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  for (const route of [
    '/public/app-config',
    '/public/app-content**',
    '/api/service-faults',
    '/api/client-error'
  ]) assert.ok(source.includes("page.route(workerUrl + '" + route + "'"));
  assert.match(source, /direct Worker health checks[\s\S]*?official origin/);
});

test('runtime audit serves the tracked live-content snapshot and clears stale knowledge caches only in the browser fixture', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  assert.ok(source.includes("workerAuditFixture: {"));
  assert.ok(source.includes("knowledgeLive: JSON.parse(await readFile(resolve(root,'www/data/live-content.json'),'utf8'))"));
  assert.ok(source.includes("await page.addInitScript((fixtureBundle) =>"));
  assert.ok(source.includes("const {exchangeRateFixture,workerAuditFixture}=fixtureBundle"));
  assert.ok(source.includes("requestUrl.pathname === '/data/live-content.json'"));
  assert.ok(source.includes("key.startsWith('hubaish_knowledge_v1')"));
  assert.ok(source.includes("key.startsWith('hubaish.api-cache.v1:')"));
});

test('gallery browser fixture serves the synthetic photo over local HTTP instead of a data URL', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  assert.ok(source.includes("baseUrl+'/assets/images/hudhud-mascot.webp'"));
  assert.ok(source.includes("baseUrl + '/assets/images/hudhud-mascot.webp'"));
  assert.doesNotMatch(source, /data:image\/png;base64,' \+ galleryTestPhoto/);
});

test('runtime audit ignores only the browser console 503 caused by the expected unconfigured ImageKit auth fixture', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  assert.ok(source.includes("let expectedImageKitSetupResponses = 0;"));
  assert.ok(source.includes("message.text().includes('status of 503')"));
  assert.ok(source.includes("expectedImageKitSetupResponses-=1;"));
  assert.ok(source.includes("expectedImageKitSetupResponses+=1;"));
});

test('runtime audit returns gallery photo/video records from its Worker fetch fixture', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  assert.ok(source.includes("const liveContentAuditFixture=JSON.parse(await readFile(resolve(root,'www/data/live-content.json'),'utf8'))"));
  assert.ok(source.includes("'/api/live-content': {status:200,body:{content:liveContentAuditFixture,updatedAt:liveContentAuditFixture.updatedAt}}"));
  assert.ok(source.includes("id:'runtime-gallery-photo-test'"));
  assert.ok(source.includes("id:'runtime-gallery-video-test'"));
});

test('gallery audit resets the active media filter to All before checking the photo and video fixtures', async () => {
  const source = await readFile(resolve(root, 'scripts/audit-runtime.mjs'), 'utf8');
  const galleryBlock = source.indexOf('// Gallery must hide the withdrawn Marwaha image');
  const allFilter = source.indexOf('data-gallery-filter', galleryBlock);
  const totalCount = source.indexOf("const galleryCards = page.locator('#heritageGalleryGrid .heritage-gallery-card')", allFilter);
  assert.ok(galleryBlock >= 0 && allFilter > galleryBlock && totalCount > allFilter,
    'the gallery must be reset to All after previous video/photo tests before asserting both fixture cards');
});
