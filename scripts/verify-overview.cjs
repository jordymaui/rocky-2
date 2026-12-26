'use strict';

// Run against a separately served preview. Clipboard writes and build checks stay in fixtures.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const base = new URL(process.env.SITE_URL || 'http://127.0.0.1:8768');
const local = ['127.0.0.1', 'localhost'].includes(base.hostname);
const errors = [];
const passed = [];
const state = {
  pc: { commit: 'a'.repeat(40), edits: 2 },
  github: { commit: 'b'.repeat(40), checks: ['success', 'failure'] },
  vercel: { commit: 'c'.repeat(40) }, checkedAt: '2026-12-26T10:15:00Z'
};

async function verify(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  const fallback = width === 320;
  const el = selector => page.locator(selector);
  const check = (label, ok) => {
    assert.ok(ok, width + 'px ' + label);
    passed.push(width + 'px ' + label);
  };
  const fit = async label => check(label + ' fits', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(deny => {
    Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) {
      if (deny) throw new Error('Clipboard disabled');
      window.copiedBrief = text;
    } } });
  }, fallback);
  const requests = [], unexpectedArt = [];
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.resourceType() === 'media') {
      errors.push('Unexpected media request: ' + url.pathname);
      return route.abort();
    }
    if (/mineral|character3d|\/three[./]|\.(?:glb|gltf)$/i.test(url.pathname)) unexpectedArt.push(url.pathname);
    if (url.origin !== base.origin) return route.abort();
    if (url.pathname === '/__rocky/status') {
      requests.push([req.method(), req.headers()['x-rocky-preview']]);
      return requests.length === 1 ? route.fulfill({ json: state }) : route.fulfill({ status: 503 });
    }
    if (url.pathname.endsWith('/build-meta.json')) return route.fulfill({ json: { revision: 'd'.repeat(40) } });
    return req.method() === 'GET' ? route.continue() : route.abort();
  });

  await page.goto(base.href);
  const portrait = el('#ov-portrait img');
  await portrait.waitFor();
  await page.evaluate(() => document.fonts.ready);
  check('default overview', await el('h1').count() === 1 && await el('#ov-title').isVisible());
  await fit('home');
  const asset = 'assets/rocky-character-v3.png';
  check('approved portrait link', await el('#ov-portrait').getAttribute('href') === asset &&
    await el('#ov-portrait').getAttribute('target') === '_blank' && await portrait.getAttribute('src') === asset);
  check('original 2D portrait decoded', await portrait.evaluate(async (img, path) => {
    await img.decode();
    return img.currentSrc === new URL(path, document.baseURI).href && img.naturalWidth === 1254 && img.naturalHeight === 1254;
  }, asset));
  check('portrait fits without cropping', await portrait.evaluate(img => {
    const rect = img.getBoundingClientRect();
    const contain = getComputedStyle(img).objectFit === 'contain';
    if (!contain && Math.abs(rect.width - rect.height) > 1) return false;
    const size = Math.min(rect.width, rect.height);
    const left = rect.x + (rect.width - size) / 2, top = rect.y + (rect.height - size) / 2;
    if (size <= 0 || left < -1 || left + size > innerWidth + 1) return false;
    for (let parent = img.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const box = parent.getBoundingClientRect(), style = getComputedStyle(parent);
      if (style.overflowX !== 'visible' && (left < box.left - 1 || left + size > box.right + 1)) return false;
      if (style.overflowY !== 'visible' && (top < box.top - 1 || top + size > box.bottom + 1)) return false;
    }
    return true;
  }));
  check('static artwork without pose controls', await el('#overview canvas, #ov-motion, [data-pose], #ov-rig').count() === 0);

  await el('#ov-signals strong').first().waitFor();
  check('revision only on load', requests.length === 0 && (await el('#ov-signals').textContent()).includes('ddddddd'));
  await el('#ov-refresh').click();
  if (local) {
    await el('#ov-signals strong').filter({ hasText: /^Review$/ }).waitFor();
    assert.deepEqual(requests, [['POST', '1']]);
    check('separate revisions and failed check', (await el('#ov-signals strong').allTextContents()).join() === 'aaaaaaa,bbbbbbb,ccccccc,Review');
    await el('#ov-refresh').click();
    await el('#ov-signals strong').filter({ hasText: 'Unavailable' }).waitFor();
    check('failed read clears previous status', await el('#ov-signals strong').count() === 1 && await el('#ov-refresh').isEnabled());
  } else {
    await el('#ov-build-time').filter({ hasText: 'Revision checked' }).waitFor();
    check('public preview never requests local data', requests.length === 0);
  }

  for (const fragment of ['system', 'trial']) {
    await el('.ov-links a[href="#' + fragment + '"]').click();
    await page.waitForFunction(id => location.hash === '#' + id && document.activeElement.id === id &&
      document.getElementById(id).getBoundingClientRect().top < innerHeight, fragment);
    await fit(fragment);
    if (fragment === 'system') {
      check('separate coordinator and trial', await el('.ov-running').isVisible() && await el('.ov-candidate').isVisible());
      if (width>720) {
        await el('[data-view="voice"]').click();
        check('device shortcut', await el('[data-origin="voice"]').getAttribute('aria-pressed') === 'true');
        await el('[data-origin="all"]').click();
      }
      for (const [id, link] of Object.entries({ deck: 'devices', phone: 'intelligence', voice: 'glasses', desk: 'connections' })) {
        await el('[data-origin="' + id + '"]').click();
        check('device ' + id, await el('[data-origin][aria-pressed=true]').getAttribute('data-origin') === id &&
          await el('#ov-detail').getAttribute('href') === '#' + link && await el('#ov-team li').count() === 3);
        await fit(id);
      }
    }
  }
  await el('.ov-graph summary').click();
  check('five test tasks', await el('.ov-flow b').count() === 5 && await el('.ov-pair').isVisible());
  await fit('trial diagram');
  await el('#ov-copy').click();
  await el('#ov-copy-result').filter({ hasText: fallback ? 'selected' : 'copied' }).waitFor();
  const brief = await el('#ov-prompt').textContent();
  check('read-only brief ' + (fallback ? 'selected' : 'copied'), brief.includes('read-only') &&
    await page.evaluate(deny => deny ? window.getSelection().toString() : window.copiedBrief, fallback) === brief);

  await page.goto(new URL('#character', base).href);
  const scenes = el('#character button[data-scene]');
  check('four dialogue scenes', await scenes.count() === 4);
  const lines = async () => Promise.all(['#ov-question', '#ov-reply'].map(async id => (await el(id).innerText()).trim()));
  const selected = id => scenes.evaluateAll((buttons, active) => buttons.some(b => b.dataset.scene === active) &&
    buttons.every(b => b.getAttribute('aria-pressed') === String(b.dataset.scene === active)), id);
  const original = await lines();
  check('default win scene', await selected('win') && original[0] && original[1].includes('Amaze'));
  let previous = original;
  for (const id of ['doubt', 'care', 'curiosity', 'win']) {
    await el('#character button[data-scene="' + id + '"]').click();
    const current = await lines();
    check('dialogue ' + id, await selected(id) && current.every((text, i) => text && text !== previous[i]));
    await fit('dialogue ' + id);
    previous = current;
  }
  assert.deepEqual(previous, original);
  check('text-only dialogue', await el('#character audio, #character video').count() === 0);
  await el('#ov-sources summary').click();
  const sources = el('#ov-sources a[href]');
  check('Framestore links open in new tabs', await sources.first().isVisible() && await sources.evaluateAll(links =>
    links.length >= 3 && links.every(a => /(^|\.)framestore\.com$/i.test(a.hostname) && a.target === '_blank')));
  await fit('open sources');

  if (width <= 900 && await el('.ov-guide').isHidden()) await page.goto(new URL('#vision', base).href);
  else await el('.ov-guide').click();
  await el('#hero-rocky').waitFor();
  check('field guide', new URL(page.url()).hash === '#vision' && await el('#overview').count() === 0);
  if (await el('#menu-toggle').isVisible()) await el('#menu-toggle').click();
  await el('.wordmark').click();
  await portrait.waitFor();
  check('return home', new URL(page.url()).hash === '#overview' && await el('#ov-title').isVisible());
  assert.deepEqual(unexpectedArt, [], width + 'px overview must not load 3D or mineral assets');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE });
  try {
    for (const [w,h] of [[1440,1000], [768,1024], [390,844], [844,390], [320,740]]) await verify(browser, w, h);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ base: base.href, passed: passed.length, errors }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error, errors); process.exitCode = 1; });
