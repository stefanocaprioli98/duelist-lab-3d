/* Deck → Carte: «Tutti i formati» all'inizio, filtro «Espansione» (elenco per anno dal più recente, ricerca, carte dell'espansione), niente carta «???». Serve internet.
   Uso: python3 -m http.server 8765 nella cartella del progetto, poi: node tests/espansioni.cjs [porta] [cartella per le foto] */
const { chromium } = require('playwright'), [,, porta = 8765, foto] = process.argv; let ko = 0; const dico = (ok, s) => { console.log(ok ? 'OK' : 'KO', s); if (!ok) ko++; };
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } : undefined });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, serviceWorkers: 'block' })).newPage(); p.setDefaultTimeout(30000); const err = []; p.on('pageerror', e => err.push(e.message));
  await p.addInitScript(() => localStorage.setItem('dl3d-settings', JSON.stringify({ theme: 'tempio', start_quality: 'bassa', music: false, menuMusic: false })));
  const scatta = n => foto && p.screenshot({ path: `${foto}/es-${n}.png` }), R = '#dbsearch .db-results', carte = () => p.$$eval(R + ' .dcard', e => e.map(x => x.textContent.trim())), fermo = async () => { await p.waitForFunction(r => !document.querySelector(r + ' .ldline') && !/Carico/.test(document.querySelector(r).textContent), R); await p.waitForTimeout(300); };
  await p.goto(`http://127.0.0.1:${porta}/`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#decks .dk', { state: 'attached' }); await p.evaluate(() => { window.__dl3d.UIx.dismissSheet(); document.querySelector('.tabbar [data-tab=deck]').click(); }); await p.waitForTimeout(1500);
  await p.locator('button:visible', { hasText: 'Carte' }).first().click(); await p.waitForSelector('#dbsearch [data-f=rules]');
  dico(await p.$eval('#dbsearch [data-f=rules]', e => e.value === 'tutti' && e.selectedOptions[0].text === 'Tutti i formati'), 'parte da «Tutti i formati»'); await scatta(0);
  await p.click('#dbsearch [data-espansioni]'); await p.waitForSelector('.es-riga'); const anni = await p.$$eval('.es-anno', e => e.map(x => x.textContent)); const n = anni.filter(a => /^\d/.test(a)).map(Number);
  dico(n.length > 20 && n.every((a, i) => !i || a < n[i - 1]), `anni dal più recente: ${anni.slice(0, 3)} … ${anni.slice(-2)}`); await scatta(1);
  await p.fill('[data-cerca]', 'magnificent monsters'); const t = await p.$$eval('.es-riga', e => e.map(x => x.textContent)); dico(t.length === 1 && /2026/.test(t[0]), t.join()); await scatta(2);
  await p.click('.es-riga'); await p.waitForSelector(R + ' .dcard'); await fermo(); await scatta('scelta'); await p.click(R + ' [data-more]'); await fermo(); await p.click(R + ' [data-more]'); await fermo();
  dico((await carte()).length === 126 && !await p.$(R + ' [data-more]'), `Magnificent Monsters: ${(await carte()).length} carte`); await scatta(3);
  await p.selectOption('#dbsearch [data-f=cat]', 'spell'); await p.waitForSelector(R + ' .dcard'); await fermo(); dico((await carte()).length === 27, `solo le Magie: ${(await carte()).length}`);
  await p.selectOption('#dbsearch [data-f=rules]', 'edison'); await fermo(); const ed = (await carte()).length; dico(ed > 0 && ed < 6, `Magie usabili in Edison: ${ed}`);
  await p.click('#dbsearch [data-espansioni]'); await p.fill('[data-cerca]', "legendary 5d's decks"); await p.click('.es-riga'); await p.waitForSelector(R + ' .dcard'); await fermo(); dico((await carte()).length > 0, "Legendary 5D's Decks (nome scritto male sul sito): " + (await carte()).length);
  await p.click('#dbsearch [data-togli]'); await p.selectOption('#dbsearch [data-f=rules]', 'tutti'); await p.selectOption('#dbsearch [data-f=cat]', 'monster'); await p.waitForSelector(R + ' .dcard'); await fermo(); let c = await carte(); dico(!c.some(x => /^\?+$/.test(x)) && c.length > 50, 'niente «???» fra i mostri: ' + c[0]);
  await p.click(R + ' [data-more]'); await fermo(); dico((await carte()).length > 110, 'altre carte: ' + (await carte()).length);
  dico(!err.length, 'nessun errore ' + err.join(' | ')); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('KO', e.message.slice(0, 400)); process.exit(1); });
