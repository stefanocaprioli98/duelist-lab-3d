/* Rifà le immagini di assets/tempio/ (1024 punti) e assets/tempio/m/ (640, per i telefoni) da tools/pietre.js.
   Uso: python3 -m http.server 8765 nella cartella del progetto, poi: node tools/pietre.cjs */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), dove = path.join(__dirname, '..', 'assets', 'tempio');
(async () => {
  const b = await chromium.launch(), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto('http://127.0.0.1:8765/manifest.webmanifest'); await p.addScriptTag({ url: '/vendor/three.min.js' });
  const r = await p.evaluate(async () => { const { tutte } = await import('/tools/pietre.js'), f = {}; for (const [n, m] of Object.entries(tutte())) { if (m.o) {   // ombra delle fughe dentro il colore, ruvidità da sola in grigio
    const { width: w, height: h } = m.o, gc = m.c.getContext('2d'), go = m.o.getContext('2d'), c = gc.getImageData(0, 0, w, h), o = go.getImageData(0, 0, w, h);
    for (let i = 0; i < c.data.length; i += 4) { const k = (0.2 + 0.8 * o.data[i] / 255) ** (1 / 2.2); for (let j = 0; j < 3; j++) { c.data[i + j] *= k; } o.data[i] = o.data[i + 2] = o.data[i + 1]; }
    gc.putImageData(c, 0, 0); go.putImageData(o, 0, 0); m.r = m.o; delete m.o; }
   for (const [k, c] of Object.entries(m)) for (const q of n === 'vena' ? [0.625] : [1, 0.625]) {
    let t = c; if (q < 1) { t = document.createElement('canvas'); t.width = c.width * q; t.height = c.height * q; const g = t.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, t.width, t.height); }
    f[(q < 1 ? 'm/' : '') + n + (n === 'vena' ? '' : '-' + k) + '.webp'] = t.toDataURL('image/webp', n === 'vena' ? 0.8 : k === 'n' ? 0.96 : 0.9).split(',')[1]; } } return f; });
  fs.mkdirSync(path.join(dove, 'm'), { recursive: true }); for (const [n, d] of Object.entries(r)) fs.writeFileSync(path.join(dove, n), Buffer.from(d, 'base64')); await b.close(); console.log(Object.keys(r).length, 'immagini');
})();
