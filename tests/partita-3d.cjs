/* Prova della fase 2: duello vero nella pagina 3D, con il giocatore che risponde da solo (come la CPU Normale).
   Serve Playwright con Chromium. Prima avvia un server locale nella cartella del progetto:
     python3 -m http.server 8765 --bind 127.0.0.1
   poi: node tests/partita-3d.cjs [cartella-schermate]
   Variabili: W/H (finestra, senza = telefono 390x760), DSF (densità), AI (off|hard), RULES (edison|modern), MAXT (ms),
     MIO e CPU (deck: sample|sacred|destiny), PRIMO (me|opp), SLEEVE=1 (una sleeve diversa per lato, con holo),
     REPLAY=1 (a fine duello lo rivede tutto e controlla che finisca uguale), VELOCE=1 (animazioni e CPU veloci).
   Esce con codice 1 se il duello o il replay non finiscono, o se la pagina dà errori.
   Le immagini delle carte che non si caricano si contano a parte: non sono errori dell'app.
   Stampa gli errori della pagina e il risultato; salva le schermate. */
const { chromium, devices } = require('playwright');
const out = process.argv[2] || require('path').join(__dirname, '.cache', 'schermate');
require('fs').mkdirSync(out, { recursive: true });
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--ignore-certificate-errors', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: +(process.env.W || 390), height: +(process.env.H || 760) }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: !process.env.W, isMobile: !process.env.W });
  const p = await ctx.newPage();
  const errs = []; let immagini = 0;
  const { ydk } = await import('./mazzi-prova.mjs');
  p.on('pageerror', e => errs.push('pageerror ' + e.message + '\n' + e.stack));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console ' + m.text()); });
  p.on('request', r => { if (/assets\//.test(r.url())) console.log('REQ', r.url().split('/').slice(-2).join('/')); });
  p.on('requestfailed', r => { if (/images\.ygoprodeck\.com/.test(r.url())) immagini++; else if (!/ERR_ABORTED/.test((r.failure() || {}).errorText)) errs.push('RETE ' + r.url().slice(0, 140)); });
  p.on('response', r => { if (/\/img\//.test(r.url()) && r.status() === 404) immagini++; else if (/music\/playlist\.json/.test(r.url())) ;   // la crea l'automazione sul sito
    else if (r.status() >= 400 && !/proc_unofficial|script\/.*c\d+\.lua/.test(r.url())) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
  await p.goto('http://127.0.0.1:8765/');
  await p.waitForSelector('#decks .dk');
  // senza account si apre da sola la finestra «Accedi»: si chiude
  if (await p.waitForSelector('#sheet.open #accf', { timeout: 15000 }).catch(() => null)) { await p.click('#accf [data-a=back]'); await p.waitForSelector('#sheet', { state: 'hidden' }); }
  // deck e sleeve scelti con le stesse funzioni dell'app
  const scelti = { mine: process.env.MIO || 'sample', opp: process.env.CPU || 'sample' };
  await p.evaluate(async ({ scelti, testi, sleeve }) => {
    const K = await import('./js/mazzi.js'), { setPick } = await import('./js/menu.js'), { salvaSleeve } = await import('./js/sleeve.js');
    for (const lato of ['mine', 'opp']) {
      const d = scelti[lato] === 'sample' ? K.SAMPLE : K.addYdk(testi[lato], 'Prova ' + scelti[lato] + ' ' + lato, 'modern');
      setPick(lato, d);
      if (sleeve) salvaSleeve(d, { sleeve: lato === 'mine' ? 'slifer' : 'jinzo', holo: true });
    }
  }, { scelti, testi: { mine: ydk(scelti.mine), opp: ydk(scelti.opp) }, sleeve: !!process.env.SLEEVE });
  await p.waitForTimeout(500);
  await p.screenshot({ path: out + '/0-menu.png' });
  const premi = (o, v) => p.evaluate(([o, v]) => document.querySelector(`#menu [data-opt=${o}] [data-v=${v}]`).click(), [o, v]);   // anche nelle schede chiuse
  await premi('ai', process.env.AI || 'hard');
  if (process.env.RULES) await premi('rules', process.env.RULES);
  if (process.env.VELOCE) { await premi('anim', 'fast'); await premi('speed', 'fast'); await premi('quality', 'bassa'); }
  await p.click('#play');
  await p.click('.firstpick [data-f=' + (process.env.PRIMO || 'me') + ']');
  await p.waitForFunction(() => !document.getElementById('game').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(3500);
  await p.screenshot({ path: out + '/1-inizio.png' });
  if (process.env.PRIMO !== 'opp') {   // se inizia la CPU la mano può essere coperta da una richiesta di risposta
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
  }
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
    const st = await p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return D ? { turn: D.turn, over: !!D.over, lp: D.lp, holos: window.__dl3d.S.guide.size } : null; });
    if (k < 8 && st && st.holos >= 2 + (k > 3 ? 1 : 0) && st.turn >= 2 + k) { await p.screenshot({ path: `${out}/t${String(st.turn).padStart(2, '0')}.png` }); k++; }
    if (!st || st.over) break;
  }
  // la finestra finale arriva dopo la scena del colpo finale
  await p.waitForSelector('#end:not([hidden])', { timeout: 30000 }).catch(() => {});
  await p.waitForTimeout(800);
  await p.screenshot({ path: out + '/9-fine.png' });
  const stato = () => p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return D && { turn: D.turn, over: D.over, lp: D.lp, me: D.me, endShown: !document.getElementById('end').hidden }; });
  const fin = await stato();
  console.log('fine:', JSON.stringify(fin), 'secondi:', Math.round((Date.now() - t0) / 1000));
  let male = !fin || !fin.over || !fin.endShown;
  if (process.env.REPLAY && !male) {
    await p.click('#end [data-exit]');
    await p.waitForSelector('#menu:not([hidden])');
    await p.click('#menu .tabbar [data-tab=replay]');
    await p.waitForSelector('.rp-item');
    const dati = await p.evaluate(() => { const r = window.__dl3d.M.loadReplays()[0]; return { sleeve: [r.cfg.mine.sleeve, r.cfg.opp.sleeve], holo: [r.cfg.mine.holo, r.cfg.opp.holo] }; });
    await p.evaluate(() => document.querySelector('.rp-item').click());
    await p.waitForSelector('#rpbar:not([hidden])', { timeout: 60000 });
    await p.evaluate(() => document.querySelector('#rpbar [data-s="2"]').click());
    await p.waitForTimeout(6000);
    await p.screenshot({ path: out + '/r1-replay.png' });
    const t1 = Date.now();
    await p.waitForFunction(() => /Fine del replay/.test(document.getElementById('end').textContent) && !document.getElementById('end').hidden, null, { timeout: MAXT, polling: 1000 }).catch(() => {});
    const r = await stato();
    const uguale = !!(r && r.over && r.endShown && r.turn === fin.turn && r.over.winner === fin.over.winner && String(r.lp) === String(fin.lp));
    console.log('replay:', uguale ? 'uguale al duello' : 'DIVERSO o non finito', JSON.stringify(r), JSON.stringify(dati), 'secondi:', Math.round((Date.now() - t1) / 1000));
    await p.screenshot({ path: out + '/r2-fine-replay.png' });
    if (!uguale) male = true;
  }
  console.log('immagini delle carte non caricate:', immagini);
  console.log(errs.length ? errs.join('\n') : 'nessun errore');
  await b.close();
  process.exit(male || errs.length ? 1 : 0);
})();
