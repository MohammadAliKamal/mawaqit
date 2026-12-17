// Local browser regressions for the bundled iOS page, with a mock WKScriptMessageHandler.
// Requires playwright-core and Chromium. Set CHROME to the Chromium executable.
// This cannot test CLLocationManager, Apple VoiceOver or the notification center itself.
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright-core');

const repo = path.resolve(__dirname, '..');
const city = { kuwait: [29.3759, 47.9774], jahra: [29.3375, 47.6581], dubai: [25.2048, 55.2708], riyadh: [24.7136, 46.6753] };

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
    assert.deepEqual(await displayed(), kuwait, 'unchanged Kuwait-preset baseline inside Kuwait, pending regional policy');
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
    assert.equal(await page.locator('#tabs').getAttribute('aria-hidden'), 'true');
    await page.locator('#sub-back').click();
    assert.equal(await page.locator('#tabs').getAttribute('aria-hidden'), null);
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
    await page.clock.setFixedTime(new Date(evening + (29 * 60 + 15) * 1000));
    await page.waitForFunction(() => document.querySelector('#countVis').classList.contains('elapsed'));
    assert.match(await page.locator('#countVis').textContent(), /٢٩ دقيقة و١٥ ثانية مضت على الأذان/);
    await page.clock.setFixedTime(new Date(evening + 30 * 60 * 1000));
    await page.waitForFunction(() => !document.querySelector('#countVis').classList.contains('elapsed'));
    assert.deepEqual(errors, []);
    console.log('iOS page regressions passed: fresh GPS, resume, recalculation and revised alarm payload, stale and failed fixes, manual mode, AR/EN language and logical tab layout.');
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
run().catch(err => { console.error(err); process.exitCode = 1; });
