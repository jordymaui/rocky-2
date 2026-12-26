import { makeSheet, packSheet, download } from './kit-export.js';

const get = id => document.getElementById('kit-' + id);
const stage = get('stage'), ctx = stage.getContext('2d');
const moves = [...document.querySelectorAll('[data-motion]')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const sheets = new Map(), strip = [];
const count = 24, cell = 384, columns = 6;
let motion = 'wave', frame = 0, fps = 12, loop = true, flip = false, grid = false;
let playing = false, raf, last;

function paint(context, sheet, index, size, mirror = false) {
  context.save();
  if (mirror) context.setTransform(-1, 0, 0, 1, size, 0);
  context.imageSmoothingQuality = 'high';
  context.drawImage(sheet, index % columns * cell, Math.floor(index / columns) * cell,
    cell, cell, 0, 0, size, size);
  context.restore();
}

function redraw() {
  ctx.clearRect(0, 0, stage.width, stage.height);
  // Ground ticks track projected foot travel or one circumference per cycle.
  if (!grid && (motion === 'walk' || motion === 'ball')) {
    const step = motion === 'walk' ? 52 : 165;
    const travel = motion === 'walk' ? 4 : 12;
    const offset = (flip ? 1 : -1) * (frame * travel % count) * step / count;
    ctx.fillStyle = '#244d9a55';
    for (let x = offset - step; x < stage.width; x += step) ctx.fillRect(x, 743, step * .35, 3);
  }
  paint(ctx, sheets.get(motion), frame, stage.width, flip);
  get('scrub').value = frame;
  const label = String(frame + 1).padStart(2, '0') + ' / ' + count;
  get('frame').textContent = label;
  get('scrub').setAttribute('aria-valuetext', 'Frame ' + (frame + 1) + ' of ' + count);
  strip.forEach((button, i) => {
    if (i === Math.floor(frame / 3)) button.setAttribute('aria-current', 'true');
    else button.removeAttribute('aria-current');
  });
}

function thumbnails() {
  strip.forEach((button, i) => {
    const canvas = button.firstChild, preview = canvas.getContext('2d');
    preview.clearRect(0, 0, canvas.width, canvas.height);
    paint(preview, sheets.get(motion), i * 3, canvas.width, flip);
  });
}

function tick(time) {
  const interval = 1000 / fps;
  const steps = Math.floor((time - last) / interval);
  if (steps > 0) {
    last += steps * interval;
    if (!loop && frame + steps >= count) {
      seek(count - 1);
      return;
    }
    frame = (frame + steps) % count;
    redraw();
  }
  raf = requestAnimationFrame(tick);
}

function play(active) {
  cancelAnimationFrame(raf);
  playing = active;
  get('play').classList.toggle('playing', playing);
  get('play').setAttribute('aria-label', playing ? 'Pause animation' : 'Play animation');
  if (playing) {
    if (frame === count - 1 && !loop) {
      frame = 0;
      redraw();
    }
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }
}

function seek(index) {
  play(false);
  frame = (index + count) % count;
  redraw();
}

function choose(button) {
  motion = button.dataset.motion;
  moves.forEach(b => b.setAttribute('aria-pressed', String(b === button)));
  get('title').textContent = button.textContent;
  stage.setAttribute('aria-label', 'Orange test robot, ' + button.textContent.toLowerCase());
  frame = 0;
  thumbnails();
  redraw();
  play(!reduced.matches);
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
  const status = get('status');
  get('still').disabled = get('download').disabled = true;
  status.textContent = still ? 'Saving frame…' : 'Building the sheet…';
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
      const result = await makeSheet({
        id, count, fps, size, loop, flip,
        draw: (context, index) => paint(context, sheet, index, size)
      });
      name = id + '.zip';
      blob = await packSheet(result);
      result.canvas.width = result.canvas.height = 0;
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
  for (let i = 0; i < count; i += 3) {
    const button = document.createElement('button'), canvas = document.createElement('canvas');
    canvas.width = canvas.height = 120;
    button.type = 'button';
    button.setAttribute('aria-label', 'Go to frame ' + (i + 1));
    button.onclick = () => seek(i);
    button.append(canvas);
    get('strip').append(button);
    strip.push(button);
  }
  get('play').onclick = () => play(!playing);
  get('prev').onclick = () => seek(frame - 1);
  get('next').onclick = () => seek(frame + 1);
  get('scrub').oninput = event => seek(Number(event.target.value));
  get('speed').onchange = event => {
    fps = 12 * Number(event.target.value);
    const duration = Number((count / fps).toFixed(2));
    get('info').textContent = count + ' frames · ' + fps + ' fps · ' + duration + (duration === 1 ? ' second' : ' seconds');
    last = performance.now();
  };
  toggle('loop', on => { loop = on; });
  toggle('flip', on => { flip = on; thumbnails(); redraw(); });
  toggle('grid', on => {
    grid = on;
    get('surface').classList.toggle('checked', grid);
    redraw();
  });
  get('download').onclick = () => save(false);
  get('still').onclick = () => save(true);
  reduced.addEventListener('change', event => { if (event.matches) play(false); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) cancelAnimationFrame(raf);
    else if (playing) play(true);
  });
  document.addEventListener('keydown', event => {
    if (event.target !== document.body || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.code === 'Space') { event.preventDefault(); play(!playing); }
    if (event.key === 'ArrowLeft') seek(frame - 1);
    if (event.key === 'ArrowRight') seek(frame + 1);
  });
  choose(moves.find(b => b.dataset.motion === motion));
  get('loading').hidden = true;
  controls.forEach(control => { control.disabled = false; });
}

start().catch(error => {
  get('loading').textContent = 'The preview could not load. Refresh to try again.';
  console.error(error);
});
