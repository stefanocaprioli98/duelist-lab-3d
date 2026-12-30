/* ============================================================
   Duelist Lab 3D · JUKEBOX: sceglie la musica del menu (nei duelli resta il lettore del tasto 🔊)
   - si apre toccando il jukebox nella stanza delle Impostazioni (tema Tempio, tempio-jukebox.js) o da Impostazioni → Audio
   - i brani sono i file music/menu… del sito più quelli aggiunti da chi gioca. Il brano scelto sta nelle impostazioni (menuBrano, anche nell'account)
   - «Aggiungi una musica»: il file resta SOLO su questo dispositivo (IndexedDB dl3d-musica), non viene caricato da nessuna parte
   ============================================================ */
import * as A from './audio.js';
import { PREFIX } from '../config.js';
import { home3dJuke, home3dTempio } from './home3d.js';
import { gestoIndietro } from './indietro.js';

const $ = id => document.getElementById(id), MAX_MB = 30, MAX_BRANI = 20;
let aperto = false, avviso = () => {}, cambiata = () => {}, daDove = null;

/* ---------- musiche di chi gioca (IndexedDB) ---------- */
let base = null;
const db = () => base || (base = new Promise((si, no) => {
  const r = indexedDB.open(PREFIX + 'musica', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('brani', { keyPath: 'id', autoIncrement: true });
  r.onsuccess = () => si(r.result); r.onerror = () => no(r.error);
}).catch(e => { base = null; throw e; }));
const fai = async (modo, f) => { const d = await db(); return new Promise((si, no) => { const t = d.transaction('brani', modo), q = f(t.objectStore('brani')); t.oncomplete = () => si(q.result); t.onerror = t.onabort = () => no(t.error); }); };
async function carica() { try { A.menuMiei((await fai('readonly', s => s.getAll())).map(b => ({ file: 'mio:' + b.id, title: b.nome, blob: b.blob, durata: b.durata, mio: b.id }))); } catch { A.menuMiei([]); } }
/* il telefono sa suonarla? Risponde con la durata in secondi */
const prova = blob => new Promise((si, no) => {
  const u = URL.createObjectURL(blob), a = new Audio(), fine = f => { clearTimeout(t); a.removeAttribute('src'); URL.revokeObjectURL(u); f(); }, t = setTimeout(() => fine(no), 10000);
  a.preload = 'metadata'; a.onloadedmetadata = () => { const d = a.duration; fine(() => si(isFinite(d) ? d : 0)); }; a.onerror = () => fine(no); a.src = u;
});
async function aggiungi(file) {
  if (file.size > MAX_MB * 1048576) return avviso(`File troppo grande: al massimo ${MAX_MB} MB`);
  if ((await A.menuBrani()).filter(b => b.mio).length >= MAX_BRANI) return avviso(`Puoi aggiungere al massimo ${MAX_BRANI} musiche`);
  let durata; try { durata = await prova(file); } catch { return avviso('Questo file non si riesce a suonare'); }
  try {
    const nome = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_\s]+/g, ' ').trim().slice(0, 80) || 'La mia musica';
    // si salva una copia dei dati: su iPhone il riferimento al file scelto può scadere
    const blob = new Blob([await file.arrayBuffer()], { type: file.type }), id = await fai('readwrite', s => s.add({ nome, durata, blob }));
    await carica(); A.menuScegli('mio:' + id);
  } catch { avviso('Non c’è spazio per salvare la musica su questo dispositivo'); }
}
async function togli(b) {
  if (!confirm(`Togliere «${b.titolo}» dal jukebox?`)) return;
  try { await fai('readwrite', s => s.delete(b.mio)); } catch { return avviso('Non sono riuscito a toglierla'); }
  await carica();
}

/* ---------- pannello ---------- */
const min = s => s ? `${Math.floor(s / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}` : '';
async function disegna() {
  const s = A.menuStato(); home3dJuke(aperto, s.suona, A.menuBassi);
  if (!aperto) return;
  const L = await A.menuBrani(), ora = L.find(b => b.id === s.id), box = $('jukelista'), fuoco = document.activeElement && box.contains(document.activeElement) ? document.activeElement.dataset.id : null;
  $('juketit').textContent = ora ? ora.titolo : L.length ? '…' : 'Nessuna musica';
  $('jukesta').textContent = !s.accesa ? 'In pausa' : s.casuale ? 'In ascolto · casuale' : 'In ascolto';
  $('jukepausa').textContent = s.accesa ? '❚❚' : '▶'; $('jukepausa').setAttribute('aria-label', s.accesa ? 'Pausa' : 'Riproduci');
  for (const id of ['jukeprima', 'jukedopo']) $(id).disabled = L.length < 2;
  const riga = (id, icona, testo, lato, on) => { const r = document.createElement('div'), b = document.createElement('button'); r.className = 'jk-r' + (on ? ' on' : ''); b.type = 'button'; b.dataset.id = id; b.setAttribute('aria-pressed', String(on)); b.append(Object.assign(document.createElement('i'), { textContent: icona }), Object.assign(document.createElement('span'), { textContent: testo }), Object.assign(document.createElement('small'), { textContent: lato })); r.append(b); return r; };
  box.replaceChildren(riga('', '🎲', 'Casuale', '', s.casuale), ...L.map(b => {
    const r = riga(b.id, b.id === s.id ? '♪' : '○', b.titolo, min(b.durata), !s.casuale && b.id === s.scelto);
    if (b.mio) { const x = document.createElement('button'); x.type = 'button'; x.className = 'ico'; x.textContent = '🗑'; x.setAttribute('aria-label', `Togli ${b.titolo}`); x.onclick = () => togli(b); r.append(x); }
    return r;
  }));
  if (fuoco !== null) { const b = [...box.querySelectorAll('[data-id]')].find(b => b.dataset.id === fuoco); if (b) b.focus({ preventScroll: true }); }
}
export const jukeboxAperto = () => aperto;
export function apriJukebox() {
  if (aperto) return;
  aperto = true; daDove = document.activeElement; $('juke').hidden = false; $('menu').classList.add('juke-su'); cambiata(true); disegna(); $('jukex').focus({ preventScroll: true });
}
export function chiudiJukebox() {
  if (!aperto) return;
  const p = $('juke'); aperto = false; p.hidden = true; p.style.transform = p.style.transition = ''; $('menu').classList.remove('juke-su'); cambiata(false); disegna();
  if (daDove && daDove.isConnected && daDove !== document.body) daDove.focus({ preventScroll: true });
}
/* toast(testo) = avviso a schermo · cambia(aperto) = il pannello si è aperto o chiuso */
export function initJukebox({ toast, cambia }) {
  avviso = toast; cambiata = cambia || cambiata;
  const p = $('juke');
  $('jukex').onclick = chiudiJukebox; $('jukeapri').onclick = apriJukebox;
  $('jukepausa').onclick = A.menuPausa; $('jukeprima').onclick = () => A.menuSalta(-1); $('jukedopo').onclick = () => A.menuSalta(1);
  $('jukelista').addEventListener('click', e => { const b = e.target.closest('[data-id]'); if (b) A.menuScegli(b.dataset.id); });
  $('jukefile').addEventListener('change', async e => { const f = e.target.files[0]; e.target.value = ''; if (f) await aggiungi(f); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && aperto) { e.stopPropagation(); chiudiJukebox(); } }, true);
  // tocco fuori: si chiude (nel Tempio il tocco sulla stanza passa da app.js)
  document.addEventListener('pointerdown', e => { if (aperto && !home3dTempio() && !e.target.closest('#juke, #toasts, .tabbar')) { e.preventDefault(); chiudiJukebox(); } }, true);
  gestoIndietro($('menu'), { attivo: () => aperto, inizia() { p.style.transition = 'none'; }, segui(dx) { p.style.transform = `translateX(${dx}px)`; }, annulla() { p.style.transition = 'transform .25s ease-out'; p.style.transform = ''; }, torna: chiudiJukebox });
  A.onMenu(disegna); carica().then(disegna);
}
