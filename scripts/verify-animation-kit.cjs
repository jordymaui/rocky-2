'use strict';

// Run against a separately served build. No external resources or saved exports.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { crc32, inflateRawSync } = require('node:zlib');
const kit = new URL('/animation-kit.html', process.env.SITE_URL || 'http://127.0.0.1:8768');
const errors = [];
let passed = 0;

// Inspect the ZIP central directory and actual entry bytes without extracting files.
function archiveFiles(zip) {
  assert.equal(zip.readUInt32LE(0), 0x04034b50);
  const end = zip.lastIndexOf(Buffer.from('504b0506', 'hex'));
  assert.ok(end > 0, 'missing ZIP directory');
  const count = zip.readUInt16LE(end + 10);
  const files = new Map();
  let cursor = zip.readUInt32LE(end + 16);
  for (let i = 0; i < count; i++) {
    assert.equal(zip.readUInt32LE(cursor), 0x02014b50);
    const method = zip.readUInt16LE(cursor + 10), compressedSize = zip.readUInt32LE(cursor + 20);
    const nameSize = zip.readUInt16LE(cursor + 28);
    const name = zip.toString('utf8', cursor + 46, cursor + 46 + nameSize);
    const local = zip.readUInt32LE(cursor + 42), crc = zip.readUInt32LE(cursor + 16);
    cursor += 46 + nameSize + zip.readUInt16LE(cursor + 30) + zip.readUInt16LE(cursor + 32);
    assert.ok(!files.has(name) && /^[\w-]+\.(png|json)$/.test(name), 'unexpected member ' + name);
    assert.equal(zip.readUInt32LE(local), 0x04034b50);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const raw = zip.subarray(start, start + compressedSize);
    assert.ok(method === 0 || method === 8, 'expected stored or deflated entries');
    const bytes = method === 8 ? inflateRawSync(raw, { maxOutputLength: 64 * 1024 * 1024 }) : raw;
    assert.equal(crc32(bytes), crc, name + ' CRC');
    files.set(name, bytes);
  }
  return files;
}

function verifyArchive(zip, { motion, size, fps, flip, loop, holds = {}, rocky = false }) {
  const files = archiveFiles(zip);
  assert.equal(files.size, 2);
  let png, json;
  for (const [name, bytes] of files) {
    if (/\.png$/i.test(name)) {
      assert.equal(bytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
      assert.equal(bytes.readUInt32BE(16), 6 * size);
      assert.equal(bytes.readUInt32BE(20), 4 * size);
      assert.equal(bytes[25], 6, 'expected RGBA artwork');
      png = bytes;
    } else {
      const meta = JSON.parse(bytes.toString('utf8'));
      const prefix = rocky ? 'rocky' : 'test-rig';
      assert.equal(meta.id, prefix + '-' + motion + (flip ? '-mirror' : '') + '-' + size);
      assert.deepEqual([meta.count, meta.columns, meta.rows, meta.width, meta.height], [24, 6, 4, 6 * size, 4 * size]);
      assert.equal(meta.size, size);
      assert.equal(meta.frames.length, 24);
      const ticks = 24 + Object.values(holds).reduce((extra, hold) => extra + hold - 1, 0);
      assert.ok(Math.abs(meta.durationMs - ticks * 1000 / fps) < 0.01, motion + ' cycle duration');
      assert.equal(meta.fps, fps);
      assert.equal(meta.flip, flip);
      assert.equal(meta.loop, loop);
      // Displacement is signed frame pixels per cycle, independent of preview scale.
      const travel = (flip ? -1 : 1) * size * ({ idle: 0, wave: 0, goodbye: 0, walk: rocky ? 0 : 0.272, ball: 2.64 })[motion];
      assert.ok(Number.isFinite(meta.travelX), motion + ' travelX must be numeric');
      assert.ok(Math.abs(meta.travelX - travel) <= Math.abs(travel) * 0.03,
        motion + ' expected travel near ' + travel + 'px, got ' + meta.travelX);
      let elapsed = 0;
      for (const [i, f] of meta.frames.entries()) {
        assert.deepEqual([f.index, f.x, f.y, f.w, f.h], [i, (i % 6) * size, Math.floor(i / 6) * size, size, size]);
        const expected = (holds[i] ?? 1) * 1000 / fps;
        assert.ok(Number.isFinite(f.durationMs) && Math.abs(f.durationMs - expected) < 0.01,
          motion + ' frame ' + i + ' expected ' + expected + 'ms, got ' + f.durationMs);
        elapsed += f.durationMs;
      }
      assert.ok(Math.abs(elapsed - meta.durationMs) < 0.01, motion + ' frame durations sum to cycle');
      json = meta;
    }
  }
  assert.ok(png && json, 'ZIP must contain PNG artwork and JSON metadata');
  assert.ok(files.has(json.image) && files.has(json.id + '.json'));
  return { png, json };
}

// Decode both delivered formats with the browser. Compare all four channels
// in each cell, including the empty area where the last pose used to be.
async function compareFrames({ sheet, frames, size, source, flip }) {
  async function decode(src) {
    const img = new Image();
    img.src = 'data:image/png;base64,' + src;
    await img.decode();
    return img;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const pixels = (img, x, y) => {
    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(img, x, y, size, size, 0, 0, size, size);
    return ctx.getImageData(0, 0, size, size).data;
  };
  const atlas = await decode(sheet);
  const footprints = [];
  // Check the original WebP independently. Comparing two matching exports
  // alone cannot detect the wrong character, cell or direction in both.
  const original = new Image();
  if (source) {
    original.src = source;
    await original.decode();
    if (original.naturalWidth !== 6 * size || original.naturalHeight !== 4 * size) {
      throw new Error('Wrong source dimensions for ' + source);
    }
  }
  for (const [i, src] of frames.entries()) {
    const expected = pixels(atlas, i % 6 * size, Math.floor(i / 6) * size);
    const img = await decode(src);
    if (img.naturalWidth !== size || img.naturalHeight !== size) throw new Error('Wrong cell size ' + i);
    const actual = pixels(img, 0, 0);
    if (actual[3] || !actual.some((v, j) => j % 4 === 3 && v === 255)) throw new Error('Bad alpha ' + i);
    if (actual.some((v, j) => v !== expected[j])) throw new Error('Different PNG pixels at ' + i);
    // Sample the planted feet independently of the moving arm and preview shadows.
    if (source === 'assets/ink-goodbye.webp') {
      let left = size, right = -1, bottom = 0;
      for (let y = Math.round(size * 0.82); y < size; y++) {
        for (let x = 0; x < size; x++) {
          if (actual[(y * size + x) * 4 + 3] < 128) continue;
          left = Math.min(left, x);
          right = Math.max(right, x);
          bottom = y;
        }
      }
      if (right - left < size / 2) throw new Error('Missing support at drawing ' + i);
      footprints.push([left, right, bottom]);
    }
    if (source) {
      const raw = pixels(original, i % 6 * size, Math.floor(i / 6) * size);
      for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
          const a = (y * size + x) * 4, b = (y * size + (flip ? size - 1 - x : x)) * 4;
          for (let c = 0; c < 4; c++) {
            if (actual[a + c] !== raw[b + c]) {
              throw new Error(source + ' differs from export at drawing ' + i + ', pixel ' + x + ',' + y);
            }
          }
        }
      }
    }
  }
  if (footprints.some(p => p.some((v, i) => Math.abs(v - footprints[0][i]) > size * 0.02))) {
    throw new Error('Goodbye support points drift during the arm gesture');
  }
  return frames.length;
}

// Compare each neighbour's exposed pixels to the overlay, without relying on a tint.
async function onionPixels(canvas) {
  const scrub = document.querySelector('#kit-scrub'), selected = Number(scrub.value);
  const pixels = () => canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
  const overlay = pixels();
  document.querySelector('#kit-onion').click();
  const plain = [];
  for (const index of [selected - 1, selected + 1, selected]) {
    scrub.value = String(index);
    scrub.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(resolve => requestAnimationFrame(resolve));
    plain.push(pixels());
  }
  const [before, after, current] = plain;
  let previous = 0, next = 0;
  for (let i = 3; i < overlay.length; i += 4) {
    if (current[i] > 2 || overlay[i] < 5 || overlay[i] > 250) continue;
    if (before[i] > 200 && after[i] < 5) previous++;
    if (after[i] > 200 && before[i] < 5) next++;
  }
  return { previous, next };
}

// Read the transport at display refresh rate. Both timings use the same
// browser clock, so Playwright command latency cannot shorten a hold.
async function playbackDurations() {
  const scrub = document.querySelector('#kit-scrub'), play = document.querySelector('#kit-play');
  const start = Number(scrub.value), times = [performance.now()];
  play.click();
  while (times.length < 3 && performance.now() - times[0] < 3000) {
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (Number(scrub.value) === start + times.length) times.push(performance.now());
  }
  play.click();
  return { held: times[1] - times[0], normal: times[2] - times[1] };
}

// Control display time so a slow runner cannot hide a shortened or repeated hold.
async function verifyResume(page, check) {
  const start = new Date('2026-01-01T00:00:00Z');
  await page.clock.install({ time: start });
  await page.reload();
  await page.waitForSelector('#kit-play:enabled');
  await page.clock.pauseAt(new Date(start.getTime() + 60000));
  const press = () => page.locator('#kit-play').evaluate(button => button.click());
  const state = async (label, frame, playing) => {
    const actual = await page.evaluate(() => [
      Number(document.querySelector('#kit-scrub').value) + 1,
      document.querySelector('#kit-play').getAttribute('aria-label')
    ]);
    check(label + ' (' + actual.join(', ') + ')',
      actual[0] === frame && actual[1] === (playing ? 'Pause animation' : 'Play animation'));
  };
  await page.evaluate(() => {
    const el = id => document.getElementById('kit-' + id);
    el('loop').click();
    el('speed').value = '0.5';
    el('speed').dispatchEvent(new Event('change'));
    el('strip').children[23].click();
    el('hold').value = '8';
    el('hold').dispatchEvent(new Event('change'));
    el('strip').children[22].click();
    el('play').click();
  });
  // One normal tick and eight held ticks at 6 fps take 1,500 ms.
  await page.clock.runFor(500);
  await state('final drawing still playing', 24, true);
  await press();
  await page.clock.fastForward(2000);
  await state('paused on final drawing', 24, false);
  await press();
  await state('resume stays on final drawing', 24, true);
  await page.clock.runFor(960);
  await state('remaining hold respected', 24, true);
  await page.clock.runFor(80);
  await state('one-shot finishes without repeating hold', 24, false);
  await press();
  await state('replay starts at the first drawing', 1, true);

  // On a fresh 8-tick hold spend three ticks at 6 fps and three more at
  // 12 fps. Time in the background and duplicate visibility events cost zero.
  await page.evaluate(() => {
    document.querySelector('#kit-strip').children[23].click();
    document.querySelector('#kit-play').click();
  });
  await page.clock.runFor(500);
  await page.locator('#kit-speed').evaluate(select => {
    select.value = '1';
    select.dispatchEvent(new Event('change'));
  });
  await page.clock.runFor(250);
  const visible = value => page.evaluate(show => {
    if (show) delete document.hidden;
    else Object.defineProperty(document, 'hidden', { value: true, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
    document.dispatchEvent(new Event('visibilitychange'));
  }, value);
  await visible(false);
  await page.clock.fastForward(5000);
  await visible(true);
  await page.clock.runFor(130);
  await state('resumed at the new speed with time left', 24, true);
  await page.clock.runFor(80);
  await state('only the remaining two ticks played', 24, false);
}

// The checkerboard is behind the transparent canvas. Measure the actual
// silhouette across the timeline, independent of the stage's aspect ratio.
async function displacement(canvas, moving) {
  const scrub = document.querySelector('#kit-scrub');
  const centers = [];
  for (let frame = 0; frame < 24; frame += moving ? 1 : 23) {
    scrub.value = String(frame);
    scrub.dispatchEvent(new Event('input', { bubbles: true }));
    await new Promise(resolve => requestAnimationFrame(resolve));
    const { width, height } = canvas;
    const { data } = canvas.getContext('2d').getImageData(0, 0, width, height);
    let left = width, top = height, right = -1, bottom = -1;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] < 24) continue; // Ignore near-transparent resampling noise.
      const p = i >> 2, x = p % width, y = Math.floor(p / width);
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    if (right <= left || bottom <= top) throw new Error('Empty sprite at frame ' + frame);
    if (!left || !top || right >= width - 1 || bottom >= height - 1) {
      throw new Error('Sprite touches stage edge at frame ' + frame + ' in ' + canvas.getAttribute('aria-label'));
    }
    centers.push((left + right) / (2 * width));
  }
  return centers.at(-1) - centers[0];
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
  const travel = el('#kit-travel'), grid = el('#kit-grid'), flip = el('#kit-flip');
  const onion = el('#kit-onion'), hold = el('#kit-hold'), reset = el('#kit-reset-timing');
  const speed = el('#kit-speed'), drawing = 9;
  const duration = async (ticks, fps) => {
    const label = await el('#kit-info').innerText();
    const match = label.match(/(\d+(?:\.\d+)?)\s*(ms|s(?:ec(?:ond)?s?)?)\b/i);
    const seconds = match && Number(match[1]) / (match[2] === 'ms' ? 1000 : 1);
    check(ticks + ' ticks at ' + fps + ' fps: ' + label, match && Math.abs(seconds - ticks / fps) < 0.01);
  };
  const frame = () => stage.evaluate(async canvas => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return canvas.toDataURL();
  });
  const seek = async value => {
    await scrub.fill(String(value));
    check('scrub ' + value, await scrub.inputValue() === String(value));
  };
  const motions = ['idle', 'wave', 'walk', 'ball'];
  await page.goto(kit.href + '#robot');
  await stage.waitFor();
  await page.evaluate(() => document.fonts.ready);
  await fit('initial layout');
  for (const selector of ['#kit-stage', '#kit-play', '#kit-scrub', '#kit-speed', '#kit-loop', '#kit-flip', '#kit-grid',
    '#kit-download', '#kit-onion', '#kit-hold', ...motions.map(id => '[data-motion="' + id + '"]')]) {
    const control = el(selector);
    const box = await control.boundingBox();
    check(selector + ' visible', await control.isVisible() && box && box.x >= -1 && box.x + box.width <= width + 1);
  }
  check('2D stage', await stage.evaluate(c => c.width >= 320 && c.height > 0 && !!c.getContext('2d')));
  check('24 frames at rest', await scrub.evaluate(r => r.type === 'range' && r.min === '0' && r.max === '23' && r.value === '0'));
  check('reduced motion starts paused', /^Play/i.test(await play.getAttribute('aria-label')));
  check('travel defaults off', await travel.getAttribute('aria-pressed') === 'false');
  check('no Goodbye on the test rig', await el('[data-motion="goodbye"]').isHidden());

  await el('[data-motion="wave"]').click();
  check('onion defaults off', await onion.getAttribute('aria-pressed') === 'false');
  await grid.click();
  await play.click();
  await onion.click();
  check('onion pauses playback', await onion.getAttribute('aria-pressed') === 'true' &&
    /^Play/i.test(await play.getAttribute('aria-label')));
  await seek(drawing);
  const ghosts = await stage.evaluate(onionPixels);
  check('both adjacent drawings are translucent', ghosts.previous > 8 && ghosts.next > 8);
  check('onion switches off', await onion.getAttribute('aria-pressed') === 'false');
  await grid.click();

  check('one to eight ticks', await hold.evaluate(select =>
    [...select.options].map(option => option.value).join() === '1,2,3,4,5,6,7,8'));
  check('uniform timing initially', await hold.inputValue() === '1');
  await duration(24, 12);
  await hold.selectOption('3');
  await duration(26, 12);
  check('hold editable', await hold.inputValue() === '3' && await reset.isEnabled());
  await fit('custom timing');
  await seek(drawing + 1);
  check('adjacent drawing still one tick', await hold.inputValue() === '1');
  await el('[data-motion="idle"]').click();
  await seek(drawing);
  check('independent idle timing', await hold.inputValue() === '1');
  await duration(24, 12);
  await hold.selectOption('8');
  await duration(31, 12);
  await reset.click();
  await seek(drawing);
  check('reset restores one tick', await hold.inputValue() === '1');
  await duration(24, 12);
  await el('[data-motion="wave"]').click();
  await seek(drawing);
  check('idle reset preserves wave hold', await hold.inputValue() === '3');
  await speed.selectOption('0.5');
  await duration(26, 6);
  check('hold survives speed change', await hold.inputValue() === '3');
  if (width === 1440) {
    const { held, normal } = await page.evaluate(playbackDurations);
    // At 6 fps the held drawing lasts 500 ms and its successor about 167 ms.
    check('3:1 playback durations ' + held + '/' + normal,
      Math.abs(held - 500) < 90 && Math.abs(normal - 1000 / 6) < 90 && held > normal * 1.8);
  }
  await speed.selectOption('1');
  await duration(26, 12);

  const poses = new Set();
  for (const id of motions) {
    await el('[data-motion="' + id + '"]').click();
    check(id + ' selected', await el('[data-motion][aria-pressed=true]').getAttribute('data-motion') === id);
    const canTravel = id === 'walk' || id === 'ball';
    if (id === 'ball') check('test ball keeps the robot URL', new URL(page.url()).hash === '#robot');
    check(id + ' travel visibility', await travel.isVisible() === canTravel);
    if (/^Pause/i.test(await play.getAttribute('aria-label'))) await play.click();
    await seek(7);
    const pose = await frame();
    poses.add(pose);
    if (id === 'wave' || id === 'walk') {
      await seek(17);
      check(id + ' changes with frame', await frame() !== pose);
    }
    if (canTravel) {
      await grid.click();
      check(id + ' checkerboard', await grid.getAttribute('aria-pressed') === 'true');
      const drift = await stage.evaluate(displacement, false);
      await travel.click();
      check(id + ' travel enabled', await travel.getAttribute('aria-pressed') === 'true');
      await fit(id + ' travel');
      const distance = await stage.evaluate(displacement, true);
      check(id + ' travels right', distance > Math.max(0.05, Math.abs(drift) * 2));
      await flip.click();
      const mirrored = await stage.evaluate(displacement, true);
      check(id + ' travels left when mirrored', mirrored < -0.05 && Math.abs(distance + mirrored) < 0.03);
      await flip.click();
      await travel.click();
      await grid.click();
      check(id + ' in-place restored', await travel.getAttribute('aria-pressed') === 'false');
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
  for (const rate of ['1.5', '1', '0.5']) {
    await speed.selectOption(rate);
    check('speed ' + rate, await speed.inputValue() === rate);
  }
  await seek(0);
  await play.click();
  check('playing', /^Pause/i.test(await play.getAttribute('aria-label')));
  await page.waitForFunction(() => Number(document.querySelector('#kit-scrub').value) > 0);
  await play.click();
  check('paused', /^Play/i.test(await play.getAttribute('aria-label')));
  check('paused frame holds', await frame() === await frame());
  await fit('controls');

  async function downloadFile(button, extension) {
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 60000 }), el(button).click()]);
    try {
      const source = new URL(download.url());
      check('local blob ' + extension, source.protocol === 'blob:' && source.origin === kit.origin &&
        download.suggestedFilename().endsWith(extension));
      const chunks = [];
      for await (const chunk of await download.createReadStream()) chunks.push(chunk);
      return Buffer.concat(chunks);
    } finally {
      await download.delete();
    }
  }
  async function downloadKit(settings, sequence = false) {
    const format = el('#kit-format');
    await format.selectOption('sheet');
    const { png, json } = verifyArchive(await downloadFile('#kit-download', '.zip'), settings);
    passed++;
    if (!sequence) return png;
    await format.selectOption('frames');
    const files = archiveFiles(await downloadFile('#kit-download', '-frames.zip'));
    check('one sequence entry per frame and manifest', files.size === 25);
    const clip = JSON.parse(files.get(json.id + '.json').toString('utf8'));
    const { image, rows, columns, width, height, frames, ...shared } = json;
    const names = frames.map(f => json.id + '-frame-' + String(f.index + 1).padStart(2, '0') + '.png');
    if (settings.motion === 'goodbye') {
      const unique = new Set(names.map(name => crc32(files.get(name))));
      check('Goodbye contains at least eight distinct drawings', unique.size >= 8);
    }
    assert.deepEqual(clip, { ...shared, frames: frames.map(({ index, w, h, durationMs }) =>
      ({ index, w, h, durationMs, image: names[index] })) });
    const count = await page.evaluate(compareFrames, {
      size: json.size, sheet: png.toString('base64'), frames: names.map(name => files.get(name).toString('base64')),
      source: settings.rocky ? 'assets/ink-' + settings.motion + '.webp' : null, flip: settings.flip
    });
    check(settings.motion + ' sequence matches the sprite sheet', count === 24);
    const selected = Number(await scrub.inputValue());
    const still = await downloadFile('#kit-still', names[selected]);
    check('still matches selected drawing', still.equals(files.get(names[selected])));
    return png;
  }
  if (width === 1440) {
    await downloadKit({ motion: 'ball', size: 384, fps: 6, flip: false, loop: true }, true);
    await el('[data-motion="walk"]').click();
    await el('#kit-size').selectOption('128');
    await el('#kit-speed').selectOption('1');
    await el('#kit-loop').click();
    await flip.click();
    await travel.click();
    check('mirrored one-shot travel preview', await travel.getAttribute('aria-pressed') === 'true' &&
      await flip.getAttribute('aria-pressed') === 'true' && await el('#kit-loop').getAttribute('aria-pressed') === 'false');
    await downloadKit({ motion: 'walk', size: 128, fps: 12, flip: true, loop: false }, true);

    await el('[data-motion="wave"]').click();
    await seek(drawing);
    await speed.selectOption('0.5');
    check('wave hold retained for export', await hold.inputValue() === '3');
    const settings = { motion: 'wave', size: 128, fps: 6, flip: true, loop: false, holds: { [drawing]: 3 } };
    const clean = await downloadKit(settings);
    await onion.click();
    check('onion visible during export', await onion.getAttribute('aria-pressed') === 'true');
    check('onion stays out of exported sheet', clean.equals(await downloadKit(settings, true)));
    await onion.click();
    await reset.click();
    await duration(24, 6);
    await downloadKit({ ...settings, holds: {} });
  } else if (width === 390) {
    await el('[data-motion="idle"]').click();
    await el('#kit-size').selectOption('256');
    await el('#kit-strip button').nth(22).click();
    check('phone selects frame 23', await scrub.inputValue() === '22');
    await hold.selectOption('4');
    await downloadKit({ motion: 'idle', size: 256, fps: 6, flip: false, loop: true, holds: { 22: 4 } }, true);
    await speed.selectOption('1');
    await el('#kit-size').selectOption('384');
    for (const motion of ['wave', 'walk', 'ball']) {
      await el('[data-motion="' + motion + '"]').click();
      await seek(23);
      const holds = motion === 'wave' ? { [drawing]: 3 } : {};
      await downloadKit({ motion, size: 384, fps: 12, flip: false, loop: true, holds }, true);
    }
  }
  // Start with a clean navigation, as a user following the walk link would.
  await page.goto(width === 320 ? kit.href : kit.href + '#walk');
  await page.reload();
  await page.waitForSelector('#kit-play:enabled');
  check('Rocky walk opens directly', await el('[data-character="rocky"]').getAttribute('aria-pressed') === 'true' &&
    await el('[data-motion="walk"]').getAttribute('aria-pressed') === 'true' && await el('[data-motion="idle"]').isHidden());
  check('Rocky reduced motion starts paused', await scrub.inputValue() === '0' && /^Play/i.test(await play.getAttribute('aria-label')));
  await fit('Rocky walk');
  await seek(23);
  await play.click();
  await page.waitForFunction(() => Number(document.querySelector('#kit-scrub').value) < 8);
  await play.click();
  check('Rocky wraps across the loop seam', Number(await scrub.inputValue()) < 23);
  await seek(drawing);
  await hold.selectOption('4');
  await el('[data-character="robot"]').click();
  await el('[data-motion="walk"]').click();
  await seek(drawing);
  check('Rocky hold does not change the test walk', await hold.inputValue() === '1');
  await hold.selectOption('2');
  await el('[data-character="rocky"]').click();
  await page.waitForSelector('[data-motion="walk"]:enabled');
  await seek(drawing);
  check('Rocky retains its own hold', await hold.inputValue() === '4');
  await reset.click();
  await grid.click();
  check('no Ball on Rocky', await el('[data-motion="ball"]').isHidden());
  for (const motion of ['walk', 'wave', 'goodbye']) {
    await el('[data-motion="' + motion + '"]').click();
    check('Rocky ' + motion + ' stage', (await stage.getAttribute('aria-label')).toLowerCase() === 'rocky, ' + motion);
    check('Rocky ' + motion + ' travel hidden', await travel.isHidden());
    if (motion === 'walk' || motion === 'goodbye') {
      check('Rocky ' + motion + ' stays centred', Math.abs(await stage.evaluate(displacement, true)) < 0.05);
    }
    await fit('Rocky ' + motion);
    if (width === 1440 || width === 390) {
      const mirrored = width === 390;
      if (mirrored) await flip.click();
      await seek(7);
      await downloadKit({ rocky: true, motion, size: 384, fps: 12, flip: mirrored, loop: true }, true);
      if (mirrored) await flip.click();
    }
  }
  // Exercise first-load routing and real playback, including existing shared Ball links.
  await page.goto('about:blank');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto(kit.href + (width === 320 ? '#ball' : '#goodbye'));
  await page.waitForSelector('#kit-play:enabled');
  check('Rocky goodbye opens directly', new URL(page.url()).hash === '#goodbye' &&
    await el('[data-motion="goodbye"]').getAttribute('aria-pressed') === 'true' &&
    await el('[data-motion="ball"]').isHidden());
  check('Goodbye autoplays on loop', /^Pause/i.test(await play.getAttribute('aria-label')) &&
    await el('#kit-loop').getAttribute('aria-pressed') === 'true');
  await seek(23);
  const lastPose = await frame();
  await play.click();
  await page.waitForFunction(() => {
    const current = Number(document.querySelector('#kit-scrub').value);
    return current >= 3 && current < 10;
  });
  await play.click();
  check('Goodbye wraps with visible movement', await frame() !== lastPose);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (width === 1440 || width === 390) {
    await page.goto(kit.href + '#robot');
    await verifyResume(page, check);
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
