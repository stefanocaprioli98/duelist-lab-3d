/* ============================================================
   Duelist Lab 3D · SLEEVE
   Il retro delle carte, scelto deck per deck, con l'effetto holo (riflesso arcobaleno) a parte.
   La scelta sta nelle impostazioni (settings.sleeve[deck] = { s: id, h: true }), quindi segue l'account e vale anche
   per il deck di prova e per quelli di Duelist Lab, senza doverli modificare. Il disegno sulle carte 3D è in scena.js.
   Per aggiungerne una: immagine 512x768 in assets/sleeve/<id>.webp e una riga qui
   (il service worker tiene le immagini per sempre: se ne cambi una, usa un id nuovo).
   ============================================================ */
import * as M from '../core/motore.js';

export const SLEEVE = {
  'dark-magician': 'Mago Nero',
  'kuriboh-mago': 'Kuriboh Mago Nero',
  'blue-eyes-ultimate': 'Drago Finale Occhi Blu',
  'toon-ultimate': 'Drago Finale Occhi Blu Toon',
  'red-eyes-metal': 'Drago Nero di Metallo Occhi Rossi',
  slifer: 'Slifer il Drago del Cielo',
  ra: 'Il Drago Alato di Ra',
  'summoned-skull': 'Teschio Evocato',
  'summoned-skull-fulmini': 'Teschio Evocato (fulmini)',
  jinzo: 'Jinzo',
  'cyber-twin': 'Cyber Drago Gemello',
  'ancient-gear': 'Drago Ingranaggio Antico',
  dreadmaster: 'Dreadmaster',
  harpie: 'Arpia',
  'solemn-judgment': 'Giudizio Solenne',
  metamorphosis: 'Metamorfosi'
};
const valida = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SLEEVE, id);
/* indirizzo completo: serve anche dentro le variabili CSS, che altrimenti lo cercherebbero nella cartella css/ */
export const sleeveUrl = id => valida(id) ? new URL(`assets/sleeve/${id}.webp`, document.baseURI).href : '';
/* lo stesso deck di Duelist Lab può arrivare dal dispositivo, dall'account o essere una versione modificata qui: una scelta sola */
const chiave = d => String(d.of || d.id).replace(/^(device|account):/, '');
/* sleeve di un deck, nella forma che passa al duello e ai replay: { sleeve, holo } */
export function sleeveDi(d) {
  const v = (M.getSettings().sleeve || {})[chiave(d)] || {};
  return { sleeve: valida(v.s) ? v.s : '', holo: !!v.h };
}
export function salvaSleeve(d, { sleeve, holo }) {
  const t = Object.assign({}, M.getSettings().sleeve), k = chiave(d);
  if (sleeve || holo) t[k] = Object.assign({}, sleeve && { s: sleeve }, holo && { h: true }); else delete t[k];
  M.setSettings({ sleeve: t });
}
export const nomeSleeve = d => { const v = sleeveDi(d); return v.sleeve ? SLEEVE[v.sleeve] + (v.holo ? ' ✨' : '') : 'Classica'; };

/* finestra di scelta: ogni tocco si salva e la finestra resta aperta, così si provano */
export function scegliSleeve(d, { apri, chiudi, esc, fatto }) {
  const s = apri(`<h2 class="q">Sleeve di «${esc(d.name)}»</h2>
    <div class="sl-bar"><button class="btn" data-holo></button><button class="btn primary" data-ok>Fatto</button></div>
    <div class="sl-grid">${[['', 'Classica'], ...Object.entries(SLEEVE)].map(([id, n]) =>
      `<button class="sl" data-s="${id}"><span class="sl-c"${id ? ` style="--sl:url('${sleeveUrl(id)}')"` : ''}></span><small>${esc(n)}</small></button>`).join('')}</div>`, { tall: true });
  const hb = s.querySelector('[data-holo]');
  const disegna = () => {
    const v = sleeveDi(d);
    s.querySelectorAll('.sl').forEach(b => {
      const on = b.dataset.s === v.sleeve;
      b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
      b.firstElementChild.classList.toggle('holo', v.holo && !!b.dataset.s);
    });
    hb.textContent = `✨ Holo: ${v.holo ? 'sì' : 'no'}`;
    hb.classList.toggle('sl-holo', v.holo); hb.setAttribute('aria-pressed', v.holo);
  };
  s.querySelector('.sl-grid').onclick = e => { const b = e.target.closest('.sl'); if (b) { salvaSleeve(d, { sleeve: b.dataset.s, holo: sleeveDi(d).holo }); disegna(); fatto(); } };
  hb.onclick = () => { const v = sleeveDi(d); salvaSleeve(d, { sleeve: v.sleeve, holo: !v.holo }); disegna(); fatto(); };
  s.querySelector('[data-ok]').onclick = chiudi;
  disegna();
}
