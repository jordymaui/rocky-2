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

async function verifyMark(browser) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(new URL('portrait.html#ink', base).href);
  for (const close of [false, true]) {
    if (close) await page.locator('#detail').click();
    for (const position of ['front', 'arm']) {
      await page.locator('nav [data-placement="' + position + '"]').click();
      for (const view of ['ink', 'shell', 'cobalt']) {
        await page.locator('nav [data-view="' + view + '"]').click();
        const selector = '.rock-plate[data-placement="' + position + '"][data-art="' + view + '"]';
        await page.locator(selector).evaluate(async plate => {
          await plate.querySelector('img').decode();
        });
        assert.equal(await page.locator('.window.detail').count(), Number(close));
        assert.ok(await page.locator(selector).evaluate(plate => {
          const mark = getComputedStyle(plate, '::after');
          const center = document.querySelector('.window').getBoundingClientRect();
          const bounds = plate.getBoundingClientRect();
          const x = bounds.left + parseFloat(mark.left), y = bounds.top + parseFloat(mark.top);
          return mark.maskImage.includes('palm-maui-blue.svg') && mark.backgroundImage.includes('veins.svg') &&
            x > center.left && x < center.right && y > center.top && y < center.bottom &&
            document.documentElement.scrollWidth <= innerWidth;
        }));
        passed.push('Portrait ' + view + ' ' + position + ' zoom ' + close);
      }
    }
  }
  await page.close();
}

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
  check('approved portrait link', await el('#ov-portrait').getAttribute('href') === 'portrait.html#cobalt' &&
    await el('#ov-portrait').getAttribute('target') === '_blank' && await portrait.getAttribute('src') === asset);
  const decoded = async (img, path) => {
    await img.decode();
    return img.currentSrc === new URL(path, document.baseURI).href && img.naturalWidth === 1254 && img.naturalHeight === 1254;
  };
  const portraitFits = (img, initialCharacterView) => {
    const rect = img.getBoundingClientRect();
    const contain = getComputedStyle(img).objectFit === 'contain';
    if (!contain && Math.abs(rect.width - rect.height) > 1) return false;
    const size = Math.min(rect.width, rect.height);
    const left = rect.x + (rect.width - size) / 2, top = rect.y + (rect.height - size) / 2;
    if (size <= 0 || left < -1 || left + size > innerWidth + 1) return false;
    if (initialCharacterView) {
      // Count only the part below the sticky header, even on short landscape screens.
      const header = document.querySelector('.ov-nav').getBoundingClientRect();
      const visible = Math.min(innerHeight, top + size) - Math.max(0, header.bottom, top);
      const minimum = Math.min(160, innerWidth / 3, innerHeight / 4);
      if (!contain || size < minimum || visible < Math.min(size / 2, minimum)) return false;
    }
    for (let parent = img.parentElement; parent && parent !== document.body; parent = parent.parentElement) {
      const box = parent.getBoundingClientRect(), style = getComputedStyle(parent);
      if (style.overflowX !== 'visible' && (left < box.left - 1 || left + size > box.right + 1)) return false;
      if (style.overflowY !== 'visible' && (top < box.top - 1 || top + size > box.bottom + 1)) return false;
    }
    return true;
  };
  check('original 2D portrait decoded', await portrait.evaluate(decoded, asset));
  check('portrait fits without cropping', await portrait.evaluate(portraitFits, false));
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
  await el('#trial .ov-graph summary').click();
  check('five test tasks', await el('.ov-flow b').count() === 5 && await el('.ov-pair').isVisible());
  await fit('trial diagram');
  await el('#ov-copy').click();
  await el('#ov-copy-result').filter({ hasText: fallback ? 'selected' : 'copied' }).waitFor();
  const brief = await el('#ov-prompt').textContent();
  check('read-only brief ' + (fallback ? 'selected' : 'copied'), brief.includes('read-only') &&
    await page.evaluate(deny => deny ? window.getSelection().toString() : window.copiedBrief, fallback) === brief);

  await page.goto(new URL('#character', base).href);
  await page.waitForFunction(() => document.activeElement.id === 'character');
  const characterArt = el('#character #ov-character-art');
  const characterImage = characterArt.locator('img');
  await characterImage.waitFor();
  check('character portrait opens the marked portrait', await characterArt.getAttribute('href') === 'portrait.html#cobalt' &&
    await characterArt.getAttribute('target') === '_blank' && await characterImage.evaluate(decoded, asset));
  check('prominent character portrait on arrival', await characterImage.evaluate(portraitFits, true));
  for (const [colour, path] of [['stone', 'assets/rocky-character-v2.png'], ['ink', 'assets/rocky-ink.png'],
    ['shell', 'assets/rocky-shell.png'], ['cobalt', asset]]) {
    await el('#character [data-colour="' + colour + '"]').click();
    check('portrait colour ' + colour, await el('#character [data-colour][aria-pressed=true]').getAttribute('data-colour') === colour &&
      await characterArt.getAttribute('href') === (colour === 'stone' ? path : 'portrait.html#' + colour) &&
      await characterImage.evaluate(async (img, path) => {
        await img.decode();
        const mark = getComputedStyle(img.parentElement, '::after');
        const expectedMark = path.endsWith('-v2.png') ? mark.display === 'none' : mark.maskImage.includes('palm-maui-blue.svg');
        return expectedMark && img.currentSrc === new URL(path, document.baseURI).href &&
          img.naturalWidth === img.naturalHeight && img.naturalWidth >= 1024;
      }, path));
  }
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
    check('portrait retained for ' + id, await characterImage.isVisible() &&
      await characterImage.evaluate(decoded, asset) && await characterImage.evaluate(portraitFits, false));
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

async function verifyApp(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block' });
  page.setDefaultTimeout(12000);
  page.on('pageerror', error => errors.push(error.message));
  const blocked = [];
  await page.route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    if (req.method() === 'GET' && url.origin === base.origin) return route.continue();
    blocked.push(req.method() + ' ' + url.origin + url.pathname);
    return route.abort();
  });
  const check = (label, ok) => {
    assert.ok(ok, width + 'px app ' + label);
    passed.push(width + 'px app ' + label);
  };
  const fit = async label => check(label + ' fits', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  const status = async expected => {
    await page.waitForFunction(text => document.querySelector('#app-status')?.innerText.trim() === text, expected);
    await fit(expected);
  };
  const select = async (group, value) => {
    const attr = 'data-' + group;
    await page.locator('[' + attr + '="' + value + '"]').click();
    check(group + ' ' + value, await page.locator('[' + attr + '][aria-pressed=true]').getAttribute(attr) === value);
  };
  const record = () => Promise.all(['#app-job-id', '#app-history'].map(id => page.locator(id).textContent()));
  await page.goto(new URL('#app', base).href);
  await page.evaluate(() => document.fonts.ready);
  await status('Idle');
  await select('provider', 'claude');
  await select('device', 'phone');
  await page.locator('#app-run').click();
  await status('Running');
  await select('device', 'pc');
  check('still running on PC', (await page.locator('#app-status').innerText()).trim() === 'Running');
  await page.locator('#app-stop').filter({ hasText: 'Stop' }).click();
  await status('Stopped');
  await page.locator('#app-run').click();
  await status('Ready for review');
  const completed = await record();
  check('completed job ID and history', completed.every(text => text.trim()));
  for (const [group, choices] of [['device', ['mini','phone','pc']], ['provider', ['grok','openai','team','claude']]]) {
    for (const choice of choices) {
      await select(group, choice);
      assert.deepEqual(await record(), completed, width + 'px changed completed job after ' + choice);
      await fit(choice);
    }
  }
  assert.deepEqual(blocked, [], width + 'px app requested external resources or non-GET actions');
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE });
  try {
    await verifyMark(browser);
    for (const [w,h] of [[1440,1000], [768,1024], [390,844], [844,390], [320,740]]) await verify(browser, w, h);
    for (const [w,h] of [[1440,1000], [390,844], [320,740]]) await verifyApp(browser, w, h);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ base: base.href, passed: passed.length, errors }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error, errors); process.exitCode = 1; });
