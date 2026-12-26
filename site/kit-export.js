// Keep archive members and downloaded files in one directory on every platform.
function fileName(value) {
  if (typeof value !== 'string' || !value || value.length > 200 ||
      /[<>:"/\\|?*\u0000-\u001f\u007f]|[. ]$/.test(value) ||
      /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(\.|$)/i.test(value)) {
    throw new TypeError('Choose a valid file name without a folder.');
  }
  return value;
}

export async function makeSheet({ id, count, fps, size, loop = true, flip = false, holds, draw }) {
  fileName(id);
  if (![count, size].every(n => Number.isSafeInteger(n) && n > 0) ||
      !Number.isFinite(fps) || fps <= 0 || typeof draw !== 'function') {
    throw new TypeError('A frame count, square size, positive frame rate and drawing function are required.');
  }
  const columns = count === 24 ? 6 : Math.ceil(Math.sqrt(count)), rows = Math.ceil(count / columns);
  const width = columns * size, height = rows * size;
  if (width * height > 4096 * 4096) throw new RangeError('Choose smaller frames or fewer frames for this sheet.');
  if (holds !== undefined) {
    if (!Array.isArray(holds) || holds.length !== count) throw new TypeError('Provide one hold per frame.');
    // Array iteration also checks missing entries in sparse arrays.
    for (const hold of holds) {
      if (!Number.isInteger(hold) || hold < 1 || hold > 8) throw new TypeError('Frame holds must be integers from 1 to 8.');
    }
  }
  const canvas = document.createElement('canvas'), frame = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  frame.width = frame.height = size;
  const frames = [];
  let totalTicks = 0;
  try {
    const atlas = canvas.getContext('2d'), ctx = frame.getContext('2d');
    if (!atlas || !ctx) throw new Error('Canvas rendering unavailable. Try a smaller sheet.');
    for (let index = 0; index < count; index++) {
      const x = index % columns * size, y = Math.floor(index / columns) * size;
      // The scratch canvas clips overdraw and resets transforms, paths and alpha.
      if (ctx.reset) ctx.reset();
      else frame.width = size;
      draw(ctx, index, size);
      atlas.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? x + size : x, y);
      atlas.drawImage(frame, 0, 0);
      const ticks = holds ? holds[index] : 1;
      totalTicks += ticks;
      frames.push({ index, x, y, w: size, h: size, durationMs: ticks * 1000 / fps });
    }
    atlas.resetTransform();
  } finally {
    frame.width = frame.height = 0;
  }
  // Flip describes the exported pixels. Players should display them as stored.
  const meta = { id, image: id + '.png', count, fps, loop, flip, size, columns, rows,
    width, height, durationMs: totalTicks * 1000 / fps, frames };
  return { canvas, meta };
}

// ZIP STORE avoids recompressing PNG data and works without CompressionStream.
const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let i = 0; i < 8; i++) n = (n >>> 1) ^ ((n & 1) ? 0xedb88320 : 0);
  return n;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
  return (crc ^ 0xffffffff) >>> 0;
}

function checkSheet(canvas, meta) {
  const id = fileName(meta.id);
  if (meta.image !== id + '.png' || canvas.width !== meta.width || canvas.height !== meta.height) {
    throw new Error('The image and sheet description do not match.');
  }
}

async function pngBytes(canvas) {
  const png = await new Promise((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode the PNG.')), 'image/png');
  });
  return new Uint8Array(await png.arrayBuffer());
}

export async function packSheet({ canvas, meta }) {
  checkSheet(canvas, meta);
  return packZip([[meta.image, await pngBytes(canvas)]], meta);
}

export async function packFrames({ canvas, meta }) {
  checkSheet(canvas, meta);
  const { image, columns, rows, width, height, frames, ...clip } = meta;
  const { id, size, count } = clip;
  if (!Array.isArray(frames) || frames.length !== count || count < 1 ||
      !Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(columns) || columns < 1 ||
      width !== columns * size || height !== rows * size || rows !== Math.ceil(count / columns)) {
    throw new Error('The frame grid and sheet description do not match.');
  }
  if (count >= 65535) throw new RangeError('Too many frames for a ZIP archive.');
  const files = [];
  clip.frames = [];
  const cell = document.createElement('canvas');
  cell.width = cell.height = size;
  try {
    const ctx = cell.getContext('2d');
    if (!ctx) throw new Error('Canvas rendering unavailable. Try a smaller frame.');
    for (const [i, frame] of frames.entries()) {
      const { index, x, y, w, h, durationMs } = frame;
      if (index !== i || w !== size || h !== size || x !== i % columns * size || y !== Math.floor(i / columns) * size) {
        throw new Error('The frame rectangle does not match the sheet grid.');
      }
      // Mirroring is already baked into the atlas. Clear old pixels between cells.
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(canvas, x, y, w, h, 0, 0, w, h);
      const name = id + '-frame-' + String(i + 1).padStart(2, '0') + '.png';
      files.push([name, await pngBytes(cell)]);
      clip.frames.push({ index, image: name, w, h, durationMs });
    }
  } finally {
    cell.width = cell.height = 0;
  }
  return packZip(files, clip);
}

function packZip(files, meta) {
  const encode = new TextEncoder();
  files.push([meta.id + '.json', encode.encode(JSON.stringify(meta, null, 2) + '\n')]);
  const contents = [], directory = [];
  let offset = 0, directorySize = 0;
  for (const [name, bytes] of files) {
    const label = encode.encode(fileName(name));
    const local = new DataView(new ArrayBuffer(30));
    local.setUint32(0, 0x04034b50, true);
    local.setUint16(4, 20, true);
    local.setUint16(6, 0x0800, true); // UTF-8 names
    local.setUint16(12, 0x21, true); // DOS date 1980-01-01
    local.setUint32(14, crc32(bytes), true);
    local.setUint32(18, bytes.length, true);
    local.setUint32(22, bytes.length, true);
    local.setUint16(26, label.length, true);
    contents.push(local, label, bytes);

    const entry = new DataView(new ArrayBuffer(46));
    entry.setUint32(0, 0x02014b50, true);
    entry.setUint16(4, 20, true);
    new Uint8Array(entry.buffer, 6, 26).set(new Uint8Array(local.buffer, 4));
    entry.setUint32(42, offset, true);
    directory.push(entry, label);
    directorySize += entry.byteLength + label.length;
    offset += local.byteLength + label.length + bytes.length;
  }
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, files.length, true);
  end.setUint16(10, files.length, true);
  end.setUint32(12, directorySize, true);
  end.setUint32(16, offset, true);
  return new Blob([...contents, ...directory, end], { type: 'application/zip' });
}

export function download(blob, name) {
  const anchor = document.createElement('a');
  anchor.download = fileName(name);
  anchor.href = URL.createObjectURL(blob);
  anchor.hidden = true;
  try {
    document.body.append(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Safari may start reading the object URL after the click handler returns.
    setTimeout(() => URL.revokeObjectURL(anchor.href), 60000);
  }
}
