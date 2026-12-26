import { makeSheet, packSheet, packFrames, download } from './kit-export.js';

const get = id => document.getElementById('kit-' + id);
const stage = get('stage'), ctx = stage.getContext('2d');
const moves = [...document.querySelectorAll('[data-motion]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sheets = new Map(), strip = [];
const count = 24, cell = 384, columns = 6;
const timings = new Map(moves.map(button => [button.dataset.motion, Array(count).fill(1)]));
const ghost = document.createElement('canvas');
ghost.width = ghost.height = cell;
const tint = ghost.getContext('2d');
// Orthographic units in kit-rig.mjs. One cycle spans two planted steps or
// the circumference of the outside tread, independent of the playback rate.
const distance = {idle: 0, wave: 0, walk: 1.024 / 3.78, ball: 2 * Math.PI * 1.59 / 3.78};
let travel = false, onion = false;
let motion = 'wave', frame = 0, fps = 12, loop = true, flip = false, grid = false;
let playing = false, raf, last;
let pausedTicks = 0, finished = false;

function paint(context, sheet, index, size, mirror = false) {
  context.save();
  if (mirror) { context.translate(size, 0); context.scale(-1, 1); }
  context.imageSmoothingQuality = 'high';
  context.drawImage(sheet, index % columns * cell, Math.floor(index / columns) * cell,
    cell, cell, 0, 0, size, size);
  context.restore();
}

function travelX(size) {
  return (flip ? -1 : 1) * size * distance[motion];
}

function showDistance() {
  const pixels = travelX(Number(get('size').value));
  get('distance').hidden = pixels === 0;
  get('distance').textContent = Math.abs(pixels).toFixed(1) + ' px ' + (flip ? 'left' : 'right') + ' per cycle';
}

function showHold() {
  const ticks = timings.get(motion)[frame];
  get('hold').value = String(ticks);
  get('hold-time').textContent = Math.round(1000 * ticks / fps) + ' ms';
}

function showTiming() {
  const holds = timings.get(motion);
  const ticks = holds.reduce((sum, hold) => sum + hold, 0);
  const duration = Number((ticks / fps).toFixed(2));
  get('info').textContent = count + ' frames · ' + fps + ' fps · ' + duration + (duration === 1 ? ' second' : ' seconds');
  get('reset-timing').hidden = ticks === count;
  strip.forEach((button, i) => {
    const held = holds[i] > 1;
    button.classList.toggle('held', held);
    button.lastChild.textContent = String(i + 1).padStart(2, '0') + (held ? ' · ' + holds[i] + '×' : '');
    button.setAttribute('aria-label', 'Go to frame ' + (i + 1) + (held ? ', hold ' + holds[i] + ' times' : ''));
  });
  showHold();
}

// Paint from the unmodified source sheet. Travel continues across the loop
// seam so the preceding pose sits one step behind even at frame zero.
function neighbour(delta, color, size, across) {
  const index = frame + delta;
  if (!loop && (index < 0 || index >= count)) return;
  tint.clearRect(0, 0, cell, cell);
  paint(tint, sheets.get(motion), (index + count) % count, cell, flip);
  tint.save();
  tint.globalCompositeOperation = 'source-in';
  tint.fillStyle = color;
  tint.fillRect(0, 0, cell, cell);
  tint.restore();
  ctx.save();
  ctx.globalAlpha = .42;
  ctx.drawImage(ghost, across ? delta * travelX(size) / count : 0, 0, size, size);
  ctx.restore();
}

function revealFrame() {
  const rail = get('strip'), button = strip[frame];
  if (rail.scrollWidth <= rail.clientWidth) return;
  const {left, right} = rail.getBoundingClientRect();
  const box = button.getBoundingClientRect();
  if (box.left < left + 2 || box.right > right - 2) {
    rail.scrollLeft += (box.left + box.right - left - right) / 2;
  }
}

function redraw() {
  const {width, height} = stage;
  const across = travel && distance[motion] > 0;
  const route = across ? distance[motion] * (1 + (onion ? 2 / count : 0)) : 0;
  const size = Math.min(height, width / (1 + route));
  const shift = travelX(size) * (frame / count - .5);
  const center = width / 2 + (across ? shift : 0);
  const baseline = height / 2 + size * .42;
  ctx.clearRect(0, 0, width, height);
  if (!grid) {
    ctx.save();
    ctx.translate(center, baseline - size * .006);
    ctx.scale(size * .35, size * .05);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#18285945');
    shadow.addColorStop(1, '#18285900');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    if (distance[motion]) {
      // Use a whole number of markings per cycle for a seamless treadmill.
      const step = Math.abs(travelX(size)) / (motion === 'walk' ? 4 : 5);
      const offset = across ? 0 : -shift % step;
      ctx.fillStyle = '#244d9a55';
      for (let x = offset - step; x < width; x += step) ctx.fillRect(x, baseline + size * .04, step * .33, 3);
    }
  }
  ctx.save();
  ctx.translate(center - size / 2, (height - size) / 2);
  if (onion && !playing) {
    neighbour(-1, '#1646c8', size, across);
    neighbour(1, '#e45f1d', size, across);
  }
  paint(ctx, sheets.get(motion), frame, size, flip);
  ctx.restore();
  get('scrub').value = frame;
  const label = String(frame + 1).padStart(2, '0') + ' / ' + count;
  get('frame').textContent = label;
  get('scrub').setAttribute('aria-valuetext', 'Frame ' + (frame + 1) + ' of ' + count);
  strip.forEach((button, i) => {
    if (i === frame) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
  showHold();
  if (!playing) revealFrame();
}

function thumbnails() {
  strip.forEach((button, i) => {
    const canvas = button.firstChild, preview = canvas.getContext('2d');
    preview.clearRect(0, 0, canvas.width, canvas.height);
    paint(preview, sheets.get(motion), i, canvas.width, flip);
  });
}

function tick(time) {
  const interval = 1000 / fps;
  const holds = timings.get(motion);
  let elapsed = Math.floor((time - last) / interval);
  if (elapsed >= holds[frame]) {
    // Advance by whole exposures only. Carry fractional time to the next paint.
    if (loop && elapsed >= count) {
      const cycle = holds.reduce((sum, hold) => sum + hold, 0);
      last += Math.floor(elapsed / cycle) * cycle * interval;
      elapsed %= cycle;
    }
    while (elapsed >= holds[frame]) {
      elapsed -= holds[frame];
      last += holds[frame] * interval;
      if (!loop && frame === count - 1) {
        finished = true;
        play(false);
        return;
      }
      frame = (frame + 1) % count;
    }
    redraw();
  }
  raf = requestAnimationFrame(tick);
}

// Keep the fraction of the current hold already shown, in exposure ticks.
// Pausing between paints must preserve the drawing the user actually saw.
function suspendClock() {
  cancelAnimationFrame(raf);
  if (last === undefined) return;
  const spent = Math.max(0, performance.now() - last) * fps / 1000;
  pausedTicks = Math.min(spent, timings.get(motion)[frame]);
  last = undefined;
}

function resumeClock() {
  if (!playing || document.hidden || last !== undefined) return;
  last = performance.now() - pausedTicks * 1000 / fps;
  raf = requestAnimationFrame(tick);
}

function play(active, startFrame) {
  suspendClock();
  if (startFrame !== undefined || (active && finished)) {
    frame = startFrame ?? 0;
    pausedTicks = 0;
    finished = false;
  }
  playing = active;
  get('play').classList.toggle('playing', playing);
  get('play').setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  resumeClock();
  redraw();
}

function seek(index) {
  play(false, (index + count) % count);
}

function choose(button) {
  motion = button.dataset.motion;
  moves.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  get('title').textContent = button.textContent;
  get('travel').hidden = !distance[motion];
  showDistance();
  stage.setAttribute('aria-label', 'Orange test robot, ' + button.textContent.toLowerCase());
  get('strip').scrollLeft = 0;
  thumbnails();
  play(!reduced.matches, 0);
  showTiming();
}

function toggle(id, callback) {
  const button = get(id);
  button.onclick = () => {
    const on = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', String(on));
    callback(on);
  };
}

async function save(still) {
  const size = Number(get('size').value), sheet = sheets.get(motion);
  const id = 'test-rig-' + motion + (flip ? '-mirror' : '') + '-' + size;
  const sequence = get('format').value === 'frames';
  const status = get('status');
  get('still').disabled = get('download').disabled = true;
  status.textContent = still ? 'Saving frame…' : sequence ? 'Saving all 24 drawings…' : 'Building the sheet…';
  try {
    let blob, name;
    if (still) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = size;
      name = id + '-frame-' + String(frame + 1).padStart(2, '0') + '.png';
      paint(canvas.getContext('2d'), sheet, frame, size, flip);
      blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob) throw new Error('Frame encoding failed.');
    } else {
      const displacement = travelX(size);
      const result = await makeSheet({
        id, count, fps, size, loop, flip, holds: timings.get(motion).slice(),
        draw: (context, index) => paint(context, sheet, index, size)
      });
      result.meta.travelX = displacement;
      name = id + (sequence ? '-frames.zip' : '.zip');
      try {
        blob = await (sequence ? packFrames(result) : packSheet(result));
      } finally {
        result.canvas.width = result.canvas.height = 0;
      }
    }
    download(blob, name);
    status.textContent = 'Ready to save · ' + name;
  } catch (error) {
    console.error(error);
    status.textContent = 'Could not prepare the download. Try a smaller frame size.';
  } finally {
    get('still').disabled = get('download').disabled = false;
  }
}

async function start() {
  const controls = document.querySelectorAll('button, input, select');
  controls.forEach(control => { control.disabled = true; });
  await Promise.all(moves.map(async button => {
    const id = button.dataset.motion;
    const img = new Image();
    img.src = 'assets/kit-' + id + '.webp';
    await img.decode();
    if (img.naturalWidth !== cell * columns || img.naturalHeight !== cell * count / columns) {
      throw new Error('Invalid sprite dimensions for ' + id);
    }
    sheets.set(id, img);
    const thumb = button.querySelector('canvas');
    paint(thumb.getContext('2d'), img, { idle: 0, wave: 8, walk: 3, ball: 5 }[id], thumb.width);
    button.onclick = () => choose(button);
  }));
  for (let i = 0; i < count; i++) {
    const button = document.createElement('button'), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 120;
    button.type = 'button';
    button.onclick = () => seek(i);
    button.append(canvas, document.createElement('span'));
    get('strip').append(button);
    strip.push(button);
  }
  get('play').onclick = () => play(!playing);
  get('prev').onclick = () => seek(frame - 1);
  get('next').onclick = () => seek(frame + 1);
  get('scrub').oninput = event => seek(Number(event.target.value));
  get('speed').onchange = event => {
    suspendClock();
    fps = 12 * Number(event.target.value);
    showTiming();
    resumeClock();
  };
  const hold = get('hold');
  // Freeze the selected drawing before the native picker opens on a phone.
  hold.onfocus = hold.onpointerdown = () => { if (playing) play(false); };
  hold.onchange = () => {
    timings.get(motion)[frame] = Number(hold.value);
    seek(frame);
    showTiming();
  };
  get('reset-timing').onclick = () => {
    timings.get(motion).fill(1);
    seek(frame);
    showTiming();
    hold.focus({ preventScroll: true });
  };
  toggle('onion', on => {
    onion = on;
    get('neighbours').hidden = !on;
    if (on) play(false);
    else redraw();
  });
  toggle('loop', on => { loop = on; redraw(); });
  toggle('flip', on => { flip = on; showDistance(); thumbnails(); redraw(); });
  toggle('travel', on => { travel = on; redraw(); });
  get('size').onchange = showDistance;
  get('format').onchange = event => {
    get('hint').textContent = event.target.value === 'frames'
      ? 'ZIP with 24 transparent PNGs and JSON frame timings'
      : 'ZIP with a transparent PNG sheet and JSON frame timings';
    get('status').textContent = '';
  };
  toggle('grid', on => {
    grid = on;
    get('surface').classList.toggle('checked', grid);
    redraw();
  });
  get('download').onclick = () => save(false);
  get('still').onclick = () => save(true);
  reduced.addEventListener('change', event => { if (event.matches) play(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspendClock();
    else resumeClock();
  });
  document.addEventListener('keydown', event => {
    if (event.target !== document.body || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Space') { event.preventDefault(); play(!playing); }
    if (event.key === 'ArrowLeft') seek(frame - 1);
    if (event.key === 'ArrowRight') seek(frame + 1);
  });
  choose(moves.find(b => b.dataset.motion === motion));
  new ResizeObserver(() => {
    if (!stage.clientHeight || !stage.clientWidth) return;
    const next = Math.round(stage.height * stage.clientWidth / stage.clientHeight);
    if (next !== stage.width) { stage.width = next; redraw(); }
  }).observe(stage);
  get('loading').hidden = true;
  controls.forEach(control => { control.disabled = false; });
}

start().catch(error => {
  get('loading').textContent = 'The preview could not load. Refresh to try again.';
  console.error(error);
});
