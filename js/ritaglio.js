/* ============================================================
   Duelist Lab 3D · ILLUSTRAZIONE RITAGLIATA DALLA CARTA INTERA
   Le illustrazioni non sono più file a parte (occupavano 350 MB del sito): si prendono dalla carta intera.
   L'indirizzo dice come tagliare: …/img/card/123.webp#art (carta normale) o #pend (Pendulum, riquadro più largo e basso).
   ============================================================ */
const RIQUADRI = { art: [0.124, 0.19, 0.766, 0.516], pend: [0.07, 0.185, 0.86, 0.43] };
/* parte dell'immagine da usare, in pixel: [x, y, larghezza, altezza]; senza #art o #pend è l'immagine intera */
export function riquadro(url, w, h) {
  const r = RIQUADRI[String(url || '').split('#')[1]] || [0, 0, 1, 1];
  return [r[0] * w, r[1] * h, r[2] * w, r[3] * h];
}
/* immagine già caricata → tela con la sola illustrazione */
export function ritaglia(img, url) {
  const [x, y, w, h] = riquadro(url, img.width, img.height), c = document.createElement('canvas');
  c.width = Math.round(w); c.height = Math.round(h);
  c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
  return c;
}
