/* «A cosa volete giocare?»: Edison o Modern quando si crea il duello a due. Deck filtrati, regole del formato scelto, nessun deck = non si parte.
   Uso: node tests/formato-sfida.cjs [cartella-schermate]     (servono Playwright, la rete e il server locale su 8765) */
const { chromium } = require('playwright'), dadi = require('./dadi.cjs'), out = process.argv[2];
(async () => {
  let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });
  const c = await b.newContext({ viewport: { width: 420, height: 760 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' }), p = await c.newPage(); let errori = 0; c.on('page', x => x.on('pageerror', e => { errori++; console.log(e.message); }));
  const pronta = async () => { await p.waitForSelector('#decks .dk'); await p.waitForTimeout(2500); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(400); };
  const apri = async () => { await p.click('.tabbar [data-tab=opts]'); await p.click('#sfidabtn'); await p.waitForTimeout(400); };
  await p.goto('http://127.0.0.1:8765/'); await p.waitForSelector('#decks .dk');
  await p.evaluate(() => window.__dl3d.M.setSettings({ terrExp: false, start_quality: 'bassa', music: false })); await p.reload(); await pronta(); await apri();
  ok(/A cosa volete giocare/.test(await p.innerText('#sheet')), 'la domanda c\'è'); ok(await p.getAttribute('#sheet [data-fmt=edison]', 'aria-pressed') === 'true', 'parte dal formato del tuo deck'); if (out) await p.screenshot({ path: out + '/fmt-1.png' });
  await p.click('#sheet [data-fmt=modern]'); ok(/Non hai deck Modern/.test(await p.innerText('#sheet')) && await p.isDisabled('#sheet [data-via]'), 'nessun deck Modern: lo dice e non si parte'); if (out) await p.screenshot({ path: out + '/fmt-2.png' });
  await p.click('#sheet [data-fmt=edison]'); ok(!(await p.isDisabled('#sheet [data-via]')), 'tornando a Edison si può'); await p.click('#sheet .sheet-x');
  await p.evaluate(async () => { const K = await import('./js/mazzi.js'); K.addYdk('#main\n' + K.SAMPLE.cards.join('\n'), 'Prova modern', 'modern'); }); await p.reload(); await pronta();
  for (const f of ['modern', 'edison']) {
    await apri(); await p.click(`#sheet [data-fmt=${f}]`); const nomi = await p.locator('#sheet [data-deck] option').allTextContents(); ok(nomi.length === 1 && /modern/i.test(nomi[0]) === (f === 'modern'), f + ': solo i suoi deck ' + nomi);
    const [g] = await Promise.all([c.waitForEvent('page'), p.click('#sheet [data-via]')]); await g.waitForSelector('#sheet.open [data-deck]'); await g.waitForTimeout(400);
    ok(new RegExp('Formato: ' + f, 'i').test(await g.innerText('#sheet')) && (await g.locator('#sheet [data-deck] option').allTextContents()).join() === nomi.join(), f + ': chi entra vede il formato e gli stessi deck'); await g.click('#sheet [data-via]'); await dadi([p, g], 0);
    const r = await Promise.all([p, g].map(q => q.waitForFunction(() => window.__dl3d.M.getDuel()?.cfg.rules, null, { timeout: 60000 }).then(h => h.jsonValue()))); ok(r.every(x => x === f), 'regole del duello: ' + r);
    await p.waitForTimeout(1500); await p.click('#quit'); await p.click('#sheet [data-q=resa]'); ok(await Promise.all([p, g].map(q => q.waitForSelector('#menub', { timeout: 90000 }))).then(() => true, () => false), 'resa a inizio duello, mentre l\'altro deve toccare per pescare: il risultato compare a tutti e due'); await p.click('#menub'); await g.click('#menub'); await g.close(); await p.waitForTimeout(500);
  }
  console.log(errori || male ? 'MALE: ci sono errori' : 'nessun errore'); await b.close(); process.exit(errori || male ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
