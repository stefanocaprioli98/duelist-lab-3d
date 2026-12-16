/* ============================================================
   Duelist Lab 3D · TEXTURE DELLE CARTE
   YGOPRODeck non permette al browser di usare le sue immagini in WebGL (mancano gli header CORS),
   quindi sul tavolo 3D si usano solo immagini dello stesso sito:
   - img/art: le illustrazioni di tutte le carte, scaricate dall'automazione che pubblica il sito (non stanno nella repo);
   - assets/cards e assets/art: poche carte salvate nella repo (deck di prova e demo), con la carta intera.
   Faccia sul tavolo: la carta intera se c'è, altrimenti una cornice disegnata (nome, Livello, ATK/DEF)
   con l'illustrazione vera dentro, appena arriva. Nell'interfaccia (mano, finestre) si usano le immagini di YGOPRODeck con <img>.
   ============================================================ */
import { THREE, canvasTex, rr } from './scena.js';
import * as M from '../core/motore.js';

const T = M.T;
let avail = new Set(), siteArt = new Set();
const list = (path, pick) => fetch(new URL(path, import.meta.url)).then(r => r.ok ? r.json() : null).then(pick).catch(() => []);
export const ready = Promise.all([
  list('../assets/cards/elenco.json', a => a || []).then(a => { avail = new Set(a); }),
  list('../img/elenco.json', j => (j && j.art) || []).then(a => { siteArt = new Set(a); })
]);
// se l'elenco non è arrivato (rete lenta, telefono) si prova lo stesso l'illustrazione del sito
const artUrl = id => siteArt.has(id) || (!siteArt.size && !avail.has(id)) ? new URL(`../img/art/${id}.jpg`, import.meta.url).href
  : avail.has(id) ? new URL(`../assets/art/${id}.jpg`, import.meta.url).href : null;
/* controllo per il menu: quante illustrazioni conosce l'app e se una si carica davvero */
export async function artCheck() {
  await ready;
  const url = new URL('../img/art/89631139.jpg', import.meta.url).href;
  const ok = await new Promise(res => { const im = new Image(); im.onload = () => res(im.naturalWidth > 0); im.onerror = () => res(false); im.src = url; });
  return { list: siteArt.size, ok };
}
/* illustrazione vera di una carta (per scaricarla in anticipo, ad esempio per l'uso offline) */
export const artUrlOf = code => artUrl(realId(code));

/* numero ufficiale della carta (le carte nuove nel motore hanno un numero provvisorio) */
export const realId = code => { const m = /(\d+)\.jpg$/.exec(M.imgS(code)); return m ? +m[1] : +code; };

const ATTR_TINT = { 1: [0.85, 0.7, 0.45], 2: [0.4, 0.72, 1], 4: [1, 0.45, 0.3], 8: [0.45, 1, 0.7], 16: [1, 0.86, 0.45], 32: [0.74, 0.5, 1], 64: [1, 0.95, 0.6] };
/* colore dell'ologramma e degli effetti: Attributo per i mostri, verde Magie, rosa Trappole */
export function tintOf(code) {
  const ci = code && M.info(code);
  if (!ci) return [0.6, 0.75, 1];
  const t = ci.data.type;
  if (t & T.SPELL) return [0.3, 1, 0.72];
  if (t & T.TRAP) return [1, 0.42, 0.78];
  return ATTR_TINT[ci.data.attribute] || [0.6, 0.75, 1];
}
/* colore della cornice, come sulle carte vere */
function frameColor(t) {
  if (t & T.TOKEN) return ['#8a8f99', '#5d626b'];
  if (t & T.SPELL) return ['#1f9a84', '#0f5f52'];
  if (t & T.TRAP) return ['#b4407e', '#6e1f4c'];
  if (t & T.LINK) return ['#2c63b0', '#173a6e'];
  if (t & T.XYZ) return ['#2a2a30', '#111116'];
  if (t & T.SYNCHRO) return ['#e9e9ee', '#a8a8b4'];
  if (t & T.FUSION) return ['#8b5cae', '#55336e'];
  if (t & T.RITUAL) return ['#5a7fd0', '#34508c'];
  if (t & T.EFFECT) return ['#c8733a', '#8a4520'];
  return ['#cfa75a', '#8f7033'];
}
const css = c => `rgb(${c.map(v => Math.round(v * 255)).join(',')})`;
function wrap(g, text, x, y, maxW, lh, maxLines) {
  const words = String(text).split(/\s+/);
  let line = '', n = 0;
  for (const w of words) {
    const t = line ? line + ' ' + w : w;
    if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y + n * lh); line = w; if (++n >= maxLines - 1) break; }
    else line = t;
  }
  if (n < maxLines) g.fillText(line, x, y + n * lh);
}

/* faccia disegnata: si usa finché non arriva l'immagine vera, o al suo posto */
function drawFace(code, img) {
  return canvasTex(256, 372, (g, w, h) => paintFace(g, w, h, code, img));
}
function paintFace(g, w, h, code, img) {
  const ci = M.info(code);
  {
    const t = ci ? ci.data.type : 0, [a, b] = frameColor(t), tint = tintOf(code);
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, a); gr.addColorStop(1, b);
    g.fillStyle = '#15120c'; g.fillRect(0, 0, w, h);
    g.fillStyle = gr; rr(g, 6, 6, w - 12, h - 12, 8); g.fill();
    const dark = (t & T.XYZ) && !(t & T.SPELL);
    g.fillStyle = dark ? '#eee' : '#14110b';
    g.font = '700 21px Inter,sans-serif'; g.textBaseline = 'top';
    wrap(g, ci ? ci.name : 'Carta', 16, 14, w - 32, 22, 2);
    // illustrazione: sfumatura del colore dell'Attributo con un cerchio di luce
    const ix = 22, iy = 64, iw = w - 44, ih = 172;
    const ag = g.createRadialGradient(w / 2, iy + ih / 2, 8, w / 2, iy + ih / 2, ih * 0.75);
    ag.addColorStop(0, css(tint.map(v => Math.min(1, v * 1.2)))); ag.addColorStop(0.5, css(tint.map(v => v * 0.45))); ag.addColorStop(1, '#05060c');
    if (img) {
      // illustrazione vera, ritagliata per riempire il riquadro
      const k = Math.max(iw / img.width, ih / img.height), sw = iw / k, sh = ih / k;
      g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, ix, iy, iw, ih);
    } else {
      g.fillStyle = ag; g.fillRect(ix, iy, iw, ih);
      g.strokeStyle = 'rgba(255,255,255,.35)';
      for (const r of [30, 52, 74]) { g.beginPath(); g.arc(w / 2, iy + ih / 2, r, 0, 7); g.stroke(); }
    }
    g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; g.strokeRect(ix, iy, iw, ih);
    if (ci && (t & T.MONSTER)) {
      const lv = ci.data.level, mark = t & T.LINK ? `LINK-${lv}` : t & T.XYZ ? `Rango ${lv}` : '★'.repeat(Math.min(12, lv));
      g.fillStyle = dark ? '#ffd27a' : '#7a1d10'; g.font = '700 17px Inter,sans-serif'; g.textAlign = 'right';
      g.fillText(mark, w - 18, 44); g.textAlign = 'left';
    }
    g.fillStyle = 'rgba(245,238,220,.94)'; g.fillRect(18, 246, w - 36, 108);
    g.fillStyle = '#1b160e'; g.font = '400 12px Inter,sans-serif';
    wrap(g, ci ? ci.desc.replace(/\s+/g, ' ') : '', 24, 252, w - 48, 14, (t & T.MONSTER) ? 5 : 7);
    if (ci && (t & T.MONSTER)) {
      g.font = '700 17px "Chakra Petch",sans-serif'; g.textAlign = 'right';
      g.fillText(t & T.LINK ? `ATK/${ci.data.attack}` : `ATK/${ci.data.attack}  DEF/${ci.data.defense}`, w - 24, 330);
    }
  }
}
/* illustrazione disegnata per l'ologramma, se non c'è quella vera */
function drawArt(code) {
  const ci = M.info(code), tint = tintOf(code);
  return canvasTex(256, 256, (g, S) => {
    const c = S / 2, gr = g.createRadialGradient(c, c, 4, c, c, c);
    gr.addColorStop(0, '#fff'); gr.addColorStop(0.18, css(tint)); gr.addColorStop(0.7, css(tint.map(v => v * 0.25))); gr.addColorStop(1, '#000');
    g.fillStyle = gr; g.fillRect(0, 0, S, S);
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 3;
    for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * 110, c + Math.sin(a) * 110); g.stroke(); }
    g.fillStyle = '#fff'; g.font = '700 26px "Chakra Petch",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.shadowColor = '#000'; g.shadowBlur = 8;
    wrap(g, ci ? ci.name : '', c, S - 52, S - 24, 26, 2);
  });
}

const faces = new Map(), arts = new Map();
const loader = new THREE.TextureLoader();
function withImage(tex, url) {
  // la memoria della texture sulla GPU ha la misura della faccia disegnata: va liberata prima di cambiare immagine
  loader.load(url, t => { tex.dispose(); tex.image = t.image; tex.needsUpdate = true; t.dispose(); }, undefined, () => {});
}
/* texture della faccia della carta (sempre pronta; l'immagine vera la sostituisce appena arriva) */
export function faceTex(code) {
  code = +code;
  if (!code) return null;
  if (faces.has(code)) return faces.get(code);
  const t = drawFace(code), id = realId(code), au = artUrl(id);
  if (avail.has(id)) withImage(t, new URL(`../assets/cards/${id}.jpg`, import.meta.url).href);
  else if (au) {
    // cornice disegnata con l'illustrazione vera: stessa tela, si ridisegna quando l'immagine arriva
    const im = new Image();
    im.onload = () => { const c = t.image; paintFace(c.getContext('2d'), c.width, c.height, code, im); t.needsUpdate = true; };
    im.src = au;
  }
  faces.set(code, t);
  return t;
}
export function artTex(code) {
  code = +code;
  if (arts.has(code)) return arts.get(code);
  const t = drawArt(code), au = artUrl(realId(code));
  if (au) withImage(t, au);
  arts.set(code, t);
  return t;
}
