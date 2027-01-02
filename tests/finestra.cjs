/* Finestra di Gioca (js/tempio-finestra.js): la luce va dalla parte opposta al sole e alla luna, alba e tramonto sono quelli del Nord Italia, la luna ci mette tutta la notte, nessun errore cambiando stanza.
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
  const r = await v.evaluate(async () => { const m = await import('/js/tempio-finestra.js'); m.ORA.fissa = null; const s = x => m.adesso(Date.parse(x + 'Z')).strada, al = (g, d, a) => { for (let t = Date.parse(g + 'T00:00Z'), k = d; k < a; k++) { const u = m.adesso(t + k * 60000).strada, w = m.adesso(t + (k + 1) * 60000).strada, on = x => x >= 0.25 && x < 0.75; if (on(u) !== on(w)) return k + 1; } return -1; };
    return { alba: al('2027-01-02', 300, 600), tram: al('2027-01-02', 800, 1100), estate: al('2027-06-21', 1000, 1300), luna: [s('2027-01-02T17:00'), s('2027-01-02T23:25'), s('2027-01-03T06:00')], dì: s('2027-01-02T11:25') }; });
  dico(Math.abs(r.alba - 422) < 6 && Math.abs(r.tram - 951) < 6 && Math.abs(r.estate - 1155) < 6, `alba e tramonto del Nord Italia (${r.alba}, ${r.tram}, ${r.estate} minuti UTC)`);   // 8:02, 16:51, 21:15 ora italiana
  dico(r.luna[0] > 0.75 && r.luna[0] < 0.81 && (r.luna[1] > 0.98 || r.luna[1] < 0.02) && r.luna[2] > 0.2 && r.luna[2] < 0.25, 'la luna ci mette tutta la notte ' + r.luna.map(x => x.toFixed(2)).join(' ')); dico(Math.abs(r.dì - 0.5) < 0.01, 'a mezzogiorno il sole è al centro');
  for (const t of ['opts', 'deck', 'replay', 'play']) { await v.evaluate(t => document.querySelector(`.tabbar [data-tab=${t}]`).click(), t); await v.waitForTimeout(3500); }
  dico(!f.errori.length && !v.errori.length, 'nessun errore ' + [...f.errori, ...v.errori].join(' | ')); await b.close(); process.exit(ko ? 1 : 0);
})().catch(e => { console.log('KO', e.message); process.exit(1); });
