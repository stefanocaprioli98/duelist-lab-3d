/* ============================================================
   Duelist Lab 3D · IMMAGINI AL SECONDO (FPS)
   - setLimite('auto' | '30' | '60' | '120' | 'max'): quante immagini al secondo disegnare, in duello, nel menu e nei colpi finali.
     Auto = come sempre (risparmia batteria quando non succede niente). MAX = tutte quelle che lo schermo e il browser permettono:
     una pagina web non può superare la frequenza dello schermo
   - tocca(t, chi): da chiamare a ogni giro di requestAnimationFrame; false = questa immagine si salta
   - soglia(n): sotto quanti fps la grafica automatica si alleggerisce, tenendo conto del limite scelto (a 30 fps voluti, 30 va bene)
   - contatore: mostra(on) accende il numero in alto a destra; conta() segna un'immagine 3D disegnata davvero.
     Se nessuna scena 3D sta disegnando (temi statici) si contano quelle della pagina
   ============================================================ */
let scelta = 'auto', limite = 0;
export function setLimite(v) { scelta = ['30', '60', '120', 'max'].includes(String(v)) ? String(v) : 'auto'; limite = +scelta || 0; }
export const auto = () => scelta === 'auto';
export const soglia = n => limite ? Math.min(n, limite * 0.7) : n;

const prossima = {};
export function tocca(t, chi) {
  if (!limite) return true;
  const passo = 1000 / limite, p = prossima[chi] || 0;
  if (t < p - 2 && p - t < 1000) return false;           // 2 ms di tolleranza: gli schermi non sono precisi al millesimo
  prossima[chi] = p + passo > t ? p + passo : t + passo;   // si recupera il ritardo piccolo, non quello grande
  if (prossima[chi] - t > passo * 1.5) prossima[chi] = t + passo;
  return true;
}

let el = null, acceso = false, giro = 0, disegnate = 0, pagina = 0, da = 0;
export const conta = () => { if (acceso) disegnate++; };
const zero = t => { da = t; disegnate = pagina = 0; };
function passo(t) {
  if (!acceso) return;
  giro = requestAnimationFrame(passo);
  if (!da || t - da > 2000) { zero(t); return; }           // app tornata in primo piano: si riparte
  pagina++;
  if (t - da < 500) return;
  el.textContent = Math.round((disegnate || pagina) * 1000 / (t - da)) + ' FPS';
  zero(t);
}
export function mostra(on) {
  if (!!on === acceso) return;
  acceso = !!on;
  if (!el) { el = document.createElement('div'); el.id = 'fps'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); }
  el.hidden = !acceso; el.textContent = '… FPS'; da = 0;
  cancelAnimationFrame(giro);
  if (acceso) giro = requestAnimationFrame(passo);
}
