/* ============================================================
   Duelist Lab 3D · EMOTE DEL DUELLO A DUE
   😜 apre le emote: se ne tocca una e compare grande sullo schermo dell'altro (piccola sul proprio).
   - Viaggia come emote = { n, id } nella parte di stanza di chi la manda (n = ora del server): nessuna regola Firebase in più
   - In qualsiasi momento, dai dadi alla fine del match, e tutti e due insieme: la mia e la sua stanno in due posti diversi
   - Toccandone tante di fila ne parte una ogni ATTESA (l'ultima toccata); chi rientra non rivede quelle vecchie
   - Per aggiungerne una: immagine in assets/emote/, riga in ELENCO, file in SHELL di sw.js
   ============================================================ */
import { play } from './audio.js';

const ELENCO = { risata: 'Risata', indica: 'Ti indico e rido', bambola: 'Disgusto', serio: 'Sguardo serio', gatto: 'Gatto soddisfatto',
  stupito: 'Senza parole', pensa: 'Bella pensata', sforzo: 'Mi trattengo', fissa: 'Ti fisso', endboard: 'Endboard' };
const ATTESA = 1000, DURA = 2600;
const $ = id => document.getElementById(id), file = id => `assets/emote/${id}.webp`;
let E = null;   // { stanza, nome, vista (n dell'ultima ricevuta), mia (quando ho mandato l'ultima), timer }

export function initEmote() {
  const p = $('emo');
  for (const id in ELENCO) {
    const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.dataset.e = id; b.title = i.alt = ELENCO[id]; i.src = file(id); i.draggable = false; i.loading = 'lazy'; b.append(i); p.append(b);
  }
  p.onclick = e => { const b = e.target.closest('[data-e]'); if (b) manda(b.dataset.e); };
  $('emob').onclick = apriEmote;
  addEventListener('pointerdown', e => { if (!p.hidden && !e.target.closest('#emo,#emob,[data-emote]')) p.hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') p.hidden = true; });
}
export const apriEmote = () => { if (E) $('emo').hidden = !$('emo').hidden; };
/* vecchia: l'emote che c'era già nella stanza (rientro) */
export function iniziaEmote(stanza, nome, vecchia) { E = { stanza, nome, vista: vecchia ? vecchia.n : 0, mia: 0, timer: 0 }; }
export function fineEmote() { if (E) clearTimeout(E.timer); E = null; $('emo').hidden = true; $('emvista').replaceChildren(); }

function manda(id) {
  if (!E) return;
  const e = E; $('emo').hidden = true;
  clearTimeout(e.timer);
  e.timer = setTimeout(() => {
    if (E !== e) return;
    e.mia = Date.now(); mostra(id, true);
    e.stanza.scrivi({ emote: { n: Math.round(e.stanza.ora()), id } }).catch(x => console.warn('[emote]', x));
  }, Math.max(0, ATTESA - (Date.now() - e.mia)));
}
/* emote dell'altro: x viene dalla stanza, si accetta solo un nome dell'elenco */
export function emoteArrivata(x) {
  if (!E || !x || !Number.isFinite(x.n) || x.n === E.vista) return;   // diverso, non «più grande»: l'orologio può correggersi all'indietro
  E.vista = x.n;
  if (!Object.hasOwn(ELENCO, x.id)) return;
  mostra(x.id, false); play('ui');
}
function mostra(id, mia) {
  const d = document.createElement('div'), i = new Image(), s = document.createElement('span');
  d.className = mia ? 'mia' : 'sua'; d.dataset.e = id; i.src = file(id); i.alt = ELENCO[id]; s.textContent = mia ? 'Tu' : E.nome || 'Oppo'; d.append(i, s);
  $('emvista').querySelectorAll('.' + d.className).forEach(x => x.remove()); $('emvista').append(d);
  setTimeout(() => d.remove(), DURA);
}
