/* ============================================================
   Duelist Lab 3D · RETRO DELLE CARTE
   Disegnato qui (niente immagini ufficiali né loghi Konami): stile classico Yu-Gi-Oh!,
   bordo nero, nuvole a vortice marroni e arancio, ovale scuro al centro con la spirale.
   Lo usano il tavolo 3D (texture) e l'interfaccia (immagine di sfondo delle carte coperte).
   ============================================================ */
export function paintBack(g, w, h) {
  const s = w / 256;   // il disegno è pensato a 256×372 e si adatta alla misura della tela
  const rr = (x, y, ww, hh, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + ww, y, x + ww, y + hh, r); g.arcTo(x + ww, y + hh, x, y + hh, r); g.arcTo(x, y + hh, x, y, r); g.arcTo(x, y, x + ww, y, r); g.closePath(); };
  const cx = w / 2, cy = h / 2;
  // bordo nero
  g.fillStyle = '#060402'; g.fillRect(0, 0, w, h);
  const ix = 11 * s, iy = 11 * s, iw = w - 22 * s, ih = h - 22 * s;
  g.save();
  rr(ix, iy, iw, ih, 6 * s); g.clip();
  // fondo: marrone caldo al centro, quasi nero ai bordi
  const bg = g.createRadialGradient(cx, cy, 10 * s, cx, cy, h * 0.62);
  bg.addColorStop(0, '#b0601f'); bg.addColorStop(0.35, '#6e3511'); bg.addColorStop(0.7, '#311708'); bg.addColorStop(1, '#0e0603');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  // nuvole a vortice: bracci a spirale chiari e scuri (casuale ma sempre uguale)
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let pass = 0; pass < 2; pass++) {
    for (let arm = 0; arm < 22; arm++) {
      const a0 = arm / 22 * Math.PI * 2 + rnd() * 0.3, k = 1.9 + rnd() * 0.5;
      const light = pass === 1 && arm % 2 === 0;
      g.strokeStyle = light ? `rgba(255,${150 + rnd() * 60 | 0},70,${0.07 + rnd() * 0.08})` : `rgba(10,4,0,${0.12 + rnd() * 0.12})`;
      g.lineWidth = (light ? 5 + rnd() * 9 : 6 + rnd() * 14) * s;
      g.lineCap = 'round';
      g.beginPath();
      for (let r = 40 * s; r < h * 0.75; r += 3 * s) {
        const a = a0 + Math.log(r / (40 * s)) * k;
        const x = cx + Math.cos(a) * r * 0.82, y = cy + Math.sin(a) * r;
        r === 40 * s ? g.moveTo(x, y) : g.lineTo(x, y);
      }
      g.stroke();
    }
  }
  // grana delle nuvole
  for (let i = 0; i < 900; i++) {
    const x = rnd() * w, y = rnd() * h, r = (0.6 + rnd() * 2.2) * s;
    g.fillStyle = rnd() < 0.5 ? `rgba(255,170,90,${rnd() * 0.08})` : `rgba(0,0,0,${rnd() * 0.12})`;
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // bagliore arancio dietro l'ovale
  const glow = g.createRadialGradient(cx, cy, 40 * s, cx, cy, 120 * s);
  glow.addColorStop(0, 'rgba(255,150,60,.55)'); glow.addColorStop(1, 'rgba(255,120,40,0)');
  g.fillStyle = glow; g.fillRect(0, 0, w, h);
  // ovale centrale
  const rx = 62 * s, ry = 88 * s;
  g.save();
  g.translate(cx, cy);
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  const ov = g.createRadialGradient(0, -ry * 0.25, 4 * s, 0, 0, ry);
  ov.addColorStop(0, '#3a1a08'); ov.addColorStop(0.55, '#140802'); ov.addColorStop(1, '#030100');
  g.fillStyle = ov; g.fill();
  g.clip();
  // spirale dentro l'ovale
  for (let arm = 0; arm < 4; arm++) {
    g.strokeStyle = `rgba(255,${140 + arm * 15},60,${0.32 - arm * 0.05})`; g.lineWidth = (3.2 - arm * 0.5) * s;
    g.beginPath();
    for (let t = 0; t < 9; t += 0.04) {
      const r = 3 * s * Math.exp(t * 0.38), a = t + arm * Math.PI / 2;
      const x = Math.cos(a) * r * 0.72, y = Math.sin(a) * r;
      t ? g.lineTo(x, y) : g.moveTo(x, y);
    }
    g.stroke();
  }
  g.restore();
  // cornice dell'ovale: oro brunito con un filo chiaro
  g.save(); g.translate(cx, cy);
  const rim = g.createLinearGradient(-rx, -ry, rx, ry);
  rim.addColorStop(0, '#f4c27a'); rim.addColorStop(0.5, '#8a4a18'); rim.addColorStop(1, '#f0b060');
  g.strokeStyle = rim; g.lineWidth = 6 * s;
  g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,230,180,.55)'; g.lineWidth = 1.2 * s;
  g.beginPath(); g.ellipse(0, 0, rx - 5 * s, ry - 5 * s, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2 * s;
  g.beginPath(); g.ellipse(0, 0, rx + 4 * s, ry + 4 * s, 0, 0, Math.PI * 2); g.stroke();
  g.restore();
  // ombra ai bordi
  const vig = g.createRadialGradient(cx, cy, h * 0.3, cx, cy, h * 0.7);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.55)');
  g.fillStyle = vig; g.fillRect(0, 0, w, h);
  g.restore();
  // filo interno del bordo
  g.strokeStyle = 'rgba(120,70,30,.6)'; g.lineWidth = 1.5 * s; rr(ix, iy, iw, ih, 6 * s); g.stroke();
}
