/* ============================================================
   Duelist Lab 3D · EMOTE DEL DUELLO A DUE
   😜 apre le emote: se ne tocca una e compare grande sullo schermo dell'altro (piccola sul proprio).
   - Viaggia come emote = { n, id } nella parte di stanza di chi la manda (n = ora del server): nessuna regola Firebase in più
   - Una ogni ATTESA; chi rientra non rivede quelle vecchie
   - Per aggiungerne una: immagine in assets/emote/, riga in ELENCO, file in SHELL di sw.js
   ============================================================ */
import { toast } from './scelte.js';
import { play } from './audio.js';

const ELENCO = { risata: 'Risata', indica: 'Ti indico e rido', bambola: 'Disgusto', serio: 'Sguardo serio', gatto: 'Gatto soddisfatto',
  stupito: 'Senza parole', pensa: 'Bella pensata', sforzo: 'Mi trattengo', fissa: 'Ti fisso', endboard: 'Endboard' };
const ATTESA = 3000, VALE = 20e3, DURA = 2600;
const $ = id => document.getElementById(id), file = id => `assets/emote/${id}.webp`;
let E = null, tVia = 0;   // E: { stanza, nome, vista (n dell'ultima ricevuta), mia (quando ho mandato l'ultima) }

export function initEmote() {
  const p = $('emo');
  for (const id in ELENCO) {
    const b = document.createElement('button'), i = new Image(); b.type = 'button'; b.dataset.e = id; b.title = i.alt = ELENCO[id]; i.src = file(id); i.draggable = false; i.loading = 'lazy'; b.append(i); p.append(b);
  }
  p.onclick = e => { const b = e.target.closest('[data-e]'); if (b) manda(b.dataset.e); };
  $('emob').onclick = () => { if (E) p.hidden = !p.hidden; };
  addEventListener('pointerdown', e => { if (!p.hidden && !e.target.closest('#emo,#emob')) p.hidden = true; });
  addEventListener('keydown', e => { if (e.key === 'Escape') p.hidden = true; });
}
export function iniziaEmote(stanza, nome) { E = { stanza, nome, vista: 0, mia: 0 }; }
export function fineEmote() { E = null; $('emo').hidden = true; clearTimeout(tVia); $('emvista').replaceChildren(); }

function manda(id) {
  if (!E) return;
  if (Date.now() - E.mia < ATTESA) return toast('Un\'emote alla volta');
  E.mia = Date.now(); $('emo').hidden = true;
  E.stanza.scrivi({ emote: { n: Math.round(E.stanza.ora()), id } }).catch(e => console.warn('[emote]', e));
  mostra(id, true);
}
/* emote dell'altro: x viene dalla stanza, si accetta solo un nome dell'elenco */
export function emoteArrivata(x) {
  if (!E || !x || !Number.isFinite(x.n) || x.n <= E.vista) return;
  E.vista = x.n;
  if (!Object.hasOwn(ELENCO, x.id) || E.stanza.ora() - x.n > VALE) return;
  mostra(x.id, false); play('ui');
}
function mostra(id, mia) {
  const d = document.createElement('div'), i = new Image(), s = document.createElement('span');
  d.className = mia ? 'mia' : 'sua'; d.dataset.e = id; i.src = file(id); i.alt = ELENCO[id]; s.textContent = mia ? 'Tu' : E.nome || 'Oppo'; d.append(i, s);
  $('emvista').replaceChildren(d);
  clearTimeout(tVia); tVia = setTimeout(() => d.remove(), DURA);
}
