/* ============================================================
   Duelist Lab 3D · RETRO DELLE CARTE
   Disegnato qui nello stile del retro classico di Yu-Gi-Oh!: bordo color cuoio, fondo nero,
   fili sottili arancio-oro che girano a vortice e un ovale nero al centro.
   Niente immagini ufficiali e niente marchi (le scritte KONAMI e Yu-Gi-Oh! non ci sono).
   Lo usano il tavolo 3D (texture) e l'interfaccia (immagine di sfondo delle carte coperte).
   ============================================================ */
export function paintBack(g, w, h) {
  const s = w / 256;   // il disegno è pensato a 256×372 e si adatta alla misura della tela
  const cx = w / 2, cy = h * 0.5;
  let seed = 11;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // bordo color cuoio, più scuro e "bruciato" verso l'interno
  g.fillStyle = '#b97a42'; g.fillRect(0, 0, w, h);
  const bw = 13 * s;
  for (let i = 0; i < 6; i++) {
    g.strokeStyle = `rgba(90,40,10,${0.08 + i * 0.05})`; g.lineWidth = 2 * s;
    g.strokeRect(bw - (6 - i) * 1.2 * s, bw - (6 - i) * 1.2 * s, w - 2 * bw + (6 - i) * 2.4 * s, h - 2 * bw + (6 - i) * 2.4 * s);
  }
  // fondo nero
  g.save();
  g.beginPath(); g.rect(bw, bw, w - 2 * bw, h - 2 * bw); g.clip();
  g.fillStyle = '#050201'; g.fillRect(0, 0, w, h);

  // un filo del vortice: spirale ovale che si allarga. L'ondulazione e i riflessi dipendono dal punto del tavolo,
  // non dal filo: così i fili vicini scorrono paralleli come nel retro vero
  const AX = 0.74;   // l'ovale è più stretto che alto
  const wave = (r, a) => Math.sin(a * 3 + r / (21 * s)) * Math.max(0, r - 100 * s) * 0.14 + Math.sin(a * 8 - r / (11 * s)) * Math.max(0, r - 140 * s) * 0.08;
  const shine = (r, a) => Math.sin(a * 4 + r / (6.5 * s) + 1.3) * (0.55 + 0.45 * Math.sin(a * 3 - r / (23 * s)));   // da -1 a 1: strisce sottili
  function thread(r0, a0, span, grow) {
    const pts = [];
    for (let t = 0; t <= span; t += 0.02) {
      const r = r0 * Math.exp(grow * t), a = a0 + t, rr2 = r + wave(r, a);
      pts.push({ x: cx + Math.cos(a) * rr2 * AX, y: cy + Math.sin(a) * rr2, sh: shine(r, a), r });
    }
    return pts;
  }
  const path = (pts, i0, i1) => { g.beginPath(); g.moveTo(pts[i0].x, pts[i0].y); for (let i = i0 + 1; i <= i1; i++) g.lineTo(pts[i].x, pts[i].y); };
  g.lineCap = 'round'; g.lineJoin = 'round';
  const threads = [];
  for (let i = 0; i < 420; i++) {
    const r0 = (62 + Math.pow(rnd(), 0.7) * 230) * s;
    threads.push(thread(r0, rnd() * Math.PI * 2, 2 + rnd() * 3, 0.03 + rnd() * 0.035));
  }
  // 1) fili scuri, rosso bruno
  for (const pts of threads) {
    g.strokeStyle = `rgba(${75 + rnd() * 45 | 0},${22 + rnd() * 14 | 0},4,${0.45 + rnd() * 0.35})`;
    g.lineWidth = (0.45 + rnd() * 0.7) * s;
    path(pts, 0, pts.length - 1); g.stroke();
  }
  // 2) riflessi arancio-oro dove il "campo" di luce è alto: strisce che attraversano più fili
  g.shadowColor = 'rgba(255,140,30,.9)';
  for (const pts of threads) {
    const keep = 0.42 + rnd() * 0.45;   // non tutti i fili si accendono nella stessa striscia
    let i0 = -1;
    for (let i = 0; i <= pts.length; i++) {
      const on = i < pts.length && pts[i].sh > keep;
      if (on && i0 < 0) i0 = i;
      if (!on && i0 >= 0) {
        if (i - i0 > 2) {
          const hot = pts[i0].sh > 0.93;
          g.strokeStyle = hot ? 'rgba(255,200,105,.85)' : `rgba(230,${110 + rnd() * 40 | 0},30,${0.45 + rnd() * 0.3})`;
          g.lineWidth = (hot ? 0.95 : 0.6 + rnd() * 0.6) * s;
          g.shadowBlur = (hot ? 4 : 2) * s;
          path(pts, i0, i - 1); g.stroke();
        }
        i0 = -1;
      }
    }
  }
  g.shadowBlur = 0;

  // centro: ovale nero che "inghiotte" i fili, con il bordo sfumato
  g.save();
  g.translate(cx, cy); g.scale(AX, 1);
  const hole = g.createRadialGradient(0, 0, 0, 0, 0, 132 * s);
  hole.addColorStop(0, 'rgba(0,0,0,1)'); hole.addColorStop(0.55, 'rgba(0,0,0,1)'); hole.addColorStop(0.78, 'rgba(0,0,0,.55)'); hole.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = hole; g.beginPath(); g.arc(0, 0, 132 * s, 0, Math.PI * 2); g.fill();
  g.restore();
  // pochi fili sottili che entrano nel buio, come nel retro vero
  for (let i = 0; i < 4; i++) {
    const pts = thread((40 + rnd() * 30) * s, rnd() * 6.3, 1.4 + rnd(), 0.12);
    g.strokeStyle = `rgba(230,150,60,${0.12 + rnd() * 0.15})`; g.lineWidth = 0.6 * s;
    path(pts, 0, pts.length - 1); g.stroke();
  }
  // ombra leggera agli angoli
  const vig = g.createRadialGradient(cx, cy, h * 0.35, cx, cy, h * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)'); vig.addColorStop(1, 'rgba(0,0,0,.35)');
  g.fillStyle = vig; g.fillRect(0, 0, w, h);
  g.restore();
}
