// PNG 像素统计：报最暗像素、最亮像素、非白像素数
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

const file = process.argv[2];
const buf = await readFile(file);
let pos = 8, ihdr = null; const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos);
  const type = buf.toString('ascii', pos + 4, pos + 8);
  const data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const { w, h, depth, color, interlace } = ihdr;
const channels = color === 6 ? 4 : color === 2 ? 3 : 1;
const raw = inflateSync(Buffer.concat(idat));
const stride = w * channels;
const out = Buffer.alloc(h * stride);
let rp = 0;
for (let y = 0; y < h; y++) {
  const ft = raw[rp++];
  const line = raw.subarray(rp, rp + stride); rp += stride;
  const cur = out.subarray(y * stride, (y + 1) * stride);
  const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
  for (let i = 0; i < stride; i++) {
    const a = i >= channels ? cur[i - channels] : 0;
    const b = prev ? prev[i] : 0;
    const c = prev && i >= channels ? prev[(i - channels)] : 0;
    let v = line[i];
    if (ft === 1) v += a; else if (ft === 2) v += b; else if (ft === 3) v += (a + b) >> 1;
    else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
    cur[i] = v & 0xff;
  }
}
let dark = 0, darkAt = null, minL = 255, maxL = 0, transparent = 0;
for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
  const i = y * stride + x * channels;
  const r = out[i], g = out[i + 1] ?? r, b = out[i + 2] ?? r;
  const a = channels === 4 ? out[i + 3] : 255;
  if (a < 250) transparent++;
  const l = Math.round(0.299 * r + 0.587 * g + 0.114 * b);
  if (l < minL) { minL = l; darkAt = [x, y]; }
  if (l > maxL) maxL = l;
  if (l < 160) dark++;
}
console.log(JSON.stringify({ file, w, h, color, channels, minL, maxL, darkPixels: dark, transparentPixels: transparent, darkestAt: darkAt }));
