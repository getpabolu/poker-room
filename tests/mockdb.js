// Minimal stand-in for Firebase Realtime Database REST + streaming, with the rev rule
const http = require('http');
let root = {};
const subs = [];
const segs = p => p.replace(/\.json$/, '').split('/').filter(Boolean);
const getAt = s => s.reduce((o, k) => (o && typeof o === 'object' ? o[k] : undefined), root);
function setAt(s, v) {
  if (!s.length) { root = v ?? {}; return; }
  let o = root; s.slice(0, -1).forEach(k => { if (typeof o[k] !== 'object' || !o[k]) o[k] = {}; o = o[k]; });
  if (v === null) delete o[s.at(-1)]; else o[s.at(-1)] = v;
}
let writes = 0, denied = 0, patches = 0, puts = 0, reads = 0, bytes = 0;
const srv = http.createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const s = segs(u.pathname);
  res.setHeader('Access-Control-Allow-Origin', '*');
  if (req.method === 'OPTIONS') { res.setHeader('Access-Control-Allow-Methods', 'GET,PUT,PATCH'); res.setHeader('Access-Control-Allow-Headers', 'Content-Type'); return res.end(); }
  if (req.method === 'GET' && (req.headers.accept || '').includes('text/event-stream')) {
    res.writeHead(200, { 'Content-Type': 'text/event-stream' });
    const sub = { s, res };
    subs.push(sub);
    res.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: getAt(s) ?? null })}\n\n`);
    req.on('close', () => subs.splice(subs.indexOf(sub), 1));
    return;
  }
  if (req.method === 'GET') {
    res.setHeader('Content-Type', 'application/json');
    let v = getAt(s) ?? null;
    if (u.searchParams.get('shallow') === 'true' && v && typeof v === 'object') v = Object.fromEntries(Object.keys(v).map(k => [k, true]));
    const last = +u.searchParams.get('limitToLast');
    if (last && v && typeof v === 'object') { if (u.searchParams.get('orderBy') !== '"$key"') { res.statusCode = 400; return res.end('{"error":"orderBy must be defined"}'); } v = Object.fromEntries(Object.keys(v).sort().slice(-last).map(k => [k, v[k]])); }
    reads++;
    return res.end(JSON.stringify(v));
  }
  if (req.method === 'PATCH') {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      const v = JSON.parse(b);
      const cur = getAt(s.slice(0, 2));
      const merged = JSON.parse(JSON.stringify(cur || {}));
      for (const [k, val] of Object.entries(v)) {
        const ks = k.split('/').filter(Boolean); let o = merged;
        ks.slice(0, -1).forEach(x => { if (typeof o[x] !== 'object' || !o[x]) o[x] = {}; o = o[x]; });
        if (val === null) delete o[ks.at(-1)]; else o[ks.at(-1)] = val;
      }
      const ok = s.length === 2 && s[0] === 'rooms' && merged.rev === ((cur?.rev) || 0) + 1 && 'state' in merged;
      if (!ok) { denied++; res.statusCode = 401; return res.end('{"error":"Permission denied"}'); }
      writes++; patches++; bytes += b.length;
      setAt(s, merged);
      subs.forEach(x => { const val = getAt(x.s); x.res.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: val ?? null })}\n\n`); });
      res.end(b);
    });
    return;
  }
  if (req.method === 'PUT') {
    let b = ''; req.on('data', c => b += c); req.on('end', () => {
      const v = JSON.parse(b);
      // rules: only /rooms/$room, rev must be old+1
      const ok = s.length === 2 && s[0] === 'rooms' && v && v.rev === ((getAt(s)?.rev) || 0) + 1 && 'state' in v;
      if (!ok) { denied++; res.statusCode = 401; return res.end('{"error":"Permission denied"}'); }
      writes++; puts++; bytes += b.length;
      setAt(s, v);
      subs.forEach(x => { const val = getAt(x.s); x.res.write(`event: put\ndata: ${JSON.stringify({ path: '/', data: val ?? null })}\n\n`); });
      res.end(b);
    });
  }
});
module.exports = { start: port => new Promise(r => srv.listen(port, r)), stop: () => { subs.forEach(x => x.res.end()); srv.close(); }, stats: () => ({ writes, denied, patches, puts, reads, bytes }), dump: () => root };
