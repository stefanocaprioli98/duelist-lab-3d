/* ============================================================
   Duelist Lab 3D · CHAT DEL DUELLO A DUE
   Messaggi liberi e frasi pronte, durante il duello, nel Side e a fine partita. Il pannello lo apre 💬.
   - Ognuno scrive i suoi nella sua parte della stanza: chat = [{ n, t }] (n = ora del server, t = testo), gli ultimi TIENI.
     Per questo non servono regole Firebase in più, e chi rientra ritrova i messaggi. Spariscono con la stanza
   - Spunte: ✓ inviato, ✓✓ letto. Chi apre la chat scrive nella sua parte letti = n dell'ultimo messaggio visto
   - Una scrittura al secondo al massimo: i messaggi scritti di fila partono insieme
   - Il testo dell'altro si mostra sempre come testo semplice (textContent), mai come HTML
   ============================================================ */
import { PREFIX } from '../config.js';
import { toast } from './scelte.js';
import { play } from './audio.js';

const FRASI = ['Buona fortuna! 🍀', 'Bella mossa! 👏', 'Un attimo, ci penso 🤔', 'Arrivo subito 🙏', 'Ci sei? 👀', 'Che sfortuna 😅', 'Ahah 😂', 'Bella partita! 🤝'];
const LUNGO = 200, TIENI = 40, PAUSA = 1000, LETTI = PREFIX + 'chat-letti';
const $ = id => document.getElementById(id);
let C = null;   // chat aperta: { stanza, nome, miei: [{n,t}], suoi: Map n → testo, visto, letti (dei miei, fin dove ha letto l'altro), spediti, ultima, timer }

const memoria = () => C.stanza.online ? localStorage : sessionStorage;   // in locale le due finestre hanno lo stesso localStorage
const pulito = t => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, LUNGO);
const valida = l => (Array.isArray(l) ? l : []).filter(m => m && Number.isFinite(m.n) && typeof m.t === 'string' && pulito(m.t)).slice(-TIENI);
const aperto = () => !$('chat').hidden;

export function initChat() {
  const p = $('chat'), f = p.querySelector('form'), i = f.querySelector('input'), rapide = p.querySelector('.ch-rapide');
  i.maxLength = LUNGO;
  FRASI.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.textContent = t; rapide.append(b); });
  rapide.onclick = e => { const b = e.target.closest('button'); if (b) manda(b.textContent); };
  f.onsubmit = e => { e.preventDefault(); if (manda(i.value)) i.value = ''; };
  p.querySelector('[data-x]').onclick = chiudiChat;
  document.addEventListener('visibilitychange', () => { if (!document.hidden) disegna(); });   // chat rimasta aperta: si legge quando si torna
  $('msgb').onclick = () => aperto() ? chiudiChat() : apriChat();
  p.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') chiudiChat(); });
  addEventListener('pointerdown', e => { if (aperto() && !e.target.closest('#chat,#msgb,[data-chat]')) chiudiChat(); });
  // la tastiera del telefono copre il fondo della pagina: il pannello le sta sopra
  const vv = window.visualViewport;
  if (vv) {
    const m = () => { p.style.setProperty('--tast', Math.max(0, Math.round(innerHeight - vv.height - vv.offsetTop)) + 'px'); p.style.setProperty('--alto', Math.round(vv.height) + 'px'); if (aperto()) inFondo(); };
    vv.addEventListener('resize', m); vv.addEventListener('scroll', m); m();
  }
}

/* il match comincia, o si rientra: si riprendono i messaggi già nella stanza */
export function iniziaChat(stanza, lato, nome) {
  const c = C = { stanza, nome, miei: [], suoi: new Map(), visto: 0, letti: 0, detto: 0, spediti: 0, ultima: 0, timer: 0 };
  c.visto = +memoria().getItem(LETTI) || 0;
  $('chat').querySelector('b').textContent = nome || 'Chat'; $('chat').querySelector('input').value = '';
  c.pronta = stanza.leggi().then(t => {
    if (C !== c) return;
    const l = valida((t[lato] || {}).chat);
    const scritti = c.miei, base = Math.max(0, ...[...l, ...valida((t[lato === 'h' ? 'g' : 'h'] || {}).chat)].map(m => m.n));   // scritti prima di ritrovare gli altri: vanno in fondo
    scritti.forEach((s, i) => { s.n = Math.max(s.n, base + 1 + i, i ? scritti[i - 1].n + 1 : 0); }); c.miei = [...l, ...scritti]; c.spediti = Math.max(c.spediti, l.length ? l[l.length - 1].n : 0);
    c.detto = +(t[lato] || {}).letti || 0;
    const suo = t[lato === 'h' ? 'g' : 'h'] || {}; arrivati(suo.chat, suo.letti); disegna();
  }).catch(e => console.warn('[chat]', e));
  disegna();
}
export function fineChat() { if (C) clearTimeout(C.timer); C = null; $('chat').hidden = true; }

/* messaggi dell'altro, e fin dove ha letto i miei */
export function arrivati(lista, letti) {
  if (!C) return;
  if (Number.isFinite(letti) && letti > C.letti) { C.letti = letti; disegna(); }
  const nuovi = valida(lista).filter(m => !C.suoi.has(m.n));
  if (!nuovi.length) return;
  nuovi.forEach(m => C.suoi.set(m.n, pulito(m.t)));
  const daDire = nuovi.filter(m => m.n > C.visto);
  if (daDire.length) {
    play('ui');
    if (!aperto()) { const t = pulito(daDire[daDire.length - 1].t); toast(`💬 ${C.nome || 'Oppo'}: ${t.length > 90 ? t.slice(0, 90) + '…' : t}`); }
  }
  disegna();
}

/* un messaggio nuovo va sempre dopo quelli già visti: appena rientrati l'ora della stanza può essere ancora sbagliata */
const dopoTutti = () => Math.max(0, ...C.suoi.keys(), ...C.miei.map(m => m.n)) + 1;
function manda(testo) {
  const t = pulito(testo); if (!t || !C) return false;
  C.miei.push({ n: Math.max(Math.round(C.stanza.ora()), dopoTutti()), t });
  disegna(); spedisci(); return true;
}
function spedisci() {
  const c = C; if (c.timer) return;
  c.timer = setTimeout(async () => {
    await c.pronta;   // prima si ritrovano i messaggi già scritti, altrimenti si perderebbero
    c.timer = 0; c.ultima = Date.now();
    if (C !== c) return;
    const l = c.miei.slice(-TIENI), n = l.length ? l[l.length - 1].n : 0, letti = c.visto;
    c.detto = letti;
    c.stanza.scrivi({ ...(n > c.spediti && { chat: l }), letti }).then(() => { c.spediti = Math.max(c.spediti, n); }, e => { console.warn('[chat]', e); c.errore = n; setTimeout(() => { if (C === c) { c.detto = 0; disegna(); } }, 5000); }).then(() => { if (C === c) disegna(); });
  }, Math.max(0, PAUSA - (Date.now() - c.ultima)));
}

export function apriChat() {
  if (!C) return;
  $('chat').hidden = false; disegna(); inFondo();
  if (matchMedia('(hover:hover) and (pointer:fine)').matches) $('chat').querySelector('input').focus();   // sul telefono la tastiera coprirebbe subito il campo
}
export function chiudiChat() { const p = $('chat'); if (p.contains(document.activeElement)) document.activeElement.blur(); p.hidden = true; }
const inFondo = () => { const l = $('chat').querySelector('.ch-lista'); l.scrollTop = l.scrollHeight; };

function disegna() {
  if (!C) return;
  const suoi = [...C.suoi].map(([n, t]) => ({ n, t })), ultimo = suoi.reduce((m, x) => Math.max(m, x.n), 0);
  if (aperto() && !document.hidden && ultimo > C.visto) { C.visto = ultimo; try { memoria().setItem(LETTI, ultimo); } catch { /* memoria piena */ } }
  if (C.visto > C.detto) spedisci();   // l'altro vede ✓✓
  const daLeggere = suoi.filter(x => x.n > C.visto).length;
  document.querySelectorAll('#msgb,[data-chat]').forEach(b => { b.dataset.nuovi = daLeggere || ''; b.setAttribute('aria-label', daLeggere ? `Chat, ${daLeggere} da leggere` : 'Chat'); });
  if (!aperto()) return;
  const l = $('chat').querySelector('.ch-lista'), giu = l.scrollHeight - l.scrollTop - l.clientHeight < 40;
  const tutti = [...suoi, ...C.miei.map(m => ({ ...m, mio: true }))].sort((a, b) => a.n - b.n);
  l.replaceChildren(...tutti.map(m => {
    const d = document.createElement('p'); d.className = m.mio ? 'mio' : 'suo'; d.textContent = m.t;
    if (m.mio) {
      const s = document.createElement('small'), letto = m.n <= C.letti, ok = letto || m.n <= C.spediti;
      s.textContent = letto ? '✓✓' : ok ? '✓' : C.errore >= m.n ? 'non inviato' : 'invio…'; if (ok) s.setAttribute('aria-label', letto ? 'letto' : 'inviato'); if (letto) s.className = 'letto';
      d.append(s);
    }
    return d;
  }));
  if (!tutti.length) { const d = document.createElement('p'); d.className = 'vuota'; d.textContent = 'Ancora nessun messaggio.'; l.append(d); }
  if (giu || (tutti.length && tutti[tutti.length - 1].mio)) inFondo();
}
