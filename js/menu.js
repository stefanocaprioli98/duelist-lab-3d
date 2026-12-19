/* ============================================================
   Duelist Lab 3D · SCHERMATA INIZIALE: scelta dei deck
   Due riquadri (il tuo deck e quello della CPU): toccandoli si apre l'elenco dei deck
   divisi per provenienza, con l'accesso all'account di Duelist Lab e l'import dei file .ydk.
   ============================================================ */
import * as K from './mazzi.js';
import { openSheet, closeSheet, toast } from './scelte.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const art = code => code ? `https://images.ygoprodeck.com/images/cards_cropped/${code}.jpg` : '';
const RULES_IT = { edison: 'Edison', modern: 'Attuali' };

let pick = { mine: K.SAMPLE, opp: K.SAMPLE };
let onRules = () => {};
export function picked() { return pick; }

/* rules(regole) viene chiamato quando cambia il tuo deck: le regole seguono il formato del deck */
export function initDecks(rulesCb) {
  onRules = rulesCb;
  const last = K.lastPick();
  pick.mine = K.findDeck(last.mine) || K.SAMPLE;
  pick.opp = K.findDeck(last.opp) || pick.mine;
  draw();
  accBtn();
  $('accbtn').addEventListener('click', accountPanel);
  $('decks').addEventListener('click', e => {
    const b = e.target.closest('[data-side]');
    if (b) chooser(b.dataset.side);
    if (e.target.closest('#swap')) { pick = { mine: pick.opp, opp: pick.mine }; save(); draw(); onRules(pick.mine.rules); }
  });
}
function save() { K.savePick({ mine: pick.mine.id, opp: pick.opp.id }); }

function tile(side) {
  const d = pick[side];
  return `<button class="dk ${side}" data-side="${side}">
    <span class="dk-art">${d.cover ? `<img src="${art(d.cover)}" alt="" onerror="this.remove()">` : ''}</span>
    <span class="dk-who">${side === 'mine' ? 'Il tuo deck' : 'CPU'}</span>
    <b>${esc(d.name)}</b>
    <small>${d.counts.join('-')} · ${RULES_IT[d.rules]}</small>
    <span class="dk-ch">Cambia</span></button>`;
}
function draw() {
  $('decks').innerHTML = `${tile('mine')}<button id="swap" class="vs" title="Scambia i deck" aria-label="Scambia i deck">⇄</button>${tile('opp')}`;
}

/* ---------- elenco dei deck ---------- */
function row(d, side) {
  const on = pick[side].id === d.id;
  return `<div class="dkrow${on ? ' on' : ''}">
    <button class="opt" data-id="${esc(d.id)}"><span class="dk-thumb">${d.cover ? `<img src="${art(d.cover)}" alt="" loading="lazy" onerror="this.remove()">` : ''}</span>
    <span><b>${esc(d.name)}</b><small>${d.counts.join('-')} carte · ${SRC_SHORT[d.src] || ''}${on ? ' · scelto' : ''}</small></span></button>
    ${d.src === 'ydk' ? `<button class="dk-del" data-del="${esc(d.id)}" aria-label="Elimina ${esc(d.name)}" title="Elimina">✕</button>` : ''}</div>`;
}
/* da dove arriva il deck: scritto piccolo sotto il nome */
const SRC_SHORT = { sample: 'deck di prova', device: 'Duelist Lab (questo dispositivo)', account: 'account di Duelist Lab', ydk: 'file .ydk' };
function chooser(side) {
  // deck divisi per formato: prima tutti gli Edison, poi tutti quelli con le regole attuali (in ordine alfabetico)
  const all = K.allDecks();
  const groups = [['edison', 'Edison (2010)'], ['modern', 'Attuali (moderno)']].map(([r, t]) => [t, all.filter(d => d.rules === r).sort((a, b) => a.name.localeCompare(b.name, 'it'))]);
  const acc = K.accountInfo();
  const html = `<h2 class="q">${side === 'mine' ? 'Il tuo deck' : 'Deck della CPU'}</h2>
    ${groups.filter(([, l]) => l.length).map(([t, l]) => `<p class="dk-grp">${t} · ${l.length}</p>
      <div class="list">${l.map(d => row(d, side)).join('')}</div>`).join('')}
    ${acc ? `<p class="small muted">Account collegato: ${esc(maskEmail(acc.email))}</p>` : ''}
    ${K.deviceDecks().length ? '' : '<p class="small muted">Nessun deck di Duelist Lab su questo dispositivo (si vedono solo se usi Duelist Lab nello stesso browser).</p>'}
    <div class="row">
      <button class="btn" data-a="acc">${acc ? '⟳ Aggiorna dall\'account' : '☁ Accedi all\'account di Duelist Lab'}</button>
      <button class="btn" data-a="ydk">📄 Importa file .ydk</button>
    </div>
    ${acc ? '<div class="row"><button class="btn ghost" data-a="forget">Togli i deck dell\'account da questo dispositivo</button></div>' : ''}`;
  const s = openSheet(html, { tall: true });
  s.querySelector('.sheet-body').addEventListener('click', e => {
    const del = e.target.closest('[data-del]');
    if (del) {
      const d = K.findDeck(del.dataset.del);
      if (d && confirm(`Eliminare "${d.name}" da Duelist Lab 3D?`)) { K.removeYdk(d.id); fixPicks(); chooser(side); }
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
    if (a.dataset.a === 'acc') accountForm(side);
    else if (a.dataset.a === 'ydk') importYdk(side);
    else if (a.dataset.a === 'forget' && confirm('Togliere da questo dispositivo la copia dei deck dell\'account? (Su Duelist Lab non cambia niente)')) {
      K.forgetAccount(); fixPicks(); accBtn(); chooser(side);
    }
  });
}
/* un deck scelto che non c'è più torna quello di prova */
function fixPicks() {
  for (const side of ['mine', 'opp']) if (!K.findDeck(pick[side].id)) pick[side] = K.SAMPLE;
  save(); draw();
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
function accBtn() {
  const acc = K.accountInfo(), b = $('accbtn');
  if (!b) return;
  b.classList.toggle('on', !!acc);
  b.innerHTML = acc ? `<span class="acc-ic">👤</span><span class="acc-n">${esc(maskEmail(acc.email))}</span>` : '<span class="acc-ic">👤</span><span class="acc-n">Accedi</span>';
}
function accountPanel() {
  const acc = K.accountInfo();
  if (!acc) return accountForm(null);
  const when = new Date(acc.when).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const s = openSheet(`<h2 class="q">Account di Duelist Lab</h2>
    <div class="acc-card"><span class="acc-ic big">👤</span><div><b>${esc(maskEmail(acc.email))}</b>
      <small class="muted">${acc.n} deck letti · aggiornati ${esc(when)}</small></div></div>
    <p class="small muted">I deck vengono solo letti: su Duelist Lab non cambia niente.</p>
    <div class="row"><button class="btn primary" data-a="upd">⟳ Aggiorna i deck</button><button class="btn ghost" data-a="out">Esci</button></div>`);
  s.querySelector('[data-a=upd]').onclick = () => accountForm(null);
  s.querySelector('[data-a=out]').onclick = () => {
    if (!confirm('Uscire? Si toglie da questo dispositivo la copia dei deck dell\'account (su Duelist Lab non cambia niente)')) return;
    K.forgetAccount(); fixPicks(); accBtn(); closeSheet(); toast('Uscito dall\'account');
  };
}

/* ---------- accesso all'account (sola lettura) ---------- */
function accountForm(side) {
  const acc = K.accountInfo();
  const s = openSheet(`<h2 class="q">Account di Duelist Lab</h2>
    <p class="small muted">Stessa email e password di Duelist Lab. I deck vengono solo <b>letti</b> e salvati su questo dispositivo
      per giocare anche offline: il tuo account e Duelist Lab non vengono modificati. La password non viene salvata.</p>
    <form id="accf" class="accf">
      <input class="field" type="email" name="email" autocomplete="username" placeholder="Email" value="${esc(acc ? acc.email : '')}" required>
      <input class="field" type="password" name="pass" autocomplete="current-password" placeholder="Password" required>
      <p id="accmsg" class="small" role="status"></p>
      <div class="row"><button type="button" class="btn ghost" data-a="back">Indietro</button><button class="btn primary">Leggi i miei deck</button></div>
      <button type="button" class="linkbtn" data-a="reset">Password dimenticata?</button>
    </form>`);
  const f = s.querySelector('#accf'), msg = s.querySelector('#accmsg');
  s.querySelector('[data-a=reset]').onclick = async () => {
    const email = f.email.value.trim();
    if (!email) { msg.className = 'small err'; msg.textContent = 'Scrivi prima la tua email qui sopra'; f.email.focus(); return; }
    msg.className = 'small muted'; msg.textContent = 'Invio l\'email…';
    try { await K.resetPassword(email); msg.className = 'small muted'; msg.textContent = 'Ti ho mandato un\'email per scegliere una password nuova (controlla anche lo spam)'; }
    catch (err) { msg.className = 'small err'; msg.textContent = err.message; }
  };
  s.querySelector('[data-a=back]').onclick = () => side ? chooser(side) : K.accountInfo() ? accountPanel() : closeSheet();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const btn = f.querySelector('.primary');
    btn.disabled = true; msg.className = 'small muted'; msg.textContent = 'Leggo i deck…';
    try {
      const decks = await K.loadAccount(f.email.value, f.pass.value);
      fixPicks();
      toast(decks.length ? `${decks.length} deck letti dall'account` : 'Nessun deck Yu-Gi-Oh! nell\'account');
      accBtn();
      if (side) chooser(side); else accountPanel();
    } catch (err) {
      msg.className = 'small err'; msg.textContent = err.message; btn.disabled = false;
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
      <div class="row"><button class="btn" data-r="edison">Edison (2010)</button><button class="btn" data-r="modern">Attuali</button></div>`);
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
