/* Finestra di Gioca (js/tempio-finestra.js): la luce va dalla parte opposta al sole e alla luna, il tempo passa, con «riduci movimento» sta fermo, nessun errore cambiando stanza.
   Uso: python3 -m http.server 8765 nella cartella del progetto, poi: node tests/finestra.cjs [porta] */
const { chromium } = require('playwright'), porta = process.argv[2] || 8765; let ko = 0;
const dico = (ok, s) => { console.log(ok ? 'OK' : 'KO', s); if (!ok) ko++; };
async function apri(b, ridotto) {
  const p = await (await b.newContext({ viewport: { width: 480, height: 300 }, serviceWorkers: 'block', reducedMotion: ridotto ? 'reduce' : 'no-preference' })).newPage(); p.setDefaultTimeout(60000); p.errori = []; p.on('pageerror', e => p.errori.push(e.message)); p.on('console', m => /shader error|GLSL/i.test(m.text()) && p.errori.push(m.text().slice(0, 300)));
  await p.addInitScript(() => localStorage.setItem('dl3d-settings', JSON.stringify({ theme: 'tempio', start_quality: 'media', music: false, menuMusic: false })));
  await p.goto(`http://127.0.0.1:${porta}/`, { waitUntil: 'domcontentloaded' }); await p.waitForSelector('#decks .dk', { state: 'attached' }); await p.evaluate(() => window.__dl3d.UIx.dismissSheet());
  await p.addStyleTag({ content: '#menu>*:not(.home-bg){opacity:0!important}' }); await p.waitForTimeout(9000); return p;
}
/* luce a sinistra e a destra del tavolo */
async function lati(p, o) {
  await p.evaluate(async o => { (await import('/js/tempio-finestra.js')).ORA.fissa = o; document.getElementById('menu').dispatchEvent(new Event('scroll')); }, o); await p.waitForTimeout(1500);
  const f = (await p.screenshot()).toString('base64');
  return p.evaluate(async f => { const i = new Image(); i.src = 'data:image/png;base64,' + f; await i.decode(); const c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const g = c.getContext('2d'); g.drawImage(i, 0, 0); const m = (a, b) => { const d = g.getImageData(i.width * a, i.height * 0.3, i.width * (b - a), i.height * 0.45).data; let s = 0; for (let k = 0; k < d.length; k += 4) s += d[k] + d[k + 1] + d[k + 2]; return s / (d.length / 4); }; return [m(0.05, 0.3), m(0.7, 0.95)]; }, f);
}
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const [f, v] = await Promise.all([apri(b, true), apri(b, false)]);
  const q = {}; for (const o of [0.32, 0.68, 0.82, 0.18]) q[o] = await lati(f, o); const d = o => q[o][1] - q[o][0];
  dico(d(0.32) > d(0.68) + 4, `sole: a sinistra illumina a destra, poi il contrario (${d(0.32).toFixed(1)} → ${d(0.68).toFixed(1)})`);
  dico(d(0.82) > d(0.18) + 4, `luna: idem (${d(0.82).toFixed(1)} → ${d(0.18).toFixed(1)})`);
  const ore = (p, r) => p.evaluate(async r => { const m = await import('/js/tempio-finestra.js'); m.ORA.fissa = null; const a = m.adesso(r); await new Promise(k => setTimeout(k, 3000)); return ((m.adesso(r) - a) % 1 + 1) % 1 * 180; }, r);
  const [a, z] = await Promise.all([ore(v, false), ore(f, true)]); dico(a > 2.5 && a < 6, `il tempo passa (${a.toFixed(1)} s in 3)`); dico(z === 0, 'riduci movimento: fermo');
  for (const t of ['opts', 'deck', 'replay', 'play']) { await v.evaluate(t => document.querySelector(`.tabbar [data-tab=${t}]`).click(), t); await v.waitForTimeout(3500); }
  dico(!f.errori.length && !v.errori.length, 'nessun errore ' + [...f.errori, ...v.errori].join(' | ')); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('KO', e.message); process.exit(1); });
