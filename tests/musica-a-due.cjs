/* Duello a due: ognuno ha la sua musica, quello che fa uno non tocca l'altro.
   Avvia da solo un server locale che sa mandare i file a pezzi (python http.server non lo fa, e senza non si può saltare in un brano).
   Uso: node tests/musica-a-due.cjs     (servono Playwright e la rete) */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const brani = fs.readdirSync(root + '/music').filter(f => f.endsWith('.mp3'));
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/music/playlist.json') return r.end(JSON.stringify(brani.map(file => ({ file }))));
  const f = path.join(root, u === '/' ? 'index.html' : path.normalize(u)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  const n = fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : n - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m && { 'content-range': `bytes ${a}-${z}/${n}` }) });
  fs.createReadStream(f, { start: a, end: z }).pipe(r);
});
(async () => {
  await new Promise(s => srv.listen(0, '127.0.0.1', s));
  const URL0 = `http://127.0.0.1:${srv.address().port}/`;
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const ctx = await b.newContext({ viewport: { width: 420, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' });
  const errs = []; let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
  const senti = p => p.on('pageerror', e => errs.push(e.message + '\n' + e.stack));
  const a = await ctx.newPage(); senti(a); await a.goto(URL0); await a.waitForSelector('#decks .dk');
  await a.evaluate(() => window.__dl3d.M.setSettings({ theme: 'grafite', terrExp: false, start_quality: 'bassa', start_fps: '30' })); await a.reload(); await a.waitForSelector('#decks .dk'); await a.waitForTimeout(2500);
  await a.evaluate(() => window.__dl3d.UIx.dismissSheet()); await a.waitForTimeout(400);
  await a.click('.tabbar [data-tab=opts]'); await a.click('#sfidabtn');
  const [g] = await Promise.all([ctx.waitForEvent('page'), a.click('#sheet [data-via]')]); senti(g); await g.setViewportSize({ width: 420, height: 640 });
  await g.waitForSelector('#sheet.open [data-deck]'); await g.waitForTimeout(400); await g.click('#sheet [data-via]'); await require('./dadi.cjs')([a, g], 0);
  const st = p => p.evaluate(async () => (await import('./js/audio.js')).statoMusica());
  const fai = (p, f) => p.evaluate(async f => { const A = await import('./js/audio.js'); return A[f[0]](...f.slice(1)); }, f);
  const suona = async (p, che = () => true) => { let x; for (let i = 0; i < 60; i++) { x = await st(p); if (x.suona && x.file && che(x)) return x; await a.waitForTimeout(300); } return x; };
  for (const p of [a, g]) await p.waitForFunction(() => window.__dl3d.M.getDuel(), null, { timeout: 90000 });
  const a1 = await suona(a), g1 = await suona(g); ok(a1.suona && g1.suona, `suonano tutti e due: ${a1.file} / ${g1.file}`);
  await fai(g, ['skipTrack']); const g2 = await suona(g, x => x.file !== g1.file); ok(g2.file !== g1.file && (await st(a)).file === a1.file, '⏭ del secondo: cambia solo la sua');
  await fai(a, ['setGenere', 'classical']); const a2 = await suona(a, x => /classical/.test(x.file)); ok(/classical/.test(a2.file) && (await st(g)).file === g2.file, 'genere scelto dal primo: cambia solo la sua');
  await fai(a, ['setMusic', false]); await a.waitForTimeout(3000); ok(!(await st(a)).suona && (await st(g)).suona, 'musica spenta solo per chi la spegne');
  await fai(a, ['setMusic', true]); ok((await suona(a)).suona, 'riaccesa'); await a.waitForTimeout(3000);
  ok(!(await a.evaluate(() => Object.keys(localStorage).some(k => /sfida/.test(k) && /"musica"/.test(localStorage.getItem(k))))), 'la musica non passa più dalla stanza');
  console.log(errs.length ? errs.join('\n') : 'nessun errore'); await b.close(); srv.close(); process.exit(male || errs.length ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
