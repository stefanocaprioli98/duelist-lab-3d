/* Duello a due nella pagina vera: due finestre dello stesso browser (js/sfida.js, js/stanza-locale.js).
   Percorso come lo fa una persona: Impostazioni › Duello a due › seconda finestra › deck › duello; poi i due giocatori rispondono da soli.
   A metà la seconda finestra si ricarica e rientra. Controlla che finiscano uguali e senza errori; poi un secondo duello con resa.
   Prima: python3 -m http.server 8765 --bind 127.0.0.1    poi: node tests/duello-a-due-3d.cjs [cartella-schermate]
   Variabili: MIO e SUO (sample|sacred|destiny), MAXT (ms) */
const { chromium } = require('playwright');
const path = require('path'), out = process.argv[2] || path.join(__dirname, '.cache', 'schermate');
require('fs').mkdirSync(out, { recursive: true });
const MAXT = +(process.env.MAXT || 1300000), URL0 = 'http://127.0.0.1:8765/';
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
  const ctx = await b.newContext({ viewport: { width: 700, height: 800 }, ignoreHTTPSErrors: true });
  const errs = []; let male = 0;
  const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
  const ascolta = (p, n) => { p.on('pageerror', e => errs.push(n + ' ' + e.message + '\n' + e.stack)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(n + ' ' + m.text()); }); };
  const { ydk } = await import('./mazzi-prova.mjs');
  const a = await ctx.newPage(); ascolta(a, 'A');
  await a.goto(URL0); await a.waitForSelector('#decks .dk');
  if (await a.waitForSelector('#sheet.open #accf', { timeout: 8000 }).catch(() => null)) { await a.click('#accf [data-a=back]'); await a.waitForSelector('#sheet', { state: 'hidden' }); }
  const scelti = [process.env.MIO || 'sacred', process.env.SUO || 'destiny'];
  const nomi = await a.evaluate(async ({ scelti, testi }) => {
    const K = await import('./js/mazzi.js'), { M } = window.__dl3d;
    M.setSettings({ theme: 'grafite', terrExp: false, anim: 'fast', start_anim: 'fast', start_quality: 'bassa', music: false });
    return scelti.map((s, i) => (s === 'sample' ? K.SAMPLE : K.addYdk(testi[i], 'Prova ' + s, 'modern')).id);
  }, { scelti, testi: scelti.map(s => s === 'sample' ? '' : ydk(s)) });
  await a.reload(); await a.waitForSelector('#decks .dk');
  if (await a.waitForSelector('#sheet.open #accf', { timeout: 8000 }).catch(() => null)) { await a.click('#accf [data-a=back]'); await a.waitForSelector('#sheet', { state: 'hidden' }); }

  /* apre la sfida e porta le due finestre nel duello */
  async function sfida(primo, foto) {
    await a.click('.tabbar [data-tab=opts]'); await a.click('#sfidabtn');
    await a.click(`#sheet [data-fmt=${scelti[0] === 'sample' ? 'edison' : 'modern'}]`); await a.selectOption('#sheet [data-deck]', nomi[0]);
    await a.waitForTimeout(400); if (foto) await a.screenshot({ path: out + '/due-1-crea.png' });
    const [g] = await Promise.all([ctx.waitForEvent('page'), a.click('#sheet [data-via]')]);
    ascolta(g, 'B'); await g.setViewportSize({ width: 700, height: 800 });
    await g.waitForSelector('#sheet.open [data-deck]', { timeout: 60000 });
    await g.selectOption('#sheet [data-deck]', nomi[1]);
    await g.waitForTimeout(400); if (foto) { await a.screenshot({ path: out + '/due-2-aspetta.png' }); await g.screenshot({ path: out + '/due-3-entra.png' }); }
    await g.click('#sheet [data-via]');
    await require('./dadi.cjs')([a, g], primo === 'h' ? 0 : 1);
    for (const p of [a, g]) await p.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 180000 });
    return g;
  }
  const robot = p => p.evaluate(() => {
    const { M, V, UIx } = window.__dl3d; let ultimo = null;
    window.__robot = setInterval(() => {
      const D = M.getDuel(), r = D && D.req;
      if (!D || D.over || V.isBusy() || !r || r.player !== D.me || r === ultimo) return;
      ultimo = r; setTimeout(() => { if (M.getDuel() === D && D.req === r) { UIx.dismissSheet(); M.answer(M.proxyAnswer(r) || M.bot(r)); } }, 60);
    }, 60);
  });
  const stato = p => p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return D && { me: D.me, turn: D.turn, n: D.history.length, lp: D.lp, over: D.over, imp: D.impronta, oppo: document.querySelector('.lp.opp>span').textContent, fine: !document.getElementById('end').hidden && document.getElementById('end').innerText, attesa: !document.getElementById('thinking').hidden && document.getElementById('thinking').innerText }; });

  let g = await sfida('h', true);
  await a.waitForTimeout(6000);
  await a.screenshot({ path: out + '/due-4-a.png' }); await g.screenshot({ path: out + '/due-5-b.png' });
  let [sa, sg] = [await stato(a), await stato(g)];
  ok(sa.me === 0 && sg.me === 1 && sa.oppo === 'Oppo', 'inizia chi ha creato la sfida');
  // tocca a uno dei due (chi aspetta può avere subito una risposta da dare): l'altro deve leggere che si sta scegliendo
  const tocca = await Promise.all([a, g].map(p => p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return !!(D.req && D.req.player === D.me); })));
  ok(tocca[0] !== tocca[1] && /sta scegliendo/.test((tocca[0] ? sg : sa).attesa || ''), `chi aspetta legge «L'avversario sta scegliendo…» (tocca a chi ha ${tocca[0] ? 'creato la sfida' : 'accettato'})`);
  ok(await g.evaluate(() => document.getElementById('oppeye').hidden && !document.querySelector('#ohand .pub')), 'la mano dell\'avversario resta coperta');
  await robot(a); await robot(g);
  const t0 = Date.now(); let ricaricata = false;
  while (Date.now() - t0 < MAXT) {
    await a.waitForTimeout(1500);
    [sa, sg] = [await stato(a), await stato(g)];
    if (!ricaricata && sg && sg.n > 25 && !sg.over && !sa.over) {
      ricaricata = true;
      await g.screenshot({ path: out + '/due-6-meta.png' });
      await g.reload();
      await g.waitForSelector('#sheet.open [data-si]', { timeout: 60000 });
      await a.waitForTimeout(1000);
      const s = await stato(a); ok(/scollegato/.test(s.attesa || ''), 'chi resta legge che l\'avversario è scollegato');
      await a.screenshot({ path: out + '/due-7-scollegato.png' });
      await g.click('#sheet [data-si]');
      await g.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 120000 });
      await g.waitForTimeout(1500); await g.screenshot({ path: out + '/due-8-rientrato.png' });
      const q = await stato(g); ok(q.n > 25, `rientrato alla scelta ${q.n}`);
      await robot(g);
    }
    if (sa && sg && sa.fine && sg.fine) break;
  }
  await a.screenshot({ path: out + '/due-9-fine-a.png' }); await g.screenshot({ path: out + '/due-9-fine-b.png' });
  console.log(JSON.stringify([sa, sg]), Math.round((Date.now() - t0) / 1000) + ' s');
  ok(ricaricata, 'ricarica a metà provata');
  ok(sa.fine && sg.fine && sa.imp === sg.imp && sa.n === sg.n && String(sa.lp) === String(sg.lp) && sa.over.winner === sg.over.winner, 'i due duelli finiscono identici');
  ok(await a.evaluate(() => !document.querySelector('#end [data-again]')), 'niente «Rigioca»');
  const rep = await a.evaluate(() => window.__dl3d.M.loadReplays().map(r => ({ res: r.result, rete: r.cfg.rete, id: r.id })));
  ok(rep.length === 2 && rep[0].rete && rep[0].id !== rep[1].id, 'un replay per giocatore ' + JSON.stringify(rep));
  await a.click('#menub'); await g.click('#menub'); await g.waitForTimeout(300); await g.close();
  await a.waitForTimeout(500);
  ok(await a.evaluate(() => !Object.keys(localStorage).some(k => k.startsWith('dl3d-stanza-'))), 'stanza cancellata alla fine');
  await a.evaluate(() => clearInterval(window.__robot));

  // secondo duello: inizia chi entra, e si arrende
  g = await sfida('g', false);
  await g.waitForTimeout(4000);
  ok((await stato(g)).me === 0, 'inizia chi è entrato');
  await g.click('#quit'); await g.waitForTimeout(400); await g.screenshot({ path: out + '/due-10-resa.png' });
  await g.click('#sheet [data-q=resa]');
  for (const p of [a, g]) await p.waitForSelector('#end:not([hidden])', { timeout: 30000 });
  [sa, sg] = [await stato(a), await stato(g)];
  ok(/Hai vinto[\s\S]*si è arreso/i.test(sa.fine) && /Hai perso[\s\S]*Ti sei arreso/i.test(sg.fine), 'resa vista da tutti e due');
  await a.waitForTimeout(500); await a.screenshot({ path: out + '/due-11-resa-a.png' });
  // dopo, un duello normale contro la CPU deve funzionare come prima
  await a.click('#menub'); await a.click('.tabbar [data-tab=play]'); await a.click('#play'); await a.click('.firstpick [data-f=me]');
  await a.waitForFunction(() => { const D = window.__dl3d.M.getDuel(); return !document.getElementById('game').hidden && D && !D.rete && D.req; }, null, { timeout: 60000 });
  ok((await stato(a)).oppo === 'CPU', 'poi il duello contro la CPU parte normale');
  console.log(errs.length ? errs.join('\n') : 'nessun errore');
  await b.close();
  process.exit(male || errs.length ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
