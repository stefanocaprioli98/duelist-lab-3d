/* Riquadro «Edison / Modern» nella scheda vera della carta: duello Edison e Modern (tocco in mano, sul campo) ed editor dei deck.
   Uso: node tests/formati-3d.cjs edison|modern [cartella-schermate]     (servono Playwright, la rete e il server locale su 8765)   W=1280 H=720 per il PC */
const { chromium } = require('playwright'), R = process.argv[2] || 'edison', out = process.argv[3], W = +(process.env.W || 390), H = +(process.env.H || 760);
const SANGAN = 26202165, CAIUS = 9748752, TITANO = 69140098;   // testo cambiato, solo ruling, nessuna differenza (Gemini Elf)
(async () => {
  let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const c = await b.newContext({ viewport: { width: W, height: H }, ignoreHTTPSErrors: true, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => { male++; console.log('MALE', e.message); });
  const foto = async n => { if (out) await p.screenshot({ path: `${out}/dif-${n}-${R}-${W}.png` }); };
  await p.goto('http://127.0.0.1:8765/'); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(3000); await p.evaluate(() => window.__dl3d.UIx.dismissSheet());
  const mazzo = [...Array(14).fill(SANGAN), ...Array(13).fill(CAIUS), ...Array(13).fill(TITANO)];
  await p.evaluate(async ({ mazzo, R }) => { const K = await import('./js/mazzi.js'), { setPick } = await import('./js/menu.js'); window.__dl3d.M.setSettings({ theme: 'grafite', terrExp: false, anim: 'fast', start_anim: 'fast', start_quality: 'bassa', manualDraw: false, music: false }); const d = K.addYdk('#main\n' + mazzo.join('\n'), 'Prova formati', R); setPick('mine', d); setPick('opp', d); }, { mazzo, R }); await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(400);
  // editor dei deck
  await p.click('.tabbar [data-tab=deck]'); await p.waitForTimeout(1200); if (R === 'edison' && await p.locator('.db-bach [data-fmt=edison]:visible').count()) await p.click('.db-bach [data-fmt=edison]'); await p.waitForTimeout(500);
  await p.locator(':text("Prova formati"):visible').first().click({ timeout: 8000 }).catch(async e => { await foto('ko'); throw e; }); await p.waitForTimeout(1500);
  const carta = p.locator(`img[src*="${SANGAN}"]:visible`).last();
  if (await carta.count()) { await carta.click({ force: true }); await p.waitForSelector('#dbpeek .fmtdiff', { timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
    const t = await p.evaluate(() => (document.querySelector('#dbpeek .fmtdiff') || {}).innerText || ''); ok(/una sola volta per turno/.test(t) && /Testo Edison/.test(t) && /When this card is sent/.test(t), 'editor: Sangan con le differenze e il testo Edison'); const su = () => p.evaluate(() => [(document.querySelector('#dbpeek .db-desc') || {}).innerText || '', !!document.querySelector('#dbpeek .db-ted')]); let [ds, et] = await su(); ok(R === 'edison' ? et && /^When this card is sent/.test(ds) : !et && !/^When this card is sent/.test(ds) && ds.length > 40, `editor: in alto il testo ${R}`); await foto('editor');
    if (await p.locator('#dbpeek [data-fd]').count()) { await p.click('#dbpeek [data-fd]'); await p.waitForTimeout(900); ok(await p.evaluate(() => { const r = document.querySelector('#dbpeek .fmtdiff').getBoundingClientRect(); return r.top < innerHeight - 80 && r.bottom > 0; }), 'editor: l\'etichetta porta al riquadro'); await foto('editor2'); }
    await p.click('#dbpeek [data-x]'); } else ok(false, 'editor: carta non trovata');
  await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(600);
  // scheda Carte: la ricerca segue il formato scelto lì
  await p.click('.tabbar [data-tab=deck]'); await p.waitForTimeout(800); await p.click('.db-tabs [data-tab=cards]'); await p.waitForTimeout(600);
  await p.locator('#dbsearch [data-f=rules]').first().selectOption(R); await p.waitForTimeout(500); await p.locator('#dbsearch [data-q]').fill('sangan');
  await p.waitForSelector(`#dbsearch [data-c="${SANGAN}"]`, { timeout: 20000 }).catch(() => {}); await p.locator(`#dbsearch [data-c="${SANGAN}"]`).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
  { const [ds, et, bx] = await p.evaluate(() => [(document.querySelector('#dbpeek .db-desc') || {}).innerText || '', !!document.querySelector('#dbpeek .db-ted'), (document.querySelector('#dbpeek .fmtdiff') || {}).innerText || '']); ok(et === (R === 'edison') && /Testo Edison/.test(bx) && /Testo Modern/.test(bx) && /^When this card is sent/.test(ds) === (R === 'edison'), `ricerca ${R}: testo giusto in alto e i due testi sotto`); await foto('ricerca'); }
  await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(600);
  // duello
  await p.evaluate(r => document.querySelector(`#menu [data-opt=rules] [data-v=${r}]`)?.click(), R); await p.click('#play'); await p.click('.firstpick [data-f=me]');
  await p.waitForFunction(() => { const D = window.__dl3d.M.getDuel(); return D && D.req && D.state && !window.__dl3d.V.isBusy(); }, null, { timeout: 120000 }); await p.waitForTimeout(1500);
  const D2 = await p.evaluate(() => { const M = window.__dl3d.M, D = M.getDuel(); return { rules: D.cfg.rules, mano: D.state[D.me].hand.map(c => c.code), me: D.me }; }); ok(D2.rules === R, 'formato ' + JSON.stringify(D2));
  const og = R === 'edison' ? 511002631 : SANGAN, i = D2.mano.indexOf(og);
  const leggi = () => p.evaluate(() => { const s = document.querySelector('#sheet'), f = s.querySelector('.fmtdiff'); return { desc: (s.querySelector('.desc') || {}).innerText || '', diff: f ? f.innerText : '', uso: f && f.querySelector('.fd-righe b:has(small)') ? f.querySelector('.fd-righe b:has(small)').innerText : '', largo: document.documentElement.scrollWidth <= innerWidth && s.scrollWidth <= s.clientWidth + 1 }; });
  await p.evaluate(([k, code]) => k ? window.__dl3d.UIx.openCard(k) : window.__dl3d.UIx.showCode(code), [i >= 0 ? `${D2.me}|2|${i}` : '', og]); await p.waitForTimeout(900);
  // in duello: solo il testo del formato in uso, niente confronto (deciso con l'utente, 01/01/2027)
  const solo = async n => { const x = await leggi(); ok(!x.diff && !(await p.locator('#sheet [data-fd]').count()) && x.largo, `${n}: nessun confronto in duello, niente esce dallo schermo`); return x.desc; };
  let t = await solo('Sangan'); ok(t && /cannot activate/.test(t) === (R === 'modern') && !/Pre-Errata/i.test(await p.innerText('#sheet h2')), `Sangan: testo ${R}`); await foto('sangan');
  await p.evaluate(code => window.__dl3d.UIx.showCode(code), CAIUS); await p.waitForTimeout(600); t = await solo('Caius'); ok(t && /remove from play/.test(t) === (R === 'edison'), `Caius: testo ${R}`); await foto('caius');
  await p.evaluate(code => window.__dl3d.UIx.showCode(code), TITANO); await p.waitForTimeout(600); ok(await solo('Gemini Elf'), 'Gemini Elf: testo presente');
  console.log(male ? 'MALE: ci sono errori' : 'nessun errore'); await b.close(); process.exit(male ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
