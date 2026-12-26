// 区域取色：统计指定矩形内的黑/琥珀像素分布
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

const [file, x0, y0, x1, y1] = process.argv.slice(2);
const buf = await readFile(file);
let pos = 8, ihdr = null;
const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos);
  const type = buf.toString('ascii', pos + 4, pos + 8);
  const data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const { w, h, depth, color, interlace } = ihdr;
if (depth !== 8 || interlace) throw new Error('unsupported png');
const ch = color === 6 ? 4 : color === 2 ? 3 : 1;
const raw = inflateSync(Buffer.concat(idat));
const stride = w * ch;
const out = Buffer.alloc(h * stride);
let rp = 0;
for (let y = 0; y < h; y++) {
  const ft = raw[rp++];
  const line = raw.subarray(rp, rp + stride); rp += stride;
  const cur = out.subarray(y * stride, (y + 1) * stride);
  const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
  for (let i = 0; i < stride; i++) {
    const a = i >= ch ? cur[i - ch] : 0;
    const b = prev ? prev[i] : 0;
    const c = prev && i >= ch ? prev[i - ch] : 0;
    let v = line[i];
    if (ft === 1) v += a;
    else if (ft === 2) v += b;
    else if (ft === 3) v += (a + b) >> 1;
    else if (ft === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c); }
    cur[i] = v & 0xff;
  }
}
let black = 0, amber = 0, other = 0, white = 0;
const box = { x0: +x0, y0: +y0, x1: +x1, y1: +y1 };
for (let y = box.y0; y < box.y1 && y < h; y++) {
  for (let x = box.x0; x < box.x1 && x < w; x++) {
    const i = y * stride + x * ch;
    const r = out[i], g = out[i + 1], b = out[i + 2];
    if (r > 235 && g > 235 && b > 235) white++;
    else if (r > 230 && g > 150 && g < 205 && b < 70) amber++;
    else if (r < 70 && g < 70 && b < 70) black++;
    else other++;
  }
}
let sr = 0, sg = 0, sb = 0, n = 0;
for (let y = box.y0; y < box.y1 && y < h; y++) {
  for (let x = box.x0; x < box.x1 && x < w; x++) {
    const i = y * stride + x * ch;
    sr += out[i]; sg += out[i + 1]; sb += out[i + 2]; n++;
  }
}
const avg = n ? [Math.round(sr / n), Math.round(sg / n), Math.round(sb / n)] : null;
console.log(JSON.stringify({ file, region: box, black, amber, other, white, total: (box.x1 - box.x0) * (box.y1 - box.y0), avg }));
