/* Importare un deck: file .ydk (sezione Deck e scelta del deck), testo incollato, codice ydke://, file sbagliato. Schermo e tocco da iPhone.
   Uso: node tests/importa.cjs [cartella-schermate]     (servono Playwright, la rete e il server locale su 8765) */
const { chromium, devices } = require('playwright');
const out = process.argv[2]; let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
const YDK = a => ['#created by prova', '#main', ...Array(20).fill(26202165), ...Array(20).fill(69140098), '#extra', 50321796, '!side', 9748752, ''].join(a), file = (name, t, mimeType = '') => ({ name, mimeType, buffer: Buffer.from(t) });
const b64 = l => { const b = Buffer.alloc(l.length * 4); l.forEach((c, i) => b.writeUInt32LE(c, i * 4)); return b.toString('base64'); };
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ ...devices['iPhone 13'], serviceWorkers: 'block', ignoreHTTPSErrors: true }), p = await c.newPage(); p.on('pageerror', e => { male++; console.log('MALE', e.message); });
  const foto = async n => { if (out) await p.screenshot({ path: `${out}/imp-${n}.png` }); };
  await p.goto('http://127.0.0.1:8765/'); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500);
  await p.evaluate(() => { window.__dl3d.UIx.dismissSheet(); window.__dl3d.M.setSettings({ theme: 'grafite', music: false }); }); await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet());
  const deck = () => p.evaluate(async () => (await import('./js/mazzi.js')).ydkDecks().map(d => [d.name, d.rules, ...d.counts].join(' ')));
  const apri = async () => { await p.tap('.tabbar [data-tab=deck]'); await p.waitForTimeout(500); if (!await p.locator('[data-a=ydk]:visible').count()) { await p.tap('.tabbar [data-tab=play], .tabbar [data-tab=gioca]').catch(() => {}); await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2000); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.tap('.tabbar [data-tab=deck]'); await p.waitForTimeout(700); } await p.locator('[data-a=ydk]:visible').first().tap(); await p.waitForSelector('#sheet .imp-f'); await p.waitForTimeout(500); };
  const scegli = async r => { await p.waitForSelector(`#sheet [data-r=${r}]`); await p.waitForTimeout(400); };
  await apri(); await foto('apri');
  // tocco vero sul riquadro: deve aprirsi la scelta del file
  let [fc] = await Promise.all([p.waitForEvent('filechooser', { timeout: 5000 }), p.tap('#sheet .imp-f')]); await fc.setFiles(file('Frog Monarch.ydk', YDK('\r\n')));
  await scegli('edison'); await foto('formato'); await p.tap('#sheet [data-r=edison]'); await p.waitForTimeout(900); ok((await deck())[0] === 'Frog Monarch edison 40 1 1', 'file .ydk dalla sezione Deck: ' + (await deck())[0]); await foto('fatto');
  // iOS a volte aggiunge .txt; a capo vecchi (solo \r)
  await apri(); await p.setInputFiles('#sheet input[type=file]', file('Vecchio.ydk.txt', YDK('\r'), 'text/plain')); await scegli('modern'); await p.tap('#sheet [data-r=modern]'); await p.waitForTimeout(900); ok((await deck())[0] === 'Vecchio modern 40 1 1', '.ydk.txt: ' + (await deck())[0]);
  await apri(); await p.setInputFiles('#sheet input[type=file]', file('foto.jpg', 'niente')); await p.waitForTimeout(500); ok(/non sembra un deck/.test(await p.innerText('#sheet .err')), 'file sbagliato: lo dice'); await foto('errore');
  await p.setInputFiles('#sheet input[type=file]', file('Buono.ydk', YDK('\n'))); await scegli('modern'); await p.tap('#sheet [data-r=modern]'); await p.waitForTimeout(900); ok((await deck())[0] === 'Buono modern 40 1 1', 'dopo l\'errore si può riprovare');
  await apri(); await p.fill('#sheet .imp-t', YDK('\n')); await p.tap('#sheet [data-ok]'); await scegli('edison'); await p.fill('#impnome', 'Incollato'); await p.tap('#sheet [data-r=edison]'); await p.waitForTimeout(900); ok((await deck())[0] === 'Incollato edison 40 1 1', 'testo incollato: ' + (await deck())[0]);
  await apri(); await p.fill('#sheet .imp-t', `ydke://${b64(Array(40).fill(26202165))}!${b64([50321796])}!${b64([9748752, 9748752])}!`); await p.tap('#sheet [data-ok]'); await scegli('modern'); await p.tap('#sheet [data-r=modern]'); await p.waitForTimeout(900); ok((await deck())[0] === 'Deck importato modern 40 1 2', 'codice ydke: ' + (await deck())[0]);
  // dalla scelta del deck, nella schermata Gioca
  await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2000); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(400); await p.evaluate(async () => (await import('./js/menu.js')).chooser('mine')); await p.waitForTimeout(600);
  await p.locator('#sheet [data-a=ydk]').tap(); await p.waitForSelector('#sheet .imp-f'); await p.waitForTimeout(400); await p.setInputFiles('#sheet input[type=file]', file('Da Gioca.ydk', YDK('\n'))); await scegli('edison'); await p.tap('#sheet [data-r=edison]'); await p.waitForTimeout(900);
  ok(await p.evaluate(async () => { const x = (await import('./js/menu.js')).picked().mine; return x.name === 'Da Gioca' && x.rules === 'edison'; }), 'dalla scelta del deck: importato e scelto');
  console.log(male ? 'MALE: ci sono errori' : 'nessun errore'); await b.close(); process.exit(male ? 1 : 0);
})().catch(e => { console.log('MALE', e.message); process.exit(1); });
