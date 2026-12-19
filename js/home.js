/* ============================================================
   Duelist Lab 3D · EFFETTI DELLA SCHERMATA PRINCIPALE
   - sfondo vivo: scintille colorate che salgono e qualche scia luminosa (tela 2D leggera,
     ferma quando la schermata non si vede o l'app è in secondo piano);
   - carte dei deck in 3D: si inclinano seguendo il dito o il mouse e tornano dritte da sole.
   Con «riduci movimento» attivo nel telefono gli effetti restano fermi.
   ============================================================ */
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let COLORS = [[124, 196, 255], [168, 124, 255], [255, 120, 180], [255, 210, 110]];
/* colori delle scintille presi dal tema (variabile CSS --h-fx: "r g b,r g b,…") */
export function themeFx() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--h-fx').trim();
  const l = v ? v.split(',').map(t => t.trim().split(/\s+/).map(Number)).filter(c => c.length === 3 && c.every(n => n >= 0)) : [];
  if (l.length) COLORS = l;
}

export function initHome() {
  const menu = document.getElementById('menu');
  const cv = document.getElementById('homefx');
  if (cv && !reduce) sparks(menu, cv);
  tilt(menu);
}

/* ---------- scintille e scie ---------- */
function sparks(menu, cv) {
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, last = 0;
  const P = [], S = [];
  const size = () => { dpr = Math.min(devicePixelRatio || 1, 2); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
  new ResizeObserver(size).observe(cv); size();
  const spawn = (y) => {
    const c = COLORS[Math.random() * COLORS.length | 0];
    P.push({ x: Math.random() * W, y: y ?? H + 10, r: 0.6 + Math.random() * 1.8, vy: 8 + Math.random() * 26, vx: (Math.random() - 0.5) * 8, a: 0.25 + Math.random() * 0.6, ph: Math.random() * 6.28, c });
  };
  for (let i = 0; i < 46; i++) spawn(Math.random() * H);
  const frame = t => {
    requestAnimationFrame(frame);
    if (menu.hidden || document.hidden) { last = t; return; }
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    while (P.length < 46) spawn();
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.y -= p.vy * dt; p.x += (p.vx + Math.sin(t / 900 + p.ph) * 6) * dt;
      if (p.y < -12) { P.splice(i, 1); continue; }
      const tw = 0.6 + 0.4 * Math.sin(t / 300 + p.ph);
      const gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 6);
      gr.addColorStop(0, `rgba(${p.c},${p.a * tw})`); gr.addColorStop(1, `rgba(${p.c},0)`);
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, p.r * 6, 0, 6.283); g.fill();
    }
    // ogni tanto una scia luminosa in diagonale
    if (Math.random() < dt * 0.35 && S.length < 2) S.push({ x: Math.random() * W * 0.8, y: Math.random() * H * 0.5, v: 380 + Math.random() * 260, life: 0, c: COLORS[Math.random() * COLORS.length | 0] });
    for (let i = S.length - 1; i >= 0; i--) {
      const s = S[i]; s.life += dt; s.x += s.v * dt * 0.8; s.y += s.v * dt * 0.35;
      const k = 1 - s.life / 0.9;
      if (k <= 0) { S.splice(i, 1); continue; }
      const gr = g.createLinearGradient(s.x - 90, s.y - 40, s.x, s.y);
      gr.addColorStop(0, `rgba(${s.c},0)`); gr.addColorStop(1, `rgba(${s.c},${0.7 * k})`);
      g.strokeStyle = gr; g.lineWidth = 1.6; g.beginPath(); g.moveTo(s.x - 90, s.y - 40); g.lineTo(s.x, s.y); g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
  };
  requestAnimationFrame(frame);
}

/* ---------- carte dei deck che si inclinano ---------- */
function tilt(menu) {
  if (reduce) return;
  let on = null;
  const set = (el, rx, ry, mx, my) => { el.style.setProperty('--rx', rx + 'deg'); el.style.setProperty('--ry', ry + 'deg'); el.style.setProperty('--mx', mx + '%'); el.style.setProperty('--my', my + '%'); };
  const move = e => {
    const el = e.target.closest && e.target.closest('.dk');
    if (on && on !== el) { on.classList.remove('tilt'); set(on, 0, 0, 50, 30); }
    on = el;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    el.classList.add('tilt');
    set(el, ((0.5 - y) * 16).toFixed(1), ((x - 0.5) * 20).toFixed(1), (x * 100).toFixed(0), (y * 100).toFixed(0));
  };
  const leave = () => { if (on) { on.classList.remove('tilt'); set(on, 0, 0, 50, 30); on = null; } };
  menu.addEventListener('pointermove', move);
  menu.addEventListener('pointerdown', move);
  menu.addEventListener('pointerup', () => setTimeout(leave, 250));
  menu.addEventListener('pointerleave', leave);
  menu.addEventListener('pointercancel', leave);
}
