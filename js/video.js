/* ============================================================
   VIDEO DEL REPLAY (MP4, leggero, si apre sull'iPhone)
   Mentre il replay scorre si ridisegna ogni immagine su una "pellicola" (tela 2D da 540 px di larghezza):
   la scena 3D, poi sopra le parti dell'interfaccia che servono (Life Points, turno e fase, la tua mano, la mano
   dell'avversario, numeri dei danni e degli ATK, scritte delle animazioni) e una didascalia con la cronologia
   ("Dark Hole distrugge…"). La pellicola si registra con MediaRecorder: MP4 (H.264) dove c'è, sennò WebM.
   Niente audio: il file resta piccolo (circa 7 MB al minuto).
   ============================================================ */
import * as S from './scena.js';
import * as M from '../core/motore.js';
import { storyText } from './cronaca.js';
import { faceTex, artTex } from './carte.js';

const W = 540, FPS = 30, BITRATE = 1_000_000;
/* cosa dell'interfaccia finisce nel video (la barra del replay e i pulsanti no) */
const LAYERS = ['#top', '#game > .lp.me', '#hand', '.stat', '.dmg', '.banner', '#cpucap', '#chain', '.cutin', '.drawshow', '#bpbox'];

let rec = null;   // registrazione in corso
export const recording = () => !!rec;
export const elapsed = () => rec ? (performance.now() - rec.t0) / 1000 : 0;

/* formato: MP4 se il browser lo sa registrare (Safari sì, Chrome recente sì), altrimenti WebM */
function pickType() {
  if (typeof MediaRecorder === 'undefined') return null;
  for (const t of ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'])
    if (MediaRecorder.isTypeSupported(t)) return t;
  return null;
}
export const supported = () => !!(pickType() && HTMLCanvasElement.prototype.captureStream);

export function start(onTick) {
  if (rec) return true;
  const type = pickType(), src = S.canvas();
  if (!type || !src) return false;
  const vw = innerWidth, vh = innerHeight, k = W / vw;
  const c = document.createElement('canvas');
  c.width = W; c.height = Math.round(vh * k / 2) * 2;     // misure pari: le chiede il codificatore H.264
  const g = c.getContext('2d');
  const stream = c.captureStream(FPS);
  const mr = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: BITRATE });
  const chunks = [];
  mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
  rec = { mr, chunks, type, c, g, k, t0: performance.now(), last: 0, cap: null, capAt: 0, seen: (M.getDuel() && (M.getDuel().story || []).length) || 0, imgs: new Map(), onTick, tick: 0 };
  rec.off = S.afterDraw(() => paint(src));
  S.setKeepAwake(true);
  mr.start(1000);
  return true;
}

/* ferma e restituisce il file (Promise<File|null>) */
export function stop() {
  if (!rec) return Promise.resolve(null);
  const r = rec; rec = null;
  r.off(); S.setKeepAwake(false);
  return new Promise(res => {
    r.mr.onstop = () => {
      const ext = /mp4/.test(r.type) ? 'mp4' : 'webm';
      const d = new Date(), pad = n => String(n).padStart(2, '0');
      const name = `duelist-lab-3d-replay-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.${ext}`;
      const blob = new Blob(r.chunks, { type: r.type.split(';')[0] });
      res(blob.size ? new File([blob], name, { type: blob.type }) : null);
    };
    try { r.mr.stop(); } catch { res(null); }
  });
}

/* ---------- un'immagine della pellicola ---------- */
function paint(src) {
  const r = rec, now = performance.now();
  if (!r || now - r.last < 1000 / FPS - 4) return;   // al massimo 30 immagini al secondo
  r.last = now;
  const { g, c, k } = r;
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.fillStyle = '#04060e'; g.fillRect(0, 0, c.width, c.height);
  try { g.drawImage(src, 0, 0, c.width, c.height); } catch {}
  g.scale(k, k);
  for (const sel of LAYERS) for (const el of document.querySelectorAll(sel)) drawTree(g, el, r);
  for (const el of document.querySelectorAll('canvas.esito')) { const q = el.getBoundingClientRect(); if (q.width) g.drawImage(el, q.left, q.top, q.width, q.height); }   // VITTORIA/SCONFITTA
  caption(g, r, now);
  if (++r.tick % 90 === 1) try { g.getImageData(0, 0, 1, 1); } catch { console.error('video: pellicola sporcata da un\'immagine esterna'); }
  if (r.onTick && r.tick % 15 === 0) r.onTick();
}

/* disegna un pezzo di interfaccia: riquadri colorati, immagini, testi (con la rotazione delle carte della mano) */
function drawTree(g, root, r) {
  if (!visible(root)) return;
  const walk = (el, op) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden') return;
    const o = op * (+cs.opacity || 0);
    if (o < 0.02) return;
    const rc = el.getBoundingClientRect();
    if (rc.width < 1 || rc.height < 1 || rc.bottom < 0 || rc.top > innerHeight) return;
    const rot = rotationOf(el);
    g.globalAlpha = Math.min(1, o);
    // riquadro: colore di fondo, immagine di fondo (dorso delle carte), bordo
    const bg = cs.backgroundColor, bgi = cs.backgroundImage;
    const box = rot ? { w: rot.w, h: rot.h } : { w: rc.width, h: rc.height };
    const cx = rc.left + rc.width / 2, cy = rc.top + rc.height / 2;
    const rad = Math.min(parseFloat(cs.borderTopLeftRadius) || 0, box.w / 2, box.h / 2);
    g.save();
    g.translate(cx, cy); if (rot) g.rotate(rot.a);
    if (alpha(bg) > 0.03) { g.fillStyle = bg; rr(g, -box.w / 2, -box.h / 2, box.w, box.h, rad); g.fill(); }
    const url = /url\("?([^")]+)"?\)/.exec(bgi || '');
    if (url) { const im = safeImg(r, url[1]); if (im) { rr(g, -box.w / 2, -box.h / 2, box.w, box.h, rad); g.save(); g.clip(); g.drawImage(im, -box.w / 2, -box.h / 2, box.w, box.h); g.restore(); } }
    const bw = parseFloat(cs.borderTopWidth) || 0;
    if (bw > 0 && alpha(cs.borderTopColor) > 0.05) { g.strokeStyle = cs.borderTopColor; g.lineWidth = bw; rr(g, -box.w / 2, -box.h / 2, box.w, box.h, rad); g.stroke(); }
    const im = el.tagName === 'IMG' && el.complete && el.naturalWidth && !el.classList.contains('noimg') && safeImg(r, el.currentSrc || el.src, el);
    if (im) {
      rr(g, -box.w / 2, -box.h / 2, box.w, box.h, rad); g.save(); g.clip();
      try { g.drawImage(im, -box.w / 2, -box.h / 2, box.w, box.h); } catch {}
      g.restore();
    }
    g.restore();
    // testi scritti direttamente in questo elemento
    for (const n of el.childNodes) if (n.nodeType === 3 && n.textContent.trim()) text(g, n, cs, o);
    for (const ch of el.children) walk(ch, o);
  };
  let op = 1;
  for (let p = root.parentElement; p && p !== document.body; p = p.parentElement) op *= +getComputedStyle(p).opacity || 0;
  walk(root, op);
  g.globalAlpha = 1;
}
function visible(el) { return el && !el.hidden && el.getClientRects().length > 0; }
const alpha = c => { const m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 0; const p = m[1].split(/[ ,/]+/).filter(Boolean); return p.length > 3 ? +p[3] : 1; };
function rr(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
/* rotazione dell'elemento o della carta che lo contiene (mano a ventaglio) */
function rotationOf(el) {
  for (let e = el, i = 0; e && i < 3; e = e.parentElement, i++) {
    const t = getComputedStyle(e).transform;
    if (t && t !== 'none') {
      const m = new DOMMatrix(t), a = Math.atan2(m.b, m.a), sc = Math.hypot(m.a, m.b);
      if (Math.abs(a) < 0.002) return null;
      return { a, w: el.offsetWidth * sc, h: el.offsetHeight * sc };
    }
  }
  return null;
}
/* un'immagine presa da un altro sito (YGOPRODeck) "sporcherebbe" la pellicola e il browser non registrerebbe più
   niente: al suo posto si usa la faccia (o l'illustrazione) della carta che il gioco ha già disegnato per il tavolo 3D */
function safeImg(r, url, el) {
  let u; try { u = new URL(url, location.href); } catch { return null; }
  if (u.origin === location.origin || u.protocol === 'data:' || u.protocol === 'blob:') return el || imgOf(r, u.href);
  const m = /\/(cards(?:_small|_cropped)?)\/(\d+)\.jpg/.exec(u.pathname);
  if (!m) return null;
  const t = m[1] === 'cards_cropped' ? artTex(+m[2]) : faceTex(+m[2]), im = t && t.image;
  if (!im || !(im.width || im.naturalWidth)) return null;
  return im.getContext || im.src && new URL(im.src, location.href).origin === location.origin ? im : null;
}
function imgOf(r, url) {
  let im = r.imgs.get(url);
  if (!im) { im = new Image(); im.src = url; r.imgs.set(url, im); }
  return im.complete && im.naturalWidth ? im : null;
}
function text(g, node, cs, o) {
  const range = document.createRange(); range.selectNodeContents(node);
  const rects = [...range.getClientRects()];
  if (!rects.length) return;
  let t = node.textContent.replace(/\s+/g, ' ').trim();
  if (cs.textTransform === 'uppercase') t = t.toUpperCase();
  g.globalAlpha = Math.min(1, o);
  g.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
  g.fillStyle = cs.color; g.textBaseline = 'alphabetic';
  if (alpha(cs.textShadow) || /\d+px/.test(cs.textShadow)) { g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 4; }
  const fs = parseFloat(cs.fontSize) || 14;
  if (rects.length === 1) g.fillText(t, rects[0].left, rects[0].top + (rects[0].height + fs * 0.72) / 2);
  else {   // testo su più righe: si divide per larghezza
    const words = t.split(' '); let i = 0;
    for (const rc of rects) {
      let line = '';
      while (i < words.length && g.measureText(line + words[i]).width <= rc.width + 2) line += (line ? ' ' : '') + words[i++], line += '';
      if (!line && i < words.length) line = words[i++];
      g.fillText(line, rc.left, rc.top + (rc.height + fs * 0.72) / 2);
    }
  }
  g.shadowBlur = 0; g.shadowColor = 'transparent';
}

/* didascalia: l'ultima riga della cronologia, per 3,5 secondi, in una fascia sotto l'intestazione */
function caption(g, r, now) {
  const D = M.getDuel();
  if (D && D.story && D.story.length > r.seen) {
    for (let i = D.story.length - 1; i >= r.seen; i--) {
      const e = D.story[i];
      if (e.cls !== 'turn' && e.cls !== 'phase' && e.cls !== 'dim') { r.cap = { t: storyText(D, e), cls: e.cls }; r.capAt = now; break; }
    }
    r.seen = D.story.length;
  }
  if (!r.cap || now - r.capAt > 3500) return;
  const vw = innerWidth, top = (document.getElementById('top') || { offsetHeight: 90 }).offsetHeight + 6;
  const fade = Math.min(1, (3500 - (now - r.capAt)) / 400);
  g.globalAlpha = fade;
  g.font = '600 15px system-ui, sans-serif';
  const lines = wrap(g, r.cap.t, vw - 40).slice(0, 3);
  const h = lines.length * 20 + 14;
  g.fillStyle = 'rgba(6,9,22,.82)'; rr(g, 12, top, vw - 24, h, 10); g.fill();
  g.fillStyle = r.cap.cls === 'chain' ? '#ff7ac8' : r.cap.cls === 'loss' ? '#ff6b6b' : r.cap.cls === 'atk' ? '#ffb43c' : r.cap.cls === 'neg' ? '#9be7ff' : '#7ac0ff';
  g.fillRect(12, top + 6, 3, h - 12);
  g.fillStyle = '#eef2ff';
  lines.forEach((l, i) => g.fillText(l, 24, top + 22 + i * 20));
  g.globalAlpha = 1;
}
function wrap(g, t, w) {
  const out = []; let line = '';
  for (const word of t.split(' ')) {
    const tryL = line ? line + ' ' + word : word;
    if (g.measureText(tryL).width > w && line) { out.push(line); line = word; } else line = tryL;
  }
  if (line) out.push(line);
  return out;
}
