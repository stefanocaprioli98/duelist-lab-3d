/* Duello a due: la musica è la stessa nelle due finestre, nello stesso punto (js/audio.js, «MUSICA INSIEME»).
   Avvia da solo un server locale che sa mandare i file a pezzi (python http.server non lo fa, e senza non si può saltare in un brano).
   Uso: node tests/musica-insieme.cjs     (servono Playwright e la rete) */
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
  const st = p => p.evaluate(async () => { const A = await import('./js/audio.js'), m = A.statoMusica(); return { ...m, fuori: m.atteso === null ? null : m.punto - m.atteso }; });
  const fai = (p, f) => p.evaluate(async f => { const A = await import('./js/audio.js'); return A[f[0]](...f.slice(1)); }, f);
  const pari = async (nome, tempo = 15000) => {   // aspetta che suonino tutti e due lo stesso brano a meno di 0,2 s
    let x, y; for (const t = Date.now(); Date.now() - t < tempo; await a.waitForTimeout(300)) { [x, y] = await Promise.all([st(a), st(g)]); if (x.suona && y.suona && x.file && x.file === y.file && Math.abs(x.fuori - y.fuori) < 0.2) break; }
    ok(x.suona && y.suona && x.file === y.file && Math.abs(x.fuori - y.fuori) < 0.2, `${nome}: ${x.file} / ${y.file}, scarto ${Math.round(Math.abs(x.fuori - y.fuori) * 1000)} ms`); return x;
  };
  for (const p of [a, g]) await p.waitForFunction(() => window.__dl3d.M.getDuel(), null, { timeout: 90000 });
  const uno = await pari('parte la stessa', 25000);
  await fai(g, ['skipTrack']); await a.waitForTimeout(1500); const due = await pari('⏭ dal secondo giocatore'); ok(due.file !== uno.file, 'il brano è cambiato per tutti e due');
  await fai(a, ['setMusic', false]); await a.waitForTimeout(3000); ok(!(await st(a)).suona && (await st(g)).suona, 'musica spenta solo per chi la spegne'); await fai(a, ['setMusic', true]); await pari('riaccesa: riprende dove è l\'altro');
  await fai(a, ['setGenere', 'classical']); await a.waitForTimeout(1500); ok(/classical/.test((await pari('genere scelto dal primo')).file), 'genere uguale per tutti e due');
  // fine del brano: si salta quasi in fondo spostando l'inizio, come se fosse passato il tempo
  const prima = await st(a), salto = Math.round((prima.durata - prima.atteso - 5) * 1000), avanti = t => { const d = Date.now; Date.now = () => d() + t; };
  await Promise.all([a, g].map(p => p.evaluate(avanti, salto)));
  await a.waitForTimeout(9000); const poi = await pari('finito il brano parte il prossimo', 20000); ok(poi.file !== prima.file && poi.punto < 30, 'il prossimo è un altro e parte dall\'inizio');
  await g.reload(); await g.evaluate(avanti, salto); await g.waitForSelector('#sheet.open [data-si]'); await g.waitForTimeout(400); await g.click('#sheet [data-si]'); await g.waitForFunction(() => window.__dl3d.M.getDuel(), null, { timeout: 60000 }); await pari('dopo il rientro', 25000);
  console.log(errs.length ? errs.join('\n') : 'nessun errore'); await b.close(); srv.close(); process.exit(male || errs.length ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
