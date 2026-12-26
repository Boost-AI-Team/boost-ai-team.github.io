// PNG 像素探针：解码 PNG，报告指定列上命中琥珀色的 y 区间（用于检查整页图是否重复拼接顶栏）
import { readFile } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';

const file = process.argv[2];
const x = Number(process.argv[3] ?? 196);
const buf = await readFile(file);

let pos = 8;
let ihdr = null;
const idat = [];
while (pos < buf.length) {
  const len = buf.readUInt32BE(pos);
  const type = buf.toString('ascii', pos + 4, pos + 8);
  const data = buf.subarray(pos + 8, pos + 8 + len);
  if (type === 'IHDR') {
    ihdr = { w: data.readUInt32BE(0), h: data.readUInt32BE(4), depth: data[8], color: data[9], interlace: data[12] };
  }
  if (type === 'IDAT') idat.push(data);
  pos += 12 + len;
}
const { w, h, depth, color, interlace } = ihdr;
if (depth !== 8 || interlace) throw new Error('仅支持 8bit 无隔行 PNG，实际 depth=' + depth + ' interlace=' + interlace);
const channels = color === 6 ? 4 : color === 2 ? 3 : 1;

const raw = inflateSync(Buffer.concat(idat));
const stride = w * channels;
const out = Buffer.alloc(h * stride);
let rp = 0;
for (let y = 0; y < h; y++) {
  const ft = raw[rp++];
  const line = raw.subarray(rp, rp + stride);
  rp += stride;
  const cur = out.subarray(y * stride, (y + 1) * stride);
  const prev = y > 0 ? out.subarray((y - 1) * stride, y * stride) : null;
  for (let i = 0; i < stride; i++) {
    const a = i >= channels ? cur[i - channels] : 0;
    const b = prev ? prev[i] : 0;
    const c = prev && i >= channels ? prev[i - channels] : 0;
    let v = line[i];
    if (ft === 1) v += a;
    else if (ft === 2) v += b;
    else if (ft === 3) v += (a + b) >> 1;
    else if (ft === 4) {
      const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
      v += (pa <= pb && pa <= pc) ? a : (pb <= pc ? b : c);
    }
    cur[i] = v & 0xff;
  }
}

const hits = [];
for (let y = 0; y < h; y++) {
  const i = y * stride + x * channels;
  if (out[i] > 230 && out[i + 1] > 150 && out[i + 1] < 205 && out[i + 2] < 70) hits.push(y);
}
const clusters = [];
for (const y of hits) {
  const last = clusters[clusters.length - 1];
  if (last && y - last[1] <= 3) last[1] = y;
  else clusters.push([y, y]);
}
console.log(JSON.stringify({ file, size: w + 'x' + h, colorType: color, amberHits: hits.length, clusters: clusters.slice(0, 24) }));
