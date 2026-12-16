/* Prova dello zoom a due dita sul telefono (tocchi veri di Chromium, non simulati a mano).
   Server locale come per partita-3d.cjs, poi: node tests/zoom-3d.cjs [cartella-schermate]
   Controlla: pizzico che ingrandisce, un dito che sposta il campo ingrandito, tocco che sceglie ancora le carte,
   pizzico al contrario e pulsante "visuale" che tornano al tavolo intero. */
const { chromium } = require('playwright');
const out = process.argv[2] || require('path').join(__dirname, '.cache', 'zoom');
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true, isMobile: true });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push('pageerror ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/404/.test(m.text())) errs.push('console ' + m.text()); });
  await p.goto('http://127.0.0.1:8765/');
  await p.click('[data-opt=first] [data-v=me]');
  await p.click('#play');
  await p.waitForFunction(() => !document.getElementById('game').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(3500);
  const cdp = await ctx.newCDPSession(p);
  const touch = (type, list) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: list.map(([x, y], i) => ({ x, y, id: i })) });
  const st = () => p.evaluate(() => window.__dl3d.S.viewState());
  const pinch = async (cx, cy, d0, d1) => {
    await touch('touchStart', [[cx - d0, cy], [cx + d0, cy]]);
    for (let i = 1; i <= 10; i++) { const d = d0 + (d1 - d0) * i / 10; await touch('touchMove', [[cx - d, cy], [cx + d, cy]]); await p.waitForTimeout(16); }
    await touch('touchEnd', []);
  };
  const res = {};
  res.inizio = await st();
  await pinch(195, 330, 40, 110);                       // dita che si allargano
  await p.waitForTimeout(300); res.dopoPizzico = await st();
  await p.screenshot({ path: out + '/1-zoom.png' });
  await touch('touchStart', [[200, 300]]);              // un dito trascina
  for (let i = 1; i <= 10; i++) { await touch('touchMove', [[200 + i * 12, 300 + i * 8]]); await p.waitForTimeout(16); }
  await touch('touchEnd', []);
  await p.waitForTimeout(300); res.dopoTrascina = await st();
  await p.screenshot({ path: out + '/2-spostato.png' });
  const sel = await p.evaluate(() => document.querySelectorAll('#qmenu:not([hidden]), #sheet.open').length);
  res.menuApertiDaPizzicoOTrascina = sel;
  await pinch(195, 330, 120, 30);                       // dita che si stringono: torna intero
  await p.waitForTimeout(300); res.dopoStringi = await st();
  await pinch(195, 330, 40, 110);
  await p.click('#view');                               // pulsante visuale: torna tutto com'era
  await p.waitForTimeout(300); res.dopoVisuale = await st();
  await p.screenshot({ path: out + '/3-visuale.png' });
  await p.click('#view'); await p.click('#zin'); await p.click('#zin'); res.dopoPiuPiu = await st();
  await p.click('#zout'); await p.click('#zout'); res.dopoMenoMeno = await st();
  console.log(JSON.stringify(res));
  const ok = res.dopoPizzico.zoom > 1.5 && res.dopoPizzico.zoom <= 2.5 && (res.dopoTrascina.panX !== res.dopoPizzico.panX) && res.dopoTrascina.yaw === 0
    && res.dopoStringi.zoom === 1 && res.dopoVisuale.zoom === 1 && res.dopoVisuale.panX === 0 && res.dopoPiuPiu.zoom > 1.7 && res.dopoMenoMeno.zoom === 1;
  console.log(errs.length ? errs.join('\n') : 'nessun errore', '|', ok ? 'OK' : 'NON VA');
  await b.close();
  process.exit(ok && !errs.length ? 0 : 1);
})();
