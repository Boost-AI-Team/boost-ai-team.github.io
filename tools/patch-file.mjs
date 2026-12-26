// 安全替换：归一化换行 → 精确替换（每条必须命中 1 处）→ 备份 → 写回
// 用法: node tools/patch-file.mjs <文件> <spec json>，spec = { items: [{ from, to }] }
import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [file, specFile] = process.argv.slice(2);
const spec = JSON.parse(readFileSync(specFile, 'utf8'));
const items = spec.items || [spec];
let raw = readFileSync(file, 'utf8').replace(/\r\n/g, '\n');

for (const [i, it] of items.entries()) {
  const hits = raw.split(it.from).length - 1;
  if (hits !== 1) {
    console.error('第 ' + (i + 1) + ' 条替换命中 ' + hits + ' 处（要求恰好 1 处），已中止，未写入');
    process.exit(2);
  }
  raw = raw.split(it.from).join(it.to);
}

mkdirSync(join(dirname(file), '..', '.backups'), { recursive: true });
const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 15);
copyFileSync(file, join(dirname(file), '..', '.backups', file.split(/[\\/]/).pop() + '-' + stamp + '.bak'));
writeFileSync(file, raw, 'utf8');
console.log('已替换 ' + items.length + ' 处，已备份');
