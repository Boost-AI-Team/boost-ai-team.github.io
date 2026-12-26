const u = 'https://player.bilibili.com/player.html?isOutside=true&aid=117851033700711&bvid=BV1VMSjz1EoE&cid=44789204934&p=1';
try {
  const res = await fetch(u, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36', 'referer': 'https://www.bilibili.com/' } });
  const body = await res.text();
  console.log('status', res.status, 'bytes', body.length, 'type', res.headers.get('content-type'));
  console.log('has player script:', /player|Player/.test(body));
  console.log('head:', body.slice(0, 300).replace(/\s+/g, ' '));
  const m = body.match(/bvid["'\s:=]+([0-9A-Za-z]+)/);
  console.log('bvid in page:', m ? m[1] : 'n/a');
} catch (e) {
  console.log('ERR', String(e && e.message));
}
