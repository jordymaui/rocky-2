'use strict';

// Run against a separately served build. No external resources or saved exports.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { inflateRawSync } = require('node:zlib');
const kit = new URL('/animation-kit.html', process.env.SITE_URL || 'http://127.0.0.1:8768');
const errors = [];
let passed = 0;

// Inspect the ZIP central directory and actual entry bytes without extracting files.
function verifyArchive(zip) {
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const end = zip.lastIndexOf(Buffer.from('504b0506', 'hex'));
  assert.ok(end > 0, 'missing ZIP directory');
  const count = zip.readUInt16LE(end + 10);
  let cursor = zip.readUInt32LE(end + 16), png = 0, json = 0;
  for (let i = 0; i < count; i++) {
    assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
    const method = zip.readUInt16LE(cursor + 10), size = zip.readUInt32LE(cursor + 20);
    const nameSize = zip.readUInt16LE(cursor + 28);
    const name = zip.toString('utf8', cursor + 46, cursor + 46 + nameSize);
    const local = zip.readUInt32LE(cursor + 42);
    cursor += 46 + nameSize + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
    if (!/\.(png|json)$/i.test(name)) continue;
    assert.equal(zip.readUInt32LE(local), 0x04034b50);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const raw = zip.subarray(start, start + size);
    assert.ok(method === 0 || method === 8, 'expected stored or deflated entries');
    const bytes = method === 8 ? inflateRawSync(raw, { maxOutputLength: 64 * 1024 * 1024 }) : raw;
    if (/\.png$/i.test(name)) {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
      assert.equal(bytes.readUInt32BE(16), 6 * 384);
      assert.equal(bytes.readUInt32BE(20), 4 * 384);
      assert.equal(bytes[25], 6, 'expected RGBA artwork');
      png++;
    } else {
      const meta = JSON.parse(bytes.toString('utf8'));
      assert.equal(meta.frames.length, 24);
      assert.equal(meta.durationMs, 4000);
      assert.equal(meta.fps, 6);
      assert.equal(meta.flip, false);
      assert.equal(meta.loop, true);
      for (const [i, f] of meta.frames.entries()) {
        assert.deepEqual([f.index, f.x, f.y, f.w, f.h], [i, (i % 6) * 384, Math.floor(i / 6) * 384, 384, 384]);
      }
      json++;
    }
  }
  assert.ok(png && json, 'ZIP must contain PNG artwork and JSON metadata');
}

async function verify(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height }, reducedMotion: 'reduce', serviceWorkers: 'block', acceptDownloads: true
  });
  const el = selector => page.locator(selector);
  const check = (label, ok) => { assert.ok(ok, width + 'px ' + label); passed++; };
  const fit = async label => check(label + ' fits', await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  page.setDefaultTimeout(15000);
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route('**/*', route => {
    const req = route.request(), url = new URL(req.url());
    const asset = /\.(?:js|mjs|css|png|svg|webp|ico|woff2?|ttf|json)$/i.test(url.pathname) &&
      !/(?:rocky-(?:character|pixel|rig)|character3d|mineral[-.])/i.test(url.pathname);
    if (req.method() === 'GET' && url.origin === kit.origin &&
        (url.protocol === 'blob:' || url.pathname === kit.pathname || asset)) return route.continue();
    errors.push('Blocked request ' + req.method() + ' ' + url.pathname);
    return route.abort();
  });
  const stage = el('#kit-stage'), scrub = el('#kit-scrub'), play = el('#kit-play');
  const frame = () => stage.evaluate(async canvas => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return canvas.toDataURL();
  });
  const seek = async value => {
    await scrub.fill(String(value));
    check('scrub ' + value, await scrub.inputValue() === String(value));
  };
  const motions = ['idle', 'wave', 'walk', 'ball'];
  await page.goto(kit.href);
  await stage.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await fit('initial layout');
  for (const selector of ['#kit-stage', '#kit-play', '#kit-scrub', '#kit-speed', '#kit-loop', '#kit-flip',
    '#kit-download', ...motions.map(id => '[data-motion="' + id + '"]')]) {
    const control = el(selector);
    const box = await control.boundingBox();
    check(selector + ' visible', await control.isVisible() && box && box.x >= -1 && box.x + box.width <= width + 1);
  }
  check('2D stage', await stage.evaluate(c => c.width >= 320 && c.height > 0 && !!c.getContext('2d')));
  check('24 frames at rest', await scrub.evaluate(r => r.type === 'range' && r.min === '0' && r.max === '23' && r.value === '0'));
  check('reduced motion starts paused', /^Play/i.test(await play.getAttribute('aria-label')));

  const poses = new Set();
  for (const id of motions) {
    await el('[data-motion="' + id + '"]').click();
    check(id + ' selected', await el('[data-motion][aria-pressed=true]').getAttribute('data-motion') === id);
    if (/^Pause/i.test(await play.getAttribute('aria-label'))) await play.click();
    await seek(7);
    const pose = await frame();
    poses.add(pose);
    if (id === 'wave' || id === 'walk') {
      await seek(17);
      check(id + ' changes with frame', await frame() !== pose);
    }
    await fit(id);
  }
  check('distinct motion previews', poses.size === motions.length);
  for (const selector of ['#kit-flip', '#kit-loop']) {
    const button = el(selector), initial = await button.getAttribute('aria-pressed');
    check(selector + ' boolean state', ['true', 'false'].includes(initial));
    for (const expected of [String(initial !== 'true'), initial]) {
      await button.click();
      check(selector + ' toggle', await button.getAttribute('aria-pressed') === expected);
    }
  }
  for (const speed of ['1.5', '1', '0.5']) {
    await el('#kit-speed').selectOption(speed);
    check('speed ' + speed, await el('#kit-speed').inputValue() === speed);
  }
  await seek(0);
  await play.click();
  check('playing', /^Pause/i.test(await play.getAttribute('aria-label')));
  await page.waitForFunction(() => Number(document.querySelector('#kit-scrub').value) > 0);
  await play.click();
  check('paused', /^Play/i.test(await play.getAttribute('aria-label')));
  check('paused frame holds', await frame() === await frame());
  await fit('controls');

  if (width === 1440) {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), el('#kit-download').click()]);
    try {
      const source = new URL(download.url());
      check('local blob ZIP', source.protocol === 'blob:' && source.origin === kit.origin && /\.zip$/i.test(download.suggestedFilename()));
      const chunks = [];
      for await (const chunk of await download.createReadStream()) chunks.push(chunk);
      verifyArchive(Buffer.concat(chunks));
      passed++;
    } finally {
      await download.delete();
    }
  }
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.BROWSER_EXECUTABLE });
  try {
    for (const [w, h] of [[1440, 1000], [390, 844], [320, 740]]) await verify(browser, w, h);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ page: kit.href, passed, errors }));
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error, errors); process.exitCode = 1; });
