// 从 jsDelivr npm 包拉取 HarmonyOS Sans SC Bold 源文件与许可（临时目录用）
import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.argv[2] || process.cwd();
const base = 'https://cdn.jsdelivr.net/npm/@ayahub/webfont-harmony-sans-sc@1.0.0';
await mkdir(dir, { recursive: true });

for (const [remote, local] of [
  ['/fonts/HarmonyOS_Sans_SC_Bold.woff2', 'HarmonyOS_Sans_SC_Bold.woff2'],
  ['/LICENSE', 'LICENSE']
]) {
  const res = await fetch(base + remote, { signal: AbortSignal.timeout(60000), headers: { 'user-agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(remote + ' -> HTTP ' + res.status);
  const buf = Buffer.from(await res.arrayBuffer());
  await writeFile(join(dir, local), buf);
  console.log('downloaded ' + local + ' ' + buf.length + 'B');
}
