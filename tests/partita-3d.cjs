/* Prova della fase 2: duello vero nella pagina 3D, con il giocatore che risponde da solo (come la CPU Normale).
   Serve Playwright con Chromium. Prima avvia un server locale nella cartella del progetto:
     python3 -m http.server 8765 --bind 127.0.0.1
   poi: node tests/partita-3d.cjs [cartella-schermate]
   Variabili: W/H (finestra, senza = telefono 390x760), DSF (densità), AI (easy|normal|hard), RULES (edison|modern), MAXT (ms).
   Stampa gli errori della pagina e il risultato; salva le schermate. */
const { chromium, devices } = require('playwright');
const out = process.argv[2] || require('path').join(__dirname, '.cache', 'schermate');
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 760) }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: !process.env.W, isMobile: !process.env.W });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error') errs.push('console ' + m.text()); });
  p.on('request', r => { if (/assets\//.test(r.url())) console.log('REQ', r.url().split('/').slice(-2).join('/')); });
  p.on('response', r => { if (r.status() >= 400 && !/proc_unofficial/.test(r.url())) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  await p.goto('http://127.0.0.1:8765/');
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/0-menu.png' });
  await p.click('[data-opt=first] [data-v=me]');
  await p.click('[data-opt=ai] [data-v=' + (process.env.AI || 'normal') + ']');
  if (process.env.RULES) await p.click('[data-opt=rules] [data-v=' + process.env.RULES + ']');
  await p.click('#play');
  await p.waitForFunction(() => !document.getElementById('game').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: out + '/1-inizio.png' });
  // tocco una carta della mano: deve aprirsi la scheda con le azioni
  await p.waitForFunction(() => document.querySelector('#hand .g-sum, #hand .g-eff'), null, { timeout: 30000 }).catch(() => {});
  await p.click('#hand .g-sum, #hand .g-eff, #hand .hcard >> nth=0');
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/2-scheda.png' });
  // con azioni compare il menu al tocco; senza, la scheda con il testo
  await p.waitForSelector('#qmenu [data-a], #sheet .sheet-x', { timeout: 4000 }).catch(() => {});
  const acts = await p.$$('#qmenu [data-a], #sheet [data-a]');
  console.log('azioni nel menu:', acts.length);
  if (acts.length) await acts[0].click();
  else if (await p.$('#sheet .sheet-x')) await p.click('#sheet .sheet-x');
  await p.waitForTimeout(3000);
  await p.screenshot({ path: out + '/3-dopo-azione.png' });
  // giocatore automatico: quando tocca a me e la coda è vuota, risponde come la CPU Normale
  await p.evaluate(() => {
    const { M, V, UIx } = window.__dl3d;
    window.__shots = 0;
    setInterval(() => {
      const D = M.getDuel();
      if (!D || D.over || V.isBusy()) return;
      const r = D.req;
      if (!r || r.player !== D.me) return;
      if (window.__lastReq === r) return;
      window.__lastReq = r;
      setTimeout(() => { if (M.getDuel() === D && D.req === r) { UIx.dismissSheet(); M.answer(M.proxyAnswer(r) || M.bot(r)); } }, 400);
    }, 250);
  });
  const t0 = Date.now();
  const MAXT = +(process.env.MAXT || 420000);
  let k = 0;
  while (Date.now() - t0 < MAXT) {
    await p.waitForTimeout(4000);
    const st = await p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return D ? { turn: D.turn, over: !!D.over, lp: D.lp, holos: window.__dl3d.S.holos.size } : null; });
    if (k < 8 && st && st.holos >= 2 + (k > 3 ? 1 : 0) && st.turn >= 2 + k) { await p.screenshot({ path: `${out}/t${String(st.turn).padStart(2, '0')}.png` }); k++; }
    if (!st || st.over) break;
  }
  await p.waitForTimeout(2500);
  await p.screenshot({ path: out + '/9-fine.png' });
  const fin = await p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return D && { turn: D.turn, over: D.over, lp: D.lp, me: D.me, endShown: !document.getElementById('end').hidden }; });
  console.log('fine:', JSON.stringify(fin), 'secondi:', Math.round((Date.now() - t0) / 1000));
  console.log(errs.length ? errs.join('\n') : 'nessun errore');
  await b.close();
})();
