/* ============================================================
   Audio: musica dei duelli e effetti sonori
   - Musica: i file in music/ (mp3, m4a, ogg). L'elenco music/playlist.json lo prepara da solo
     l'automazione che pubblica il sito (.github/workflows): basta caricare i file nella cartella.
     Durante il duello le canzoni vanno in ordine casuale, una dopo l'altra, con dissolvenza.
   - Genere: è nel nome del file, dopo «duel_» (duel_metal_1.mp3 → metal, duel_classical.mp3 → classical). Si sceglie dal tasto 🔊
     o dalle impostazioni; un genere nuovo compare da solo. Chi non ha genere suona solo con «Tutte».
   - Musica del menu: i file di music/ il cui nome comincia per «menu» (menu.mp3, menu-2.mp3…). Suona nella schermata principale,
     sfuma quando inizia il duello e riprende dallo stesso punto quando si torna. A fine brano sfuma, 10 secondi di silenzio e riparte in dissolvenza: il brano scelto nel jukebox (jukebox.js) o, in «Casuale», un altro.
   - Duello a due (sfida.js): la musica è la stessa per tutti e due, nello stesso punto (vedi «MUSICA INSIEME»).
   - Effetti: sintetizzati qui con Web Audio (niente file da scaricare, funzionano anche offline).
   - Impostazioni (sincronizzate con l'account): music, sfx, menuMusic (true/false), menuBrano (brano del menu scelto, '' = casuale), musicVol, sfxVol, menuVol (0..1), musicGen ('' = tutte).
   iPhone/Safari: l'audio parte solo dopo un tocco; il primo tocco sulla pagina "sblocca" il contesto audio.
   ============================================================ */
import * as M from '../core/motore.js';

let ctx = null, musicGain = null, sfxGain = null, bus = null, el = null, src = null;
const set = () => M.getSettings();
export const musicOn = () => set().music !== false;
export const sfxOn = () => set().sfx !== false;
const mVol = () => (set().musicVol ?? 0.55);
const sVol = () => (set().sfxVol ?? 0.75);

function ensure() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  musicGain = ctx.createGain(); musicGain.gain.value = 0; musicGain.connect(ctx.destination);
  sfxGain = ctx.createGain(); sfxGain.gain.value = sVol(); sfxGain.connect(ctx.destination);
  // un'eco leggera per i suoni "magici" (catene, evocazioni): più profondità senza file di riverbero
  const d = ctx.createDelay(1); d.delayTime.value = 0.16;
  const fb = ctx.createGain(); fb.gain.value = 0.28;
  const wet = ctx.createGain(); wet.gain.value = 0.35;
  bus = ctx.createGain(); bus.connect(sfxGain); bus.connect(d); d.connect(fb); fb.connect(d); d.connect(wet); wet.connect(sfxGain);
  return ctx;
}
/* tocco: sblocca l'audio (regola dei browser) e lo riaccende se il sistema l'ha fermato.
   Col dito l'inizio del tocco non vale come permesso (iPhone): si aspetta che si alzi, se no il primo avvio viene rifiutato */
function unlock(e) {
  if (e.type === 'pointerdown' && e.pointerType === 'touch') return;
  const c = ensure(); if (!c) return;
  if (c.state !== 'running') c.resume().catch(() => {});
  if (el && el.paused && el.dataset.want === '1') el.play().catch(() => {});
  menuMusica();
}
for (const ev of ['pointerdown', 'keydown', 'touchend', 'click']) addEventListener(ev, unlock, { capture: true, passive: true });

/* ---------- musica ---------- */
let list = null, listM = [], order = [], idx = -1, inDuel = false;
async function playlist() {
  if (list) return list;
  try {
    const r = await fetch('music/playlist.json', { cache: 'no-cache' });
    const j = r.ok ? await r.json() : [];
    const tutti = (Array.isArray(j) ? j : j.tracks || []).map(t => typeof t === 'string' ? { file: t } : t).filter(t => t && t.file), delMenu = t => /^menu([^a-z]|$)/i.test(t.file.replace(/^music\//, ''));
    listM = tutti.filter(delMenu); list = tutti.filter(t => !delMenu(t));   // quelle del menu non suonano nei duelli
  } catch { list = []; }
  return list;
}
export async function trackCount() { return (await playlist()).length; }
export const nowPlaying = () => (idx >= 0 && list && list[order[idx]]) ? titleOf(list[order[idx]]) : '';
const nomeDi = t => decodeURIComponent(t.file.split('/').pop()).replace(/\.[a-z0-9]+$/i, '');
/* «duel_metal_Iron_Clash» → «Iron Clash», «duel_metal_1» → «Metal 1»: prefisso e genere servono solo a smistare i file */
const titleOf = t => {
  const nome = nomeDi(t), n = (/^(duel|menu)[_-]./i.test(nome) ? nome.replace(/^menu[_-]+/i, '').replace(/^duel[_-]+[a-zà-ù]+[_-]+(?=[^\d_-])/i, '').replace(/^duel[_-]+/i, '').replace(/_+/g, ' ') : (t.title || nome).replace(/[_-]+/g, ' ')).trim();
  return n.charAt(0).toUpperCase() + n.slice(1);
};
/* genere scritto nel nome del file */
const genereDi = t => { const g = (/^duel[_-]+([a-zà-ù]+)/i.exec(nomeDi(t)) || [])[1]; return g ? g.toLowerCase().replace(/^(classica|classico|classic)$/, 'classical').replace(/^(elettronica|electro|electronica)$/, 'electronic') : ''; };
const GENERI = { metal: '🎸 Metal', classical: '🎻 Classical', electronic: '🎹 Electronic' };
const generi = () => [...new Set([...Object.keys(GENERI), ...(list || []).map(genereDi).filter(Boolean)])];
const haGenere = g => !g || (list || []).some(t => genereDi(t) === g);
const genere = () => { const g = set().musicGen || ''; return haGenere(g) ? g : ''; };   // genere senza canzoni: si torna a «Tutte»
/* brani già suonati, anche nei duelli precedenti: nessuno si ripete finché non sono passati tutti */
const K_SENTITE = 'dl3d-sentite';
const sentite = () => { try { return new Set(JSON.parse(localStorage.getItem(K_SENTITE) || '[]')); } catch { return new Set(); } };
function segnaSentita(file) {
  const s = sentite(); s.add(file);
  const tutte = list.every(t => s.has(t.file));
  try { localStorage.setItem(K_SENTITE, JSON.stringify(tutte ? [file] : [...s].filter(f => list.some(t => t.file === f)))); } catch {}
}
/* ordine casuale delle canzoni del genere scelto («prima» = la canzone da tenere in testa) */
function shuffle(prima = -1) {
  const g = genere(); order = [...list.keys()].filter(i => !g || genereDi(list[i]) === g);
  for (let i = order.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [order[i], order[j]] = [order[j], order[i]]; }
  const gia = sentite(); order.sort((a, b) => gia.has(list[a].file) - gia.has(list[b].file));   // prima quelle che non senti da più tempo
  idx = -1;
  if (order.includes(prima)) { order = [prima, ...order.filter(i => i !== prima)]; idx = 0; }
}
function fadeTo(v, s) {
  if (!ctx) return;
  const g = musicGain.gain, t = ctx.currentTime;
  g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s);
}
const ENTRA = 3, ESCE = 3;   // secondi delle dissolvenze tra menu e duello (prima esce una musica, poi entra l'altra)
let guasti = 0, tCambio = 0, tStop = 0, daCambiare = false, zittoDal = 0, menuZittoDal = 0, entra = 1.5;   // zittoDal: istante in cui la musica del duello (o del menu) ha finito di sfumare
/* canzone successiva (+1) o precedente (−1); i tocchi veloci si sommano e parte solo l'ultima scelta */
async function vai(passo = 1, sfuma = false) {
  const l = await playlist();
  if (insieme) { if (l.length && ins) cambiaInsieme(ins.i + passo, insieme.ora() + 600); return; }
  if (!l.length || !inDuel || !musicOn() || !ensure()) return;
  if (!order.length) shuffle();
  idx += passo;
  idx = (idx + order.length) % order.length;   // finito il giro si ricomincia con lo stesso ordine: così «precedente» torna sempre a quella appena sentita
  daCambiare = false; onTrack(); clearTimeout(tCambio);
  if (sfuma && el && !el.paused) { fadeTo(0, 0.3); tCambio = setTimeout(suona, 320); } else suona();
}
const next = () => vai(1);
function suona() {
  if (!inDuel || !musicOn()) { daCambiare = true; return; }   // duello finito o musica spenta nel frattempo: si cambia alla ripresa
  if (!el) {
    el = new Audio(); el.preload = 'auto'; el.crossOrigin = 'anonymous';
    el.addEventListener('ended', () => { if (insieme && ins) { if (!daCambiare) cambiaInsieme(ins.i + 1, ins.da + el.duration * 1000); } else next(); });   // daCambiare: l'altro ha già passato al prossimo, non si salta due volte
    el.addEventListener('playing', () => { guasti = 0; allinea(); });
    el.addEventListener('loadedmetadata', () => allinea(true));
    el.addEventListener('error', () => { if (insieme) { if (++guasti < 6) { clearTimeout(tCambio); tCambio = setTimeout(suona, 3000); } } else if (++guasti <= order.length) { clearTimeout(tCambio); tCambio = setTimeout(next, 800); } });   // file rotto o mancante: si passa alla prossima
    src = ctx.createMediaElementSource(el); src.connect(musicGain);
  }
  el.src = 'music/' + encodeURIComponent(list[order[idx]].file.replace(/^music\//, ''));
  segnaSentita(list[order[idx]].file);
  el.dataset.want = '1';
  musicGain.gain.cancelScheduledValues(ctx.currentTime); musicGain.gain.setValueAtTime(0, ctx.currentTime);
  if (!document.hidden) el.play().catch(() => {});   // se il browser blocca, riparte al prossimo tocco (unlock)
  fadeTo(mVol(), entra); entra = 1.5;
}
/* cambia genere: se la canzone che suona ne fa già parte continua, altrimenti ne parte una del genere scelto */
export async function setGenere(g) {
  M.setSettings({ musicGen: g || '' });
  await playlist(); if (!list.length) return syncUI();
  if (insieme) { if (ins) { shuffle(order[idx]); cambiaInsieme(0, idx < 0 ? insieme.ora() + 600 : ins.da, g || ''); } return syncUI(); }
  const ora = idx >= 0 ? order[idx] : -1;
  shuffle(ora);
  if (idx < 0) { daCambiare = true; if (inDuel && musicOn()) await vai(1, true); }
  syncUI();
}
let onTrack = () => {};
export function onTrackChange(fn) { onTrack = fn; }
/* ---------- MUSICA INSIEME (duello a due) ----------
   I due dispositivi si scambiano solo lo stato { n, capo, brani, i, da, gen }: ordine dei file, quale suona e l'istante (orologio della stanza)
   in cui quel brano è cominciato. Ognuno calcola da lì il punto in cui essere, e ogni 4 secondi si corregge se è fuori di oltre 0,12 s.
   ⏮ ⏭ e genere valgono per tutti e due; musica accesa/spenta e volume restano di ciascuno.
   Vince lo stato con n più alto; a parità, quello di chi ha creato la sfida (capo).
   insieme = { capo, ora(), stato(), manda(stato) }, lo dà sfida.js a duelStart */
let insieme = null, ins = null, tAll = 0, saltato = 0, salti = 0, anticipo = 0;
const puntoIns = () => (insieme.ora() - ins.da) / 1000;
function cambiaInsieme(i, da, gen = ins ? ins.gen : '') {
  const n = order.length; if (!n) return;
  const s = { n: (ins ? ins.n : 0) + 1, capo: insieme.capo, brani: order.map(k => list[k].file), i: ((i % n) + n) % n, da: Math.round(da), gen };
  insieme.manda(s); applicaIns(s);
}
/* stato arrivato dall'altro giocatore */
export async function musicaInsieme(s) {
  const mia = insieme; if (!mia || !s) return;
  await playlist();
  if (insieme !== mia || !list.length || (ins && !(s.n > ins.n || (s.n === ins.n && s.capo && !ins.capo)))) return;
  applicaIns(s);
}
function applicaIns(s) {
  const ora = idx >= 0 && list[order[idx]] ? list[order[idx]].file : '', nuovi = s.brani.map(f => list.findIndex(t => t.file === f)), k = nuovi[s.i];
  ins = s; if (k === undefined || k < 0) return;   // brano che qui non c'è (sito aggiornato nel frattempo): si aspetta il prossimo
  order = nuovi.filter(x => x >= 0); idx = order.indexOf(k);
  ins = { ...s, brani: order.map(x => list[x].file), i: idx };
  if ((set().musicGen || '') !== s.gen) M.setSettings({ musicGen: s.gen });
  onTrack(); syncUI();
  if (ora === list[k].file && !daCambiare && el && el.src) { allinea(); return; }   // stesso brano: basta mettersi nel punto giusto
  clearTimeout(tCambio); daCambiare = true;
  if (!musicOn() || !ensure()) return;
  if (el && !el.paused) fadeTo(0, 0.3);
  tCambio = setTimeout(() => { daCambiare = false; suona(); }, Math.max(el && !el.paused ? 320 : 0, menuZittoDal - performance.now(), -puntoIns() * 1000));
}
/* mette il brano nel punto in cui deve essere adesso */
function allinea(subito = false) {
  if (!insieme || !ins || daCambiare || !el || !(el.duration > 0) || (el.paused && !subito)) return;
  const p = puntoIns();
  if (p >= el.duration) { if (p > el.duration + 0.5) cambiaInsieme(ins.i + 1, ins.da + el.duration * 1000); return; }   // brano già finito mentre eri via
  if (subito) { salti = 0; saltato = 0; if (p < 0.3) return; }
  else {
    const fuori = p - el.currentTime;
    if (Math.abs(fuori) < (salti > 4 ? 0.5 : 0.12) || performance.now() - saltato < 2500) return;
    if (saltato) anticipo = Math.max(0, Math.min(1.5, anticipo + fuori * 0.7));   // quanto ci mette questo dispositivo a ripartire dopo un salto
    salti++;
  }
  saltato = performance.now();
  try { el.currentTime = Math.min(el.duration - 0.1, Math.max(0, p + anticipo)); } catch {}
}
async function parteInsieme() {
  const mia = insieme; await playlist();
  if (insieme !== mia || !inDuel || !list.length) return;
  const s = insieme.stato();   // rientro, o l'altro è partito prima
  if (s) { if (!ins) applicaIns(s); }
  else if (insieme.capo) { shuffle(); cambiaInsieme(0, insieme.ora() + ESCE * 1000 + 1000, ''); }   // il tempo di far sfumare la musica del menu a tutti e due
}

/* inizio del duello (o di un replay): parte una canzone a caso tra tutte, mai una già sentita finché ne restano di nuove.
   Entra in dissolvenza appena la musica precedente (menu o duello finito) ha finito di sfumare */
export async function duelStart(radio = null) {
  if (set().musicGen) M.setSettings({ musicGen: '' });   // ogni duello riparte da tutti i brani; il genere scelto col tasto 🔊 vale per quel duello
  inDuel = true; daCambiare = true; clearTimeout(tStop); tStop = 0; clearTimeout(tCambio); menuMusica();
  insieme = radio; ins = null; clearInterval(tAll);
  if (insieme) { idx = -1; order = []; tAll = setInterval(() => allinea(), 4000); return parteInsieme(); }
  if (!musicOn()) return;
  let attesa = menuZittoDal - performance.now();
  if (el && !el.paused) { fadeTo(0, 1); attesa = Math.max(attesa, 1050); }
  await playlist(); if (!list.length || !inDuel) return;
  const prima = idx >= 0 ? order[idx] : -1;
  shuffle(); if (order.length > 1 && order[0] === prima) order.push(order.shift());
  idx = 0; onTrack(); clearTimeout(tCambio);
  tCambio = setTimeout(() => { if (!inDuel || !musicOn() || !ensure()) return; daCambiare = false; entra = ENTRA; suona(); }, Math.max(0, attesa));
}
/* fine o uscita: la musica sfuma e si ferma; quella del menu aspetta che abbia finito */
export function duelStop(fade = ESCE) {
  inDuel = false; insieme = ins = null; clearInterval(tAll); clearTimeout(tCambio);
  if (el && !el.paused && !tStop) {   // se sta già sfumando (fine duello → uscita) si lascia finire
    el.dataset.want = ''; fadeTo(0, fade); zittoDal = performance.now() + fade * 1000 + 100;
    const e = el; tStop = setTimeout(() => { tStop = 0; if (!inDuel) e.pause(); }, fade * 1000 + 60);
  }
  menuMusica();
}
export const skipTrack = () => vai(1, true);
export const prevTrack = () => vai(-1, true);
export function setMusic(on) {
  M.setSettings({ music: !!on });
  if (!on) { if (el) { el.dataset.want = ''; fadeTo(0, 0.6); const e = el; setTimeout(() => { if (!musicOn()) e.pause(); }, 700); } }
  else if (inDuel && insieme) { if (ins) { if (el && el.src && !daCambiare) { el.dataset.want = '1'; el.play().catch(() => {}); fadeTo(mVol(), 1); } else applicaIns(ins); } }   // riparte dal punto in cui è l'altro
  else if (inDuel) { if (el && el.src && !daCambiare) { el.dataset.want = '1'; el.play().catch(() => {}); fadeTo(mVol(), 1); } else next(); }
}
export function setSfx(on) { M.setSettings({ sfx: !!on }); if (on) play('ui'); }
export function setMusicVol(v) { M.setSettings({ musicVol: +v }); if (ctx && el && !el.paused) fadeTo(+v, 0.15); }
export function setSfxVol(v) { M.setSettings({ sfxVol: +v }); if (sfxGain) sfxGain.gain.value = +v; }
/* app in secondo piano: la musica si ferma, al ritorno riprende */
document.addEventListener('visibilitychange', () => {
  menuMusica();
  if (!el) return;
  if (document.hidden) el.pause();
  else if (inDuel && musicOn() && el.dataset.want === '1') el.play().catch(() => {});
});

/* ---------- musica del menu ---------- */
const FINE = 4, SILENZIO = 10;   // a fine brano: secondi di dissolvenza in uscita, poi di silenzio prima di ripartire
let elM = null, gM = null, idM = '', stopM = 0, tMenu = 0, tPausa = 0, inCoda = false;   // tPausa = silenzio tra un giro e l'altro; inCoda = sta già sfumando verso la fine
export const menuOn = () => set().menuMusic !== false;
const menuV = () => (set().menuVol ?? 0.45);
let voltoM = 0;   // volume verso cui sta andando la musica del menu
const sfumaM = (v, s) => { voltoM = v; const g = gM.gain, t = ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(v, t + s); };
const vuoleM = () => { const m = document.getElementById('menu'); return !!m && !m.hidden && !inDuel && menuOn() && !document.hidden; };
/* mette la musica del menu nello stato giusto: si può chiamare quando si vuole */
async function menuMusica() {
  if (!vuoleM()) {
    clearTimeout(tPausa); tPausa = 0;   // si lascia il menu durante il silenzio: tornando la musica riparte subito
    if (elM && !elM.paused && !stopM) {
      if (document.hidden) { elM.pause(); return; }
      const t = menuOn() ? ESCE : 0.8;   // spenta dalle impostazioni: basta poco
      sfumaM(0, t); menuZittoDal = performance.now() + t * 1000 + 50; stopM = setTimeout(() => { stopM = 0; if (!vuoleM()) elM.pause(); else sfumaM(menuV(), ENTRA); }, t * 1000 + 50);
    }
    return;
  }
  if (tPausa) return;
  if (!ctx) return;   // prima serve un tocco (regola dei browser): ci ripassa unlock
  const manca = zittoDal - performance.now();   // la musica del duello sta ancora sfumando: si aspetta
  if (manca > 0) { clearTimeout(tMenu); tMenu = setTimeout(menuMusica, manca); return; }
  if (!list) await playlist();   // già caricata: si prosegue subito, dentro al tocco
  if (!tuttiM().length || !vuoleM()) return;
  if (!elM) {
    elM = new Audio(); elM.preload = 'auto'; elM.crossOrigin = 'anonymous'; gM = ctx.createGain(); gM.gain.value = 0; gM.connect(ctx.destination); const fonte = ctx.createMediaElementSource(elM); fonte.connect(gM);
    anM = ctx.createAnalyser(); anM.fftSize = 2048; anM.smoothingTimeConstant = 0; fonte.connect(anM);   // prima del volume: i bassi si leggono uguali anche a volume basso
    let guasti = 0; elM.addEventListener('playing', () => { guasti = 0; inCoda = false; dilloM(); }); elM.addEventListener('pause', dilloM);
    elM.addEventListener('timeupdate', () => { 
      // iPhone: appena parte, la durata dichiarata può essere sbagliata (0 o cortissima). Si crede alla fine del brano solo da metà in poi, e se era un falso allarme il volume torna su
      const d = elM.duration, ora = elM.currentTime, resta = d - ora; if (stopM || elM.paused) return;
      const fine = d > FINE * 2 && ora > d / 2 && resta < FINE;
      if (fine && !inCoda) { inCoda = true; sfumaM(0, Math.max(0.2, resta - 0.1)); }
      else if (!fine && !tCambioM && voltoM === 0 && vuoleM()) { inCoda = false; sfumaM(menuV(), 1); }
    });
    elM.addEventListener('ended', () => { clearTimeout(tPausa); tPausa = setTimeout(() => { tPausa = 0; prossimaM(); }, SILENZIO * 1000); });
    elM.addEventListener('error', () => { if (++guasti < 4) setTimeout(prossimaM, 1500); });
    prossimaM(); return;
  }
  if (elM.paused) { elM.play().then(() => { if (vuoleM()) sfumaM(menuV(), ENTRA); }).catch(() => {}); }
}
/* prossimo brano: quello scelto nel jukebox, oppure uno a caso diverso da quello appena sentito */
function prossimaM() {
  const L = tuttiM(), s = sceltoM(); if (!L.length) return;
  const altri = L.filter(b => b.file !== idM); metti(s || (altri.length ? altri[Math.random() * altri.length | 0] : L[0]));
}
/* BASSI della musica del menu (45-140 Hz), per la luce del jukebox. Da chiamare a ogni fotogramma con i secondi passati:
   { livello 0…1 rispetto ai bassi più forti sentiti da poco, colpo: 0, oppure la forza (fino a 1) quando attacca una nota di basso }.
   Colpo = il basso sale di scatto in un decimo di secondo; il successivo vale solo dopo che la salita è finita (una nota tenuta ne fa uno solo)
   e mai prima di 0,34 s: al massimo 3 lampi al secondo, per non dare fastidio agli occhi */
let anM = null, spettro = null; const bas = { picco: 0, salita: 0, pronto: true, attesa: 0, prima: [] };
export function menuBassi(dt) {
  if (!anM || elM.paused) return { livello: 0, colpo: 0 };
  spettro = spettro || new Float32Array(anM.frequencyBinCount); anM.getFloatFrequencyData(spettro);
  const passo = ctx.sampleRate / anM.fftSize, a = Math.round(45 / passo), z = Math.max(a + 1, Math.round(140 / passo)); let e = 0;
  for (let i = a; i < z; i++) e += 10 ** (spettro[i] / 10);
  e = Math.sqrt(e / (z - a));
  const P = bas.prima; for (const x of P) x.t += dt; while (P.length > 1 && P[0].t > 0.105) P.shift();
  const s = P.length ? Math.max(0, e - Math.min(...P.map(x => x.e))) : 0, cala = Math.max(0, 1 - dt / 6); P.push({ e, t: 0 });
  bas.picco = Math.max(e, bas.picco * cala); bas.salita = Math.max(s, bas.salita * cala); bas.attesa -= dt;
  if (s < bas.salita * 0.16) bas.pronto = true;
  const colpo = bas.pronto && bas.attesa <= 0 && s > 1e-4 && s > bas.salita * 0.4 ? s / bas.salita : 0;
  if (colpo) { bas.pronto = false; bas.attesa = 0.34; }
  return { livello: bas.picco > 1e-4 ? e / bas.picco : 0, colpo };
}
let urlM = '';
function metti(b) {
  idM = b.file; if (urlM) URL.revokeObjectURL(urlM); urlM = b.blob ? URL.createObjectURL(b.blob) : '';
  elM.src = urlM || 'music/' + encodeURIComponent(b.file.replace(/^music\//, ''));
  if (vuoleM()) elM.play().then(() => { inCoda = false; sfumaM(menuV(), ENTRA); }).catch(() => {});
  dilloM();
}
/* ---------- jukebox (jukebox.js): scelta del brano del menu ----------
   settings.menuBrano = file scelto; '' o un file che su questo dispositivo non c'è = casuale. La pausa è l'interruttore «Musica del menu» */
let miei = [], tCambioM = 0; const ascoltaM = new Set();
const dilloM = () => { for (const f of ascoltaM) f(); }, tuttiM = () => [...listM, ...miei], sceltoM = () => tuttiM().find(b => b.file === set().menuBrano) || null;
export const onMenu = f => { ascoltaM.add(f); };
export async function menuBrani() { await playlist(); return tuttiM().map(b => ({ id: b.file, titolo: b.mio ? b.title : titleOf(b), durata: b.durata || 0, mio: b.mio || 0 })); }
export const menuStato = () => { const s = sceltoM(); return { id: idM, scelto: s ? s.file : '', casuale: !s, accesa: menuOn(), suona: !!elM && !elM.paused && vuoleM() }; };
/* musiche aggiunte da chi gioca; se quella in ascolto è stata tolta si passa a un'altra */
export function menuMiei(l) { miei = l; if (elM && idM && !tuttiM().some(b => b.file === idM)) cambiaM(); else dilloM(); }
/* sfuma in fretta e passa al brano b (senza b: quello scelto o uno a caso) */
function cambiaM(b) {
  clearTimeout(tPausa); tPausa = 0; clearTimeout(tCambioM); tCambioM = 0;
  if (!elM) { menuMusica(); return; }
  const via = () => { tCambioM = 0; b ? metti(b) : prossimaM(); };
  if (elM.paused || !vuoleM()) return via();
  sfumaM(0, 0.3); inCoda = true; tCambioM = setTimeout(via, 330);
}
export function menuScegli(id) {
  M.setSettings({ menuBrano: id, menuMusic: true }); ensure(); syncUI();
  const s = sceltoM(); if (s && s.file === idM && elM && !tPausa) { menuMusica(); dilloM(); } else cambiaM();
}
export function menuSalta(v) {
  const L = tuttiM(); if (L.length < 2) return;
  const b = L[(L.findIndex(x => x.file === idM) + v + L.length) % L.length];
  M.setSettings({ menuMusic: true, ...(sceltoM() ? { menuBrano: b.file } : {}) }); syncUI(); cambiaM(b);   // in «Casuale» si resta in casuale
}
export function menuPausa() { M.setSettings({ menuMusic: !menuOn() }); ensure(); syncUI(); menuMusica(); dilloM(); }

/* ---------- effetti sonori (sintetizzati) ---------- */
let noiseBuf = null;
function noise() {
  if (noiseBuf) return noiseBuf;
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
// un tono: forma d'onda, frequenza (con glissando), inizio, durata, volume
function tone(type, f0, f1, t, dur, vol, out = sfxGain, attack = 0.005) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
}
// rumore filtrato (fruscii, colpi, vento): filtro passa-banda/basso/alto con frequenza che scorre
function hiss(type, f0, f1, t, dur, vol, q = 1, out = sfxGain, attack = 0.01) {
  const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise(); f.type = type; f.Q.value = q;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
}
const last = {};
/* suona un effetto per nome. opts: n (quante carte / anello della catena), big (0..1), mine */
export function play(name, opts = {}) {
  if (!sfxOn()) return;
  const c = ensure(); if (!c || c.state !== 'running') return;
  const D = M.getDuel();
  if (D && D.sim) return;   // le simulazioni della CPU non suonano
  const now = performance.now();
  if (last[name] && now - last[name] < 45) return;   // lo stesso suono non si accavalla
  last[name] = now;
  const t = c.currentTime + 0.01, n = opts.n || 1, big = opts.big || 0;
  switch (name) {
    case 'ui': tone('sine', 880, 1320, t, 0.08, 0.15); break;
    case 'draw':   // carte pescate: fruscio della carta, una per carta
      for (let i = 0; i < Math.min(n, 6); i++) { hiss('bandpass', 2600, 6500, t + i * 0.11, 0.09, 0.35, 1.2); tone('triangle', 1900, 2600, t + i * 0.11, 0.03, 0.05); }
      break;
    case 'flip': hiss('bandpass', 900, 3800, t, 0.14, 0.32, 0.9); tone('sine', 520, 780, t + 0.06, 0.07, 0.06); break;
    case 'set': hiss('lowpass', 1800, 500, t, 0.12, 0.3); tone('sine', 180, 120, t, 0.08, 0.12); break;
    case 'summon': {   // evocazione: risalita luminosa + colpo sul campo; big = boss o Speciale
      hiss('bandpass', 400, 4200, t, 0.42, 0.22, 0.8, bus, 0.15);
      tone('sine', 220, 660, t, 0.4, 0.13, bus, 0.08);
      tone('sine', 70, 40, t + 0.38, 0.35, 0.45 + big * 0.3);
      hiss('lowpass', 900, 120, t + 0.38, 0.3, 0.35);
      if (big > 0) [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, t + 0.42 + i * 0.07, 0.7, 0.07 + big * 0.05, bus, 0.01));
      if (big > 0.8) { tone('sawtooth', 55, 41, t + 0.38, 1.1, 0.12); hiss('lowpass', 400, 60, t + 0.38, 1.0, 0.3); }
      break;
    }
    case 'chain': {   // catena: campanelli che salgono, più alti a ogni anello
      const base = 660 * Math.pow(1.122, Math.min(n, 8) - 1);
      [1, 1.25, 1.5].forEach((k, i) => tone('sine', base * k, base * k, t + i * 0.07, 0.5, 0.11, bus));
      hiss('highpass', 6000, 9000, t, 0.35, 0.08, 0.7, bus);
      break;
    }
    case 'target': tone('square', 1400, 1400, t, 0.05, 0.05); tone('square', 1900, 1900, t + 0.08, 0.06, 0.05); break;
    case 'negate':   // effetto annullato: vetro che si rompe e tono che crolla
      for (let i = 0; i < 5; i++) hiss('highpass', 3000 + Math.random() * 4000, 2500, t + i * 0.035, 0.12, 0.25, 2);
      tone('sawtooth', 880, 110, t, 0.5, 0.1);
      break;
    case 'attack':   // dichiarazione d'attacco: folata + ringhio basso
      hiss('bandpass', 300, 2600, t, 0.32, 0.4, 0.9, sfxGain, 0.08);
      tone('sawtooth', 110, 70, t, 0.3, 0.07);
      break;
    case 'strike':   // il colpo va a segno
      tone('sine', 150, 38, t, 0.35, 0.7); hiss('lowpass', 2500, 150, t, 0.28, 0.55); tone('square', 90, 50, t, 0.12, 0.08);
      break;
    case 'destroy':  // carta distrutta: si sbriciola
      hiss('lowpass', 2400, 200, t, 0.45, 0.4); for (let i = 0; i < 4; i++) hiss('bandpass', 1500 - i * 250, 600, t + 0.05 + i * 0.06, 0.08, 0.18, 3);
      break;
    case 'banish':   // bandita: risucchio verso l'alto
      hiss('bandpass', 300, 5000, t, 0.5, 0.25, 4, bus, 0.3); tone('sine', 300, 1200, t, 0.5, 0.06, bus, 0.3);
      break;
    case 'grave': hiss('lowpass', 1200, 300, t, 0.2, 0.2); break;
    case 'hand': hiss('bandpass', 3000, 5500, t, 0.08, 0.25, 1.2); break;
    case 'damage': { // Life Points persi: più grande il colpo, più profondo il suono
      tone('sine', 220, 70, t, 0.4 + big * 0.5, 0.35 + big * 0.35); tone('triangle', 440, 150, t, 0.3, 0.08);
      if (big > 0.5) hiss('lowpass', 1500, 80, t, 0.7, 0.4);
      break;
    }
    case 'heal': [784, 988, 1175, 1568].forEach((f, i) => tone('sine', f, f, t + i * 0.06, 0.35, 0.08, bus)); break;
    case 'turn':     // nuovo turno: gong
      [98, 196, 294.5].forEach((f, i) => tone('sine', f, f * 0.995, t, 1.6 - i * 0.3, 0.22 / (i + 1), bus, 0.01));
      hiss('bandpass', 800, 400, t, 0.4, 0.06, 1.5);
      break;
    case 'phase': tone('sine', 1046, 1046, t, 0.18, 0.06, bus); tone('sine', 1568, 1568, t + 0.05, 0.15, 0.04, bus); break;
    case 'win': [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone('triangle', f, f, t + i * 0.12, i === 6 ? 1.2 : 0.3, 0.13, bus)); break;
    case 'lose': [392, 349, 311, 262].forEach((f, i) => tone('triangle', f, f * 0.98, t + i * 0.28, i === 3 ? 1.3 : 0.4, 0.12, bus)); break;
    case 'diceRoll':  // dadi scossi in mano: tanti piccoli clic di plastica
      for (let i = 0; i < 9; i++) { const k = t + i * 0.045 + Math.random() * 0.02; hiss('bandpass', 2500 + Math.random() * 2500, 2000, k, 0.035, 0.22, 4); }
      break;
    case 'diceHit':   // il dado batte sul tavolo
      tone('sine', 260, 90, t, 0.12, 0.25 + big * 0.3); hiss('bandpass', 1800, 900, t, 0.08, 0.3 * (0.4 + big), 2.5);
      for (let i = 1; i < 3; i++) hiss('bandpass', 3000, 2000, t + i * 0.05, 0.03, 0.1 * big, 4);
      break;
  }
}
/* dagli eventi del duello (vista.js) al suono giusto */
const L_HAND = 0x02, L_GRAVE = 0x10, L_REMOVED = 0x20, L_ONFIELD = 0x0c;
export function fx(f, extra = {}) {
  switch (f.kind) {
    case 'draw': return play('draw', { n: (f.codes || []).length || 1 });
    case 'shuffle': return play('draw', { n: 6 });
    case 'summon': return play('summon', { big: extra.boss ? 1 : f.how === 62 ? 0.5 : 0 });
    case 'flip': return play('flip');
    case 'chain': return play('chain', { n: f.n });
    case 'target': return play('target');
    case 'negate': case 'nomeneg': return play('negate');
    case 'attack': return play('attack');
    case 'strike': return play('strike');
    case 'banner': return play(f.turn ? 'turn' : 'phase');
    case 'move': {
      const to = (f.to && f.to.location) & 0x3ff, from = (f.from && f.from.location) & 0x3ff;
      if (to === L_REMOVED) return play('banish');
      if (to === L_GRAVE && (f.reason & 0x1) && (from & L_ONFIELD)) return play('destroy');
      if (to === L_GRAVE) return play('grave');
      if (to === L_HAND) return play('hand');
      if ((to & L_ONFIELD) && f.to.position && (f.to.position & 0xA)) return play('set');
      return;
    }
  }
}

/* ---------- comandi: tasto 🔊 nel duello e sezione «Audio» nelle impostazioni ---------- */
export function syncUI() {
  for (const i of document.querySelectorAll('input[data-snd]')) {
    const k = i.dataset.snd;
    if (k === 'music') i.checked = musicOn();
    else if (k === 'sfx') i.checked = sfxOn();
    else if (k === 'menuMusic') i.checked = menuOn();
    else if (k === 'menuVol') { i.value = menuV(); i.disabled = !menuOn(); }
    else if (k === 'musicVol') { i.value = mVol(); i.disabled = !musicOn(); }
    else if (k === 'sfxVol') { i.value = sVol(); i.disabled = !sfxOn(); }
  }
  const b = document.getElementById('snd');
  if (b) b.textContent = musicOn() || sfxOn() ? '🔊' : '🔇';
  const now = document.querySelector('#sndp .snd-now'), n = list ? list.length : 0;
  if (now) now.textContent = !n ? (list ? 'Nessuna canzone caricata' : '…') : !musicOn() ? 'Musica spenta' : nowPlaying() || '…';
  for (const x of document.querySelectorAll('#sndp [data-snd=prev],#sndp [data-snd=next]')) x.disabled = !musicOn() || n < 2;
  // scelta del genere: stessi tasti nel duello e nelle impostazioni
  for (const box of document.querySelectorAll('.snd-gen')) {
    const voci = ['', ...generi()], k = voci.join();
    if (box.dataset.k !== k) {
      box.dataset.k = k; box.replaceChildren(...voci.map(g => { const t = document.createElement('button'); t.type = 'button'; t.dataset.gen = g; t.textContent = g ? GENERI[g] || '🎵 ' + g.charAt(0).toUpperCase() + g.slice(1) : '🔀 Tutte'; return t; }));
    }
    for (const t of box.children) { const on = t.dataset.gen === genere(); t.classList.toggle('on', on); t.setAttribute('aria-pressed', String(on)); t.disabled = !!list && (!n || !haGenere(t.dataset.gen)); }
  }
}
export function initUI() {
  const b = document.getElementById('snd'), p = document.getElementById('sndp');
  if (b && p) {
    b.addEventListener('click', e => { e.stopPropagation(); p.hidden = !p.hidden; b.setAttribute('aria-expanded', String(!p.hidden)); syncUI(); });
    document.addEventListener('pointerdown', e => { if (!p.hidden && !p.contains(e.target) && e.target !== b) { p.hidden = true; b.setAttribute('aria-expanded', 'false'); } }, true);
    p.querySelector('[data-snd=next]').addEventListener('click', () => skipTrack());
    p.querySelector('[data-snd=prev]').addEventListener('click', () => prevTrack());
  }
  const menu = document.getElementById('menu'); if (menu) new MutationObserver(menuMusica).observe(menu, { attributes: true, attributeFilter: ['hidden'] });
  for (const i of document.querySelectorAll('input[data-snd]')) {
    const k = i.dataset.snd;
    if (k === 'menuMusic') i.addEventListener('change', () => { M.setSettings({ menuMusic: i.checked }); syncUI(); menuMusica(); dilloM(); });
    else if (k === 'menuVol') { i.addEventListener('input', () => { if (gM && !elM.paused) sfumaM(+i.value, 0.1); }); i.addEventListener('change', () => { M.setSettings({ menuVol: +i.value }); syncUI(); }); }
    else if (k === 'music') i.addEventListener('change', () => { setMusic(i.checked); syncUI(); });
    else if (k === 'sfx') i.addEventListener('change', () => { setSfx(i.checked); syncUI(); });
    else if (k === 'musicVol') { i.addEventListener('input', () => { if (ctx && el && !el.paused) fadeTo(+i.value, 0.1); }); i.addEventListener('change', () => { setMusicVol(i.value); syncUI(); }); }
    else if (k === 'sfxVol') { i.addEventListener('input', () => { if (sfxGain) sfxGain.gain.value = +i.value; }); i.addEventListener('change', () => { setSfxVol(i.value); syncUI(); play('chain', { n: 2 }); }); }
  }
  for (const box of document.querySelectorAll('.snd-gen')) box.addEventListener('click', e => { const t = e.target.closest('[data-gen]'); if (t && !t.disabled) setGenere(t.dataset.gen); });
  onTrackChange(syncUI);
  syncUI();
  trackCount().then(n => {
    const info = document.getElementById('sndinfo');
    if (info) info.textContent = n ? `${n} ${n === 1 ? 'canzone trovata' : 'canzoni trovate'}: ${n === 1 ? 'suona' : 'suonano in ordine casuale'} durante i duelli. Musica creata con Suno.` : 'Nessuna canzone caricata: per aggiungerle mettile nella cartella music/ del sito.';
    const im = document.getElementById('menuinfo');
    if (im) im.textContent = listM.length ? `♪ ${listM.map(titleOf).join(', ')}` : 'Nessuna musica del menu caricata: metti nella cartella music/ del sito un file che si chiama menu.mp3.';
    syncUI();
  });
}

/* per le prove: brano del duello, punto in cui è e punto in cui dovrebbe essere */
export const statoMusica = () => ({ file: idx >= 0 && list ? list[order[idx]].file : '', punto: el ? el.currentTime : 0, durata: el ? el.duration || 0 : 0, atteso: insieme && ins ? puntoIns() : null, suona: !!el && !el.paused, volume: musicGain ? musicGain.gain.value : 0 });
