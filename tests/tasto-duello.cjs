/* Il tasto che inizia il duello ha sempre una scritta vera, leggibile e una sola, in ogni tema; e funziona.
   Uso: node tests/tasto-duello.cjs [cartella-schermate]     (servono Playwright, la rete e il server locale su 8765) */
const { chromium, devices } = require('playwright'); const out = process.argv[2]; let male = 0;
const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
(async () => {
  const b = await chromium.launch();
  for (const [n, o] of [['iphone', devices['iPhone 13']], ['orizzontale', devices['iPhone 13 landscape']], ['pc', { viewport: { width: 1280, height: 720 } }]]) {
    const c = await b.newContext({ ...o, serviceWorkers: 'block' }), p = await c.newPage(); p.on('pageerror', e => ok(false, e.message));
    await p.goto('http://127.0.0.1:8765/'); await p.waitForSelector('#play', { state: 'attached' });
    for (const [t, s] of [['grafite', '⚔ DUELLA'], ['tempio', 'Inizia il duello']]) {
      await p.evaluate(t => window.__dl3d.M.setSettings({ theme: t, music: false }), t); await p.reload(); await p.waitForSelector('#decks .dk'); await p.waitForTimeout(3000); await p.evaluate(() => window.__dl3d.UIx.dismissSheet()); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const b = document.querySelector('#play'), v = [...b.querySelectorAll('span')].filter(x => x.offsetWidth), q = v[0].getBoundingClientRect(), w = b.getBoundingClientRect(); return { t: b.innerText.trim(), n: v.length, f: parseFloat(getComputedStyle(v[0]).fontSize), dentro: q.left >= w.left && q.right <= w.right && q.top >= w.top && q.bottom <= w.bottom }; });
      ok(r.t === s && r.n === 1 && r.f >= 15 && r.dentro, `${n} ${t}: ${JSON.stringify(r)}`); if (out) await p.screenshot({ path: `${out}/tasto-${n}-${t}.png` });
    }
    if (n === 'iphone') { await p.tap('#play'); await p.waitForSelector('.firstpick', { timeout: 40000 }).then(() => ok(true, 'il tocco avvia il duello')).catch(() => ok(false, 'il tocco non avvia il duello')); }
    await c.close();
  }
  console.log(male ? 'MALE: ci sono errori' : 'nessun errore'); await b.close(); process.exit(male ? 1 : 0);
})().catch(e => { console.log('MALE', e.message); process.exit(1); });
