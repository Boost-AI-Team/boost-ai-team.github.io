const targets = [
  'https://data.jsdelivr.com/v1/packages/gh/KonghaYao/chinese-fonts-cdn@latest?structure=flat',
  'https://data.jsdelivr.com/v1/packages/gh/KonghaYao/chinese-fonts-cdn@main?structure=flat',
  'https://data.jsdelivr.com/v1/packages/npm/chinese-fonts-cdn@latest?structure=flat'
];
const out = {};
for (const t of targets) {
  try {
    const res = await fetch(t, { signal: AbortSignal.timeout(12000), headers: { 'user-agent': 'Mozilla/5.0' } });
    const j = await res.json();
    const all = (j.files || []).map((f) => f.name);
    out[t] = { status: res.status, total: all.length,
      harmony: all.filter((n) => /Harmony/i.test(n)).slice(0, 25) };
  } catch (e) { out[t] = 'ERR ' + String(e && e.message); }
}
console.log(JSON.stringify(out, null, 1));
