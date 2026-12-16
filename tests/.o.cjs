const { chromium, devices } = require('playwright');
(async () => {
  const b = await chromium.launch({ proxy: { server: process.env.HTTPS_PROXY }, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ ...devices['iPhone 14'], viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  await ctx.addInitScript(() => localStorage.setItem('dl3d-settings', JSON.stringify({ start_mode: 'sandbox', start_rules: 'modern', manualDraw: false, start_ai: 'off' })));
  const p = await ctx.newPage(); const errs = [], arts = [];
  p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  p.on('response', r => { if (/img\/(art|elenco)/.test(r.url())) arts.push(r.status() + ' ' + r.url().replace(/.*duelist-lab-3d\//, '') + (r.fromServiceWorker() ? ' (sw)' : '')); });
  await p.goto('https://stefanocaprioli98.github.io/duelist-lab-3d/');
  await p.click('#play'); await p.waitForSelector('#sbx:not([hidden]) #sbGo', { timeout: 120000 });
  for (const [i, q] of [[1, 'Blue-Eyes Toon Dragon'], [2, 'Toon Dark Magician Girl'], [3, 'Comics Hero King Arthur']]) {
    await p.click(`[data-z="mine|mz|${i}"]`); await p.waitForTimeout(400); await p.fill('.sheet .sbq', q); await p.waitForTimeout(500); await p.click('.sheet .sbc >> nth=0'); await p.waitForTimeout(300);
  }
  await p.click('#sbGo');
  await p.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 120000 });
  await p.waitForTimeout(6000);
  await p.screenshot({ path: process.argv[2] + '/toon.png' });
  console.log(arts.join('\n')); console.log(errs.join('\n') || 'nessun errore'); await b.close();
})();
