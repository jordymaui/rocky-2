import { makeSheet, packSheet, packFrames, download } from './kit-export.js';

const get = id => document.getElementById('kit-' + id);
const stage = get('stage'), ctx = stage.getContext('2d');
const moves = [...document.querySelectorAll('[data-motion]')];
const characters = [...document.querySelectorAll('[data-character]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sheets = new Map(), strip = [];
const count = 24, cell = 384, columns = 6;
const ghost = document.createElement('canvas');
ghost.width = ghost.height = cell;
const tint = ghost.getContext('2d');
// Orthographic units in kit-rig.mjs. One cycle spans two planted steps or
// the circumference of the outside tread, independent of the playback rate.
const ballDistance = 2 * Math.PI * 1.59 / 3.78;
const models = {
  robot: {
    name: 'Test rig 01', label: 'Orange test robot', prefix: 'kit', file: 'test-rig',
    start: 'wave', distance: { idle: 0, wave: 0, walk: 1.024 / 3.78, ball: ballDistance }
  },
  rocky: {
    name: 'Rocky', label: 'Rocky', prefix: 'ink', file: 'rocky',
    start: 'walk', distance: { wave: 0, walk: 0, goodbye: 0 }
  }
};
for (const model of Object.values(models)) {
  model.timings = new Map(Object.keys(model.distance).map(id => [id, Array(count).fill(1)]));
}
let model, distance, timings, selection = 0, saving = false;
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

// Floor contacts follow the five separate step arcs used to bake the front walk.
// Values are rest X, ground Y, peak lift frame and sideways reach in design units.
const feet = [
  [468, 1140, 3, 73], [1091, 1126, 8, -78], [137, 1155, 12.6, 54],
  [855, 1117, 17.3, -124], [302, 1048, 22.1, 6]
];

function contactShadow(x, y, rx, ry, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(rx, ry);
  ctx.globalAlpha = alpha;
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  gradient.addColorStop(0, '#112451');
  gradient.addColorStop(1, '#172f7100');
  ctx.fillStyle = gradient;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

function walkShadows(center, height, size) {
  ctx.save();
  ctx.translate(center, height / 2 - 7 * size / 1254);
  const scale = .931 * size / 1254;
  ctx.scale(flip ? -scale : scale, scale);
  ctx.translate(-610, -681);
  contactShadow(601, 1102, 560, 104, .22);
  feet.forEach(([x, y, peak, reach], i) => {
    const swing = i === 4 ? .265 : .306;
    const phase = (1 + (frame - peak) / count + swing / 2) % 1;
    const t = phase / swing, lift = t < 1 ? Math.sin(t * Math.PI) ** 2 : 0;
    const step = t < 1 ? t - Math.sin(2 * Math.PI * t) / (2 * Math.PI) - .5
      : .5 - (phase - swing) / (1 - swing);
    contactShadow(x + reach * lift + (x - 610) * .029 * step, y + 74.4 * step - 2,
      115 + 33 * lift, 20 + 12 * lift, .30 - .25 * lift);
  });
  ctx.restore();
}

function goodbyeShadows(center, height, size) {
  // Three planted tips, in the 1344-unit drawing space of the farewell.
  ctx.save();
  ctx.translate(center, height / 2);
  const scale = size / 1344;
  ctx.scale(flip ? -scale : scale, scale);
  ctx.translate(-587, -690);
  contactShadow(590, 1150, 580, 100, .21);
  contactShadow(130, 1224, 123, 23, .31);
  contactShadow(349, 1128, 93, 17, .26);
  contactShadow(1009, 1146, 114, 21, .30);
  ctx.restore();
}

function redraw() {
  if (!sheets.has(motion)) return;
  const {width, height} = stage;
  const across = travel && distance[motion] > 0;
  const route = across ? distance[motion] * (1 + (onion ? 2 / count : 0)) : 0;
  const size = Math.min(height, width / (1 + route));
  const shift = travelX(size) * (frame / count - .5);
  const center = width / 2 + (across ? shift : 0);
  const baseline = height / 2 + size * .42;
  ctx.clearRect(0, 0, width, height);
  if (!grid) {
    if (model === models.rocky && motion === 'walk') walkShadows(center, height, size);
    else if (motion === 'goodbye') goodbyeShadows(center, height, size);
    else if (model === models.rocky && motion === 'wave') contactShadow(center, baseline, size * .49, size * .062, .23);
    else contactShadow(center, baseline - size * .006, size * .35, size * .05, .27);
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
  stage.setAttribute('aria-label', model.label + ', ' + button.textContent.toLowerCase());
  get('status').textContent = '';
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
  const id = model.file + '-' + motion + (flip ? '-mirror' : '') + '-' + size;
  const sequence = get('format').value === 'frames';
  const status = get('status');
  saving = get('still').disabled = get('download').disabled = true;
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
    saving = false;
    get('still').disabled = get('download').disabled = !sheets.has(motion);
  }
}

async function loadSheet(key) {
  const img = new Image();
  img.src = 'assets/' + key + '.webp';
  await img.decode();
  if (img.naturalWidth !== cell * columns || img.naturalHeight !== cell * count / columns) {
    throw new Error('Invalid sprite dimensions for ' + key);
  }
  return img;
}

async function selectCharacter(id, clip = models[id].start) {
  // Discard late loads if a second selection arrives over a slow connection.
  const request = ++selection;
  suspendClock();
  playing = false;
  model = models[id];
  ({ distance, timings } = model);
  motion = clip;
  sheets.clear();
  const controls = document.querySelectorAll('.workspace :is(button, input, select):not([data-motion], #kit-retry)');
  controls.forEach(control => { control.disabled = true; });
  characters.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.character === id)));
  get('name').textContent = model.name;
  get('title').textContent = moves.find(button => button.dataset.motion === clip).textContent;
  get('travel').hidden = !distance[clip];
  get('loading').hidden = false;
  get('message').textContent = 'Loading ' + model.name + '…';
  get('retry').hidden = true;
  get('retry').onclick = () => selectCharacter(id, clip);
  get('status').textContent = '';
  ctx.clearRect(0, 0, stage.width, stage.height);
  for (const button of [...moves, ...strip]) {
    const thumb = button.firstChild;
    thumb.getContext('2d').clearRect(0, 0, thumb.width, thumb.height);
  }
  for (const button of moves) {
    button.hidden = !timings.has(button.dataset.motion);
    button.disabled = true;
    button.setAttribute('aria-pressed', String(button.dataset.motion === clip));
  }
  // The requested clip starts as soon as it decodes. A missing secondary
  // sheet never blocks playback or export of a working one.
  const clips = moves.filter(button => !button.hidden);
  clips.sort((a, b) => Number(b.dataset.motion === clip) - Number(a.dataset.motion === clip));
  let started = false;
  for (const button of clips) {
    const name = button.dataset.motion;
    let sheet;
    try {
      sheet = await loadSheet(model.prefix + '-' + name);
    } catch {
      if (request !== selection) return;
      button.hidden = true;
      continue;
    }
    if (request !== selection) return;
    sheets.set(name, sheet);
    const thumb = button.firstChild;
    paint(thumb.getContext('2d'), sheet, { idle: 0, wave: 8, walk: 3, goodbye: 5, ball: 5 }[name], thumb.width);
    button.disabled = false;
    if (!started) {
      started = true;
      controls.forEach(control => { control.disabled = false; });
      get('still').disabled = get('download').disabled = saving;
      get('loading').hidden = true;
      choose(button);
    }
  }
  if (!started) {
    get('message').textContent = 'Could not load ' + model.name + '.';
    get('retry').hidden = false;
  }
}

function selectFromURL() {
  if (location.hash === '#ball') history.replaceState(null, '', '#goodbye');
  const hash = location.hash.slice(1);
  const robot = hash === 'robot' || (!hash && new URLSearchParams(location.search).get('character') === 'robot');
  selectCharacter(robot ? 'robot' : 'rocky', models.rocky.timings.has(hash) ? hash : undefined);
}

function start() {
  characters.forEach(button => {
    button.onclick = () => {
      if (button.getAttribute('aria-pressed') !== 'true') {
        history.replaceState(null, '', '#' + button.dataset.character);
        selectCharacter(button.dataset.character);
      }
    };
  });
  moves.forEach(button => {
    button.onclick = () => {
      if (model === models.rocky) history.replaceState(null, '', '#' + button.dataset.motion);
      choose(button);
    };
  });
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
  reduced.addEventListener('change', event => { if (event.matches && playing) play(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspendClock();
    else resumeClock();
  });
  document.addEventListener('keydown', event => {
    if (!sheets.has(motion) || event.target !== document.body || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Space') { event.preventDefault(); play(!playing); }
    if (event.key === 'ArrowLeft') seek(frame - 1);
    if (event.key === 'ArrowRight') seek(frame + 1);
  });
  selectFromURL();
  window.addEventListener('hashchange', selectFromURL);
  new ResizeObserver(() => {
    if (!stage.clientHeight || !stage.clientWidth) return;
    const next = Math.round(stage.height * stage.clientWidth / stage.clientHeight);
    if (next !== stage.width) { stage.width = next; redraw(); }
  }).observe(stage);
}

start();
