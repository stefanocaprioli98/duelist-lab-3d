/* ============================================================
   Duelist Lab 3D · VISTA 3D DEL DUELLO
   Collega il motore (core/motore.js) alla scena (js/scena.js):
   - render(): il motore ha cambiato qualcosa. Gli eventi (getDuel().fx) e la fotografia del campo
     vanno in coda: prima si animano gli eventi, poi il tavolo si allinea alla fotografia.
   - mentre le animazioni girano il motore lo sa (setFxBusy): la CPU aspetta e le domande al giocatore
     si aprono solo a coda finita.
   - tocchi sul tavolo: carte, pile, zone da scegliere, bersagli.
   ============================================================ */
import * as S from './scena.js';
import * as M from '../core/motore.js';
import { faceTex, artTex, fieldTex, tintOf, artUrlOf } from './carte.js';
import * as UIx from './scelte.js';
import * as A from './audio.js';
import * as Finali from './finali.js';
import { creaEsito, DURATA, ZERO, SCOPPIO, SALDA } from './esito.js';

const { THREE, CT, CH, spot } = S;
const L = M.L, T = M.T;
const exists = c => !!c && !!(c.code || c.position);
const keyOf = (p, loc, seq) => `${p}|${loc}|${seq}`;
const parseKey = k => k.split('|').map(Number);
const $ = id => document.getElementById(id);

let D = null, me = 0;
const side = p => (p === me ? 1 : -1);
const shown = new Map();      // chiave della zona → { code, pos, card, holo, label, glow }
const piles = new Map();      // "giocatore|luogo" → pila
let oppSig = '', fieldCode = { 1: 0, '-1': 0 }, lpShown = [8000, 8000];
let queue = Promise.resolve(), pending = 0, busyUntil = 0;
let atk = null;               // attacco dichiarato in attesa del colpo
let chainShown = [];
let glows = [], zonePlanes = [];
const TQ = 0x10000, TCOUNTER = 0x100000;   // Magia Rapida, Trappola Contro
/* velocità delle animazioni: «veloci» = tutto 2x e niente cinematiche (colpo finale, entrata dei boss).
   Nel replay si moltiplica per la velocità scelta (0,5x…2x) */
let animFast = M.getSettings().anim === 'fast', rpSpeed = 1;
const AF = () => (animFast ? 2 : 1);
const cinema = () => !animFast && !S.reduce;
export function applySpeed() { S.setSpeed(AF() * rpSpeed); }
export function setAnimFast(on) { animFast = !!on; M.setSettings({ anim: on ? 'fast' : 'normal' }); applySpeed(); }
export const isAnimFast = () => animFast;
export function setReplaySpeed(v) { rpSpeed = v || 1; applySpeed(); }

/* ---------- ATK/DEF: etichette HTML sopra il tavolo (testo nitido a misura fissa, leggibile sul telefono) ---------- */
const stats = new Set();
function makeStat() {
  const el = document.createElement('div');
  el.className = 'stat';
  $('stats').appendChild(el);
  const l = { el, x: 0, z: 0, t: null, c: null,
    set(t, c) { if (t !== this.t) { this.t = t; el.textContent = t; } if (c !== this.c) { this.c = c; el.className = 'stat ' + c; } },
    dispose() { el.remove(); stats.delete(l); } };
  stats.add(l);
  return l;
}
S.everyFrame(() => {
  for (const l of stats) {
    const p = S.project(l.x, CT, l.z);
    l.el.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-50%)`;
  }
});

/* ---------- avvio di un duello ---------- */
let begunFor = null;
export function begin(duel) {
  clearAll();
  D = duel; me = D.me; begunFor = duel; handCodes = '';
  shownPhase = { turn: D.turn, phase: D.phase, mine: D.tp === D.me };   // (replay: dopo un salto si riparte dal turno giusto)
  S.buildTable(D.cfg.rules !== 'edison');
  lpShown = D.lp.slice();
  for (const p of [0, 1]) for (const loc of [L.DECK, L.EXTRA, L.GRAVE, L.REMOVED]) {
    const [x, z] = spot(side(p), loc, 0);
    const pile = S.makePile(x, z, side(p));
    pile.m.userData.pile = `${p}|${loc}`;
    piles.set(`${p}|${loc}`, pile);
  }
  hud();
}
export function clearAll() {
  S.setHolos(!!M.getSettings().holo);   // Impostazioni: ologrammi accesi solo se scelto (predefinito: solo carte)
  for (const o of shown.values()) dropSlot(o);
  shown.clear();
  for (const p of piles.values()) p.dispose();
  piles.clear();
  oppSig = ''; $('ohand').innerHTML = ''; oppSumShown = -1;
  drawCont = null; if (drawTap) tapDraw(null);
  { const el = $('bpbox'); el.hidden = true; el.innerHTML = ''; el.className = ''; }
  for (const k of [...minis.keys()]) togliMini(k, true); nomi = nomiPronti = [];
  { const el = $('nomineg'); el.innerHTML = ''; el.dataset.sig = ''; }
  clearGlows();
  S.setFieldProjection(null);
  fieldCode = { 1: 0, '-1': 0 }; atk = null; chainShown = []; busyUntil = 0; stopMarks(() => true);
  queue = Promise.resolve(); pending = 0; begunFor = null;
  const ch = $('chain'); if (ch) ch.innerHTML = '';
  Finali.ferma(); fin = null; cine(false); $('stage').classList.remove('ko'); S.camFree(0.01); S.screenFx(0, 0);
  document.querySelectorAll('.lp.gone,.lp.show').forEach(e => e.classList.remove('gone', 'show', 'krack'));
  for (const m of locks.values()) { S.get().scene.remove(m); m.material.dispose(); }
  locks.clear();
}

/* un'animazione che non finisce mai (immagine persa, scheda grafica in difficoltà) non deve tenere fermo il duello:
   dopo un tempo larghissimo si va avanti e il tavolo si allinea da solo. Conta solo il tempo a pagina visibile e senza un tocco in attesa */
function alMassimo(lavoro, sec, nome) {
  return new Promise(res => {
    let n = 0;
    const giro = setInterval(() => {
      if (document.hidden || drawTap || S.registra() || ++n < sec) return;
      clearInterval(giro); console.error('[vista] animazione troppo lunga, si va avanti:', nome); res();
    }, 1000);
    Promise.resolve(lavoro).catch(e => console.error('[vista]', nome, e)).finally(() => { clearInterval(giro); res(); });
  });
}

/* ---------- gancio render del motore ---------- */
export function render() {
  D = M.getDuel();
  if (!D) return;
  if (D !== begunFor) begin(D);
  if (!D.watch && rpSpeed !== 1) setReplaySpeed(1);
  const fx = D.fx.splice(0);
  const snap = { state: D.state, lp: D.lp.slice(), over: !!D.over, nomi: M.nomiNegati() };
  const est = (fx.reduce((s, f) => s + (DUR[f.kind] || 0) + (f.kind === 'summon' && cinema() && bossCode(f.code) ? 1.1 : 0), 0) + (snap.lp[0] !== lpShown[0] || snap.lp[1] !== lpShown[1] ? 0.7 : 0)) / AF();
  if (est > 0) {
    busyUntil = Math.max(busyUntil, M.vnow()) + est * 1000;
    M.setFxBusy(busyUntil);
  }
  pending++;
  if (fx.some(f => f.kind !== 'sound' && f.kind !== 'phaseui')) animSince = true;
  const myD = D;
  queue = queue.then(async () => {
    if (M.getDuel() !== myD) return;
    nomiPronti = snap.nomi;
    for (const f of fx) { try { await alMassimo(play(f), f.kind === 'strike' ? 120 : 30, f.kind); } catch (e) { console.error('[vista]', f.kind, e); } }
    await alMassimo(lpChange(snap.lp), 120, 'Life Points');
    nomi = snap.nomi;
    reconcile(snap.state);
  }).catch(e => console.error('[vista]', e)).finally(() => {
    pending--;
    if (!pending && M.getDuel() === myD) { breath(myD); idle(); }
  });
  hud();
}
/* la CPU aspetta le animazioni VERE, non solo la stima: finché la coda gira il motore resta «occupato»
   (le cinematiche, i boss e le catene lunghe durano più della stima). */
S.everyFrame(() => { if (pending > 0 && D && !D.over) { busyUntil = Math.max(busyUntil, M.vnow() + 400); M.setFxBusy(busyUntil); } });
/* finite le animazioni, se tocca ancora alla CPU, una pausa per leggere il campo (dipende da «Velocità della CPU») */
const BREATH = { slow: 2000, normal: 1200, fast: 450 };
let animSince = false;   // c'è stata almeno un'animazione vera dall'ultima pausa (un ridisegno senza eventi non conta)
function breath(d) {
  if (!animSince) return;
  animSince = false;
  if (!d || d.over || d.watch || d.sim) return;
  const r = d.req;
  if (r && r.player === d.me) return;   // tocca a te: nessuna attesa
  busyUntil = M.vnow() + (BREATH[d.cfg.speed] ?? 1200) / AF();
  M.setFxBusy(busyUntil);
}
/* finita la coda: carte illuminate, mano, pulsanti */
export const whenIdle = () => queue;
function idle() { interactive(); hud(); }

/* durata stimata degli eventi (secondi), per far aspettare il motore */
const DUR = { draw: 1.3, shuffle: 1.25, summon: 1.7, move: 0.6, chain: 1.25, attack: 0.45, strike: 0.85, atkcancel: 0.3, banner: 0.75, target: 0.4, negate: 1.45, nomeneg: 3, resolve: 0.3, flip: 0.65 };

/* ---------- eventi ---------- */
async function play(f) {
  // suono dell'evento (i replay a velocità alta restano muti, sarebbe un frastuono)
  if (rpSpeed <= 2) try { A.fx(f, { boss: f.kind === 'summon' && bossCode(f.code) }); } catch (e) { console.warn('audio', e); }
  switch (f.kind) {
    case 'move': return doMove(f);
    case 'draw': return doDraw(f);
    case 'shuffle': { const pile = piles.get(`${f.player}|${L.DECK}`); if (pile) { pile.set(Math.max(pile.count, 2)); await S.shufflePile(pile); } return; }
    case 'summon': if (!f.mine && f.how !== 64) setOppSum(f.oppSum); return doSummon(f);
    case 'flip': return doFlip(f.key, f.code);
    case 'chain': return doChain(f);
    case 'resolve': { const o = shown.get(f.key); if (o) { const [x, z] = posOf(f.key); S.ring(x, z, tintOf(f.code), 1.2); } return S.wait(0.25); }
    case 'resolved': chainShown = chainShown.filter(l => l.n < f.n); chainUI(); stopMarks(m => m.n >= f.n); return;
    case 'chainend': chainShown = []; pendingTg.clear(); chainUI(); stopMarks(() => true); return;
    case 'target': return doTarget(f);
    case 'negate': return doNegate(f);
    case 'nomeneg': return doNomeNeg(f);
    case 'attack': return doAttack(f);
    case 'strike': return doStrike();
    case 'atkcancel': return atkBack();
    case 'banner': if (f.turn) setOppSum(0); return banner(f);
    case 'phaseui': return;
  }
}

function posOf(key) {
  const [p, loc, seq] = parseKey(key);
  return spot(side(p), loc, seq);
}
/* rotazione della carta per la posizione: Difesa di lato, coperta capovolta */
function rotFor(p, pos, loc = L.MZONE) {
  const s = side(p), def = loc === L.MZONE && (pos & 0xC);
  return { y: (s < 0 ? Math.PI : 0) + (def ? Math.PI / 2 : 0), z: (pos & 0xA) && !peekSide(p) ? Math.PI : 0 };
}
/* modalità Sperimentale con "👁 Carte CPU": le carte coperte della CPU si vedono a faccia in su (senza ologramma) */
// si possono scoprire le carte dell'avversario: Modalità Sperimentale e replay
const canPeek = () => { const D = M.getDuel(); return !!(D && (D.watch || (D.cfg && D.cfg.sandbox))); };
const peekSide = p => oppReveal && p !== me && canPeek();

/* ---------- zone del campo ---------- */
function makeSlot(key, c) {
  const [p, loc] = parseKey(key);
  const [x, z] = posOf(key);
  const card = S.makeCard(c.code ? faceTex(c.code) : null);
  card.position.set(x, CT / 2, z);
  const r = rotFor(p, c.position, loc);
  card.rotation.set(0, r.y, r.z);
  card.userData.key = key;
  S.get().scene.add(card);
  const o = { key, p, loc, code: c.code, pos: c.position, card, holo: null, label: null };
  decorate(o, c, true);
  return o;
}
/* misura degli ologrammi: più piccoli (soprattutto da PC) e quelli della CPU più bassi,
   così non coprono le Magie/Trappole coperte dietro i suoi mostri */
function holoOpts(p, code, key) {
  // dz: quelli della CPU si spostano un po' verso il centro del tavolo, davanti alla fila delle Magie/Trappole
  const opp = side(p) < 0, k = wideOn ? (opp ? 0.64 : 0.76) : (opp ? 0.8 : 0.92);
  // Zone Mostri Extra (al centro): l'ologramma sta più in alto, un po' più piccolo e si disegna sopra gli altri,
  // così i mostri della tua Zona Mostri davanti non lo coprono
  const emz = key && parseKey(key)[1] === L.MZONE && parseKey(key)[2] >= 5;
  if (emz) return { scale: (M.isBoss(code) ? 1.05 : 0.95) * (wideOn ? 0.72 : 0.78), hy: wideOn ? 0.8 : HOLO_EMZ_HY, dz: wideOn ? 0.4 : 0.2, top: true };   // dz: un po' verso di te, tra le due file
  return { scale: (M.isBoss(code) ? 1.12 : 1) * k, hy: opp ? (wideOn ? 0.62 : 0.8) : HOLO_ME_HY, dz: opp ? 0.4 : 0 };
}
const HOLO_EMZ_HY = 1.08, HOLO_ME_HY = 0.82;
/* ologramma, cornice e targa ATK/DEF secondo lo stato della carta */
function decorate(o, c, instant) {
  const up = !(o.pos & 0xA) && o.code;
  const ci = o.code && M.info(o.code);
  const isMon = ci && (ci.data.type & T.MONSTER) && o.loc === L.MZONE;
  // Magie/Trappole scoperte: nessuna cornice, si illuminano solo quando hanno un effetto attivabile (interactive)
  if (isMon && up && !o.holo) {
    const [x, z] = posOf(o.key);
    o.holo = S.makeHolo(artTex(o.code), tintOf(o.code), x, z, holoOpts(o.p, o.code, o.key));
    if (o.neg) S.setHoloGray(o.holo, 1);
    o.holo.holo.userData.key = o.key;
    o.holo.card = o.card; o.holo.cardY = CT / 2;   // ologrammi spenti: negli attacchi si muove la carta
    S.setHoloDim(o.holo, !!(o.pos & 0xC));
    if (instant) { S.showHolo(o.holo, 1); o.holo.alive = true; }
  }
  if (o.holo && !(isMon && up)) { const h = o.holo; o.holo = null; h.alive = false; S.tween(0.35, k => S.hideHolo(h, k)).then(() => S.dropHolo(h)); }
  if (o.holo) S.setHoloDim(o.holo, !!(o.pos & 0xC));
  // riflesso olografico (foil) sulla carta dei boss scoperti
  S.setFoil(o.card, !!(isMon && up && M.isBoss(o.code)));
  // Xyz: sfere dei materiali che girano intorno; Link: frecce sul tavolo
  if (o.holo && c) {
    S.setOrbs(o.holo, (ci.data.type & T.XYZ) && c.overlayCards ? c.overlayCards.length : 0);
    S.setLinkArrows(o.holo, (ci.data.type & T.LINK) && c.link ? c.link.marker : 0, side(o.p));
  }
  // ATK/DEF
  if (isMon && up && c) {
    if (!o.label) o.label = makeStat();
    const [x, z] = posOf(o.key), s = side(o.p);
    o.label.x = x; o.label.z = z + s * (o.pos & 0xC ? 0.2 : 0.3);
    // un solo numero: ATK se è in Attacco, DEF se è in Difesa; verde se è aumentato, rosso se è diminuito
    const v = M.statVals(c, ci), inDef = !!(o.pos & 0xC) && !(ci.data.type & T.LINK);
    const n = inDef ? v.def : v.atk, n0 = inDef ? v.def0 : v.atk0;
    o.label.set(`${n}`, M.statDir(n, n0) + (inDef ? ' def' : '') + (s < 0 ? ' opp' : ''));
  } else if (o.label) { o.label.dispose(); o.label = null; }
}
function dropSlot(o) {
  if (o.holo) { S.dropHolo(o.holo); o.holo = null; }
  if (o.label) { o.label.dispose(); o.label = null; }
  S.disposeCard(o.card);
}

/* il tavolo si allinea alla fotografia del motore */
function reconcile(st) {
  if (!st) return;
  const seen = new Set();
  for (const p of [0, 1]) for (const [loc, list] of [[L.MZONE, st[p].m], [L.SZONE, st[p].s]]) {
    (list || []).forEach((c, seq) => {
      const key = keyOf(p, loc, seq);
      if (!exists(c)) return;
      seen.add(key);
      let o = shown.get(key);
      if (o && o.code && c.code && o.code !== c.code) { dropSlot(o); o = null; }
      if (!o) { const n = makeSlot(key, c); shown.set(key, n); setNeg(n, c); return; }
      if (o.pos !== c.position || (!o.code && c.code)) {
        const r = rotFor(p, c.position, loc), r0 = o.card.rotation.clone();
        if (c.code && c.code !== o.code) S.setFace(o.card, faceTex(c.code));
        o.code = c.code || o.code; o.pos = c.position;
        S.tween(0.35, k => { const e = S.easeIO(k); o.card.rotation.set(0, r0.y + (r.y - r0.y) * e, r0.z + (r.z - r0.z) * e); o.card.position.y = CT / 2 + Math.sin(k * Math.PI) * 0.2; });
      }
      decorate(o, c, false);
      setNeg(o, c);
      if (o.holo && !o.holo.alive) { const h = o.holo; h.alive = true; S.tween(0.6, k => S.showHolo(h, k)); }
    });
  }
  for (const [key, o] of [...shown]) if (!seen.has(key)) { shown.delete(key); fadeOut(o); }
  // pile
  for (const p of [0, 1]) {
    const s = st[p];
    setPile(p, L.DECK, s.deck, null);
    setPile(p, L.EXTRA, s.extra.length, null);
    setPile(p, L.GRAVE, s.grave.length, s.grave.length ? s.grave[s.grave.length - 1].code : 0);
    { const t = s.rem[s.rem.length - 1]; setPile(p, L.REMOVED, s.rem.length, t && !(t.position & 0xA) ? t.code : 0); }   // bandita coperta: dorso
  }
  // mano dell'avversario: fila di carte piccole sotto la barra in alto (fuori dal 3D: con lo zoom resta ferma e pulita)
  oppHandUI(st[1 - me].hand);
  // Magia Terreno scoperta: proiettata sulla metà del tavolo di chi la controlla
  // (una per giocatore: con le regole attuali possono esserci la tua e quella dell'avversario insieme)
  // coi terreni sperimentali si può spegnere dalle Impostazioni (terrMagia): resta visibile solo la carta
  const cfgT = M.getSettings(), proietta = !(cfgT.terrExp === true && cfgT.terrMagia === false);
  for (const p of [0, 1]) {
    const c = (st[p].s || [])[5], fc = proietta && exists(c) && c.code && !(c.position & 0xA) ? c.code : 0, s = side(p);
    if (fc !== fieldCode[s]) { fieldCode[s] = fc; S.setFieldProjection(fc ? fieldTex(fc) : null, fc ? tintOf(fc) : null, s, D.cfg.rules === 'edison'); }
  }
  hand(st);
  segnaNomi(st);
  lockUI();
}
/* carta negata (stato del motore, bit 1) e scoperta: carta e ologramma diventano grigi finché resta negata */
function setNeg(o, c) {
  const neg = !!(c.status & 1 || M.nomeNegato(c.code, nomi)) && !(c.position & 0xA);
  if (neg === !!o.neg) return;
  o.neg = neg; const a = neg ? 0 : 1, b = neg ? 1 : 0;
  S.tween(0.5, k => { const g = a + (b - a) * k; S.setGray(o.card, g); S.setHoloGray(o.holo, g); });
}
function setPile(p, loc, n, topCode) {
  const pile = piles.get(`${p}|${loc}`);
  if (!pile) return;
  pile.set(n);
  pile.setTop(topCode ? faceTex(topCode) : null);
}
function fadeOut(o) {
  if (o.label) { o.label.dispose(); o.label = null; }
  const h = o.holo; o.holo = null;
  if (h) { h.alive = false; S.tween(0.4, k => S.hideHolo(h, k)).then(() => S.dropHolo(h)); }
  S.tween(0.3, k => S.setOpacity(o.card, 1 - k)).then(() => S.disposeCard(o.card));
}

/* ---------- carte che si spostano ---------- */
const handSpot = p => side(p) > 0 ? new THREE.Vector3(0, 1.8, 4.6) : new THREE.Vector3(0, 0.5, -3.25);
function pileTop(p, loc) {
  const pile = piles.get(`${p}|${loc}`);
  const [x, z] = spot(side(p), loc, 0);
  return new THREE.Vector3(x, (pile ? pile.top() : 0) + CT, z);
}
async function doMove(f) {
  const fl = f.from.location & 0x7f, tl = f.to.location & 0x7f;
  // materiali Xyz: il motore li segna con overlay_sequence (la zona è quella del mostro Xyz)
  const fOver = !!(f.from.location & 0x80) || f.from.overlay_sequence !== undefined, tOver = !!(f.to.location & 0x80) || f.to.overlay_sequence !== undefined;
  const fp = f.from.controller, tp = f.to.controller;
  const fromField = (fl === L.MZONE || fl === L.SZONE) && !fOver;
  const toField = (tl === L.MZONE || tl === L.SZONE) && !tOver;
  if (fl === L.DECK && tl === L.HAND && side(fp) > 0) return;    // pescata: la mostra la mano
  let card = null, from;
  if (!fOver) stopMarks(m => m.key === keyOf(fp, fl, f.from.sequence));   // il bersaglio lascia il suo posto: via il mirino
  if (fOver) {
    // materiale staccato: esce da sotto il mostro Xyz
    if (fl !== L.MZONE) return;
    const [x, z] = spot(side(fp), L.MZONE, f.from.sequence);
    from = new THREE.Vector3(x, CT / 2 - 0.004, z);
    card = S.makeCard(f.code ? faceTex(f.code) : null);
    card.position.copy(from); card.rotation.set(0, side(fp) < 0 ? Math.PI : 0, 0);
    S.get().scene.add(card);
  } else if (fromField) {
    const k = keyOf(fp, fl, f.from.sequence), o = shown.get(k);
    if (!o) return;
    shown.delete(k);
    card = o.card;
    if (o.label) { o.label.dispose(); o.label = null; }
    const h = o.holo;
    if (h) {
      h.alive = false;
      const destroyed = f.reason & 0x1, material = f.reason & (0x2 | 0x8), banished = tl === L.REMOVED;
      if (destroyed) {
        // distrutto: l'ologramma va in pezzi (tessere della sua illustrazione) con lampo e scossone
        if (h.flat) { S.shards(new THREE.Vector3(h.x, 0.1, h.z), S.mixWhite(h.tint, 0.4), 26, 0.4); S.burst(h.x, 0.25, h.z, 70, h.tint, 2, 1); }   // solo carte: schegge dalla carta
        else { S.shatterHolo(h); S.burst(h.x, 1.1, h.z, 70, h.tint, 2.3, 1.1); }
        S.shake(0.2); S.flash(0.2);
        S.hideHolo(h, 1);
        await S.wait(0.35);
      } else if (banished) {
        // bandito: si dissolve in una spirale viola che sale
        S.banishSwirl(h.x, 0.3, h.z);
        await S.tween(0.6, k2 => S.hideHolo(h, k2));
      } else {
        if (material) S.burst(h.x, 1.0, h.z, 70, S.mixWhite(h.tint, 0.6), 1.2, 1.6);
        await S.tween(0.35, k2 => S.hideHolo(h, k2));
      }
      S.dropHolo(h);
    } else if ((f.reason & 0x1) && fl === L.SZONE) {
      const [x, z] = posOf(k); S.burst(x, 0.2, z, 60, tintOf(f.code), 1.6, 0.8);
      S.shards(new THREE.Vector3(x, 0.1, z), S.mixWhite(tintOf(f.code), 0.4), 22, 0.35); S.shake(0.1);
    } else if (tl === L.REMOVED) {
      const [x, z] = posOf(k); S.banishSwirl(x, 0.05, z);
    }
    from = card.position.clone();
  } else {
    if (fl === L.HAND) from = handSpot(fp);
    else if ([L.GRAVE, L.REMOVED, L.DECK, L.EXTRA].includes(fl)) from = pileTop(fp, fl);
    else return;
    // carta che l'avversario mette coperta (dalla mano, dal Deck...): niente faccia e già girata, così non si vede mai cos'è
    const secret = !!(f.to.position & 0xA) && tp !== me && !peekSide(tp);   // con "👁 Carte CPU" acceso si vede
    card = S.makeCard(f.code && !secret ? faceTex(f.code) : null);
    card.position.copy(from);
    card.rotation.set(0, side(fp) < 0 ? Math.PI : 0, secret || fl === L.DECK || (fl === L.EXTRA && !f.code) ? Math.PI : 0);
    S.get().scene.add(card);
  }
  // arrivo
  let to, rot;
  const up = !(f.to.position & 0xA);
  if (f.code && up) S.setFace(card, faceTex(f.code));
  if (toField) {
    const [x, z] = spot(side(tp), tl, f.to.sequence);
    to = new THREE.Vector3(x, CT / 2, z); rot = rotFor(tp, f.to.position, tl);
  } else if (tOver && tl === L.MZONE) {
    const [x, z] = spot(side(tp), L.MZONE, f.to.sequence);
    to = new THREE.Vector3(x, CT / 2 - 0.004, z); rot = { y: side(tp) < 0 ? Math.PI : 0, z: 0 };
  } else if (tl === L.HAND) {
    to = handSpot(tp); rot = { y: side(tp) < 0 ? Math.PI : 0, z: side(tp) < 0 ? Math.PI : 0 };
  } else if ([L.GRAVE, L.REMOVED, L.DECK, L.EXTRA].includes(tl)) {
    to = pileTop(tp, tl); rot = { y: side(tp) < 0 ? Math.PI : 0, z: (tl === L.DECK || tl === L.EXTRA || tl === L.REMOVED) && !up ? Math.PI : (tl === L.DECK ? Math.PI : 0) };
  } else { S.disposeCard(card); return; }
  const r0 = card.rotation.clone(), from2 = card.position.clone();
  const arc = toField && fromField ? 0.4 : 0.9;
  await S.tween(0.55, k => {
    const e = S.easeIO(k);
    card.position.set(from2.x + (to.x - from2.x) * e, from2.y + (to.y - from2.y) * e + Math.sin(e * Math.PI) * arc, from2.z + (to.z - from2.z) * e);
    card.rotation.set(r0.x * (1 - e), r0.y + (rot.y - r0.y) * e, r0.z + (rot.z - r0.z) * e);
  });
  if (toField) {
    const key = keyOf(tp, tl, f.to.sequence);
    const old = shown.get(key);
    if (old) dropSlot(old);
    card.userData.key = key;
    const o = { key, p: tp, loc: tl, code: f.code, pos: f.to.position, card, holo: null, label: null };
    shown.set(key, o);
    if (tl === L.SZONE || !up) S.burst(to.x, 0.05, to.z, 24, [0.7, 0.8, 1], 0.9, 0.4);
    return;
  }
  if (tl === L.GRAVE || tl === L.REMOVED) S.burst(to.x, to.y + 0.05, to.z, 26, tl === L.REMOVED ? [0.8, 0.5, 1] : [0.7, 0.75, 1], 1, 0.6);
  S.disposeCard(card);
}

/* ---------- evocazioni ---------- */
/* la carta com'è adesso nel motore (materiali Xyz, frecce Link) */
function cardNow(key) { try { const r = M.cardAt(key); return r && r.c; } catch { return null; } }
async function doSummon(f) {
  let o = shown.get(f.key);
  const [p, loc] = parseKey(f.key);
  if (!o) { o = makeSlot(f.key, { code: f.code, position: 1 }); shown.set(f.key, o); if (o.holo) { o.holo.alive = false; S.showHolo(o.holo, 0); } }
  o.code = f.code;
  if (o.pos & 0xA) o.pos = 1;
  S.setFace(o.card, faceTex(f.code));
  const r = rotFor(p, o.pos, loc); o.card.rotation.set(0, r.y, r.z);
  if (!o.holo) {
    const [x, z] = posOf(f.key);
    o.holo = S.makeHolo(artTex(f.code), tintOf(f.code), x, z, holoOpts(p, f.code, f.key));
    o.holo.holo.userData.key = f.key;
    o.holo.card = o.card; o.holo.cardY = CT / 2;
    S.setHoloDim(o.holo, !!(o.pos & 0xC));
  }
  const h = o.holo, [x, z] = posOf(f.key), tint = tintOf(f.code);
  const ci = M.info(f.code), t = ci ? ci.data.type : 0;
  const big = M.isBoss(f.code) || f.how === 62;
  const boss = !!ci && (t & T.MONSTER) && (M.isBoss(f.code) || ci.data.level >= 7);
  if (boss && cinema()) await bossEntrance(f, p, x, z, h, tint);
  if (big || (t & (T.SYNCHRO | T.XYZ | T.FUSION | T.RITUAL | T.LINK))) S.punch(x, z, 0.74, 1.1);
  else if (ci && (t & T.MONSTER) && cinema()) S.punch(x, z, 0.82, 0.9);   // un po' più vicino: l'effetto dell'Attributo si vede
  // un effetto diverso per ogni tipo di evocazione
  const c = cardNow(f.key);
  if (t & T.SYNCHRO) { S.synchroStars(x, z, tint, ci.data.level); await S.wait(0.45); await S.synchroRings(x, z, tint); S.skyPillar(x, z, tint); }
  else if (t & T.XYZ) await S.xyzGalaxy(x, z, tint, c && c.overlayCards ? c.overlayCards.length : 2);
  else if (t & T.LINK) await S.linkCircuit(x, z, tint, c && c.link ? c.link.marker : ci.data.link_marker || 0);
  else if (t & T.FUSION) { S.magicCircle(x, z, tint, 1.8); await S.fusionSwirl(x, z, tint); S.flash(0.4); }
  else if (t & T.RITUAL) { S.magicCircle(x, z, [1, 0.5, 0.2], 1.8); await S.ritualFlames(x, z, tint); }
  else if ((t & T.PENDULUM) && f.how === 62) await S.pendulumArc(x, z, tint);
  else if (f.how === 62) { S.skyPillar(x, z, tint); await S.wait(0.35); }
  else if (ci && ci.data.level >= 5) { S.burst(x, 2.5, z, 60, [1, 1, 1], 1.5, 0.2); S.flash(0.3); }
  S.ring(x, z, tint, big ? 2.6 : 1.7);
  if (ci && (t & T.MONSTER)) S.attrFx(x, z, ci.data.attribute, tint, boss ? 1.35 : 1);
  S.burst(x, 0.05, z, big ? 140 : 70, tint, big ? 3 : 2, 0.6);
  S.shake(big ? 0.22 : 0.1);
  if (big) S.flash(0.5);
  await S.tween(0.9, k => S.showHolo(h, k));
  h.alive = true;
}
async function doFlip(key, code) {
  const o = shown.get(key);
  if (!o) return;
  const [p] = parseKey(key);
  o.code = code || o.code;
  S.setFace(o.card, faceTex(o.code));
  const loc = parseKey(key)[1], np = loc === L.MZONE && (o.pos & 0xC) ? 4 : 1;
  const r0 = o.card.rotation.clone(), r = rotFor(p, np, loc);
  o.pos = np;
  await S.tween(0.45, k => { const e = S.easeIO(k); o.card.rotation.set(0, r0.y + (r.y - r0.y) * e, r0.z + (r.z - r0.z) * e); o.card.position.y = CT / 2 + Math.sin(k * Math.PI) * 0.4; });
  const [x, z] = posOf(key);
  S.ring(x, z, tintOf(o.code), 1.4);
  decorate(o, null, false);
  if (o.holo && !o.holo.alive) { const h = o.holo; await S.tween(0.5, k => S.showHolo(h, k)); h.alive = true; }
}

/* ---------- catena ---------- */
async function doChain(f) {
  chainShown.push({ n: f.n, code: f.code, mine: f.mine, key: f.key, desc: f.desc, eff: effSnippet(f.code, f.desc), tg: pendingTg.get(f.n) || [] });
  pendingTg.delete(f.n);
  chainUI();
  const [p, loc] = parseKey(f.key), s = side(p), tint = tintOf(f.code);
  const o = shown.get(f.key);
  if (o && loc === L.SZONE) {
    const card = o.card;
    if (o.pos & 0xA) await doFlip(f.key, f.code);
    const [x, z] = posOf(f.key);
    const ty = (M.info(f.code) || { data: { type: 0 } }).data.type;
    const quick = !!(ty & T.SPELL) && !!(ty & TQ), counter = !!(ty & T.TRAP) && !!(ty & TCOUNTER);
    S.punch(x, z, quick || counter ? 0.72 : 0.8, 0.6);
    S.magicCircle(x, z, tint, 2.2);
    S.ring(x, z, tint, 2); S.flash(counter ? 0.6 : 0.35); S.shake(counter ? 0.3 : 0.1);
    if (quick) quickFx(x, z, tint, p);
    if (counter) counterFx(x, z, p);
    // la carta si alza, si raddrizza verso chi guarda e si accende una stella di luce dietro
    const lift = 0.9, tilt = 1.05 * s;
    await S.tween(quick ? 0.22 : 0.35, k => { const e = S.easeOut(k); card.position.y = CT / 2 + lift * e; card.rotation.x = tilt * e; card.scale.setScalar(1 + 0.25 * e); });
    S.flare(new THREE.Vector3(x, CT / 2 + lift, z - s * 0.08), S.mixWhite(tint, 0.3), counter ? 5 : 3.8, 0.8, f.n || 0);
    S.burst(x, lift, z, 70, tint, 1.8, 1);
    await S.wait(counter ? 0.55 : 0.4);
    await S.tween(0.3, k => { const e = S.easeIO(k); card.position.y = CT / 2 + lift * (1 - e); card.rotation.x = tilt * (1 - e); card.scale.setScalar(1 + 0.25 * (1 - e)); });
    return;
  }
  if (o && o.holo && o.holo.flat) {
    // solo carte: il mostro sul tavolo si alza un attimo e si accende
    const [x, z] = posOf(f.key), card = o.card;
    S.ring(x, z, tint, 2); S.burst(x, 0.4, z, 60, tint, 1.8, 1);
    await S.tween(0.5, k => { card.position.y = CT / 2 + Math.sin(k * Math.PI) * 0.35; });
    card.position.y = CT / 2;
    return;
  }
  if (o && o.holo) {
    const h = o.holo, [x, z] = posOf(f.key);
    h.mat.uniforms.uFlick.value = 0.8;
    S.ring(x, z, tint, 2); S.burst(x, 1.2, z, 60, tint, 1.8, 1);
    await S.tween(0.5, k => { h.glow.material.opacity = (0.55 + 0.6 * Math.sin(k * Math.PI)) * h.dim; });
    return;
  }
  // dal Cimitero, dalle bandite o dall'Extra Deck: il mucchio si accende (cerchio, colonna di luce) e la carta
  // si alza dal mucchio verso chi guarda, poi ci ritorna (niente scritta: basta il mucchio che si illumina)
  const pileLoc = { [L.GRAVE]: 'Cimitero', [L.REMOVED]: 'bandite', [L.EXTRA]: 'Extra Deck' }[loc];
  if (pileLoc) {
    const base = pileTop(p, loc), x = base.x, z = base.z;
    S.punch(x * 0.6, z * 0.8, 0.78, 0.9);
    S.magicCircle(x, z, tint, 2.4); S.skyPillar(x, z, tint); S.ring(x, z, tint, 2.2); S.flash(0.25);
    const card = S.makeCard(faceTex(f.code));
    card.position.copy(base); card.rotation.set(0, side(p) < 0 ? Math.PI : 0, 0);
    S.get().scene.add(card);
    const q0 = card.quaternion.clone(), q1 = S.camFacing(), b0 = base.clone();
    const top = new THREE.Vector3(x * 0.6, 1.25, z * 0.68);
    await S.tween(0.45, k => { const e = S.easeOut(k); card.position.lerpVectors(b0, top, e); card.quaternion.copy(q0).slerp(q1, e); card.scale.setScalar(1 + 0.45 * e); });
    S.flare(top.clone().setZ(top.z - 0.35), S.mixWhite(tint, 0.3), 3, 0.8, f.n || 0);   // dietro la carta: non copre l illustrazione
    S.burst(top.x, top.y, top.z, 70, tint, 1.8, 1);
    await S.wait(0.75);
    await S.tween(0.35, k => { const e = S.easeIO(k); card.position.lerpVectors(top, b0, e); card.quaternion.copy(q1).slerp(q0, e); card.scale.setScalar(1.45 - 0.45 * e); S.setOpacity(card, 1 - k * 0.6); });
    S.disposeCard(card);
    return;
  }
  // dalla mano (es. Ash Blossom): la carta appare sopra il campo di chi la attiva, senza cerchio magico
  // (il cerchio resta solo per le Magie/Trappole sul terreno)
  const card = S.makeCard(faceTex(f.code));
  card.position.set(0, 1.3, s * 1.1);
  card.rotation.set(1.0, 0, 0);
  card.scale.setScalar(1.5);
  S.setOpacity(card, 0);
  S.get().scene.add(card);
  await S.tween(0.25, k => { S.setOpacity(card, k); card.position.y = 1.0 + 0.3 * S.easeOut(k); });
  S.burst(0, 1.3, s * 1.1, 50, tint, 1.6, 1);
  await S.wait(0.55);
  await S.tween(0.25, k => S.setOpacity(card, 1 - k));
  S.disposeCard(card);
}
function chainUI() {
  const el = $('chain');
  if (!el) return;
  // sotto il nome, il bersaglio dell'effetto (carte coperte o in mano dell'avversario restano anonime)
  // sotto il nome: quale effetto è stato attivato e il bersaglio. Toccando l'anello si apre la carta con l'effetto evidenziato
  el.innerHTML = chainShown.map(l => `<div class="link${l.mine ? ' mine' : ''}${l.neg ? ' neg' : ''}" data-code="${l.code}" data-desc="${esc(String(l.desc ?? ''))}"><i>${l.n}</i><span>${esc(M.nameOf(l.code))}${l.eff ? `<em>⚡ ${esc(l.eff)}</em>` : ''}${l.tg && l.tg.length ? `<small>🎯 ${esc(l.tg.join(', '))}</small>` : ''}</span></div>`).join('');
  el.querySelectorAll('.link').forEach(b => { b.onclick = () => UIx.showCode(+b.dataset.code, b.dataset.desc); });
}
/* bersagli arrivati prima dell'anello della catena a cui appartengono */
const pendingTg = new Map();
function addTarget(n, label) {
  const l = chainShown.find(x => x.n === n);
  const list = l ? l.tg : (pendingTg.get(n) || pendingTg.set(n, []).get(n));
  if (!list.includes(label)) list.push(label);
  if (l) chainUI();
}
/* BERSAGLIO: mirino + freccia "BERSAGLIO" sopra la carta presa di mira e raggio ad arco dalla carta che attiva.
   Resta acceso finché l'anello della catena non si risolve (o la carta lascia il campo), così si capisce sempre
   chi è il bersaglio; blu = sei tu a prendere di mira, rosso = l'avversario */
let marks = [];
function stopMarks(test) { marks = marks.filter(m => { if (!test(m)) return true; m.h.stop(); return false; }); }
async function doTarget(f) {
  if (f.link && f.label) addTarget(f.link, f.label);
  const link = f.hold ? chainShown.find(l => l.n === f.link) : null;
  const tint = (link ? link.mine : f.mine) ? [0.45, 0.8, 1] : [1, 0.3, 0.38];   // colore di chi prende di mira
  if (!f.key) return floatTarget(f);
  const t = whereIs(f.key, f.mine);
  const at = t.kind === 'holo' ? t.at.clone().setY(t.at.y + 0.95) : t.at.clone().setY(0.62);
  let from = null;
  // freccia solo da una carta sul campo: attivata da mano, Cimitero o bandite → solo il mirino sul bersaglio
  const fromLoc = link && link.key ? +link.key.split('|')[1] : 0;
  if (link && link.key && link.key !== f.key && (fromLoc === L.MZONE || fromLoc === L.SZONE)) {
    const b = whereIs(link.key, link.mine);
    from = b.kind === 'card' ? b.at.clone().setY(0.2) : b.at.clone();
  }
  stopMarks(m => m.key === f.key);
  const h = S.targetMark(at, from, tint);
  marks.push({ key: f.key, n: f.hold ? f.link : -1, h });
  if (!f.hold) setTimeout(() => stopMarks(m => m.h === h), 1800);   // scelta durante la risoluzione: si vede e poi sparisce
  const [x, z] = posOf(f.key);
  S.reticle(x, z, tint);
  if (t.o && t.o.holo) t.o.holo.mat.uniforms.uFlick.value = 0.6;
  return S.wait(0.6);
}
/* bersaglio fuori dal campo (Cimitero, bandite, Extra Deck, mano): solo un mirino rosso sopra il mucchio con la
   freccia "BERSAGLIO" (la carta non si sposta); resta finché l'anello non si risolve */
function floatTarget(f) {
  const loc = f.loc, p = f.p;
  if (p === undefined || ![L.GRAVE, L.REMOVED, L.EXTRA, L.HAND, L.DECK].includes(loc)) return S.wait(0.1);
  const tint = [1, 0.25, 0.32];
  const base = loc === L.HAND ? new THREE.Vector3(0, 0.02, side(p) * 2.9) : pileTop(p, loc);
  const k = keyOf(p, loc, f.seq);
  stopMarks(m => m.key === k);
  const h = S.targetMark(base.clone().setY(base.y + 0.62), null, tint, base.y + 0.02);
  marks.push({ key: k, n: f.hold ? f.link : -1, h });
  if (!f.hold) setTimeout(() => stopMarks(m => m.h === h), 1800);
  S.ring(base.x, base.z, tint, 1.6, base.y + 0.02);
  return S.wait(0.5);
}
/* testo breve dell'effetto attivato (per l'anello della catena) */
function effSnippet(code, desc) {
  try {
    const h = M.effectHighlight(code, desc);
    if (!h || !h.range) return h && h.hint ? h.hint : '';
    const t = h.text.slice(h.range.s, h.range.e).replace(/\s+/g, ' ').trim();
    return t.length > 90 ? t.slice(0, 88) + '…' : t;
  } catch { return ''; }
}
/* negate a tema ghiaccio: raggio gelido dalla carta che nega → blocco di ghiaccio che imprigiona la carta negata,
   si crepa e va in frantumi; banner azzurro e anello della catena congelato */
function whereIs(key, mine) {
  const o = key && shown.get(key);
  if (o && o.holo && !o.holo.flat) return { o, at: o.holo.g.position.clone(), kind: 'holo' };
  if (o && o.card) { const [x, z] = posOf(key); return { o, at: new THREE.Vector3(x, 0.02, z), kind: 'card' }; }
  return { o: null, at: new THREE.Vector3(0, 1.3, side(mine ? me : 1 - me) * 1.1), kind: 'float' };
}
async function doNegate(f) {
  const t = whereIs(f.key, f.mine);
  const l = chainShown.find(x => x.n === f.n);
  if (l) { l.neg = true; chainUI(); }
  // la carta negata che non è sul campo (mano, Cimitero…) appare sopra il campo di chi l'ha attivata
  let float = null;
  if (t.kind === 'float') {
    float = S.makeCard(faceTex(f.code));
    float.position.copy(t.at); float.quaternion.copy(S.camFacing()); float.scale.setScalar(f.nome ? 1.9 : 1.5); S.setOpacity(float, 0);
    S.get().scene.add(float);
    await S.tween(0.2, k => S.setOpacity(float, k));
  }
  // 1. il colpo: un raggio gelido dalla carta che nega
  const hit = t.kind === 'holo' ? t.at : t.kind === 'card' ? t.at.clone().setY(0.15) : t.at;
  if (f.by) {
    const b = whereIs(f.by.key, f.by.mine);
    const from = b.kind === 'card' ? b.at.clone().setY(0.35) : b.at;
    S.bolt(from, hit, S.ICE); S.bolt(from, hit, [1, 1, 1]);
    for (let i = 0; i < 16; i++) { const k = i / 15; S.emit(from.x + (hit.x - from.x) * k, from.y + (hit.y - from.y) * k + Math.sin(k * Math.PI) * 0.5, from.z + (hit.z - from.z) * k, (Math.random() - 0.5) * 0.3, 0.1, (Math.random() - 0.5) * 0.3, 0.7, [0.85, 0.95, 1]); }
    await S.wait(0.28);
  }
  negBanner(f);
  // 2. il ghiaccio: la telecamera si avvicina, il blocco cresce e imprigiona la carta
  S.punch(t.at.x, t.at.z, 0.72, 1.2);
  const h = t.kind === 'holo' && t.o.holo;
  const face = t.kind === 'card' ? t.o.card.material[2] : float ? float.material[2] : null;
  if (h) { h.hold = true; S.tween(0.4, k => { h.mat.uniforms.uIce.value = k; }); }
  if (face) S.tween(0.4, k => { face.color.setRGB(1 - 0.35 * k, 1 - 0.15 * k, 1); });
  // il blocco (verticale) si gira verso chi guarda; quello sulla Magia/Trappola è steso come la carta
  const cp = S.get().cam.position, toCam = Math.atan2(cp.x - t.at.x, cp.z - t.at.z);
  let opts;
  if (h) opts = [new THREE.Vector3(t.at.x, 0.02, t.at.z), { w: 1.25 * h.s, h: t.at.y + 0.75 * h.s, d: 0.55, yaw: toCam }];
  else if (t.kind === 'card') opts = [t.at, { w: S.CW * 1.35, h: 0.16, d: S.CH * 1.25, flat: true, yaw: t.o.card.rotation.y }];
  else {
    const q = S.get().cam.quaternion.clone(), up = new THREE.Vector3(0, 1, 0).applyQuaternion(q);
    opts = [t.at.clone().addScaledVector(up, f.nome ? -1.07 : -0.85), { w: f.nome ? 1.55 : 1.25, h: f.nome ? 2.15 : 1.7, d: 0.35, quat: q }];
  }
  await S.freeze(opts[0], Object.assign(opts[1], {
    onFrozen: () => { if (float && f.resta) S.setGray(float, 1); },   // sotto il ghiaccio è già grigia: il colore non torna
    onShatter: () => {
      if (h) { h.mat.uniforms.uFlick.value = 1; h.hold = false; S.tween(0.7, k => { h.mat.uniforms.uIce.value = 1 - k; }); }
      if (face) S.tween(0.7, k => { face.color.setRGB(0.65 + 0.35 * k, 0.85 + 0.15 * k, 1); });
    }
  }));
  if (float && f.resta) return float;   // Mind Scan: la carta non sparisce, resta negata
  if (float) { await S.tween(0.25, k => S.setOpacity(float, 1 - k)); S.disposeCard(float); }
}
/* ---------- nome dichiarato e negato (Mind Scan) ----------
   la carta dichiarata appare, viene congelata, diventa grigia e si appoggia in piccolo sulla carta che la nega;
   resta lì finché dura la negazione. Tutte le copie che vedi (campo, mani, Cimitero) diventano grigie */
let nomi = [], nomiPronti = [];      // nomi negati adesso / quelli validi a fine animazioni
const minis = new Map();             // carta che nega → { card, code }
const MINI = 0.74;
let targaTex = null;
function targaNeg() {   // striscia «NEGATA» sulla carta piccola
  if (!targaTex) { const c = document.createElement('canvas'); c.width = 256; c.height = 72; const g = c.getContext('2d'); g.fillStyle = 'rgba(8,34,60,.94)'; g.fillRect(0, 0, 256, 72); g.fillStyle = '#a9e2ff'; g.fillRect(0, 0, 256, 5); g.fillRect(0, 67, 256, 5); g.font = '700 46px Inter,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#f2fbff'; g.fillText('NEGATA', 128, 38); targaTex = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(S.CW * 1.04, S.CW * 0.29), new THREE.MeshBasicMaterial({ map: targaTex, transparent: true }));
  m.rotation.x = -Math.PI / 2; m.position.set(0, CT / 2 + 0.004, S.CH * 0.1); return m;
}
function posaMini(key, code, card) {
  togliMini(key, true);
  if (!card) { card = S.makeCard(faceTex(code)); S.get().scene.add(card); S.setGray(card, 1); }
  const [x, z] = posOf(key);
  card.quaternion.identity(); card.position.set(x, 0.07, z); card.scale.setScalar(MINI);
  if (!card.children.some(c => c.userData.targa)) { const t = targaNeg(); t.userData.targa = true; card.add(t); }
  card.userData.key = key; card.userData.nome = code;
  minis.set(key, { card, code });
}
function togliMini(key, subito) {
  const m = minis.get(key); if (!m) return;
  minis.delete(key);
  const via = () => S.disposeCard(m.card);
  if (subito) return via();
  S.tween(0.4, k => { S.setOpacity(m.card, 1 - k); m.card.position.y = 0.07 + k * 0.4; }).then(via);
}
async function doNomeNeg(f) {
  const float = await doNegate({ code: f.code, key: null, mine: f.mine, n: -1, nome: true, resta: true, by: { key: f.key, code: f.by, mine: f.mine } });
  if (!nomiPronti.some(n => n.key === f.key && n.code === f.code)) { S.disposeCard(float); return; }   // già finita
  // il gelo salta sulle copie già sul campo, che diventano grigie
  nomi = nomiPronti;
  for (const [k, o] of shown) if (o.code && !(o.pos & 0xA) && M.nomeNegato(o.code, nomi)) {
    const [x, z] = posOf(k), a = new THREE.Vector3(x, 0.2, z);
    S.bolt(float.position, a, S.ICE); S.burst(x, 0.25, z, 40, [0.85, 0.95, 1], 1.4, 1); S.ring(x, z, S.ICE, 1.3);
    setNeg(o, { status: 0, position: o.pos, code: o.code });
  }
  if (D && D.state) segnaNomi(D.state, true);
  await S.wait(0.35);
  // la carta scende e si appoggia sulla carta che la nega
  const p0 = float.position.clone(), q0 = float.quaternion.clone(), s0 = float.scale.x, [x, z] = posOf(f.key), p1 = new THREE.Vector3(x, 0.07, z), q1 = new THREE.Quaternion();
  await S.tween(0.55, k => { const e = S.easeIO(k); float.position.lerpVectors(p0, p1, e); float.position.y += Math.sin(k * Math.PI) * 0.4; float.quaternion.copy(q0).slerp(q1, e); float.scale.setScalar(s0 + (MINI - s0) * e); });
  posaMini(f.key, f.code, float); S.ring(x, z, S.ICE, 1.2);
}
/* grigio sulle copie nelle mani; soloMani: durante l'animazione la carta piccola arriva dopo */
function segnaNomi(st, soloMani) {
  document.querySelectorAll('#hand .hcard, #ohand .oc').forEach(b => {
    const [p, , i] = (b.dataset.k || '-1|0|0').split('|').map(Number), c = p >= 0 && st[p].hand[i];
    b.classList.toggle('negnome', !!(c && M.nomeNegato(c.code, nomi)));
  });
  // riquadro leggibile a lato: la carta vera, grigia, con chi la nega (si tocca per leggerla)
  const el = $('nomineg'), sig = nomi.map(n => n.key + n.code).join(',');
  if (el.dataset.sig !== sig) {
    el.dataset.sig = sig;
    el.innerHTML = nomi.map(n => `<button data-code="${n.code}" title="${esc(M.nameOf(n.code))}: effetti negati da ${esc(M.nameOf(n.by))}"><img src="${M.imgS(n.code)}" alt="${esc(M.nameOf(n.code))}"><b>❄ Negata</b><small>${esc(M.nameOf(n.by))}</small></button>`).join('');
  }
  if (soloMani) return;
  for (const [k, m] of [...minis]) if (!nomi.some(n => n.key === k && n.code === m.code)) togliMini(k);
  for (const n of nomi) if (!minis.has(n.key)) posaMini(n.key, n.code);
}
function negBanner(f) {
  const b = document.createElement('div');
  b.className = 'banner neg' + (f.nome ? ' nome' : '');
  b.dataset.ice = '1';
  b.innerHTML = `<b>❄ ${f.nome ? 'Effetti negati' : f.act ? 'Attivazione negata' : 'Effetto negato'}</b><small>${esc(M.nameOf(f.code))}${f.by ? ' · da ' + esc(M.nameOf(f.by.code)) : ''}</small>`;
  document.querySelectorAll('#stage .banner').forEach(o => o.remove());
  $('stage').appendChild(b);
  setTimeout(() => b.remove(), 1300);
}

/* ---------- battaglia ---------- */
async function doAttack(f) {
  const o = shown.get(f.key);
  if (!o || !o.holo) return;
  const h = o.holo, s = side(f.attacker);
  const t = f.tkey && shown.get(f.tkey);
  const to = t && t.holo ? t.holo.base.clone() : f.tkey ? new THREE.Vector3(...(() => { const [x, z] = posOf(f.tkey); return [x, 0.6, z]; })()) : new THREE.Vector3(0, 1.1, -s * 3.0);
  const dir = to.clone().sub(h.base).normalize();
  if (f.lethal && cinema()) finisherArm(o, h, f);
  if (f.tkey) { const [x, z] = posOf(f.tkey); S.reticle(x, z, [1, 0.35, 0.4], 1.4); }
  h.hold = true;
  await S.tween(0.3, k => { h.off.copy(dir).multiplyScalar(-0.35 * S.easeOut(k)); h.mat.uniforms.uFlick.value = 0.4 * k; });
  atk = { h, to, dir, tkey: f.tkey, tint: h.tint, direct: !f.tkey, s, code: o.code };
}
async function doStrike() {
  if (!atk) return;
  if (fin && !fin.struck && fin.f && !ancoraLetale(fin.f)) endFin();
  if (fin && !fin.struck) return ultimate();
  const { h, to, dir } = atk;
  const from = h.base.clone(), start = h.off.clone(), end = to.clone().sub(from).sub(dir.clone().multiplyScalar(0.55));
  S.punch((from.x + to.x) / 2, (from.z + to.z) / 2, 0.84, 0.25);
  await S.tween(0.18, k => { h.off.lerpVectors(start, end, S.easeIn(k)); S.emit(from.x + h.off.x, from.y + h.off.y - 0.3, from.z + h.off.z, 0, 0.2, 0, 0.4, h.tint); });
  const hit = from.clone().add(h.off);
  if (h.flat) hit.y = 0.4;   // solo carte: il colpo è all'altezza delle carte
  S.flash(atk.direct ? 0.9 : 0.6); S.shake(atk.direct ? 0.45 : 0.3);
  S.burst(hit.x, hit.y, hit.z, 150, S.mixWhite(h.tint, 0.3), 3.3, 1);
  { const ai = atk.code && M.info(atk.code); if (ai) S.attrFx(atk.direct ? hit.x : to.x, atk.direct ? hit.z : to.z, ai.data.attribute, h.tint, 0.8, true); }
  if (atk.tkey) { const [x, z] = posOf(atk.tkey); S.ring(x, z, [1, 0.4, 0.4], 2); const t = shown.get(atk.tkey); if (t && t.holo) t.holo.mat.uniforms.uFlick.value = 1; }
  await atkBack();
}
async function atkBack() {
  if (fin && !fin.struck) endFin();
  if (!atk) return;
  const { h } = atk; atk = null;
  const back = h.off.clone();
  await S.tween(0.35, k => { h.off.copy(back).multiplyScalar(1 - S.easeIO(k)); h.mat.uniforms.uFlick.value = 0.4 * (1 - k); });
  h.off.set(0, 0, 0); h.hold = false;
}

/* ---------- Life Points ---------- */
async function lpChange(lp) {
  const jobs = [];
  let ko = -1, koDa = 0;
  const visto = !!(fin && fin.visto);
  for (const p of [0, 1]) {
    const from = lpShown[p], to = lp[p];
    if (from === to) continue;
    lpShown[p] = to;
    if (to <= 0 && from > 0) {   // a zero: conto e parola sono un'unica sequenza (finalKO)
      koDa = from; ko = ko >= 0 ? 2 : p; $(p === me ? 'lpMe' : 'lpOpp').textContent = visto ? 0 : from;
      if (!visto) { hurt(1); if (rpSpeed <= 2) A.play('damage', { big: 1 }); }
      continue;
    }
    const s = side(p), at = S.toScreen(new THREE.Vector3(0, 0.6, s * 1.6)), dmg = from - to, heal = to > from;
    // il numero dei danni "esplode": più è grande il colpo, più è grande il numero, la scossa e il lampo rosso ai bordi
    const big = Math.min(1, Math.abs(dmg) / 3000);
    const el = document.createElement('div');
    el.className = 'dmg' + (heal ? ' heal' : '') + (big > 0.5 ? ' big' : '');
    el.style.setProperty('--k', (1 + big * 0.9).toFixed(2));
    el.textContent = (heal ? '+' : '−') + Math.abs(dmg);
    if ($('game').classList.contains('cine')) { const st = $('stage').getBoundingClientRect(); el.style.left = st.width / 2 + 'px'; el.style.top = st.height * 0.62 + 'px'; }
    else { el.style.left = at.x + 'px'; el.style.top = at.y + 'px'; }
    document.body.appendChild(el); setTimeout(() => el.remove(), 1600);
    if (!heal) {
      S.burst(0, 0.5, s * 1.6, 30 + Math.round(big * 90), [1, 0.35, 0.4], 1.5 + big * 2, 1);
      if (dmg >= 500) S.shake(0.08 + big * 0.3);
      hurt(big);
    } else S.burst(0, 0.5, s * 1.6, 40, [0.45, 1, 0.65], 1.2, 1.4);
    if (rpSpeed <= 2) A.play(heal ? 'heal' : 'damage', { big });
    const lpEl = $(p === me ? 'lpMe' : 'lpOpp');
    lpEl.classList.remove('hit'); void lpEl.offsetWidth; if (!heal) { lpEl.classList.add('hit'); setTimeout(() => lpEl.classList.remove('hit'), 700); }
    jobs.push(S.tween(to <= 0 ? 1.1 : 0.7, k => { lpEl.textContent = Math.round(from + (to - from) * S.easeOut(k)); }));
  }
  await Promise.all(jobs);
  if (ko >= 0) await finalKO(ko, koDa, visto);
  else if (fin && fin.struck && jobs.length) endFin();   // danno arrivato ma non letale: si chiude la scena
}
/* ---------- colpo finale: una "mossa finale" da cinema ----------
   alla dichiarazione dell'attacco letale: solo tensione (mirino, battito ai bordi), l'attacco può ancora essere annullato.
   quando il colpo va a segno:
   1) bande nere, scena scura, telecamera dal basso davanti al mostro che cresce, aura di fiamme, fulmini, energia che converge
   2) stacco con l'illustrazione in alta risoluzione su una fascia diagonale con linee di velocità e il nome del mostro
   3) inquadratura da dietro le spalle: sfera di energia che si carica, sfasamento dei colori
   4) raggio di energia verso il bersaglio, scia radiale sullo schermo
   5) impatto: fotogrammi in bianco e nero invertiti (da anime), cupola di esplosione, onde d'urto, detriti, fermo immagine
   6) K.O.: il riquadro dei Life Points va in frantumi, campo senza colore, telecamera che gira, VITTORIA/SCONFITTA con raggi di luce */
let fin = null;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
function cine(on, bars = on) { const g = $('game'); if (g) { g.classList.toggle('cine', on); g.classList.toggle('bars', bars); } }
function overlay(cls, html = '', ms = 0) {
  const el = document.createElement('div');
  el.className = cls; el.innerHTML = html;
  $('stage').appendChild(el);
  if (ms) setTimeout(() => el.remove(), ms);
  return el;
}
const artHD = code => M.imgArt(code);
function finisherArm(o, h, f) {
  const mine = f.attacker === me;
  fin = { mine, h, f, code: o.code, glow0: h.glow.material.opacity, atk: (() => { const c = D.state && D.state[f.attacker] && D.state[f.attacker].m[parseKey(f.key)[2]]; return c && c.attack; })() };
  new Image().src = artHD(o.code);   // l'illustrazione grande arriva prima dello stacco
  if (conScena()) Finali.prepara(artUrlOf(o.code));
  overlay('beat' + (mine ? ' mine' : ' opp'), '', 1600);
  const [x, z] = posOf(f.key);
  S.punch(x, z, 0.75, 0.5);
}
/* stacco con l'illustrazione */
function cutIn() {
  const nm = esc(M.nameOf(fin.code)), url = artHD(fin.code), alt = artUrlOf(fin.code);
  return overlay('cutin ' + (fin.mine ? 'mine' : 'opp'), `
    <div class="ci-stripe a"></div><div class="ci-stripe b"></div>
    <div class="ci-band"><div class="ci-art" style="background-image:url('${url}'),url('${alt}')"></div><div class="ci-lines"></div><div class="ci-shade"></div></div>
    <div class="ci-txt"><small>${fin.mine ? 'Colpo finale' : "Colpo finale dell'avversario"}</small><b>${nm}</b>${fin.atk != null ? `<em>ATK ${fin.atk}</em>` : ''}</div>`);
}
/* entrata dei boss (Livello 7 o più, Extra Deck, Rituali, ATK 2800+): stacco corto con l'illustrazione */
const SUMMON_KIND = [[T.SYNCHRO, 'Evocazione Synchro'], [T.XYZ, 'Evocazione Xyz'], [T.LINK, 'Evocazione Link'], [T.FUSION, 'Evocazione Fusion'], [T.RITUAL, 'Evocazione Rituale']];
const bossCode = code => { const ci = M.info(code); return !!ci && !!(ci.data.type & T.MONSTER) && (M.isBoss(code) || ci.data.level >= 7); };
async function bossEntrance(f, p, x, z, h, tint) {
  const mine = p === me, ci = M.info(f.code), t = ci.data.type;
  const kind = (SUMMON_KIND.find(([b]) => t & b) || [0, f.how === 62 ? 'Evocazione Pendulum' : 'Evocazione'])[1];
  const lv = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
  const el = overlay('cutin mini ' + (mine ? 'mine' : 'opp'), `
    <div class="ci-stripe a"></div><div class="ci-stripe b"></div>
    <div class="ci-band"><div class="ci-art" style="background-image:url('${artHD(f.code)}'),url('${artUrlOf(f.code)}')"></div><div class="ci-lines"></div><div class="ci-shade"></div></div>
    <div class="ci-txt"><small>${mine ? kind : kind + " dell'avversario"}</small><b>${esc(M.nameOf(f.code))}</b><em>${lv} · ATK ${ci.data.attack < 0 ? '?' : ci.data.attack}</em></div>`);
  S.punch(x, z, 0.7, 0.8);
  S.flash(0.3);
  await S.wait(1.0);
  el.classList.add('out'); setTimeout(() => el.remove(), 260);
  await S.wait(0.12);
}
/* Magia Rapida: linee di velocità, fulmini, etichetta */
function quickFx(x, z, tint, p) {
  overlay('stbadge quick ' + (p === me ? 'mine' : 'opp'), '<b>⚡ Magia Rapida</b>', 1100);
  overlay('qlines', '', 650);
  for (let i = 0; i < 3; i++) setTimeout(() => S.bigBolt(new THREE.Vector3(x + (Math.random() - 0.5) * 1.6, 4, z + (Math.random() - 0.5) * 1.2), new THREE.Vector3(x, CT, z), [0.5, 1, 0.8]), i * 90);
}
/* Trappola Contro: timbro rosso, doppia onda, colori sfasati per un attimo */
function counterFx(x, z, p) {
  overlay('stbadge counter ' + (p === me ? 'mine' : 'opp'), '<b>⛔ Contro-Trappola</b>', 1300);
  S.shockwave(x, z, [1, 0.2, 0.3], 7, 0.9, 0.12);
  setTimeout(() => S.shockwave(x, z, [1, 0.5, 0.6], 10, 1.1, 0.06), 150);
  S.screenFx(0.01, 0);
  S.tween(0.5, k => S.screenFx(0.01 * (1 - k), 0)).then(() => { if (!fin) S.screenFx(0, 0); });
}
/* fotogrammi d'impatto da anime: bianco e nero invertiti per un istante */
function impactFrames() {
  if (S.reduce) return;
  const c = $('c'), seq = ['invert(1) grayscale(1) contrast(3)', 'grayscale(1) contrast(5) brightness(1.5)', 'invert(1) grayscale(1) contrast(3)', ''];
  c.style.transition = 'none';
  seq.forEach((f, i) => setTimeout(() => { c.style.filter = f; if (i === seq.length - 1) setTimeout(() => { c.style.transition = ''; }, 50); }, i * 65));
}
function screenAt(v) { const p = S.toScreen(v), st = $('stage').getBoundingClientRect(); return [p.x / st.width, 1 - p.y / st.height]; }
/* scene dei colpi finali (js/finali.js): ognuna solo sul suo terreno sperimentale. Si spengono dalle Impostazioni (terrFinale).
   Mentre si registra il video del replay resta il finale normale, perché il video copia la tela del campo */
function conScena() { const t = S.terrenoInUso(); return t && Finali.CAMPI.includes(t.nome) && M.getSettings().terrFinale !== false && !S.registra() ? t : null; }
/* l'attacco è ancora letale? tra la dichiarazione e il colpo gli ATK possono essere cambiati */
function ancoraLetale(f) {
  if (D.over || D.lp[1 - f.attacker] <= 0) return true;
  const c = k => { const [p, , seq] = parseKey(k); return { controller: p, sequence: seq }; };
  return M.predictLethal({ card: c(f.key), target: f.tkey ? c(f.tkey) : null });
}
/* le carte sul campo, viste da chi attacca (se vince la CPU il campo si gira): { x, z, ry, img } senza la carta che attacca */
function carteInCampo(att) {
  const v = side(att), l = [], metti = (x, z, ry, img) => l.push({ x: x * v, z: z * v, ry: ry + (v < 0 ? Math.PI : 0), img });
  for (const o of shown.values()) {
    if (o.key === fin.f.key) continue;
    const [x, z] = posOf(o.key), su = o.pos & 0x5, def = o.loc === L.MZONE && (o.pos & 0xC), t = su && o.code ? faceTex(o.code) : null;
    metti(x, z, (side(o.p) < 0 ? Math.PI : 0) + (def ? Math.PI / 2 : 0), t && t.image);
  }
  for (const [k, q] of piles) { const [p, loc] = parseKey(k); if (q.count > 0 && (loc === L.DECK || loc === L.EXTRA)) metti(...spot(side(p), loc, 0), side(p) < 0 ? Math.PI : 0, null); }
  return l;
}
async function scenaFinale() {
  const t = conScena(), f = fin.f, d0 = D;
  if (!t) return false;
  const ok = await Finali.gioca({ campo: t.nome, modern: t.modern, lp: lpShown[1 - f.attacker], faccia: faceTex(fin.code).image, dorso: S.retroImg(), tipo: fin.mine ? 'won' : 'lost', certo: () => d0.over || d0.lp[1 - f.attacker] <= 0, art: artUrlOf(fin.code), riserva: artTex(fin.code).image,
    carte: carteInCampo(f.attacker), bassa: S.qualityInfo().level === 'bassa', suono: n => { if (rpSpeed <= 2) A.play(n, { big: 1 }); }, copri: S.copri });
  if (D !== d0 || !fin) return true;   // duello chiuso nel frattempo
  if (!ok) return false;
  if (ok === 'esito') fin.visto = true;   // VITTORIA/SCONFITTA già mostrata dentro la scena
  const f0 = fin; setTimeout(() => { if (fin === f0 && !fin.ko) endFin(); }, 6000);   // danno annullato all'ultimo: si torna al duello
  await atkBack();
  return true;
}
async function ultimate() {
  fin.struck = true;
  if (await scenaFinale()) return;
  const { h, to } = atk, tint = h.tint, s = atk.s, P = h.base.clone(), white = S.mixWhite(tint, 0.5);
  const dirXZ = V3(to.x - P.x, 0, to.z - P.z).normalize();
  cine(true);
  const dim = overlay('cdim ' + (fin.mine ? 'mine' : 'opp'));
  const s0 = h.s;
  h.hold = true;
  // 1) telecamera dal basso davanti al mostro, che cresce avvolto dalle fiamme
  const side3 = V3(-dirXZ.z, 0, dirXZ.x);
  const front = P.clone().add(dirXZ.clone().multiplyScalar(9)).add(side3.clone().multiplyScalar(2.2)).setY(0.7);
  S.camTo(front, V3(P.x, P.y + 0.4, P.z), 0.8, 0.95);   // da lontano con lo zoom stretto: il mostro è grande ma non deformato
  const au = S.aura(P.x, P.z, tint, 0.8 * s0, 3.2);
  S.converge(P.x, P.y, P.z, tint, 1.6, 340);
  S.magicCircle(P.x, P.z, tint, 2.6);
  const bolts = setInterval(() => { const a = Math.random() * 6.28, r = 1.2 + Math.random(); S.bigBolt(V3(P.x + Math.cos(a) * r, 0.05, P.z + Math.sin(a) * r), V3(P.x, P.y + 0.2, P.z), white); S.shake(0.05); }, 150);
  S.tween(0.9, k => { const e = S.easeOut(k); h.face = e; h.s = s0 * (1 + 0.25 * e); au.set(0.7 * e); h.glow.material.opacity = fin.glow0 * (1 + 0.6 * e); h.mat.uniforms.uFlick.value = 0.15 * e; });
  await S.wait(0.65);
  // 2) stacco con l'illustrazione (la scena continua a caricarsi sotto)
  const ci = cutIn();
  S.camTo(front.clone().lerp(V3(P.x, P.y, P.z), 0.1), V3(P.x, P.y + 0.5, P.z), 1.4, 0.84);
  await S.wait(1.35);
  ci.classList.add('out'); setTimeout(() => ci.remove(), 400);
  S.flash(0.8);
  // 3) da dietro le spalle: la sfera di energia si carica davanti al mostro
  const shoulder = P.clone().sub(dirXZ.clone().multiplyScalar(6.8)).add(side3.clone().multiplyScalar(3.6)).setY(P.y + 3.4);
  const mid = V3((P.x + to.x) / 2, 0.6, (P.z + to.z) / 2);
  await S.camTo(shoulder, mid, 0, 1.05);
  S.camTo(shoulder.clone().add(dirXZ.clone().multiplyScalar(1.2)).setY(P.y + 3.0), mid, 0.75, 0.92);
  const oP = P.clone().add(dirXZ.clone().multiplyScalar(0.75 * s0)).setY(P.y + 0.15);
  const ob = S.orb(oP, tint);
  S.converge(oP.x, oP.y, oP.z, white, 0.6, 220);
  await S.tween(0.7, k => { const e = S.easeIn(k); ob.set(0.6 + e * 0.9, 0.15 + e * 0.75); S.screenFx(0.005 * e, 0, 0.5, 0.5); if (Math.random() < 0.5) S.shake(0.03 + 0.08 * e); });
  clearInterval(bolts);
  // 4) il raggio parte
  const tP = V3(to.x, Math.max(0.35, to.y), to.z);
  const bm = S.beam(oP, tP, tint);
  const [sx, sy] = screenAt(tP);
  S.shake(0.5); S.flash(0.7);
  await S.tween(0.32, k => { const e = S.easeOut(k); bm.set(1.4, 0.1 + 0.7 * e); S.screenFx(0.008, 0.3 * e, sx, sy); for (let i = 0; i < 4; i++) S.emit(oP.x + (tP.x - oP.x) * Math.random(), oP.y + (tP.y - oP.y) * Math.random(), oP.z + (tP.z - oP.z) * Math.random(), (Math.random() - 0.5) * 2, Math.random() * 2, (Math.random() - 0.5) * 2, 0.6, white); });
  // 5) impatto
  impactFrames();
  S.flash(1.8); S.shake(0.9);
  // ripresa larga e alta da dietro il mostro: lui in primo piano, l'esplosione davanti; poi la telecamera arretra piano
  const wide = P.clone().sub(dirXZ.clone().multiplyScalar(3.2)).add(side3.clone().multiplyScalar(2.4)).setY(5.2);
  const wl = V3(tP.x * 0.8 + P.x * 0.2, 0.5, tP.z * 0.8 + P.z * 0.2);
  S.camTo(wide, wl, 0, 1.0);
  S.camTo(wide.clone().sub(dirXZ.clone().multiplyScalar(1.6)).setY(6.4), wl, 2.6, 1.05, S.easeOut);
  S.finalBlast(tP, tint);
  S.shockwave(tP.x, tP.z, [1, 1, 1], 8, 0.8, 0.05);
  setTimeout(() => S.shockwave(tP.x, tP.z, tint, 15, 1.5, 0.06), 140);
  S.burst(tP.x, tP.y, tP.z, 380, white, 4.8, 1.2);
  S.burst(tP.x, 0.2, tP.z, 200, [1, 0.8, 0.45], 3.2, 0.9);
  S.shards(tP, tint, 40, 1.4);
  if (atk.tkey) { const t = shown.get(atk.tkey); if (t && t.holo) t.holo.mat.uniforms.uFlick.value = 1; }
  S.screenFx(0.012, 0.45, sx, sy);
  await S.hitStop(340);
  // il raggio si spegne, il mostro torna normale
  S.tween(0.6, k => { bm.set(1.4 * (1 - k), 0.8 * (1 - k * 0.7)); ob.set(1.5 * (1 - k), 0.9 * (1 - k)); S.screenFx(0.012 * (1 - k), 0.45 * (1 - k), sx, sy); }).then(() => { bm.dispose(); ob.dispose(); S.screenFx(0, 0); });
  S.tween(0.8, k => { const e = S.easeIO(k); h.s = s0 * (1 + 0.25 * (1 - e)); h.face = 1 - e; au.set(0.7 * (1 - e)); h.glow.material.opacity = fin.glow0 * (1 + 0.6 * (1 - e)); }).then(() => { au.dispose(); h.s = s0; h.face = 0; h.glow.material.opacity = fin.glow0; });
  await S.wait(0.7);
  dim.classList.add('out'); setTimeout(() => dim.remove(), 600);
  const f0 = fin; setTimeout(() => { if (fin === f0 && !fin.ko) endFin(); }, 6000);   // danno ridotto o annullato: la scena si chiude da sola
  await atkBack();
}
function endFin() {
  if (!fin) return;
  if (fin.h && fin.h.glow && fin.glow0 != null) fin.h.glow.material.opacity = fin.glow0;
  fin = null;
  cine(false);
  S.camFree(1.0);
  S.screenFx(0, 0);
}
/* il riquadro dei Life Points va in frantumi */
function shatterLP(el) {
  if (!el || S.reduce) return;
  const r = el.getBoundingClientRect(), cx = r.width / 2, cy = r.height / 2;
  const pts = [[0, 0], [r.width * 0.4, 0], [r.width, 0], [r.width, r.height * 0.55], [r.width, r.height], [r.width * 0.55, r.height], [0, r.height], [0, r.height * 0.45]];
  const bg = getComputedStyle(el).backgroundColor, bc = getComputedStyle(el).borderColor;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % pts.length], sh = document.createElement('i');
    sh.className = 'lpshard';
    Object.assign(sh.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', background: bg, boxShadow: `inset 0 0 0 1px ${bc}`,
      clipPath: `polygon(${cx}px ${cy}px, ${p[0]}px ${p[1]}px, ${q[0]}px ${q[1]}px)` });
    const ang = Math.atan2((p[1] + q[1]) / 2 - cy, (p[0] + q[0]) / 2 - cx);
    sh.style.setProperty('--dx', (Math.cos(ang) * (90 + Math.random() * 120)).toFixed(0) + 'px');
    sh.style.setProperty('--dy', (Math.sin(ang) * (90 + Math.random() * 120) + 60).toFixed(0) + 'px');
    sh.style.setProperty('--rz', ((Math.random() - 0.5) * 540).toFixed(0) + 'deg');
    document.body.appendChild(sh); setTimeout(() => sh.remove(), 1400);
  });
  el.classList.add('gone');
}
/* perdente: 0/1, 2 = tutti e due. da = Life Points che c'erano. visto = la scena del colpo finale ha già mostrato tutto */
async function finalKO(loser, da, visto) {
  const pari = loser === 2, won = !pari && loser !== me, myD = D;
  if (fin) fin.ko = true; else fin = { ko: true };
  $('stage').classList.add('ko');
  if (!visto) {
    cine(true, false);
    const chi = pari ? [0, 1] : [loser], el = chi.map(p => $(p === me ? 'lpMe' : 'lpOpp')), box = el.map(e => e.parentElement);
    box.forEach(b => b.classList.add('show'));
    // la telecamera gira lenta attorno al tavolo dall'alto
    const sd = pari ? 1 : side(loser) * -1, R0 = 8.5, at = a => V3(Math.sin(a) * R0, 6.2, sd * Math.cos(a) * R0);
    S.camTo(at(-0.35), V3(0, 0.3, 0), 1.3, 1.0).then(() => S.camTo(at(0.35), V3(0, 0.3, 0), DURATA - 1.4, 1.0, k => k));
    const cv = document.createElement('canvas'); cv.className = 'esito'; document.body.appendChild(cv);
    const es = creaEsito(cv, { tipo: pari ? 'pari' : won ? 'won' : 'lost', lp: da, calmo: S.reduce }), giro = () => es.misura();
    es.misura(); addEventListener('resize', giro);
    const suono = n => { if (rpSpeed <= 2) A.play(n, { big: 1 }); };
    const eventi = [[ZERO, () => { box.forEach(b => b.classList.add('krack')); suono('destroy'); }],
      [SCOPPIO, () => { impactFrames(); S.shake(0.6); box.forEach(shatterLP); suono('strike'); }],
      [SALDA, () => { S.shake(0.5); suono('strike'); if (won && !S.reduce) for (let i = 0; i < 6; i++) setTimeout(() => S.burst((Math.random() - 0.5) * 6, 0.4, (Math.random() - 0.5) * 4, 80, [[1, 0.85, 0.35], [1, 1, 1], [1, 0.65, 0.2]][i % 3], 3.4, 1.7), i * 260); }]];
    try {
      await S.tween(DURATA, k => {
        const t = k * DURATA;
        if (D !== myD || M.getDuel() !== myD) { cv.style.display = 'none'; return; }
        while (eventi.length && t >= eventi[0][0]) eventi.shift()[1]();
        const c = Math.min(1, Math.max(0, (t - 0.3) / (ZERO - 0.3))); el.forEach(e => { e.textContent = Math.round(da * (1 - c * c * (3 - 2 * c))); });
        es.disegna(t);
      });
    } finally { removeEventListener('resize', giro); cv.remove(); }
    if (M.getDuel() !== myD) return;
    box.forEach(b => b.classList.remove('show', 'krack'));
  }
  fin = null;
  cine(false);
  S.camFree(1.2);
}

/* lampo rosso ai bordi dello schermo quando si subiscono danni */
function hurt(k) {
  const v = document.createElement('div');
  v.className = 'hurt'; v.style.setProperty('--a', (0.35 + k * 0.5).toFixed(2));
  $('stage').appendChild(v); setTimeout(() => v.remove(), 900);
}

/* ---------- fasce dei turni e delle fasi ---------- */
async function banner(f) {
  const b = document.createElement('div');
  b.className = `banner ${f.mine ? 'mine' : 'opp'}${f.turn ? ' turn' : ''}`;
  b.innerHTML = f.turn ? `<b>Turno ${f.turn}</b><small>${f.mine ? 'Tocca a te' : "Turno dell'avversario"}</small>`
    : `<b>${esc(M.PHASE_BANNER[f.phase] || '')}</b><small>${f.mine ? 'Il tuo turno' : 'Avversario'}</small>`;
  document.querySelectorAll('#stage .banner').forEach(o => o.remove());   // mai due fasce sovrapposte
  // durata della fascia: segue «Velocità della CPU» (Lenta = si legge con calma ogni fase, Draw → Standby → Main…)
  const hold = f.turn ? { slow: 1.3, normal: 1.0, fast: 0.75 }[D && D.cfg.speed] || 1.0 : { slow: 1.0, normal: 0.75, fast: 0.45 }[D && D.cfg.speed] || 0.75;
  const total = (hold + 0.55) / AF();
  b.style.setProperty('--dur', total.toFixed(2) + 's');   // entrata, pausa e uscita stanno dentro la durata della fascia
  document.getElementById('stage').appendChild(b);
  setTimeout(() => b.remove(), total * 1000);
  hud(f);
  return S.wait(hold);
}
let shownPhase = { turn: 0, phase: 0, mine: true };
function hud(f) {
  if (!D) return;
  if (f) shownPhase = f.turn ? { turn: f.turn, phase: 0, mine: f.mine } : Object.assign({}, shownPhase, { phase: f.phase, mine: f.mine });
  // intestazione compatta: numero del turno e le sei fasi, accesa quella in corso (blu il tuo turno, rosso l'avversario)
  const ph = shownPhase.phase;
  const el = $('phase');
  el.className = shownPhase.mine ? 'mine' : 'opp';
  el.innerHTML = `<b>Turno ${shownPhase.turn || D.turn}</b><span class="pills">${M.PHASES.map(([sh, name, mask]) => `<i class="${ph & mask ? 'on' : ''}" title="${name}">${sh}</i>`).join('')}</span>`;
  if (!pending) { $('lpMe').textContent = D.lp[me]; $('lpOpp').textContent = D.lp[1 - me]; lpShown = D.lp.slice(); }
  atkTotal();
  UIx.bar(pending > 0);
}

/* ATK totale dei mostri in Attacco, sotto i Life Points: il tuo sempre; durante la Battle Phase dell'avversario il suo.
   «LETALE» quando chi può attaccare ha il campo avversario vuoto e abbastanza ATK per finire il duello */
function atkTotal() {
  const BP = 8 | 16 | 32 | 64 | 128;
  const st = D.state;
  let p = -1, tot = 0, lethal = false, calm = true;
  if (st && D.phase) {
    const oppBattle = D.tp !== me && (D.phase & BP);
    const q = oppBattle ? D.tp : me, foe = 1 - q;
    const mons = (st[q].m || []).filter(c => exists(c) && c.code && (c.position & 0x1));
    if (mons.length) {
      p = q; tot = mons.reduce((t, c) => t + (c.attack || 0), 0);
      const foeEmpty = !(st[foe].m || []).some(c => exists(c));
      lethal = q === D.tp && D.turn > 1 && foeEmpty && tot >= D.lp[foe];
      calm = !(D.phase & BP);
    }
  }
  for (const [id, who] of [['atkMe', me], ['atkOpp', 1 - me]]) {
    const el = $(id);
    if (!el) continue;
    const on = p === who;
    el.hidden = !on;
    if (on) { el.className = 'atk' + (calm ? ' calm' : '') + (lethal ? ' lethal' : ''); el.innerHTML = `⚔ ${tot}${lethal ? ' <b>LETALE</b>' : ''}`; }
  }
}

/* zone bloccate (MSG_FIELD_DISABLED): una croce rossa tratteggiata sulla zona vuota; toccandola si legge il perché */
const locks = new Map();
let lockTex = null;
function lockUI() {
  const want = new Set();
  if (D && D.locked) for (const p of [0, 1]) for (const loc of [L.MZONE, L.SZONE]) for (let seq = 0; seq < 5; seq++) {
    const key = keyOf(p, loc, seq);
    if (M.zoneLock(p, loc, seq) && !shown.has(key)) want.add(key);
  }
  for (const [key, m] of locks) if (!want.has(key)) { S.get().scene.remove(m); m.material.dispose(); locks.delete(key); }
  for (const key of want) if (!locks.has(key)) {
    lockTex = lockTex || S.canvasTex(128, 184, (g, w, h) => {
      g.strokeStyle = 'rgba(255,80,90,.9)'; g.lineWidth = 6; g.setLineDash([12, 8]);
      g.strokeRect(6, 6, w - 12, h - 12);
      g.setLineDash([]); g.lineWidth = 9; g.lineCap = 'round';
      g.beginPath(); g.moveTo(34, 60); g.lineTo(w - 34, h - 60); g.moveTo(w - 34, 60); g.lineTo(34, h - 60); g.stroke();
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(S.CW * 1.02, S.CH * 1.02), new THREE.MeshBasicMaterial({ map: lockTex, transparent: true, opacity: 0.75, depthWrite: false }));
    const [p, loc, seq] = parseKey(key), [x, z] = spot(side(p), loc, seq);
    m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z);
    m.userData.key = key;   // toccandola, scelte.js mostra il perché (M.zoneLock)
    S.get().scene.add(m); locks.set(key, m);
  }
}

/* mano dell'avversario: dorsi piccoli a ventaglio, le carte rivelate scoperte (si toccano per leggerle) */
/* modalità Sperimentale e replay: interruttore "👁 Carte CPU" in alto: mano e carte coperte dell'avversario scoperte */
let oppReveal = false;
export function setOppReveal(on) {
  oppReveal = !!on; oppSig = '';
  const D = M.getDuel(); if (!D || !D.state) return;
  // le carte coperte della CPU già sul campo si girano (o si rigirano) subito
  for (const o of shown.values()) if (o.p !== me && (o.pos & 0xA)) {
    // le carte che la CPU ha messo coperte durante il duello non hanno l'illustrazione: gliela si dà adesso
    const code = o.code || cardNow(o.key)?.code;
    if (oppReveal && code) { o.code = code; S.setFace(o.card, faceTex(code)); }
    const r = rotFor(o.p, o.pos, o.loc), z0 = o.card.rotation.z;
    S.tween(0.35, k => { const e = S.easeIO(k); o.card.rotation.z = z0 + (r.z - z0) * e; o.card.position.y = CT / 2 + Math.sin(k * Math.PI) * 0.2; });
  }
  render();
}
function oppHandUI(list) {
  const sb = canPeek(), show = sb && oppReveal;   // Sperimentale o replay: c'è il tasto «👁 Carte CPU»
  const eye = $('oppeye'); if (eye && eye.hidden === sb) eye.hidden = !sb;
  const sig = (show ? 'v:' : '') + list.map(c => (c && (c.isPublic || show) && c.code) || 0).join(',');
  if (sig === oppSig) return;
  const old = oppSig ? oppSig.replace(/^v:/, '').split(',').length : 0;
  oppSig = sig;
  const n = list.length, oh = $('ohand');
  // se vedi almeno una carta della sua mano (Mind Scan, carta rivelata, 👁): carte più grandi per leggerle bene
  oh.classList.toggle('big', list.some(c => c && (c.isPublic || show) && c.code));
  oh.style.setProperty('--n1', Math.max(n - 1, 1));
  oh.innerHTML = list.map((c, i) => {
    const pub = c && (c.isPublic || show) && c.code, o = i - (n - 1) / 2;
    return `<span class="oc${pub ? ' pub' : ''}${pub && !c.isPublic ? ' peek' : ''}${old && i >= old ? ' new' : ''}" style="--o:${o.toFixed(1)}"${pub ? ` data-k="${keyOf(1 - me, L.HAND, i)}" title="${esc(M.nameOf(c.code))}"` : ''}>${pub ? `<img src="${M.imgS(c.code)}" alt="" draggable="false">` : ''}</span>`;
  }).join('');
}

/* ---------- pescata: la carta esce dal Deck, si gira davanti a te e scende nella mano ---------- */
async function doDraw(f) {
  const n = f.codes.length;
  // pescata a tocco: si aspetta il tocco sul Deck, poi la carta parte; il motore riprende a fine animazione
  const cont = f.mine && drawCont;
  if (cont) { drawCont = null; await waitDrawTap(f.player); }
  for (let i = 0; i < n; i++) {
    if (f.mine) await flyToHand(f.player, f.codes[i], n > 1);
    else await flyToOpp(f.player, n > 1);
  }
  if (cont) { const D2 = M.getDuel(); if (D2) D2.pendingDraw = null; cont(); }
}
/* ---------- pescata a tocco ---------- */
let drawCont = null, drawTap = null, drawGlow = null;
export function drawPrompt(cont) {
  drawCont = cont;
  // se nessuna animazione la usa (non dovrebbe succedere), si chiede lo stesso il tocco a coda finita
  queue.then(async () => {
    if (drawCont !== cont) return;
    drawCont = null;
    await waitDrawTap(me);
    const D2 = M.getDuel(); if (D2) D2.pendingDraw = null;
    cont();
  });
}
function waitDrawTap(p) {
  const [x, z] = spot(side(p), L.DECK, 0);
  drawGlow = S.makeGlow(x, z, [0.45, 0.85, 1]);
  const box = $('bpbox');
  box.className = 'drawask';
  box.innerHTML = '<span>👆 Tocca il tuo Deck per pescare</span><button class="btn primary" data-do="draw">Pesca</button>';
  box.hidden = false;
  return new Promise(res => { drawTap = res; });
}
/* tocco sul Deck (o sul pulsante): true se era una pescata in attesa */
export function tapDraw(pile) {
  if (!drawTap || (pile && pile !== `${me}|${L.DECK}`)) return false;
  const r = drawTap; drawTap = null;
  if (drawGlow) { S.get().scene.remove(drawGlow); drawGlow.material.dispose(); drawGlow = null; }
  const box = $('bpbox'); box.hidden = true; box.innerHTML = ''; box.className = '';
  r();
  return true;
}
S.everyFrame(() => { if (drawGlow) drawGlow.material.opacity = 0.55 + 0.4 * Math.sin(performance.now() / 220); });

/* ---------- Duella Enhanced: riquadro del passo della battaglia (titolo, cosa succede, cosa si può attivare) ---------- */
export function bpUI() {
  const D2 = M.getDuel(), el = $('bpbox'), b = D2 && D2.bp;
  if (drawTap) return;
  if (!D2 || D2.over || !M.bpOn() || !b.wait || !b.ready) { if (el.className === 'bp') { el.hidden = true; el.innerHTML = ''; el.className = ''; } return; }
  const k = b.cur, x = M.BP_TXT[k], ord = M.bpOrder();
  const at = k === 'rep' ? 0 : k === 'off' ? ord.length - (M.bpSplit() && b.hid ? 2 : 1) : ord.indexOf(k);
  const chips = at < 0 ? '' : `<div class="bp-steps">${ord.filter(q => q !== 'reveal' || b.hid || k === 'reveal').map(q => {
    const i = ord.indexOf(q);
    return `<i class="${i < at ? 'done' : i === at ? 'on' : ''}">${q === 'attack' ? 'Attacco' : q === 'pre' ? 'Pre' : q === 'reveal' && !M.bpEd() ? 'Scopri' : M.bpNum(q)}</i>`; }).join('')}</div>`;
  const vs = b.a ? `<div class="bp-vs"><b>${esc(M.bpCardText(b.a, b.res && b.res.card))}</b><span>attacca</span><b>${b.t ? esc(M.bpCardText(b.t, b.res && b.res.target)) : 'direttamente'}</b></div>` : '';
  el.className = 'bp';
  el.innerHTML = `${chips}<div class="bp-t"><small>${esc(M.bpTitle(k))}</small><b>${esc(x.t)}</b></div>${vs}
    <p>${esc(M.bpWhat(k))}</p><p class="bp-can"><b>Si può attivare:</b> ${esc(M.bpCan(k))}</p>${b.none ? '<p class="bp-none">Ora non hai carte da attivare.</p>' : ''}
    <div class="bp-btns">${b.a ? '<button class="btn" data-do="bp-skip">Salta questo attacco</button>' : ''}<button class="btn primary" data-do="bp-go">Avanti ›</button></div>`;
  el.hidden = false;
}
$('bpbox').addEventListener('click', e => {
  const t = e.target.closest('[data-do]');
  if (!t) return;
  const D2 = M.getDuel();
  if (t.dataset.do === 'draw') return tapDraw(null);
  if (!D2 || !D2.bp || !D2.bp.go) return;
  if (t.dataset.do === 'bp-skip') D2.bp.skip = true;
  D2.bp.go();
});
function lerpPose(card, p0, q0, p1, q1, e, lift = 0) {
  card.position.lerpVectors(p0, p1, e); card.position.y += Math.sin(e * Math.PI) * lift;
  card.quaternion.slerpQuaternions(q0, q1, e);
}
/* immagine vera della carta pescata (YGOPRODeck: in WebGL non si può usare, in HTML sì); null se non arriva in tempo */
function loadReal(code, ms) {
  return new Promise(res => {
    const im = new Image(); let done = false;
    const end = v => { if (!done) { done = true; res(v); } };
    im.onload = () => end(im.naturalWidth ? im : null);
    im.onerror = () => { if (im.src !== M.imgS(code)) im.src = M.imgS(code); else end(null); };
    im.src = M.imgL(code);
    setTimeout(() => end(null), ms);
  });
}
async function flyToHand(p, code, quick) {
  const card = S.makeCard(code ? faceTex(code) : null);
  const real = code ? loadReal(code, 1500) : Promise.resolve(null);
  const p0 = pileTop(p, L.DECK);
  card.position.copy(p0); card.rotation.set(0, side(p) < 0 ? Math.PI : 0, Math.PI);   // coperta sul Deck
  S.get().scene.add(card);
  const q0 = card.quaternion.clone(), q1 = S.camFacing(), p1 = S.camPoint(0, 0.05, 4.3), p2 = S.camPoint(0, -0.95, 4.3);
  await S.tween(quick ? 0.4 : 0.55, k => lerpPose(card, p0, q0, p1, q1, S.easeIO(k), 0.8));
  S.burst(p1.x, p1.y, p1.z, quick ? 16 : 30, [0.75, 0.85, 1], 0.7, 0.5);
  // in primo piano si mostra la carta vera (nitida, come in mano) al posto della faccia disegnata
  const im = await Promise.race([real, S.wait(0.25).then(() => null)]);
  if (im) return showReal(card, im, p1, q1, quick);
  await S.wait(quick ? 0.15 : 0.35);
  await S.tween(0.3, k => { const e = S.easeIO(k); card.position.lerpVectors(p1, p2, e); card.scale.setScalar(1 - e * 0.45); S.setOpacity(card, 1 - Math.max(0, k - 0.5) * 2); });
  S.disposeCard(card);
}
async function showReal(card, im, p1, q1, quick) {
  const up = new THREE.Vector3(0, 0, 1).applyQuaternion(q1).multiplyScalar(S.CH / 2);
  const c = S.project(p1.x, p1.y, p1.z), a = S.project(p1.x + up.x, p1.y + up.y, p1.z + up.z);
  const h = Math.hypot(a.x - c.x, a.y - c.y) * 2, w = h * 0.686;   // proporzioni delle immagini YGOPRODeck
  const el = document.createElement('img');
  el.className = 'drawshow'; el.src = im.src; el.alt = '';
  Object.assign(el.style, { left: `${c.x - w / 2}px`, top: `${c.y - h / 2}px`, width: `${w}px`, height: `${h}px` });
  $('stage').appendChild(el);
  S.disposeCard(card);
  await S.wait(quick ? 0.25 : 0.55);
  const st = $('stage').getBoundingClientRect(), hr = $('hand').getBoundingClientRect();
  const dy = hr.top + hr.height / 2 - st.top - c.y;
  await el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${dy}px) scale(.42)`, opacity: 0 }],
    { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {});
  el.remove();
}
async function flyToOpp(p, quick) {
  const card = S.makeCard(null);
  const p0 = pileTop(p, L.DECK);
  card.position.copy(p0); card.rotation.set(0, Math.PI, Math.PI);
  S.get().scene.add(card);
  const q0 = card.quaternion.clone(), q1 = S.camFacing(true), p1 = S.camPoint(0, 0.92, 7);
  await S.tween(quick ? 0.35 : 0.5, k => { lerpPose(card, p0, q0, p1, q1, S.easeIO(k), 0.5); card.scale.setScalar(1 - k * 0.6); S.setOpacity(card, 1 - Math.max(0, k - 0.6) * 2.5); });
  S.disposeCard(card);
}

/* ---------- la mano (immagini da YGOPRODeck: in HTML si possono usare) ---------- */
let handCodes = '';
function hand(st) {
  const el = $('hand');
  const list = st[me].hand;
  const sig = list.map(c => c && c.code).join(',');
  if (sig === handCodes) return;
  const old = handCodes ? handCodes.split(',') : [];
  handCodes = sig;
  el.innerHTML = list.map((c, i) => `<button class="hcard${old.length && i >= old.length ? ' new' : ''}" data-k="${keyOf(me, L.HAND, i)}" title="${esc(M.nameOf(c.code))}">
    <img src="${M.imgS(c.code)}" alt="${esc(M.nameOf(c.code))}" draggable="false" onerror="this.classList.add('noimg')">${NIBIRU.has(c.code) ? '<b class="nibc" title="Evocazioni Normali/Speciali dell\'avversario in questo turno"></b>' : ''}</button>`).join('');
  layoutHand();
  if (oppSumShown < 0) { const s = D && D.oppSum; oppSumShown = s && s.turn === D.turn ? s.n : 0; }   // dopo «Annulla» o all'inizio: dal motore
  setOppSum(oppSumShown);
}
/* NIBIRU in mano: numerino con le evocazioni Normali/Speciali dell'avversario in questo turno (a 5 si accende) */
const NIBIRU = new Set([27204311]);
let oppSumShown = -1;
function setOppSum(n) {
  oppSumShown = n;
  document.querySelectorAll('#hand .nibc').forEach(b => { b.textContent = n; b.classList.toggle('ready', n >= 5); });
}
/* mano a ventaglio: le carte si sovrappongono quanto serve e ruotano intorno a un punto sotto lo schermo */
export function layoutHand() {
  const el = $('hand'), cards = [...el.querySelectorAll('.hcard')], n = cards.length;
  const W = el.clientWidth || 360;
  // PC (schermo largo e orizzontale): carte in mano più grandi, in proporzione all'altezza dello schermo
  const wide = innerWidth >= 900 && innerWidth > innerHeight * 1.2;
  const low = S.lowMQ.matches;   // telefono in orizzontale
  const cw = Math.max(58, Math.min(low ? innerHeight * 0.18 : wide ? Math.min(150, innerHeight * 0.15) : 86, W / 5.1));
  const rot = Math.min(4, 22 / Math.max(1, n));
  // la rotazione attorno a un punto sotto la carta (transform-origin 50% 220%) spinge le carte esterne verso fuori
  const tilt = (n - 1) / 2 * rot * Math.PI / 180, drift = Math.sin(tilt) * cw * 1.46 * 1.7;
  const step = n > 1 ? Math.max(0, Math.min(cw * 0.9, (W - cw * 1.15 - 2 * drift) / (n - 1))) : 0;
  el.style.setProperty('--cw', cw + 'px');
  cards.forEach((b, i) => {
    const o = i - (n - 1) / 2;
    b.style.setProperty('--x', (W / 2 + o * step - cw / 2).toFixed(1) + 'px');
    b.style.setProperty('--r', (o * rot).toFixed(2) + 'deg');
    b.style.setProperty('--y', (o * o * 1.6).toFixed(1) + 'px');
    b.style.zIndex = i + 1;
  });
}

/* ---------- carte che si possono usare, bersagli, zone ---------- */
function clearGlows() { glows.forEach(g => { S.get().scene.remove(g); g.material.dispose(); }); glows = []; zonePlanes.forEach(z => { S.get().scene.remove(z); z.material.dispose(); }); zonePlanes = []; }
// il contorno dell'effetto attivabile «respira» piano (la linea esterna), così si nota senza confondere
// effetto attivabile: contorno oro fermo, con un alone appena più luminoso che brilla piano
S.everyFrame(now => { const k = 0.5 + 0.5 * Math.sin(now * 2); const z = 0.5 + 0.5 * Math.sin(now * 5); for (const g of glows) if (g.userData.zona) { g.material.opacity = 0.35 + 0.65 * z; g.scale.setScalar(0.94 + 0.06 * z); } else if (g.userData.pulse) { g.userData.pulse.material.opacity = 0.5 + 0.3 * k; g.userData.halo.material.opacity = 0.35 + 0.3 * k; } });
const GLOW = { 'g-eff': [1, 0.88, 0.36], 'g-sum': [0.4, 0.8, 1], 'g-atk': [1, 0.35, 0.4] };
export function interactive() {
  clearGlows();
  D = M.getDuel();
  if (!D || D.over) { handGlow(new Map()); return; }
  const acts = M.actionMap();
  const glowAt = (key, tint, kind) => {
    const [p, loc, seq] = parseKey(key);
    if (loc !== L.MZONE && loc !== L.SZONE) return;
    if (kind === 'soft' && loc === L.SZONE) return;   // Zona Magie e Trappole: luce solo se c'è qualcosa da attivare
    const [x, z] = spot(side(p), loc, seq), o = shown.get(key), rot = o && loc === L.MZONE && (o.pos & 0xC) ? Math.PI / 2 : 0;
    glows.push(kind ? S.makeEdge(x, z, tint, rot, kind) : S.makeGlow(x, z, tint, rot));
  };
  // carte sul campo che puoi usare: contorno netto. Oro che pulsa = effetto attivabile; rosso/azzurro = attacco/evocazione;
  // linea sottile e tenue = solo altre azioni (es. cambiare posizione), nessun effetto da attivare
  for (const [k, list] of acts) { const g = M.glowOf(list); glowAt(k, g ? GLOW[g] : [0.8, 0.85, 1], g === 'g-eff' ? 'eff' : g ? 'act' : 'soft'); }
  // scelta sul tavolo: rosso = si può scegliere; bianco pieno con la spunta = già scelta (bersagli e materiali)
  const scelte = M.targetPicked();
  for (const [k, i] of M.targetSet()) {
    if (!scelte.has(i)) { glowAt(k, [1, 0.35, 0.4]); continue; }
    glowAt(k, [1, 1, 1], 'eff');
    const [p, loc, seq] = parseKey(k), [x, z] = spot(side(p), loc, seq); glows.push(S.makeCheck(x, z));
  }
  for (const [k] of M.placeSet()) {
    const [p, loc, seq] = parseKey(k), [x, z] = spot(side(p), loc, seq);
    const picked = D.picks.some(z2 => keyOf(z2.player, z2.location, z2.sequence) === k);
    const gl = S.makeGlow(x, z, picked ? [1, 1, 1] : [0.4, 1, 0.75]); gl.userData.zona = !picked; glows.push(gl);   // zona libera: pulsa, così si nota subito
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(S.CW * 1.2, S.CH * 1.1), new THREE.MeshBasicMaterial({ visible: false }));
    pl.rotation.x = -Math.PI / 2; pl.position.set(x, 0.02, z); pl.userData.key = k; pl.userData.zone = true;
    S.get().scene.add(pl); zonePlanes.push(pl);
  }
  // pile con carte usabili (es. effetti dal Cimitero)
  for (const [pk] of piles) {
    const [p, loc] = pk.split('|').map(Number);
    const list = loc === L.GRAVE ? D.state[p].grave : loc === L.REMOVED ? D.state[p].rem : loc === L.EXTRA ? D.state[p].extra : [];
    const a = (list || []).flatMap((_, i) => acts.get(keyOf(p, loc, i)) || []);
    if (a.length) { const [x, z] = spot(side(p), loc, 0); glows.push(S.makeGlow(x, z, GLOW[M.glowOf(a)] || [0.75, 0.75, 0.9])); }
  }
  handGlow(acts);
}
function handGlow(acts) {
  document.querySelectorAll('#hand .hcard').forEach(b => {
    const g = M.glowOf(acts.get(b.dataset.k));
    b.classList.remove('g-eff', 'g-sum', 'g-atk', 'g-any');
    const c2 = g || (acts.has(b.dataset.k) ? 'g-any' : '');
    if (c2) b.classList.add(c2);
  });
}
/* oggetti toccabili */
export function pickables() {
  const out = [];
  for (const o of shown.values()) { out.push(o.card); if (o.holo && o.holo.g.visible) out.push(o.holo.holo); }
  for (const p of piles.values()) if (p.m.visible) out.push(p.m);
  for (const m of minis.values()) out.push(m.card);
  return zonePlanes.concat(out, [...locks.values()]);
}
export const isBusy = () => pending > 0;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- PC (schermo largo): Life Points vicino ai deck, fasi sotto al campo ----------
   - il riquadro dei tuoi LP sta subito sotto il tuo Deck, quello della CPU subito sopra il suo (dal suo lato del tavolo)
   - seguono il tavolo quando zoomi o giri la visuale (si ricalcolano dopo ogni immagine disegnata)
   - le fasi (Turno, DP SP M1 BP M2 EP) passano dalla barra in alto a sotto il campo, sopra i tasti
   Su telefono tutto resta com'era. */
const wideMQ = matchMedia('(min-width:900px) and (min-aspect-ratio:6/5) and (min-height:521px)');
let wideOn = false, lpOff = null;
const lpHome = { opp: null };
function placeLPs() {
  if (!D || $('game').hidden) return;
  const st = $('stage').getBoundingClientRect();
  for (const [cls, p] of [['me', me], ['opp', 1 - me]]) {
    const el = document.querySelector('#game > .lp.' + cls);
    if (!el) continue;
    const s = side(p), [x, z] = spot(s, L.DECK, 0);
    // bordo del Deck verso chi lo controlla: il tuo in basso, quello della CPU in alto (sullo schermo)
    const q = S.toScreen(new THREE.Vector3(x, 0, z + s * (S.CH / 2 + 0.06)));
    const w = el.offsetWidth, h = el.offsetHeight;
    let left = q.x - w / 2, top = s > 0 ? q.y + 4 : q.y - h - 4;
    // finestre piccole: i tuoi LP si spostano a destra delle fasi invece di coprirle
    if (s > 0) { const f = $('phase').getBoundingClientRect(); if (f.width && top < f.bottom && top + h > f.top && left < f.right + 10 && left + w > f.left) left = f.right + 10; }
    left = Math.max(st.left + 8, Math.min(st.right - w - 8, left));
    top = Math.max(st.top + 4, Math.min(st.bottom - h - 4, top));
    el.style.left = Math.round(left - st.left) + 'px'; el.style.top = Math.round(top - st.top) + 'px';
  }
}
export function wideLayout() {
  const on = wideMQ.matches;
  if (on === wideOn) return;
  wideOn = on;
  const opp = document.querySelector('.lp.opp'), game = $('game');   // turno e fasi: sempre sotto al campo (in #bottom)
  if (!lpHome.opp) lpHome.opp = [opp.parentNode, opp.nextSibling];
  game.classList.toggle('wide', on);
  if (on) {
    game.appendChild(opp);             // LP della CPU fuori dalla barra in alto, vicino al suo Deck
    lpOff = S.afterDraw(placeLPs);
  } else {
    lpHome.opp[0].insertBefore(opp, lpHome.opp[1]);
    if (lpOff) { lpOff(); lpOff = null; }
    for (const el of document.querySelectorAll('#top .lp, #game > .lp')) { el.style.left = ''; el.style.top = ''; }
  }
}
wideMQ.addEventListener('change', wideLayout);
