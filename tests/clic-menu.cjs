/* Clic del menu: quante volte parte il suono toccando voci, vuoto, volumi, caselle e duello.
   Server locale sulla porta 8765, poi: node tests/clic-menu.cjs */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' })).newPage(), errs = []; let ok = true; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(20000);
  await p.addInitScript(() => { window.N = 0;   // un clic vale 1, un passaggio 10
    const o = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { const d = this.buffer ? this.buffer.duration : 0; if (Math.abs(d - 0.195) < 0.003) window.N++; if (Math.abs(d - 1.15) < 0.01) window.N += 10; return o.apply(this, a); };
    if (!localStorage.getItem('dl3d-settings')) localStorage.setItem('dl3d-settings', JSON.stringify({ theme: 'tempio', start_quality: 'media', music: false, menuMusic: false })); });
  await p.goto(process.env.URL || 'http://127.0.0.1:8765/'); await p.waitForSelector('#decks .dk', { state: 'attached' }); await p.waitForTimeout(1500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(500);
  const prova = async (nome, atteso, fai) => { await p.waitForTimeout(150); const a = await p.evaluate(() => window.N); await fai(); await p.waitForTimeout(350); const n = await p.evaluate(() => window.N) - a; if (n !== atteso) ok = false; console.log(n === atteso ? 'ok' : 'KO', nome, n); };
  const tocca = s => () => p.locator(s).first().tap();
  await prova('riga Formato', 1, tocca('[data-page=play] .mopt >> nth=0'));
  await prova('a vuoto', 0, () => p.touchscreen.tap(195, 110));
  await prova('scelta del deck', 1, tocca('#decks .dk')); await prova('chiudi finestra', 1, tocca('#sheet .sheet-x'));
  await prova('scheda Replay', 10, tocca('[data-tab=replay]')); await prova('scheda News', 10, tocca('[data-tab=news]')); await prova('scheda Deck', 10, tocca('[data-tab=deck]')); await prova('ancora News', 10, tocca('[data-tab=news]')); await prova('News a vuoto', 0, tocca('#newsx p'));
  // le carte di Yu-Gi-Oh non fanno clic, le voci attorno sì
  const scelta = n => () => p.evaluate(() => 0).then(() => p.locator(`.db-tabs [data-tab=${n}]`).tap({ force: true }));
  await prova('scheda Deck di nuovo', 10, tocca('[data-tab=deck]')); await p.waitForTimeout(2500); if (!await p.locator('.db-tabs').isVisible()) await p.locator('#dbx .scrigno').tap(); await p.waitForTimeout(1500);
  await prova('voce Banlist', 1, scelta('ban')); await p.waitForSelector('#dbx [data-c]', { state: 'attached' }); await p.waitForTimeout(1200); if (!await p.locator('#dbx [data-c]:visible').count()) await p.locator('#dbx summary:visible').first().tap(); await p.waitForTimeout(500);
  await prova('carta della Banlist', 0, () => p.locator('#dbx .nw-riga:visible, #dbx .dcard:visible').nth(1).tap()); await p.waitForTimeout(600); await prova('chiudi la carta', 1, tocca('#dbpeek [data-x]')); await p.waitForTimeout(500);
  await prova('voce Carte', 1, scelta('cards')); if (await p.waitForSelector('#dbx .dcard:visible', { timeout: 8000 }).catch(() => 0)) { await prova('carta in Carte', 0, () => p.locator('#dbx .dcard:visible').nth(1).tap()); await p.waitForTimeout(500); await prova('chiudi la carta', 1, tocca('#dbpeek [data-x]')); } else console.log('-- Carte: elenco non arrivato (rete)');
  await prova('scheda Impostazioni', 10, tocca('[data-tab=opts]')); await p.waitForTimeout(1500); await prova('ingranaggi', 1, async () => { const q = await p.locator('#optapri').boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height * 0.3); }); await p.waitForTimeout(1200);
  await prova('testo', 0, tocca('#sndinfo')); await prova('casella (etichetta)', 1, tocca('.tgl:has([data-pref=fpsShow])')); await prova('cursore del volume', 0, tocca('#voltot'));
  const sfx = '[data-page=opts] [data-snd=sfx]';
  await p.locator(sfx).first().tap(); await prova('effetti spenti', 0, tocca('[data-tab=news]')); await p.evaluate(s => { const i = document.querySelector(s); i.click(); }, sfx);
  await prova('effetti riaccesi', 10, tocca('[data-tab=play]'));
  await prova('INIZIA', 1, tocca('#play')); await prova('dado', 0, tocca('.firstpick [data-f=me]'));
  await p.waitForFunction(() => !document.getElementById('game').hidden && document.querySelector('#hand .g-sum, #hand .g-eff'), null, { timeout: 70000 }); await p.waitForTimeout(1000);
  await prova('duello: carta in mano', 0, tocca('#hand .hcard')); await prova('duello: audio', 0, () => p.evaluate(() => document.querySelector('#snd').click())); await prova('duello: pulsante', 0, () => p.locator('#hist').tap({ force: true }));
  console.log(errs.join('\n') || 'nessun errore'); ok = ok && !errs.length; console.log(ok ? 'OK' : 'KO'); await b.close(); process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e.message); process.exit(1); });
