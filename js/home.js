/* ============================================================
   Duelist Lab 3D · EFFETTI DELLA SCHERMATA PRINCIPALE
   - sfondo vivo: particelle del tema (scintille, braci, neve, petali, lucciole, bolle…) (tela 2D leggera,
     ferma quando la schermata non si vede o l'app è in secondo piano);
   - carte dei deck in 3D: si inclinano seguendo il dito o il mouse e tornano dritte da sole.
   Con «riduci movimento» attivo nel telefono gli effetti restano fermi.
   ============================================================ */
import * as FPS from './fps.js';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let COLORS = [[124, 196, 255], [168, 124, 255], [255, 120, 180], [255, 210, 110]];
/* colori delle scintille presi dal tema (variabile CSS --h-fx: "r g b,r g b,…") */
export function themeFx() {
  const v = getComputedStyle(document.documentElement).getPropertyValue('--h-fx').trim();
  const l = v ? v.split(',').map(t => t.trim().split(/\s+/).map(Number)).filter(c => c.length === 3 && c.every(n => n >= 0)) : [];
  if (l.length) COLORS = l;
  const m = getComputedStyle(document.documentElement).getPropertyValue('--h-mode').trim();
  MODE = m in COUNT ? m : 'sparks';   // none = temi statici: niente particelle
}

/* PC: la home si adatta allo schermo appena si apre l'app (e quando cambia la finestra):
   un fattore --hz ingrandisce titolo, Gioca, Replay, Impostazioni e barra in basso (da 1 a 1,4 volte, più contenuto);
   sul telefono --hz resta 1.
   Telefono in piedi: --u rimpicciolisce scritte, tasti e simboli in proporzione allo schermo (1 = iPhone Pro Max; fino a 0,8), in home e nel duello */
const wideMQ = matchMedia('(min-width:900px) and (min-aspect-ratio:6/5)');
function fitHome() {
  const k = wideMQ.matches ? Math.max(1, Math.min(1.4, innerHeight / 1050, innerWidth / 1500)) : 1;
  document.documentElement.style.setProperty('--hz', k.toFixed(3));
  const u = innerHeight > innerWidth && innerWidth < 700 ? Math.max(0.8, Math.min(1, innerWidth / 430, innerHeight / 739)) : 1;
  document.documentElement.style.setProperty('--u', u.toFixed(3));
  fitLab();
}
/* schermata della Sperimentale / Test mani: da PC si ingrandisce fino a riempire quasi tutta l'altezza (al massimo 1,6 volte) */
export function fitLab() {
  const box = document.querySelector('.menu-box.sb');
  if (!box) return;
  const h = box.offsetHeight;   // altezza senza ingrandimento
  const k = wideMQ.matches && h ? Math.max(1, Math.min(1.6, (innerHeight - 48) / h)) : 1;
  box.style.zoom = k.toFixed(3);
}
export function initHome() {
  fitHome(); addEventListener('resize', fitHome);
  const menu = document.getElementById('menu');
  const cv = document.getElementById('homefx');
  if (cv && !reduce && !menu.querySelector('.home-bg.on3d')) sparks(menu, cv);   // con lo sfondo 3D le particelle le fa la scena
  tilt(menu);
}

/* ---------- particelle del tema ----------
   Il tema sceglie colori (--h-fx) e tipo (--h-mode):
   sparks = scintille e scie · embers = braci che salgono · snow = neve con luccichii · petals = petali che cadono
   dust = polvere d'oro e stelline · fireflies = lucciole · bubbles = bolle luminose · neon = scie al neon
   speed = linee di velocità verso destra (Signer) · shards = schegge di cristallo che salgono girando (Barian) · rain = pioggia di dati (Cyberse) */
let MODE = 'sparks';
const COUNT = { none: 0, sparks: 46, embers: 75, snow: 80, petals: 40, dust: 55, fireflies: 30, bubbles: 36, neon: 26, speed: 34, shards: 34, rain: 60 };
function sparks(menu, cv) {
  const g = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1, last = 0, mode = '';
  const P = [], S = [];
  const size = () => { W = cv.clientWidth; H = cv.clientHeight; dpr = Math.max(1, Math.min(devicePixelRatio || 1, 2, Math.sqrt(2.5e6 / Math.max(1, W * H)))); cv.width = W * dpr; cv.height = H * dpr; };   // schermi grandi: al massimo ~2,5 milioni di pixel (sono bagliori sfumati, non serve di più)
  new ResizeObserver(size).observe(cv); size();
  const R = (a, b) => a + Math.random() * (b - a);
  const col = () => COLORS[Math.random() * COLORS.length | 0];
  const spawn = first => {
    const p = { x: R(0, W), r: R(0.6, 2.4), a: R(0.25, 0.85), ph: R(0, 6.28), c: col(), rot: R(0, 6.28), vr: R(-1.5, 1.5), life: 0 };
    const down = MODE === 'snow' || MODE === 'petals' || MODE === 'rain';
    p.y = first ? R(0, H) : down ? -12 : MODE === 'fireflies' || MODE === 'dust' ? R(0, H) : H + 12;
    if (MODE === 'embers') { p.vy = R(30, 90); p.vx = R(-12, 12); p.r = R(1, 3); p.a = R(0.5, 1); }
    else if (MODE === 'snow') { p.vy = R(14, 46); p.vx = R(-6, 6); p.r = R(1, 3.2); p.a = R(0.45, 0.95); }
    else if (MODE === 'petals') { p.vy = R(22, 50); p.vx = R(8, 26); p.r = R(6, 11); p.a = R(0.55, 0.95); }
    else if (MODE === 'dust') { p.vy = R(-6, 6); p.vx = R(4, 14); p.r = R(0.5, 1.7); p.ttl = R(4, 9); }
    else if (MODE === 'fireflies') { p.vy = R(-10, 10); p.vx = R(-10, 10); p.r = R(1.2, 2.6); p.ttl = R(6, 12); }
    else if (MODE === 'bubbles') { p.vy = R(16, 44); p.vx = R(-4, 4); p.r = R(2, 7); }
    else if (MODE === 'speed') { p.vy = 0; p.vx = R(500, 1100); p.y = R(H * 0.1, H); p.x = first ? R(0, W) : -160; p.len = R(60, 220); p.a = R(0.3, 0.8); }
    else if (MODE === 'shards') { p.vy = R(14, 40); p.vx = R(-6, 6); p.r = R(3, 8); p.a = R(0.4, 0.9); }
    else if (MODE === 'rain') { p.vy = R(140, 340); p.vx = 0; p.x = Math.round(R(0, W) / 18) * 18; p.len = R(20, 90); p.a = R(0.25, 0.75); }
    else if (MODE === 'neon') { p.vy = 0; p.vx = R(60, 180) * (Math.random() < 0.5 ? -1 : 1); p.y = R(H * 0.15, H * 0.95); p.x = p.vx > 0 ? -40 : W + 40; p.len = R(30, 110); if (first) p.x = R(0, W); }
    else { p.vy = R(8, 34); p.vx = R(-4, 4); }
    P.push(p);
  };
  const glow = (x, y, rad, c, a) => {
    const gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 6.283); g.fill();
  };
  const star = (x, y, r, c, a) => {   // stellina a 4 punte (luccichio)
    g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = 1;
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke();
    glow(x, y, r * 0.8, c, a * 0.8);
  };
  const frame = t => {
    requestAnimationFrame(frame);
    if (menu.hidden || document.hidden) { last = t; return; }
    if (!FPS.tocca(t, 'particelle')) return;
    FPS.conta();
    const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
    if (mode !== MODE) { mode = MODE; P.length = 0; S.length = 0; for (let i = 0; i < COUNT[MODE]; i++) spawn(true); }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    g.globalCompositeOperation = MODE === 'petals' ? 'source-over' : 'lighter';
    while (P.length < COUNT[MODE]) spawn(false);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i]; p.life += dt;
      const sway = Math.sin(t / 900 + p.ph);
      const tw = 0.6 + 0.4 * Math.sin(t / 300 + p.ph);
      if (MODE === 'snow' || MODE === 'petals') { p.y += p.vy * dt; p.x += (p.vx + sway * (MODE === 'petals' ? 22 : 10)) * dt; p.rot += p.vr * dt; }
      else if (MODE === 'dust' || MODE === 'fireflies') { p.x += (p.vx + sway * 8) * dt; p.y += (p.vy + Math.cos(t / 1100 + p.ph) * 8) * dt; }
      else if (MODE === 'neon' || MODE === 'speed') p.x += p.vx * dt;
      else if (MODE === 'rain') p.y += p.vy * dt;
      else if (MODE === 'shards') { p.y -= p.vy * dt; p.x += (p.vx + sway * 6) * dt; p.rot += p.vr * dt; }
      else { p.y -= p.vy * dt; p.x += (p.vx + sway * (MODE === 'embers' ? 14 : 6)) * dt; }
      const gone = p.y < -20 || p.y > H + 100 || p.x < -240 || p.x > W + 240 || (p.ttl && p.life > p.ttl);
      if (gone) { P.splice(i, 1); continue; }
      const fade = p.ttl ? Math.min(1, p.life / 1.2, (p.ttl - p.life) / 1.2) : 1;
      if (MODE === 'embers') {
        const hot = 1 - Math.min(1, (H - p.y) / H);   // più in alto, più si spengono
        glow(p.x, p.y, p.r * 5, p.c, p.a * tw * (0.35 + hot * 0.65));
        g.fillStyle = `rgba(255,240,200,${0.8 * hot * tw})`; g.beginPath(); g.arc(p.x, p.y, p.r * 0.5, 0, 6.283); g.fill();
      } else if (MODE === 'snow') {
        glow(p.x, p.y, p.r * 3, p.c, p.a * 0.7);
        if (Math.sin(t / 220 + p.ph * 3) > 0.985) star(p.x, p.y, 6, '255,255,255', 0.9);
      } else if (MODE === 'petals') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(1, 0.55 + 0.35 * Math.sin(t / 400 + p.ph));
        const gr = g.createLinearGradient(-p.r, 0, p.r, 0);
        gr.addColorStop(0, `rgba(${p.c},${p.a})`); gr.addColorStop(1, `rgba(255,240,248,${p.a * 0.9})`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(-p.r, 0); g.quadraticCurveTo(0, -p.r * 0.9, p.r, 0); g.quadraticCurveTo(0, p.r * 0.9, -p.r, 0); g.fill();
        g.restore();
      } else if (MODE === 'dust') {
        glow(p.x, p.y, p.r * 4, p.c, p.a * tw * fade);
        if (Math.sin(t / 260 + p.ph * 5) > 0.97) star(p.x, p.y, 5 + p.r * 2, '255,236,170', 0.85 * fade);
      } else if (MODE === 'fireflies') {
        const blink = Math.max(0, Math.sin(t / 700 + p.ph)) ** 2;
        glow(p.x, p.y, p.r * 7, p.c, 0.75 * blink * fade);
        g.fillStyle = `rgba(255,255,220,${0.9 * blink * fade})`; g.beginPath(); g.arc(p.x, p.y, p.r * 0.6, 0, 6.283); g.fill();
      } else if (MODE === 'bubbles') {
        glow(p.x, p.y, p.r * 2.6, p.c, p.a * 0.25);
        g.strokeStyle = `rgba(${p.c},${p.a * 0.8})`; g.lineWidth = 1; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 6.283); g.stroke();
        g.fillStyle = `rgba(255,255,255,${p.a * 0.6})`; g.beginPath(); g.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.22, 0, 6.283); g.fill();
      } else if (MODE === 'speed') {
        const gr = g.createLinearGradient(p.x - p.len, p.y, p.x, p.y);
        gr.addColorStop(0, `rgba(${p.c},0)`); gr.addColorStop(1, `rgba(${p.c},${p.a})`);
        g.strokeStyle = gr; g.lineWidth = 1.2; g.beginPath(); g.moveTo(p.x - p.len, p.y); g.lineTo(p.x, p.y); g.stroke();
      } else if (MODE === 'shards') {
        g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.scale(0.5 + 0.5 * Math.abs(Math.sin(t / 600 + p.ph)), 1);
        const gr = g.createLinearGradient(0, -p.r * 1.6, 0, p.r * 1.6);
        gr.addColorStop(0, `rgba(255,235,250,${p.a})`); gr.addColorStop(1, `rgba(${p.c},${p.a * 0.6})`);
        g.fillStyle = gr; g.beginPath(); g.moveTo(0, -p.r * 1.6); g.lineTo(p.r * 0.7, 0); g.lineTo(0, p.r * 1.6); g.lineTo(-p.r * 0.7, 0); g.closePath(); g.fill();
        g.restore(); glow(p.x, p.y, p.r * 2.5, p.c, p.a * 0.25);
      } else if (MODE === 'rain') {
        const gr = g.createLinearGradient(p.x, p.y - p.len, p.x, p.y);
        gr.addColorStop(0, `rgba(${p.c},0)`); gr.addColorStop(1, `rgba(${p.c},${p.a})`);
        g.fillStyle = gr; g.fillRect(p.x, p.y - p.len, 2, p.len);
        g.fillStyle = `rgba(230,255,255,${p.a})`; g.fillRect(p.x, p.y - 2, 2, 3);
      } else if (MODE === 'neon') {
        const d = Math.sign(p.vx), gr = g.createLinearGradient(p.x - d * p.len, p.y, p.x, p.y);
        gr.addColorStop(0, `rgba(${p.c},0)`); gr.addColorStop(1, `rgba(${p.c},${p.a})`);
        g.strokeStyle = gr; g.lineWidth = 1.4; g.beginPath(); g.moveTo(p.x - d * p.len, p.y); g.lineTo(p.x, p.y); g.stroke();
        glow(p.x, p.y, 5, p.c, p.a);
      } else glow(p.x, p.y, p.r * 6, p.c, p.a * tw);
    }
    // scie luminose (stelle cadenti) per Arena, Eroi, Pendulum, Torneo e Millennium
    if ((MODE === 'sparks' || MODE === 'neon' || MODE === 'dust') && Math.random() < dt * 0.35 && S.length < 2) S.push({ x: Math.random() * W * 0.8, y: Math.random() * H * 0.5, v: 380 + Math.random() * 260, life: 0, c: col() });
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
    const el = e.target.closest && e.target.closest('.dk:not(.dk3)');   // i porta-deck 3D si girano col dito (menu.js)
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
