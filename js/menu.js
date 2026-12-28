/* ============================================================
   Duelist Lab 3D · SCHERMATA INIZIALE: scelta dei deck
   Due riquadri (il tuo deck e quello della CPU): toccandoli si apre l'elenco dei deck
   divisi per provenienza, con l'accesso all'account di Duelist Lab e l'import dei file .ydk.
   ============================================================ */
import * as K from './mazzi.js';
import * as M from '../core/motore.js';
import * as C from './cloud.js';
import { ready as imagesReady, artUrlOf, eaCover } from './carte.js';
import { home3dDecks } from './home3d.js';
import { openSheet, closeSheet, toast, LOADING } from './scelte.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const art = code => code ? eaCover(code) || M.imgArt(code) : '';   // con l'artwork scelto dal giocatore, extended art compresa
const artImg = (code, o = '') => `<img${eaCover(code) ? ' class="ea"' : ''} src="${art(code)}" alt=""${o} onerror="this.remove()">`;
const RULES_IT = { edison: 'Edison', modern: 'Modern' };

let pick = { mine: K.SAMPLE, opp: K.SAMPLE };
let onRules = () => {};
export function picked() { return pick; }
/* dalla sezione Deck: «Gioca con questo deck» */
export function setPick(side, d) { pick[side] = d; save(); draw(); if (side === 'mine') onRules(d.rules); }

/* rules(regole) viene chiamato quando cambia il tuo deck: le regole seguono il formato del deck */
export function initDecks(rulesCb) {
  onRules = rulesCb;
  const last = K.lastPick();
  pick.mine = K.findDeck(last.mine) || K.fallbackDeck();
  pick.opp = K.findDeck(last.opp) || pick.mine;
  draw();
  accBtn();
  $('accbtn').addEventListener('click', accountPanel);
  spinBoxes($('decks'));
  $('decks').addEventListener('click', e => {
    const b = e.target.closest('[data-side]');
    if (b) chooser(b.dataset.side);
    if (e.target.closest('#swap')) swapAnim(() => { pick = { mine: pick.opp, opp: pick.mine }; save(); draw(); onRules(pick.mine.rules); });
  });
}
/* porta-deck 3D della scheda Gioca: trascinando col dito (o col mouse) la scatola gira (fino a ±70° di lato, ±25° in su e in giù);
   lasciando torna piano al suo posto. Se il dito si è mosso, il tocco non apre l'elenco dei deck */
function spinBoxes(box) {
  let d = null, moved = false;
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('.dk3 .dk-box'); if (!b) return;
    const bx = b.querySelector('.bx'), mine = !!b.closest('.dk.mine');
    d = { bx, x: e.clientX, y: e.clientY, ry: mine ? 24 : -24, id: e.pointerId }; moved = false;
    bx.style.transition = 'none';
    try { b.setPointerCapture(e.pointerId); } catch {}
  });
  box.addEventListener('pointermove', e => {
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (Math.abs(dx) + Math.abs(dy) > 6) moved = true;
    const ry = Math.max(-70, Math.min(70, d.ry + dx * 0.6)), rx = Math.max(-25, Math.min(25, 8 - dy * 0.35));
    d.bx.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  });
  const end = () => {
    if (!d) return;
    const bx = d.bx; d = null;
    bx.style.transition = 'transform .7s cubic-bezier(.2,1.4,.4,1)';   // torna al suo posto con un piccolo rimbalzo
    bx.style.transform = '';
  };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('click', e => { if (moved && e.target.closest('.dk3')) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
}
/* ⇄ scambio dei deck con una piccola animazione: i due deck si incrociano ad arco (uno passa sopra, l'altro sotto)
   e il tasto fa mezzo giro. Si usano le proprietà translate/scale/rotate, così non si tocca il "transform" dell'effetto 3D */
function swapAnim(swap) {
  const box = $('decks'), at = sel => box.querySelector(sel)?.getBoundingClientRect();
  const was = { mine: at('.dk.mine'), opp: at('.dk.opp') };
  swap();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !was.mine || !was.opp || !Element.prototype.animate) return;
  const fly = (el, from, up) => {
    // (su PC la home è ingrandita con zoom: gli spostamenti misurati sullo schermo si riportano alla misura della pagina)
    const r = el.getBoundingClientRect(), z = el.offsetWidth ? r.width / el.offsetWidth : 1, dx = (from.left - r.left) / z, dy = (from.top - r.top) / z, lift = up ? -34 : 34;
    el.animate([
      { translate: `${dx}px ${dy}px`, scale: '1', zIndex: up ? 3 : 1 },
      { translate: `${dx / 2}px ${dy / 2 + lift}px`, scale: up ? '1.08' : '.9', zIndex: up ? 3 : 1, offset: .5 },
      { translate: '0 0', scale: '1', zIndex: up ? 3 : 1 }
    ], { duration: 520, easing: 'cubic-bezier(.45,.05,.25,1)' });
  };
  fly(box.querySelector('.dk.mine'), was.opp, true);    // il deck che diventa tuo arriva da destra, passando sopra
  fly(box.querySelector('.dk.opp'), was.mine, false);   // l'altro va a destra, passando sotto
  box.querySelector('#swap')?.animate([{ rotate: '0deg', scale: '1' }, { rotate: '90deg', scale: '1.25', offset: .5 }, { rotate: '180deg', scale: '1' }], { duration: 520, easing: 'ease-in-out' });
}
function save() { K.savePick({ mine: pick.mine.id, opp: pick.opp.id }); }
/* deck scelti arrivati dall'account (un altro dispositivo): si rileggono e si ridisegnano */
export function reloadPicks() {
  const last = K.lastPick();
  pick.mine = K.findDeck(last.mine) || K.fallbackDeck();
  pick.opp = K.findDeck(last.opp) || pick.mine;
  draw(); accBtn();
}

function tile(side) {
  const d = pick[side];
  // Impostazioni «Deck della sfida in 3D»: porta-deck 3D (stessa scatola della scheda Deck) con la copertina sul fronte
  if (M.getSettings().duelBox === true) return `<button class="dk dk3 ${side}" data-side="${side}">
    <span class="dk-box" aria-hidden="true"><span class="bx3"><span class="bx">
      <i class="bf fr">${d.cover ? artImg(d.cover) : ''}</i>
      <i class="bf bk"></i><i class="bf lf"></i><i class="bf rt"></i><i class="bf st"></i><i class="bf tp"></i><i class="bf bt"></i></span><span class="bx-sh"></span></span></span>
    <span class="dk-who">${side === 'mine' ? 'Il tuo deck' : 'CPU'}</span>
    <b>${esc(d.name)}</b>
    <small>${d.counts.join('-')} · ${RULES_IT[d.rules]}</small>
    <span class="dk-ch">Cambia</span></button>`;
  return `<button class="dk ${side}" data-side="${side}"><span class="dk-rim" aria-hidden="true"></span>
    <span class="dk-art">${d.cover ? artImg(d.cover) : ''}</span>
    <span class="dk-who">${side === 'mine' ? 'Il tuo deck' : 'CPU'}</span>
    <b>${esc(d.name)}</b>
    <small>${d.counts.join('-')} · ${RULES_IT[d.rules]}</small>
    <span class="dk-ch">Cambia</span></button>`;
}
addEventListener('dl3d-artwork', () => { if (pick.mine) draw(); });   // artwork cambiato nella scheda Deck
function draw() {
  const riquadri = () => `${tile('mine')}<button id="swap" class="vs" title="Scambia i deck" aria-label="Scambia i deck"><i aria-hidden="true">⇄</i><span aria-hidden="true">Inverti</span></button>${tile('opp')}`, h = $('decks').innerHTML = riquadri();
  imagesReady.then(() => { const n = riquadri(); if (n !== h) $('decks').innerHTML = n; });   // appena si sa quali extended art ci sono
  // gli stessi due deck sul tavolo 3D del tema Tempio (immagini del nostro sito: quelle di YGOPRODeck non si possono usare in 3D)
  imagesReady.then(() => { const v = d => ({ id: d.id, name: d.name, art: d.cover ? eaCover(d.cover) || artUrlOf(d.cover) : '', ea: !!eaCover(d.cover) }); home3dDecks({ mine: v(pick.mine), opp: v(pick.opp) }); });
}

/* ---------- elenco dei deck ---------- */
function row(d, side) {
  const on = pick[side].id === d.id;
  return `<div class="dkrow${on ? ' on' : ''}">
    <button class="opt" data-id="${esc(d.id)}"><span class="dk-thumb">${d.cover ? artImg(d.cover, ' loading="lazy"') : ''}</span>
    <span><b>${esc(d.name)}</b><small>${d.counts.join('-')} carte · ${SRC_SHORT[d.src] || ''}${on ? ' · scelto' : ''}</small></span></button>
    ${d.src !== 'ydk' || !d.hidden ? `<button class="dk-del" data-del="${esc(d.id)}" aria-label="Elimina ${esc(d.name)}" title="Elimina">✕</button>` : ''}</div>`;
}
/* da dove arriva il deck: scritto piccolo sotto il nome */
const SRC_SHORT = { sample: 'deck di prova', device: 'Duelist Lab (questo dispositivo)', account: 'account di Duelist Lab', ydk: 'i miei deck' };
/* ordine scelto in Deck → ⇅ Ordina (gli altri dopo, in ordine alfabetico) */
const ordIdx = d => { const o = M.getSettings().deckOrder || [], i = o.indexOf(d.id); return i < 0 ? 1e6 : i; };
export function chooser(side) {
  // deck divisi per formato: prima tutti i Modern, poi gli Edison (in ordine alfabetico)
  const all = K.allDecks();
  const groups = [['modern', 'Modern'], ['edison', 'Edison (2010)']].map(([r, t]) => [t, all.filter(d => d.rules === r).sort((a, b) => ordIdx(a) - ordIdx(b) || a.name.localeCompare(b.name, 'it'))]);
  const acc = K.accountInfo();
  const html = `<h2 class="q">${side === 'mine' ? 'Il tuo deck' : 'Deck della CPU'}</h2>
    ${groups.filter(([, l]) => l.length).map(([t, l]) => `<p class="dk-grp">${t} · ${l.length}</p>
      <div class="list">${l.map(d => row(d, side)).join('')}</div>`).join('')}
    ${acc ? `<p class="small muted">Account collegato: ${esc(maskEmail(acc.email))}</p>` : ''}
    ${K.deviceDecks().length ? '' : '<p class="small muted">Nessun deck di Duelist Lab su questo dispositivo (si vedono solo se usi Duelist Lab nello stesso browser).</p>'}
    <div class="row">
      <button class="btn" data-a="acc">${C.info().user ? '⟳ Aggiorna dall\'account' : '☁ Accedi all\'account'}</button>
      <button class="btn" data-a="ydk">📄 Importa file .ydk</button>
    </div>
    ${acc ? '<div class="row"><button class="btn ghost" data-a="forget">Togli i deck dell\'account da questo dispositivo</button></div>' : ''}`;
  const s = openSheet(html, { tall: true });
  s.querySelector('.sheet-body').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const d = K.findDeck(del.dataset.del);
      if (d && confirm(`Eliminare "${d.name}" da Duelist Lab 3D?` + (d.src === 'ydk' && !d.of ? '' : '\nNel sito di Duelist Lab (se è un suo deck) resta.'))) { K.deleteDeck(d); fixPicks(); chooser(side); }
      return;
    }
    const o = e.target.closest('[data-id]');
    if (o) {
      const d = K.findDeck(o.dataset.id);
      if (!d) return;
      pick[side] = d; save(); draw();
      if (side === 'mine') onRules(d.rules);
      closeSheet();
      return;
    }
    const a = e.target.closest('[data-a]');
    if (!a) return;
    if (a.dataset.a === 'acc') {
      if (!C.info().user) return accountForm(side);
      K.refreshAccountDecks().then(d => { fixPicks(); toast(`${d.length} deck letti dall'account`); chooser(side); }).catch(err => toast(err.message));
    }
    else if (a.dataset.a === 'ydk') importYdk(side);
    else if (a.dataset.a === 'forget' && confirm('Togliere da questo dispositivo la copia dei deck dell\'account? (Su Duelist Lab non cambia niente)')) {
      K.forgetAccount(); fixPicks(); accBtn(); chooser(side);
    }
  });
}
/* un deck scelto che non c'è più torna quello di prova */
function fixPicks() {
  let gone = false;   // si salva solo se un deck scelto è sparito davvero (sennò conterebbe come una tua modifica)
  for (const side of ['mine', 'opp']) if (!K.findDeck(pick[side].id)) { pick[side] = K.fallbackDeck(); gone = true; }
  if (gone) save();
  draw();
}

/* ---------- pulsante dell'account in alto a destra nella schermata iniziale ----------
   Senza account: «Accedi». Con l'account: l'email in parte nascosta (st****@g****.com), così si può mostrare lo schermo */
export function maskEmail(email) {
  const [user, dom = ''] = String(email || '').split('@');
  const u = user.length <= 2 ? user.slice(0, 1) + '**' : user.slice(0, 2) + '*'.repeat(Math.min(Math.max(user.length - 2, 2), 6));
  if (!dom) return u;
  const dot = dom.lastIndexOf('.'), name = dot > 0 ? dom.slice(0, dot) : dom, tld = dot > 0 ? dom.slice(dot) : '';
  return `${u}@${name.slice(0, 1)}${'*'.repeat(Math.min(Math.max(name.length - 1, 2), 6))}${tld}`;
}
const ST_ICON = { ok: '✓', wait: '⟳', sync: '⟳', err: '⚠' };
function accBtn() {
  const acc = K.accountInfo(), c = C.info(), b = $('accbtn');
  if (!b) return;
  const email = c.user ? c.user.email : acc && acc.email;
  b.classList.toggle('on', !!c.user);
  b.classList.toggle('warn', !!email && (!c.user || c.status === 'err'));
  b.innerHTML = email
    ? `<span class="acc-ic">👤</span><span class="acc-n">${esc(maskEmail(email))}</span>${c.user ? `<span class="acc-st st-${c.status}" title="Salvataggio nell'account">${ST_ICON[c.status] || ''}</span>` : '<span class="acc-st st-err">⚠</span>'}`
    : '<span class="acc-ic">👤</span><span class="acc-n">Accedi</span>';
}
C.onStatus(() => { accBtn(); const p = document.querySelector('.sheet .acc-sync'); if (p) p.innerHTML = syncLine(); });
const hhmm = t => new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
function syncLine() {
  const c = C.info();
  if (c.status === 'wait') return '⟳ Modifiche in partenza…';
  if (c.status === 'sync') return LOADING + 'Salvo…';
  if (c.status === 'err') return `<span class="err">⚠ ${esc(c.errMsg)}</span>`;
  return c.last ? `✓ Tutto salvato · ${esc(hhmm(c.last))}` : '';
}
function accountPanel() {
  const acc = K.accountInfo(), c = C.info();
  if (!c.user) {
    if (!acc) return accountForm(null);
    // accesso fatto con la versione di prima (solo lettura dei deck): per salvare i dati serve rifarlo
    const s = openSheet(`<h2 class="q">Account di Duelist Lab</h2>
      <div class="acc-card"><span class="acc-ic big">👤</span><div><b>${esc(maskEmail(acc.email))}</b>
        <small class="muted">${acc.n} deck letti · ${esc(hhmm(acc.when))}</small></div></div>
      <p class="small">⚠ Accedi di nuovo: così deck .ydk, replay, combo e impostazioni si salvano nell'account e li ritrovi su ogni dispositivo.</p>
      <div class="row"><button class="btn primary" data-a="in">Accedi</button><button class="btn ghost" data-a="out">Esci</button></div>`);
    s.querySelector('[data-a=in]').onclick = () => accountForm(null);
    s.querySelector('[data-a=out]').onclick = () => { K.forgetAccount(); fixPicks(); accBtn(); closeSheet(); toast('Uscito dall\'account'); };
    return;
  }
  const s = openSheet(`<h2 class="q">Il tuo account</h2>
    <div class="acc-card"><span class="acc-ic big">👤</span><div><b>${esc(maskEmail(c.user.email))}</b>
      <small class="muted">${acc ? `${acc.n} deck di Duelist Lab · letti ${esc(hhmm(acc.when))}` : 'Deck di Duelist Lab non ancora letti'}</small></div></div>
    <p class="small">☁ <b>Salvataggio automatico</b>: ogni modifica a deck, replay, combo, situazioni della Sperimentale e impostazioni parte da sola dopo 3 secondi. Accedi con la stessa email e password su un altro dispositivo e li ritrovi lì.</p>
    <p class="small muted acc-sync">${syncLine()}</p>
    <p class="small muted">Combo e deck di Duelist Lab vengono solo letti: lì non cambia niente.</p>
    <div class="row"><button class="btn primary" data-a="upd">⟳ Controlla adesso</button><button class="btn ghost" data-a="out">Esci</button></div>`);
  s.querySelector('[data-a=upd]').onclick = async e => {
    e.target.disabled = true;
    const [ok] = await Promise.all([C.sync(), K.refreshAccountDecks().then(() => fixPicks()).catch(err => toast(err.message))]);
    e.target.disabled = false;
    if (ok) toast('Account aggiornato');
    accountPanel();
  };
  s.querySelector('[data-a=out]').onclick = async () => {
    if (!confirm('Uscire dall\'account? Deck .ydk, replay, combo e impostazioni restano anche su questo dispositivo; si toglie solo la copia dei deck di Duelist Lab.')) return;
    await C.logout(); fixPicks(); accBtn(); closeSheet(); toast('Uscito dall\'account');
  };
}

/* ---------- accesso o nuovo account ----------
   Stesso account di Duelist Lab: con un account creato qui si entra anche lì (e viceversa). */
/* all'apertura dell'app, se nessun account è collegato: subito la finestra «Accedi».
   Si può chiudere e giocare senza account; offline non si apre (l'accesso non riuscirebbe) */
export function chiediAccesso() {
  if (C.info().user || !navigator.onLine || $('menu').hidden || !$('sheet').hidden) return;
  accountForm(null, 'login', true);
}
function accountForm(side, mode = 'login', avvio = false) {
  const acc = K.accountInfo(), create = mode === 'create';
  const s = openSheet(`<h2 class="q">${create ? 'Crea un account' : 'Accedi'}</h2>
    <p class="small muted">${create
      ? 'Scegli email e password: ti servono per ritrovare deck .ydk, replay, combo e impostazioni su ogni dispositivo. Lo stesso account vale anche per Duelist Lab.'
      : 'Stessa email e password di Duelist Lab. Deck .ydk, replay, combo e impostazioni si salvano nell\'account; i deck di Duelist Lab vengono solo letti. La password non viene salvata.'}</p>
    <form id="accf" class="accf">
      <input class="field" type="email" name="email" autocomplete="${create ? 'email' : 'username'}" autocapitalize="off" spellcheck="false" placeholder="Email" value="${esc(acc ? acc.email : '')}" required>
      <input class="field" type="password" name="pass" autocomplete="${create ? 'new-password' : 'current-password'}" placeholder="Password${create ? ' (almeno 6 caratteri)' : ''}" required>
      ${create ? '<input class="field" type="password" name="pass2" autocomplete="new-password" placeholder="Ripeti la password" required>' : ''}
      <p id="accmsg" class="small" role="status"></p>
      <div class="row"><button type="button" class="btn ghost" data-a="back">${avvio ? 'Continua senza account' : 'Indietro'}</button><button class="btn primary">${create ? 'Crea account' : 'Accedi'}</button></div>
      <p class="small muted acc-switch">${create ? 'Hai già un account?' : 'Non hai un account?'} <button type="button" class="linkbtn inline" data-a="switch">${create ? 'Accedi' : 'Creane uno'}</button></p>
      ${create ? '' : '<button type="button" class="linkbtn" data-a="reset">Password dimenticata?</button>'}
    </form>`);
  const f = s.querySelector('#accf'), msg = s.querySelector('#accmsg');
  const say = (t, err) => { msg.className = 'small ' + (err ? 'err' : 'muted'); msg.innerHTML = (!err && /…$/.test(t) ? LOADING : '') + esc(t); };   // «Accedo…», «Salvo…»: con l'animazione
  s.querySelector('[data-a=switch]').onclick = () => accountForm(side, create ? 'login' : 'create', avvio);
  const reset = s.querySelector('[data-a=reset]');
  if (reset) reset.onclick = async () => {
    const email = f.email.value.trim();
    if (!email) { say('Scrivi prima la tua email qui sopra', true); f.email.focus(); return; }
    say('Invio l\'email…');
    try { await K.resetPassword(email); say('Ti ho mandato un\'email per scegliere una password nuova (controlla anche lo spam)'); }
    catch (err) { say(err.message, true); }
  };
  s.querySelector('[data-a=back]').onclick = () => avvio ? closeSheet() : side ? chooser(side) : K.accountInfo() || C.info().user ? accountPanel() : closeSheet();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (create && f.pass.value.length < 6) return say('La password deve avere almeno 6 caratteri', true);
    if (create && f.pass.value !== f.pass2.value) { f.pass2.focus(); return say('Le due password non coincidono', true); }
    const btn = f.querySelector('.primary');
    btn.disabled = true; say(create ? 'Creo l\'account…' : 'Accedo…');
    try {
      const decks = await K.loadAccount(f.email.value, f.pass.value, create);
      fixPicks();
      say('Salvo i dati nell\'account…');
      await C.loggedIn();
      toast(create ? 'Account creato: i tuoi dati ora si salvano anche lì'
        : decks.length ? `Accesso fatto · ${decks.length} deck letti da Duelist Lab` : 'Accesso fatto');
      accBtn();
      if (avvio) closeSheet(); else if (side) chooser(side); else accountPanel();
    } catch (err) {
      say(err.message, true); btn.disabled = false;
    }
  });
}

/* ---------- import di un file .ydk ---------- */
function importYdk(side) {
  const inp = document.createElement('input');
  inp.type = 'file';   // niente filtro: su iPhone i .ydk altrimenti non si possono scegliere
  inp.onchange = async () => {
    const f = inp.files && inp.files[0];
    if (!f) return;
    const text = await f.text().catch(() => '');
    if (!K.parseYdk(text).main.length) { toast('Il file non sembra un .ydk valido'); return; }
    const s = openSheet(`<h2 class="q">${esc(f.name)}</h2><p class="small muted">Con quali regole si gioca questo deck?</p>
      <div class="row"><button class="btn" data-r="modern">Modern</button><button class="btn" data-r="edison">Edison (2010)</button></div>`);
    s.querySelector('.row').addEventListener('click', e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      try {
        const d = K.addYdk(text, f.name, b.dataset.r);
        pick[side] = d; save(); draw();
        if (side === 'mine') onRules(d.rules);
        toast('Deck importato');
        closeSheet();
      } catch (err) { toast(err.message); }
    });
  };
  inp.click();
}
