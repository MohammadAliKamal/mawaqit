// Local browser regressions for the bundled iOS page, with a mock WKScriptMessageHandler.
// Requires playwright-core and Chromium. Set CHROME to the Chromium executable.
// This cannot test CLLocationManager, Apple VoiceOver or the notification center itself.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');

const repo = path.resolve(__dirname, '..');
const city = { kuwait: [29.3759, 47.9774], jahra: [29.3375, 47.6581], wafra: [28.63917, 47.93056], ahmadi: [29.0769, 48.0838], dubai: [25.2048, 55.2708], riyadh: [24.7136, 46.6753] };

function traceOrder(tree, before, last) {
  const lines = tree.trim().split('\n');
  return lines[0].includes(before) && lines.at(-1).includes(last);
}

async function run() {
  const staticTypes = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
  const files = ['index.html', 'app.js', 'calc.js', 'app.css'];
  const server = http.createServer(async (req, res) => {
    const name = req.url.slice(1) || 'index.html';
    if (!files.includes(name)) { res.writeHead(404).end(); return; }
    res.writeHead(200, {'Content-Type': `${staticTypes[path.extname(name)]}; charset=UTF-8`});
    res.end(await fs.readFile(path.join(repo, name)));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  let browser;
  try {
    browser = await chromium.launch({executablePath: process.env.CHROME, args:['--no-sandbox']});
    const context = await browser.newContext({viewport:{width:390,height:844}, timezoneId:'Asia/Kuwait', locale:'en-US', serviceWorkers:'block'});
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error));
    await page.addInitScript(() => {
      window.__mqAppLanguage = 'ar'; // Deliberately differs from browser locale.
      window.__mqArabicDevice = true;
      window.webkit = {messageHandlers:{MQA:{postMessage: (message) => window.sent.push(message)}}};
      window.sent = [];
      localStorage.setItem('mq.settings', JSON.stringify({sfx:false}));
    });
    await page.goto(`http://127.0.0.1:${server.address().port}`);
    const id = () => page.evaluate(() => window.sent.filter(m => m.cmd === 'gpsStart').at(-1).id);
    const state = () => page.evaluate(() => window.__mq.state());
    const displayed = () => page.locator('#carousel .tm').allTextContents();
    let request = await id();
    const fix = (coord, token = request, age = 0, error = null) => page.evaluate(([k, p, delta, err]) => window.__mqGPS(k, ...p, Date.now() - delta, err), [token, coord, age, error]);
    await page.waitForFunction(() => window.sent.some(m => m.cmd === 'language' && m.lang === 'ar'));
    assert.equal(await page.locator('html').getAttribute('dir'), 'rtl');
    assert.equal(await page.locator('html').getAttribute('lang'), 'ar');
    assert.ok(await page.locator('#locWarning').isVisible());
    assert.ok(!(await page.evaluate(() => window.sent.some(m => m.cmd === 'schedule'))));
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-ar-pending.png')});
    await fix(city.kuwait, request, 120000);
    assert.equal((await state()).loc.pending, true, 'ignore stale cached GPS');
    await fix(city.kuwait);
    assert.equal((await state()).loc.name, 'مدينة الكويت');
    assert.ok(!(await page.locator('#locWarning').isVisible()));
    const kuwait = await displayed();
    await page.waitForFunction(() => window.sent.filter(m => m.cmd === 'schedule').length === 1);
    const kuwaitAlarms = await page.evaluate(() => window.sent.filter(m => m.cmd === 'schedule').at(-1).json);
    await fix(city.jahra);
    assert.equal((await state()).loc.name, 'الجهراء');
    assert.notDeepEqual(await displayed(), kuwait, 'local Kuwait preset reacts to a fresh Jahra fix');
    await page.waitForFunction(previous => window.sent.filter(m => m.cmd === 'schedule').at(-1)?.json !== previous, kuwaitAlarms);
    await page.evaluate(id => {
      window.__mqGPSAwait(id); // simulate app entering foreground again
      const f = window.__mq.S.lastLoc;
      window.__mqGPS(id, f.lat, f.lon, f.fixTs, null); // a duplicate fix cannot resolve the pending refresh
    }, request);
    assert.ok(await page.locator('#locWarning').isVisible());
    await fix(city.dubai);
    assert.equal((await state()).loc.name, 'دبي');
    assert.notDeepEqual(await displayed(), kuwait, 'coordinates and six displayed times recalculate abroad');
    await page.waitForFunction(previous => window.sent.filter(m => m.cmd === 'schedule').at(-1)?.json !== previous, kuwaitAlarms);
    const d = await state();
    await fix(city.jahra, request, 5000);
    assert.equal((await state()).loc.name, d.loc.name, 'ignore an out-of-order fix');
    await fix(city.dubai, request, 0, 'failed');
    assert.ok(await page.locator('#locWarning').isVisible());
    assert.match(await page.locator('#locWarning').textContent(), /دبي/);
    await fix(city.dubai);
    assert.ok(!(await page.locator('#locWarning').isVisible()));

    // Switch location mode through the production UI; an old native reply can't override it.
    await page.locator('#cityBtn').click();
    await page.locator('#s-locmode .opt').nth(1).click();
    assert.equal(await page.evaluate(() => window.__mq.S.locMode), 'city');
    assert.ok(await page.evaluate(t => window.sent.some(m => m.cmd === 'gpsStop' && m.id === t), request));
    await fix(city.riyadh);
    assert.equal((await state()).loc.name, 'مدينة الكويت');
    await page.locator('#s-locmode .opt').nth(0).click();
    const old = request;
    request = await id();
    assert.notEqual(request, old);
    assert.ok(await page.evaluate(t => window.sent.find(m => m.id === t).lastFixMs === window.__mq.S.lastLoc.fixTs, request));
    await fix(city.riyadh, old);
    assert.equal((await state()).loc.name, 'دبي');
    await fix(city.riyadh);
    assert.equal((await state()).loc.name, 'الرياض');
    await page.locator('#sub-back').click();
    await page.locator('#m-display').click();
    await page.locator('#s-lang .opt').nth(2).click();
    assert.equal(await page.locator('html').getAttribute('dir'), 'ltr');
    assert.equal(await page.locator('html').getAttribute('lang'), 'en');
    assert.ok(await page.evaluate(() => window.sent.some(m => m.cmd === 'language' && m.lang === 'en')));
    assert.ok(!(await page.locator('#tabs').isVisible()));
    await page.locator('#sub-back').click();
    assert.ok(await page.locator('#tabs').isVisible());
    await page.locator('#t-times').click();
    const tabOrder = () => page.locator('#tabs button').evaluateAll(els => Object.fromEntries(els.map(el => [el.id, el.getBoundingClientRect().left])));
    let order = await tabOrder();
    assert.ok(order['t-times'] < order['t-qibla'] && order['t-qibla'] < order['t-settings']);
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-en-ready.png')});
    await page.locator('#t-settings').click();
    await page.locator('#m-display').click();
    await page.locator('#s-lang .opt').nth(1).click();
    await page.locator('#sub-back').click();
    await page.locator('#t-times').click();
    order = await tabOrder();
    assert.ok(order['t-times'] > order['t-qibla'] && order['t-qibla'] > order['t-settings']);
    assert.equal(await page.evaluate(() => window.__mqSwipeDir('left')), -1, 'existing Arabic day navigation behavior preserved, separate from one-finger VoiceOver');
    assert.ok(await page.locator('html').evaluate(el => el.classList.contains('ios-ar-device')));
    // Preserve the shipping Arabic city placement, regardless of the native language bridge.
    const cityX = await page.locator('#cityBtn').evaluate(b => b.getBoundingClientRect().left);
    assert.ok(cityX < 50, 'Arabic device city button remains near the upper left');
    const evening = (await state()).today.t.maghrib;
    const spoken = page.locator('#countText');
    await page.evaluate(() => {
      window.savedPrayer = document.querySelector('button[data-k="maghrib"]');
      window.savedDate = document.querySelector('.dayhead h2');
      window.savedPrayer.focus();
    });
    const freeze = async (time, text) => {
      await page.clock.setFixedTime(new Date(time));
      await page.waitForFunction(expected => document.querySelector('#countText').textContent === expected, text);
    };
    await freeze(evening - 81_000, 'باقي دقيقة و٢١ ثانية');
    assert.equal(await spoken.textContent(), 'باقي دقيقة و٢١ ثانية');
    assert.equal(await spoken.getAttribute('aria-hidden'), null);
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-ar-remaining.png')});
    assert.equal(await page.locator('#countVis').getAttribute('role'), null);
    assert.equal(await spoken.evaluate(x => x.closest('[aria-live]')), null);
    assert.match(await page.locator('#heroInfo').ariaSnapshot(), /باقي دقيقة و٢١ ثانية/);
    assert.doesNotMatch(await page.locator('#heroInfo').ariaSnapshot(), /img|٠:٠١:٢١/);
    await page.evaluate(() => { window.savedCountdown = document.querySelector('#countText').firstChild; });
    await freeze(evening - 60_000, 'باقي دقيقة و٠ ثانية');
    await freeze(evening - 1_000, 'باقي ثانية');
    await freeze(evening, 'حان وقت الأذان الآن (٠ ثانية)');
    assert.equal(await page.evaluate(() => document.activeElement === window.savedPrayer), true);
    await page.evaluate(() => window.savedDate.focus());
    await page.locator('#countText').dispatchEvent('click');
    await page.locator('.dayhead h2').dispatchEvent('dblclick');
    await freeze(evening + (29 * 60 + 15) * 1000, '٢٩ دقيقة و١٥ ثانية مضت على الأذان');
    assert.equal(await page.locator('#countText').textContent(), '٢٩ دقيقة و١٥ ثانية مضت على الأذان');
    assert.ok(await page.locator('#countVis').evaluate(e => e.classList.contains('elapsed')));
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-ar-elapsed.png')});
    await page.clock.setFixedTime(new Date(evening + 30 * 60 * 1000));
    await page.waitForFunction(() => !document.querySelector('#countVis').classList.contains('elapsed'));
    assert.equal(await page.evaluate(() => document.activeElement === window.savedDate && document.querySelector('button[data-k="maghrib"]') === window.savedPrayer && document.querySelector('#countText').firstChild === window.savedCountdown), true);
    await page.locator('#t-settings').click();
    await page.locator('#m-display').click();
    await page.locator('#s-lang .opt').nth(2).click();
    assert.equal(await page.locator('#s-lang .opt').nth(2).evaluate(e => document.activeElement === e), true);
    await page.locator('#sub-back').click();
    await page.locator('#m-muezzin').click();
    await page.locator('.mzs').nth(0).click();
    assert.equal(await page.locator('.mzs').nth(0).getAttribute('aria-checked'), 'true');
    await page.locator('#sub-back').click();
    await page.locator('#m-offsets').click();
    await page.locator('#s-off-fajrp').click();
    assert.equal(await page.locator('#s-off-fajrp').evaluate(e => document.activeElement === e), true);
    assert.match(await page.locator('#s-off-fajro').textContent(), /\+1/);
    assert.equal(await page.locator('#s-off-fajro').getAttribute('aria-live'), null);
    await page.locator('#s-offreset').click();
    assert.equal(await page.locator('#live').textContent(), '');
    assert.ok(!(await page.locator('#alert').isVisible()));
    await page.locator('#sub-back').click();
    await page.locator('#t-times').click();
    await freeze(evening - 81_000, '1 minute and 21 seconds remaining');
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-en-remaining.png')});
    await freeze(evening - 60_000, '1 minute and 0 seconds remaining');
    await freeze(evening - 1_000, '1 second remaining');
    await freeze(evening, 'Adhan time now (0 seconds)');
    await freeze(evening + 123_000, 'Adhan was 2 minutes and 3 seconds ago');
    if (process.env.MQ_SCREENSHOTS) await page.screenshot({path: path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-en-elapsed.png')});
    for (const deviceArabic of [true, false]) {
      const pairContext = await browser.newContext({viewport:{width:390,height:844}, timezoneId:'Asia/Kuwait', locale:deviceArabic ? 'ar-KW' : 'en-US', serviceWorkers:'block'});
      const iosProject = await fs.readFile(path.join(repo, 'ios/project.yml'), 'utf8');
      const betaNumbers = {version:iosProject.match(/CFBundleShortVersionString: "([^"]+)"/)[1],build:iosProject.match(/CFBundleVersion: "([^"]+)"/)[1]};
      await pairContext.addInitScript(({deviceArabic, betaNumbers}) => {
        window.__mqBuildInfo = betaNumbers;
        window.__mqAppLanguage = deviceArabic ? 'ar' : 'en';
        window.__mqArabicDevice = deviceArabic;
        window.sent = [];
        window.webkit = {messageHandlers:{MQA:{postMessage: message => window.sent.push(message)}}};
        localStorage.setItem('mq.settings', JSON.stringify({sfx:false, locMode:'city', city:'kuwait'}));
      }, {deviceArabic, betaNumbers});
      const pair = await pairContext.newPage();
      pair.on('pageerror', error => errors.push(error));
      await pair.goto(`http://127.0.0.1:${server.address().port}`);
      assert.equal(await pair.locator('html').getAttribute('lang'), deviceArabic ? 'ar' : 'en', 'Follow device/app preference in the absence of an explicit override');
      const signatures = [];
      for (const language of ['ar', 'en']) {
        await pair.locator('#t-settings').click();
        await pair.locator('#m-display').click();
        await pair.locator('#s-lang .opt').nth(language === 'ar' ? 1 : 2).click();
        const root = await pair.locator('html').evaluate(e => [e.lang, e.dir, e.classList.contains('ios-ar-device')]);
        assert.deepEqual(root, [language, language === 'ar' ? 'rtl' : 'ltr', deviceArabic && language === 'ar']);
        assert.ok(await pair.evaluate(lang => window.sent.some(m => m.cmd === 'language' && m.lang === lang), language));
        await pair.locator('#sub-back').click();
        await pair.locator('#t-times').click();
        signatures.push(await pair.locator('#carousel li').evaluateAll(items => items.map(item => item.querySelector('button')?.dataset.k ?? 'sunrise')));
        const tabs = pair.locator('#tabs');
        assert.equal(await tabs.getAttribute('aria-label'), language === 'ar' ? 'أقسام التطبيق' : 'App sections');
        const axTabs = await tabs.ariaSnapshot();
        const positions = await tabs.getByRole('tab').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().left));
        assert.equal((axTabs.match(/tab "/g) || []).length, 3, 'one accessible node per tab');
        const tabNames = await tabs.getByRole('tab').allTextContents();
        assert.ok(tabNames.every((name, i) => !i || axTabs.indexOf(name) > axTabs.indexOf(tabNames[i-1])), 'one logical accessible order for both screen directions');
        assert.equal(await tabs.getAttribute('lang'), language);
        assert.equal(await tabs.getAttribute('dir'), root[1]);
        assert.equal(await tabs.getAttribute('aria-orientation'), 'horizontal');
        const physical = () => tabs.getByRole('tab').evaluateAll(items => items.map(b => b.getBoundingClientRect().left));
        await pair.evaluate(lang => { document.body.style.direction = lang === 'ar' ? 'ltr' : 'rtl'; }, language);
        assert.deepEqual(await physical(), positions, 'ambient container direction cannot reverse explicit slots');
        await pair.evaluate(() => { document.body.style.direction = ''; });
        if (process.env.MQ_SCREENSHOTS && deviceArabic === (language === 'ar')) await pair.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-explicit-tabs-${language}.png`)});
        assert.equal(positions[1] > positions[0], language === 'en');
        assert.equal(positions[2] > positions[1], language === 'en');
        await pair.evaluate(() => { window.tabIdentity = document.querySelector('#t-settings'); });
        const forward = language === 'ar' ? 'ArrowLeft' : 'ArrowRight';
        const backward = language === 'ar' ? 'ArrowRight' : 'ArrowLeft';
        await pair.locator('#t-times').press(forward);
        assert.equal(await pair.locator('#t-qibla').evaluate(e => document.activeElement === e && e.getAttribute('aria-selected') === 'true'), true);
        await pair.locator('#t-qibla').press(forward);
        assert.equal(await pair.locator('#t-settings').evaluate(e => document.activeElement === e && e.getAttribute('aria-selected') === 'true'), true);
        await pair.locator('#m-display').click();
        assert.equal(await tabs.isVisible(), false);
        await pair.locator('#sub-back').click();
        assert.equal(await tabs.isVisible(), true);
        assert.equal(await pair.locator('#t-settings').evaluate(e => e === window.tabIdentity), true);
        await pair.locator('#t-settings').press(backward);
        assert.equal(await pair.locator('#t-qibla').evaluate(e => document.activeElement === e && e.getAttribute('aria-selected') === 'true'), true);
        await pair.locator('#t-qibla').press(backward);
        assert.equal(await pair.locator('#t-times').evaluate(e => document.activeElement === e && e.getAttribute('aria-selected') === 'true'), true);
        const day = pair.locator('#carousel');
        const tree = await day.ariaSnapshot();
        const dateLabel = await day.locator('h2').getAttribute('aria-label');
        const dateText = await day.locator('.gregorian').textContent();
        const isha = await day.locator('[data-k="isha"]').getAttribute('aria-label');
        assert.equal(tree.split(dateText).length - 1, 1, 'date is exposed once, not the slide name plus its heading');
        assert.match(tree, /heading .+\[level=2\]/);
        assert.ok(traceOrder(tree, dateLabel, isha), 'date precedes the prayer list ending in Isha');
        assert.equal(await day.locator('.slide').getAttribute('aria-label'), null);
        assert.equal(await day.locator('ul li').last().locator('button').getAttribute('data-k'), 'isha');
        assert.equal(await day.locator('[data-k="isha"]').getAttribute('aria-describedby'), null);
        assert.doesNotMatch(isha, language === 'ar' ? /الخميس|ديسمبر/ : /Thursday|December/);
        assert.equal(await pair.locator('.hero').evaluate(e => getComputedStyle(e).textAlign), 'start');
        const text = language === 'ar' ? {
          compass:'القبلة', north:'ش', settings:'الإعدادات', start:'تشغيل البوصلة', back:'رجوع إلى المواقيت',
          menu:['الموقع','طريقة الحساب','تعديل الدقائق لكل صلاة','الأذان والتنبيهات','صوت المؤذن','القبلة','أصوات التطبيق','العرض واللغة','عن التطبيق']
        } : {
          compass:'Qibla', north:'N', settings:'Settings', start:'Start compass', back:'Back to prayer times',
          menu:['Location','Calculation method','Minute adjustment per prayer','Adhan and alerts','Muezzin voice','Qibla','App sounds','Display and language','About']
        };
        const screen = () => pair.evaluate(() => window.sent.filter(x => x.cmd === 'accessibilityScreen').at(-1));
        assert.deepEqual(await screen(), {cmd:'accessibilityScreen',paging:true,back:false});
        await pair.locator('#t-qibla').click();
        assert.equal(await pair.locator('#qTitle').textContent(), text.compass);
        assert.equal(await pair.locator('#qNorth').textContent(), text.north);
        assert.equal(await pair.locator('#qTitle').evaluate(h => document.activeElement === h), true);
        assert.match(await pair.locator('#p-qibla').ariaSnapshot(), new RegExp(text.start));
        assert.equal(await pair.locator('#p-qibla').evaluate(e => getComputedStyle(e).direction), root[1]);
        assert.deepEqual(await screen(), {cmd:'accessibilityScreen',paging:false,back:false});
        if (process.env.MQ_SCREENSHOTS && deviceArabic === (language === 'ar')) await pair.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-full-${language}-qibla.png`)});
        await pair.locator('#t-settings').click();
        assert.equal(await pair.locator('#sTitle').textContent(), text.settings);
        assert.equal(await pair.locator('#sTitle').evaluate(h => document.activeElement === h), true);
        const expectedVersion = language === 'ar' ? `${betaNumbers.version}، البنية ${betaNumbers.build}` : `${betaNumbers.version}, build ${betaNumbers.build}`;
        const verLine = pair.locator('#verLine');
        assert.ok((await verLine.textContent()).endsWith(expectedVersion));
        assert.ok((await verLine.ariaSnapshot()).includes(expectedVersion));
        const ids = ['loc','calc','offsets','alerts','muezzin','qibla','sounds','display','about'];
        for (const [i,id] of ids.entries()) {
          const button = pair.locator('#m-' + id);
          const visibleName = (await button.textContent()).trim();
          assert.equal(visibleName, text.menu[i]);
          await button.click();
          const inner = pair.locator('#p-settings');
          assert.equal(await inner.evaluate(e => getComputedStyle(e).direction), root[1]);
          assert.equal(await pair.locator('#sub-h').textContent(), visibleName);
          assert.equal(await pair.locator('#sub-h').evaluate(h => document.activeElement === h), true);
          assert.equal(await pair.locator('#tabs').isVisible(), false);
          const ax = await inner.ariaSnapshot();
          assert.ok(ax.includes(visibleName));
          assert.ok(!ax.includes('tablist'));
          assert.deepEqual(await screen(), {cmd:'accessibilityScreen',paging:false,back:true});
          if (id === 'display') {
            assert.equal(await pair.getByRole('radio',{name:'العربية',exact:true}).getAttribute('lang'),'ar');
            assert.equal(await pair.getByRole('radio',{name:'English',exact:true}).getAttribute('lang'),'en');
          }
          if (id === 'about') {
            const version = pair.locator('#aboutVersion');
            assert.equal(await version.textContent(), expectedVersion);
            assert.ok((await version.ariaSnapshot()).includes(expectedVersion));
            if (process.env.MQ_SCREENSHOTS) await pair.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-b24-${language}-about.png`)});
          }
          if (id === 'display') {
            await pair.waitForTimeout(650); // earlier builds detached/reinserted tabs at 150ms and 600ms.
            assert.equal(await pair.locator('#sub-h').evaluate(h => document.activeElement === h), true);
            await pair.keyboard.press('Tab');
            assert.equal(await pair.evaluate(() => !!document.activeElement.closest('#p-settings') && !document.activeElement.closest('#tabs')), true);
          }
          if (id === 'offsets') {
            const [minus,plus] = await Promise.all(['#s-off-fajrm','#s-off-fajrp'].map(sel=>pair.locator(sel).evaluate(e=>e.getBoundingClientRect().left)));
            assert.equal(minus < plus,language === 'en');
            await pair.locator('#s-off-fajrm').focus();
            await pair.keyboard.press('Tab');
            assert.equal(await pair.evaluate(() => document.activeElement.id), 's-off-fajrp', 'minus then plus in focus order, mirrored visually');
          }
          if (id === 'muezzin') {
            const first = pair.locator('.mzrow').first();
            const [select,preview] = await Promise.all(['.mzs','.mzp'].map(sel=>first.locator(sel).evaluate(e=>e.getBoundingClientRect().left)));
            assert.equal(select < preview,language === 'en');
            const rowAX = await first.ariaSnapshot();
            assert.equal(rowAX.match(/radio "/g).length,1);
            assert.ok(rowAX.indexOf('radio "') < rowAX.indexOf('button "'), 'choice then preview in AX order');
            await first.locator('.mzs').focus();
            await pair.keyboard.press('Tab');
            assert.ok(await first.locator('.mzp').evaluate(n => n === document.activeElement), 'choose then preview in focus order');
          }
          if (process.env.MQ_SCREENSHOTS && id === 'offsets' && deviceArabic !== (language === 'ar')) await pair.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-full-${language}-offsets-mixed-device.png`)});
          if (i % 2) await pair.evaluate(() => window.__mqBack()); else await pair.locator('#sub-back').click();
          assert.equal(await button.evaluate(b => document.activeElement === b), true);
          assert.equal(await pair.locator('#tabs').isVisible(), true);
        }
        await pair.locator('#t-times').click();
        assert.equal(await pair.locator('#appTitle').evaluate(h => document.activeElement === h), true);
        await pair.locator('button.pr[data-k="isha"]').click();
        const prayer = pair.locator('#p-prayer');
        assert.equal(await prayer.isVisible(),true);
        assert.equal(await prayer.evaluate(e=>getComputedStyle(e).direction),root[1]);
        assert.equal(await pair.locator('#prayer-h').evaluate(h=>document.activeElement===h),true);
        assert.ok((await prayer.ariaSnapshot()).includes(text.back));
        const matchedRow = prayer.locator('.mzrow').nth(1);
        const pairX = await matchedRow.locator('button').evaluateAll(ns => ns.map(n => n.getBoundingClientRect().left));
        assert.equal(pairX[0] < pairX[1], language === 'en');
        await matchedRow.getByRole('radio').focus();
        await pair.keyboard.press('Tab');
        assert.ok(await matchedRow.locator('.mzp').evaluate(n => n === document.activeElement));
        assert.deepEqual(await screen(),{cmd:'accessibilityScreen',paging:false,back:true});
        assert.equal(await pair.locator('#tabs').isVisible(),false);
        await pair.getByRole('button',{name:text.back,exact:true}).click();
        assert.equal(await pair.locator('button.pr[data-k="isha"]').evaluate(b=>document.activeElement===b),true);
        assert.deepEqual(await screen(),{cmd:'accessibilityScreen',paging:true,back:false});
      }
      assert.deepEqual(signatures[0], signatures[1]);
      await pairContext.close();
    }
    {
      const fixture = await browser.newContext({viewport:{width:390,height:844}, timezoneId:'Asia/Kuwait', locale:'en-US', serviceWorkers:'block'});
      await fixture.addInitScript(() => {
        window.__mqAppLanguage = 'en';
        window.sent = [];
        window.webkit = {messageHandlers:{MQA:{postMessage: message => window.sent.push(message)}}};
        localStorage.setItem('mq.settings', JSON.stringify({sfx:false, locMode:'city', city:'kuwait', method:'kuwait', hour12:false}));
      });
      const m = await fixture.newPage();
      m.on('pageerror', error => errors.push(error));
      await m.clock.setFixedTime(new Date('2026-12-17T03:00:00+03:00'));
      await m.goto(`http://127.0.0.1:${server.address().port}`);
      const six = () => m.locator('#carousel .tm').allTextContents();
      const capital = ['05:11','06:36','11:44','14:34','16:52','18:15'];
      const jahra = ['05:12','06:37','11:45','14:35','16:54','18:16'];
      const waitForSchedule = (date, table) => m.waitForFunction(([day, times]) => {
        const last = window.sent.filter(x => x.cmd === 'schedule').at(-1);
        if (!last) return false;
        const morning = Date.parse(day + 'T00:00:00+03:00');
        const tomorrow = morning + 86400000;
        const actual = JSON.parse(last.json).filter(x => x.ms >= morning && x.ms < tomorrow).map(x => x.ms);
        const expected = times.filter((_, i) => i !== 1).map(t => Date.parse(day + 'T' + t + ':00+03:00'));
        return actual.length === expected.length && actual.every((t, i) => t === expected[i]);
      }, [date, table]);
      const countdown = () => m.locator('#countText').textContent();
      async function choose(name) {
        await m.locator('#cityBtn').click();
        await m.locator('#s-city').getByRole('radio', {name,exact:true}).click();
        await m.locator('#sub-back').click();
        await m.locator('#t-times').click();
        assert.equal(await m.locator('#cityBtn').textContent(), name);
      }
      assert.deepEqual(await six(), capital);
      await waitForSchedule('2026-12-17', capital);
      assert.equal(await countdown(), '2 hours and 11 minutes and 0 seconds remaining');
      await choose('Al Jahra');
      assert.deepEqual(await six(), jahra);
      await waitForSchedule('2026-12-17', jahra);
      assert.equal(await countdown(), '2 hours and 12 minutes and 0 seconds remaining');
      if (process.env.MQ_SCREENSHOTS) await m.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-local-jahra.png')});
      await choose('Kuwait City');
      assert.deepEqual(await six(), capital);
      await waitForSchedule('2026-12-17', capital);
      assert.equal(await countdown(), '2 hours and 11 minutes and 0 seconds remaining');
      if (process.env.MQ_SCREENSHOTS) await m.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-local-capital.png')});
      assert.equal(await m.evaluate(() => window.sent.some(x => x.cmd === 'gpsStart')), false, 'manual choices do not depend on GPS');
      await m.clock.setFixedTime(new Date('2026-12-18T03:00:00+03:00'));
      await choose('Al Jahra');
      const jahra18 = ['05:13','06:38','11:46','14:35','16:54','18:17'];
      assert.deepEqual(await six(), jahra18);
      await waitForSchedule('2026-12-18', jahra18);
      assert.equal(await countdown(), '2 hours and 13 minutes and 0 seconds remaining');
      await choose('Kuwait City');
      const capital18 = ['05:12','06:37','11:45','14:34','16:53','18:15'];
      assert.deepEqual(await six(), capital18);
      await waitForSchedule('2026-12-18', capital18);
      assert.equal(await countdown(), '2 hours and 12 minutes and 0 seconds remaining');
      await m.clock.setFixedTime(new Date('2026-12-17T03:00:00+03:00'));
      const regional = [
        ['Al Wafra', city.wafra, ['05:10','06:34','11:44','14:35','16:54','18:16'], 'Asia/Kuwait'],
        ['Al Ahmadi', city.ahmadi, ['05:10','06:35','11:44','14:34','16:52','18:15'], 'Asia/Kuwait'],
        ['Riyadh', city.riyadh, ['05:10','06:31','11:49','14:48','17:08','18:27'], 'Asia/Riyadh']
      ];
      for (const [name, , table, zone] of regional) {
        await choose(name);
        assert.deepEqual(await six(), table);
        await waitForSchedule('2026-12-17', table);
        assert.equal(await m.evaluate(() => window.__mq.state().loc.tz), zone);
        assert.equal(await m.evaluate(() => window.__mq.S.method), 'kuwait', 'manual city never silently changes preset');
        if (process.env.MQ_SCREENSHOTS) await m.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-b25-city-${name.replace(/ /g,'-')}.png`)});
      }
      // iOS returns from the background and waits for a fresh foreground fix. Saudi and Kuwait
      // share UTC+3, so the city switch must work even when no zone change is delivered yet.
      await choose('Kuwait City');
      await waitForSchedule('2026-12-17', capital);
      await m.locator('#cityBtn').click();
      await m.locator('#s-locmode .opt').nth(0).click();
      await m.locator('#sub-back').click();
      await m.locator('#t-times').click();
      const token = await m.evaluate(() => window.sent.filter(x => x.cmd === 'gpsStart').at(-1).id);
      const currentSchedule = () => m.evaluate(() => window.sent.filter(x => x.cmd === 'schedule').length);
      const pendingBefore = await currentSchedule();
      await m.evaluate(id => window.__mqGPS(id, 0, 0, 0, 'denied'), token);
      assert.ok(await m.locator('#locWarning').isVisible());
      assert.equal(await m.locator('#cityBtn').textContent(), 'Kuwait City', 'show provisional default when no fix has ever been accepted');
      await m.waitForTimeout(650); // Longer than the 500 ms schedule debounce.
      assert.equal(await currentSchedule(), pendingBefore, 'permission denial must not reschedule using a fallback city');
      const move = (coord, age, resume = false) => m.evaluate(({id, coord, age, resume}) => {
        if (resume) window.__mqGPSAwait(id);
        window.__mqGPS(id, ...coord, Date.now() - age, null);
        return {
          city: document.querySelector('#cityBtn').textContent,
          times: Array.from(document.querySelectorAll('#carousel .tm'), n => n.textContent),
          method: window.__mq.S.method
        };
      }, {id:token, coord, age, resume});
      assert.deepEqual(await move(city.kuwait, 4000), {city:'Kuwait City', times:capital, method:'kuwait'});
      for (const [i, [name, point, table]] of regional.entries()) {
        const before = await currentSchedule();
        const previousCity = await m.locator('#cityBtn').textContent();
        assert.equal((await move(point, 60000, true)).city, previousCity, 'reject a stale reading on foreground return');
        assert.ok(await m.locator('#locWarning').isVisible());
        assert.equal(await currentSchedule(), before, 'keep existing alarms while foreground fix is pending');
        assert.deepEqual(await move(point, 3000 - i*1000), {city:name,times:table,method:'kuwait'}, 'update city and displayed times in the fresh-fix callback');
        assert.ok(!(await m.locator('#locWarning').isVisible()));
        await waitForSchedule('2026-12-17', table);
      }
      await m.locator('#t-settings').click();
      await m.locator('#m-calc').click();
      await m.locator('#s-method').getByRole('radio',{name:'Umm al-Qura (Makkah)',exact:true}).click();
      assert.equal(await m.evaluate(() => window.__mq.S.method), 'ummalqura');
      await m.locator('#sub-back').click();
      await m.locator('#t-times').click();
      const riyadhSaudi = ['05:07','06:31','11:49','14:48','17:08','18:38'];
      assert.deepEqual(await six(), riyadhSaudi);
      await waitForSchedule('2026-12-17', riyadhSaudi);
      await fixture.close();
    }
    for (const deviceLanguage of ['ar', 'en']) {
      const oldLanguage = deviceLanguage === 'ar' ? 'en' : 'ar';
      const deviceDir = deviceLanguage === 'ar' ? 'rtl' : 'ltr';
      const device = await browser.newContext({viewport:{width:390,height:844}, timezoneId:'Asia/Kuwait', locale:oldLanguage, serviceWorkers:'block'});
      const iosProject = await fs.readFile(path.join(repo, 'ios/project.yml'), 'utf8');
      const betaNumbers = {version:iosProject.match(/CFBundleShortVersionString: "([^"]+)"/)[1],build:iosProject.match(/CFBundleVersion: "([^"]+)"/)[1]};
      await device.addInitScript(({deviceLanguage, oldLanguage, betaNumbers}) => {
        window.__mqBuildInfo = betaNumbers;
        window.__mqDeviceLanguage = deviceLanguage;
        window.__mqArabicDevice = deviceLanguage === 'ar';
        window.__mqAppLanguage = oldLanguage;
        window.sent = [];
        window.webkit = {messageHandlers:{MQA:{postMessage: message => window.sent.push(message)}}};
        if (!localStorage.getItem('mq.settings')) localStorage.setItem('mq.settings', JSON.stringify({sfx:false, lang:oldLanguage, locMode:'city', city:'jahra'}));
      }, {deviceLanguage, oldLanguage, betaNumbers});
      const d = await device.newPage();
      d.on('pageerror', error => errors.push(error));
      await d.clock.setFixedTime(new Date('2026-12-17T19:34:00+03:00'));
      await d.goto(`http://127.0.0.1:${server.address().port}`);
      const documentLocale = () => d.locator('html').evaluate(e => [e.lang, e.dir]);
      assert.deepEqual(await documentLocale(), [oldLanguage, oldLanguage === 'ar' ? 'rtl' : 'ltr'], 'preserve saved manual choice');
      await d.locator('#t-settings').click();
      await d.locator('#m-display').click();
      const options = d.locator('#s-lang').getByRole('radio');
      const starting = await options.evaluateAll(nodes => nodes.map(n => n.getAttribute('aria-checked')));
      assert.deepEqual(starting, oldLanguage === 'ar' ? ['false','true','false'] : ['false','false','true']);
      await d.evaluate(() => window.savedDisplay = Array.from(document.querySelectorAll('#settingsBody button')));
      for (const [i, lang] of [[1,'ar'], [2,'en'], [0,deviceLanguage]]) {
        const selected = options.nth(i);
        await selected.focus();
        await selected.press('Enter');
        assert.deepEqual(await documentLocale(), [lang, lang === 'ar' ? 'rtl' : 'ltr']);
        assert.ok(await selected.evaluate(n => document.activeElement === n && n.getAttribute('aria-checked') === 'true'));
        assert.ok(await d.evaluate(() => Array.from(document.querySelectorAll('#settingsBody button')).every((n, i) => n === window.savedDisplay[i])));
        assert.equal(await options.nth(1).getAttribute('lang'), 'ar');
        assert.equal(await options.nth(2).getAttribute('lang'), 'en');
        assert.ok(await d.evaluate(l => window.sent.filter(m => m.cmd === 'language').at(-1).lang === l, lang));
      }
      await d.locator('#sub-back').click();
      await d.locator('#t-times').click();
      assert.equal(await d.locator('#cityBtn').textContent(), deviceLanguage === 'ar' ? 'الجهراء' : 'Al Jahra');
      if (deviceLanguage === 'en') {
        const maghrib = d.locator('[data-k="maghrib"]');
        const list = d.locator('#carousel ul');
        assert.match(await maghrib.ariaSnapshot(), /^- button "Maghrib, 4:54 PM"$/);
        assert.doesNotMatch(await list.ariaSnapshot(), /(?:text|generic):.*PM/);
      }
      for (const tab of ['qibla','settings']) {
        await d.locator('#t-' + tab).click();
        assert.equal(await d.locator('#p-' + tab).evaluate(e => getComputedStyle(e).direction), deviceDir);
      }
      for (const pane of ['loc','calc','offsets','alerts','muezzin','qibla','sounds','display','about']) {
        await d.locator('#m-' + pane).click();
        assert.equal(await d.locator('#sub-h').evaluate(e => getComputedStyle(e).direction), deviceDir);
        if (pane === 'display') {
          assert.equal(await options.count(), 3);
          assert.equal(await options.nth(0).getAttribute('aria-checked'), 'true');
          assert.equal(await options.nth(0).textContent(), deviceLanguage === 'ar' ? 'حسب الجهاز' : 'Follow device');
          const ax = await d.locator('#settingsBody').ariaSnapshot();
          const title = deviceLanguage === 'ar' ? 'العرض واللغة' : 'Display and language';
          const back = deviceLanguage === 'ar' ? 'رجوع إلى قائمة الإعدادات' : 'Back to settings menu';
          assert.equal(ax.split(title).length - 1, 1, 'do not repeat the Display heading as a region');
          assert.ok(ax.indexOf(title) < ax.indexOf(back), 'Back follows the focused heading in the AX order');
          assert.ok(await d.locator('#sub-h').evaluate(h => h.getBoundingClientRect().top < document.querySelector('#sub-back').getBoundingClientRect().top));
          if (process.env.MQ_SCREENSHOTS) await d.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-device-display-${deviceLanguage}.png`)});
        }
        if (pane === 'about') {
          assert.ok((await d.locator('#aboutVersion').textContent()).includes(betaNumbers.version));
          assert.ok((await d.locator('#aboutVersion').textContent()).endsWith(betaNumbers.build));
          if (process.env.MQ_SCREENSHOTS) await d.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, `mawaqit-b26-about-${deviceLanguage}.png`)});
        }
        await d.locator('#sub-back').click();
      }
      assert.equal(await d.evaluate(() => JSON.parse(localStorage.getItem('mq.settings')).lang), 'auto', 'explicitly returning to Follow Device persists');
      await d.reload();
      assert.deepEqual(await documentLocale(), [deviceLanguage, deviceDir]);
      await d.evaluate(() => {
        const settings = JSON.parse(localStorage.getItem('mq.settings'));
        delete settings.lang;
        localStorage.setItem('mq.settings', JSON.stringify(settings));
      });
      await d.reload();
      assert.deepEqual(await documentLocale(), [deviceLanguage, deviceDir], 'missing saved language defaults to device');
      await d.locator('#t-settings').click();
      await d.locator('#m-display').click();
      assert.equal(await options.nth(0).getAttribute('aria-checked'), 'true');
      await d.locator('#sub-back').click();
      await d.locator('#t-times').click();
      await d.locator('button.pr[data-k="isha"]').click();
      assert.equal(await d.locator('#p-prayer').evaluate(e => getComputedStyle(e).direction), deviceDir);
      await device.close();
    }
    for (const migrateAuto of [false, true]) {
      const cal = await browser.newContext({viewport:{width:390,height:844}, timezoneId:'Asia/Kuwait', locale:'en-US', serviceWorkers:'block'});
      await cal.addInitScript(auto => {
        window.__mqAppLanguage = 'en';
        window.sent = [];
        window.webkit = {messageHandlers:{MQA:{postMessage: message => window.sent.push(message)}}};
        if (!localStorage.getItem('mq.settings')) localStorage.setItem('mq.settings', JSON.stringify({sfx:false, locMode:auto ? 'auto' : 'city', city:'kuwait', method:'sayeghApprox', offsets:{maghrib:3, dhuhr:-2}}));
      }, migrateAuto);
      const calPage = await cal.newPage();
      calPage.on('pageerror', error => errors.push(error));
      await calPage.clock.setFixedTime(new Date('2026-12-17T10:00:00+03:00'));
      await calPage.goto(`http://127.0.0.1:${server.address().port}`);
      const times = () => calPage.evaluate(() => window.__mq.state().today.t);
      const settings = () => calPage.evaluate(() => JSON.parse(localStorage.getItem('mq.settings')));
      const schedule = () => calPage.evaluate(() => window.sent.filter(m => m.cmd === 'schedule').map(m => JSON.parse(m.json)));
      await calPage.waitForFunction(() => !!window.__mq);
      await calPage.waitForTimeout(650);
      assert.deepEqual(Object.values(await times()), Array(6).fill(NaN), 'no new approximate dates or fallback');
      assert.equal((await settings()).method, 'sayeghApprox');
      assert.deepEqual(await schedule(), [], 'launch does not replace or clear old schedule silently');
      assert.match(await calPage.locator('#locWarning').textContent(), /Al-Sayegh calendar is not available/);
      assert.ok(!(await calPage.locator('#countVis').isVisible()));
      assert.ok(!(await calPage.locator('.plist').isVisible()));
      if (!migrateAuto && process.env.MQ_SCREENSHOTS) await calPage.screenshot({path:path.join(process.env.MQ_SCREENSHOTS, 'mawaqit-post23-migration-en.png')});
      await calPage.getByRole('button', {name:'Choose calculation method'}).click();
      assert.equal(await calPage.locator('#sub-h').evaluate(h => document.activeElement === h), true);
      assert.equal(await calPage.getByRole('radio', {name:/Sayegh/i}).count(), 0);
      await calPage.getByRole('radio', {name:'Kuwait (local calculation)', exact:true}).click();
      assert.equal((await settings()).method, 'kuwait');
      assert.equal((await settings()).offsets.maghrib, 3);
      assert.equal((await settings()).offsets.dhuhr, -2);
      if (migrateAuto) {
        assert.deepEqual(await schedule(), [[]], 'explicit replacement clears old timers when new GPS is pending');
        await calPage.evaluate(() => {
          const id = window.sent.filter(m => m.cmd === 'gpsStart').at(-1).id;
          window.__mqGPS(id, 29.3759, 47.9774, Date.now(), null);
        });
      }
      const replacement = (await times()).maghrib;
      assert.equal(new Date(replacement).toISOString(), '2026-12-17T13:55:00.000Z');
      await calPage.waitForFunction(ms => JSON.parse(window.sent.filter(m => m.cmd === 'schedule').at(-1)?.json || '[]').some(x => x.ms === ms && /Maghrib/.test(x.b)), replacement);
      assert.equal((await schedule()).at(-1).some(x => x.ms === replacement + 15*60000), false);
      await calPage.locator('#sub-back').click();
      await calPage.locator('#t-times').click();
      assert.ok(!(await calPage.locator('#methodChoiceBtn').isVisible()));
      assert.ok(await calPage.locator('.plist').isVisible());
      await calPage.reload();
      assert.equal((await settings()).method, 'kuwait');
      assert.equal((await settings()).offsets.maghrib, 3);
      await cal.close();
    }
    assert.deepEqual(errors, []);
    console.log('iOS page regressions passed: GPS and rescheduled alerts, Arabic/English tab order, visible and accessible countdown at boundaries, stable focus, and quiet settings.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
