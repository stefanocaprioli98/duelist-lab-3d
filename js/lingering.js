/* ============================================================
   Duelist Lab 3D · EFFETTI ANCORA ATTIVI (tasto ⏳ nel duello)
   elenco degli effetti che continuano dopo essersi risolti (es. Fuwalos, Maxx "C", Phara) e fino a quale turno durano.
   I dati li dà M.lingering() (core/motore.js), che li chiede al motore: se un effetto è finito, sparisce da qui.
   ============================================================ */
import * as M from '../core/motore.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const carta = (code, mine) => (code ? `<b class="c ${mine ? 'mine' : 'opp'}" data-code="${code}">${esc(M.nameOf(code))}</b>` : 'una carta coperta');

function voce(x) {
  const righe = [`<p class="${x.mine ? 'mine' : 'opp'}"><span class="cat">${x.mine ? 'Tu' : 'Avversario'} · usato al turno ${x.turn}</span>${carta(x.code, x.mine)}`,
    `<span class="fino">⏳ ${esc(x.fine.testo)}</span>`];
  if (x.bersagli.length) righe.push(`<span class="tg">Su: ${x.bersagli.map(b => carta(b.code, b.mine)).join(', ')}</span>`);
  if (x.riguarda) righe.push(`<span class="tg">Riguarda: ${carta(x.riguarda, x.mine)}</span>`);
  if (x.note.length) righe.push(`<span class="tg">${x.note.map(esc).join(' · ')}</span>`);
  if (x.testo) righe.push(`<span class="eff">${esc(x.testo)}</span>`);
  return righe.join('') + '</p>';
}
export function lingeringHTML(l, D) {
  const testa = `<p class="dim">Adesso: turno ${D.turn} (${D.tp === D.me ? 'tuo' : 'avversario'})</p>`;
  if (!l.length) return testa + '<p class="tutti">Nessun effetto ancora attivo.</p>';
  const gen = l.filter(x => !x.bersagli.length), carte = l.filter(x => x.bersagli.length);
  return testa + (gen.length ? '<h5>Su tutto il duello</h5>' + gen.map(voce).join('') : '') + (carte.length ? '<h5>Su singole carte</h5>' + carte.map(voce).join('') : '');
}

let timer = 0, last = '';
const chiudi = () => { $('lngp').hidden = true; };
/* aggiorna il numerino sul tasto e, se è aperta, la finestra */
function aggiorna() {
  const D = M.getDuel();
  if (!D || $('game').hidden) { chiudi(); return; }
  const l = M.lingering(), b = $('lng');
  if (b.dataset.n !== String(l.length || '')) b.dataset.n = l.length || '';
  if ($('lngp').hidden) return;
  const html = lingeringHTML(l, D);
  if (html !== last) { last = html; $('lngl').innerHTML = html; }
}
export function initLingering({ showCode }) {
  $('lng').addEventListener('click', () => { last = ''; $('lngp').hidden = false; aggiorna(); });
  $('lngx').addEventListener('click', chiudi);
  $('lngp').addEventListener('click', e => { if (e.target.id === 'lngp') chiudi(); });
  $('lngl').addEventListener('click', e => { const b = e.target.closest('[data-code]'); if (b) showCode(+b.dataset.code); });
  clearInterval(timer); timer = setInterval(aggiorna, 700);
}
