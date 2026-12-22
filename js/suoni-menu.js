/* ============================================================
   Duelist Lab 3D · SUONI DI PASSAGGIO tra le schede del menu
   - Tutti sintetizzati con Web Audio (niente file): ogni suono è fatto a strati, con riverbero e si sposta a destra o a sinistra
     secondo la direzione in cui si cambia scheda
   - SUONI: elenco per le Impostazioni; suona(ctx, uscita, id, verso) ne fa partire uno (verso -1 = scheda a sinistra, 1 = a destra)
   ============================================================ */
export const SUONI = [
  ['portone', '🚪', 'Portone di pietra', 'La pietra striscia e si chiude con un tonfo'],
  ['millennio', '👁️', 'Occhio del Millennio', 'Coro dorato e scintille che salgono'],
  ['ombre', '🌑', 'Regno delle Ombre', 'Risucchio cupo con sussurri'],
  ['ingranaggi', '⚙️', 'Ingranaggi', 'Scatti di ferro e un aggancio pesante'],
  ['duello', '💿', 'Disco del duello', 'Il disco si accende e le lame si aprono'],
  ['carte', '🃏', 'Ventaglio di carte', 'Carte sfogliate veloci e folata'],
  ['portale', '🌀', 'Portale', 'Vortice che gira e ti inghiotte'],
  ['fulmine', '⚡', 'Fulmine divino', 'Scarica elettrica e tuono'],
  ['deserto', '🏜️', 'Vento del deserto', 'Sabbia nel vento e arpa egizia'],
  ['cinema', '🎬', 'Colpo da film', 'Folata e basso profondo che fa tremare'],
];
export const SUONO_BASE = 'portone';

const memo = new WeakMap();   // per ogni contesto audio: rumore, eco della sala, distorsione
function attrezzi(c) {
  let a = memo.get(c); if (a) return a;
  const sr = c.sampleRate, rum = c.createBuffer(1, sr * 2, sr), d = rum.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const eco = c.createBuffer(2, sr * 2.4 | 0, sr);   // sala di pietra: coda che si spegne e perde gli acuti
  for (let k = 0; k < 2; k++) { const e = eco.getChannelData(k); let b = 0; for (let i = 0; i < e.length; i++) { const x = i / e.length, m = 0.75 * (1 - x) ** 2 + 0.05; b += ((Math.random() * 2 - 1) - b) * m; e[i] = b * (1 - x) ** 3.2 * (i < sr * 0.012 ? 0 : 1); } }
  const cur = new Float32Array(512); for (let i = 0; i < 512; i++) cur[i] = Math.tanh((i / 256 - 1) * 3.2);
  a = { rum, eco, cur }; memo.set(c, a); return a;
}

export function suona(c, uscita, id, verso = 1) {
  const { rum, eco, cur } = attrezzi(c), t0 = c.currentTime + 0.02, V = verso < 0 ? -1 : 1, nodi = [];
  const nodo = (x, ...a) => { nodi.push(x); a.reduce((p, q) => (p.connect(q), q), x); return x; };
  const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.004; comp.release.value = 0.18; nodo(comp, uscita);
  const rv = c.createConvolver(); rv.buffer = eco; const wet = c.createGain(); nodo(rv, wet, comp);
  const LIV = { portone: 1.05, millennio: 1.5, ombre: 1.2, ingranaggi: 1.15, duello: 2.2, carte: 2.5, portale: 1.1, fulmine: 0.85, deserto: 1.45, cinema: 0.95 };
  const mix = c.createGain(); mix.gain.value = LIV[id] || 1; nodo(mix, comp); mix.connect(rv);
  let fine = 0;
  const busta = (g, at, dur, vol, att) => { const p = g.gain; p.setValueAtTime(0.0001, at); p.exponentialRampToValueAtTime(vol, at + att); p.exponentialRampToValueAtTime(0.0001, at + dur); fine = Math.max(fine, at + dur - t0); };
  // da = posizione di partenza, a = di arrivo (-1 sinistra, 1 destra), già girate secondo il verso
  const posto = (at, dur, da, a) => { if (!c.createStereoPanner) return mix; const p = c.createStereoPanner(); p.pan.setValueAtTime(da * V, at); p.pan.linearRampToValueAtTime(a * V, at + dur); nodo(p, mix); return p; };
  /* tono e rumore. o: att attacco, da/a posizione, q filtro, lp taglio degli acuti, sporco distorsione, vib [Hz, ampiezza] */
  const tono = (tipo, f0, f1, at, dur, vol, o = {}) => {
    at += t0; const s = c.createOscillator(), g = c.createGain(); s.type = tipo; s.frequency.setValueAtTime(f0, at); if (f1 !== f0) s.frequency.exponentialRampToValueAtTime(f1, at + (o.scivola || dur)); s.detune.value = o.det || 0;
    if (o.vib) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = o.vib[0]; k.gain.value = o.vib[1]; nodo(l, k); k.connect(s.frequency); l.start(at); l.stop(at + dur); }
    busta(g, at, dur, vol, o.att || 0.006); const giro = [g]; if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 0.8; f.frequency.setValueAtTime(o.lp[0], at); f.frequency.exponentialRampToValueAtTime(o.lp[1], at + dur); giro.unshift(f); } if (o.sporco) { const w = c.createWaveShaper(); w.curve = cur; giro.unshift(w); }
    nodo(s, ...giro, posto(at, dur, o.da ?? 0, o.a ?? o.da ?? 0)); s.start(at); s.stop(at + dur + 0.03);
  };
  const soffio = (tipo, f0, f1, at, dur, vol, o = {}) => {
    at += t0; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = rum; s.loop = true; s.playbackRate.value = o.passo || 1; f.type = tipo; f.Q.value = o.q ?? 1; f.frequency.setValueAtTime(f0, at); if (o.meta) { f.frequency.exponentialRampToValueAtTime(o.meta, at + dur * 0.5); } f.frequency.exponentialRampToValueAtTime(f1, at + dur);
    busta(g, at, dur, vol, o.att || 0.01); nodo(s, f, g, posto(at, dur, o.da ?? 0, o.a ?? o.da ?? 0)); s.start(at, Math.random() * 1.5); s.stop(at + dur + 0.03);
  };
  const ferro = (f, at, dur, vol, o = {}) => [1, 2.76, 5.4, 8.93, 11.3].forEach((k, i) => tono(i ? 'sine' : 'triangle', f * k, f * k * 0.995, at, dur / (1 + i * 0.6), vol / (1 + i * 0.7), { att: 0.002, ...o }));   // parziali stonate = metallo
  const tonfo = (f, at, dur, vol) => { tono('sine', f, f * 0.32, at, dur, vol, { att: 0.004, scivola: dur * 0.45 }); soffio('lowpass', 900, 90, at, dur * 0.5, vol * 0.7); };
  const R = Math.random;
  wet.gain.value = 0.5;
  switch (id) {
    case 'portone':
      soffio('lowpass', 160, 420, 0, 0.95, 0.75, { att: 0.14, q: 4, da: -0.5, a: 0.4 }); soffio('bandpass', 520, 900, 0.03, 0.88, 0.28, { att: 0.1, q: 1.4, da: -0.6, a: 0.5, passo: 0.5 }); tono('sawtooth', 43, 52, 0, 0.95, 0.22, { att: 0.12, lp: [160, 300], vib: [17, 5] });
      for (let i = 0; i < 26; i++) { const x = i / 26; soffio('bandpass', 700 + R() * 1900, 500, 0.05 + x * 0.82 + R() * 0.03, 0.03 + R() * 0.03, 0.1 + R() * 0.2, { q: 5, da: x - 0.5 }); }
      tonfo(105, 0.92, 0.75, 0.95); soffio('bandpass', 1500, 400, 0.93, 0.1, 0.4, { q: 1 }); for (let i = 0; i < 7; i++) soffio('bandpass', 2200 + R() * 2600, 1500, 1.02 + i * 0.055 + R() * 0.03, 0.03, 0.1 - i * 0.01, { q: 6, da: R() - 0.5 });
      wet.gain.value = 0.75; break;
    case 'millennio':
      [146.8, 220, 293.7, 370, 440].forEach((f, i) => { for (const d of [-7, 7]) tono('sawtooth', f, f, i * 0.035, 1.5, 0.05, { att: 0.35, det: d, lp: [380, 2600], da: d / 12, vib: [5, 1.6] }); });
      [587, 740, 880, 1175, 1480, 1760, 2349].forEach((f, i) => { tono('sine', f, f, 0.1 + i * 0.07, 0.9, 0.13, { da: -0.7 + i * 0.22 }); tono('sine', f * 2.01, f * 2, 0.1 + i * 0.07, 0.4, 0.045, { da: -0.7 + i * 0.22 }); });
      for (let i = 0; i < 14; i++) tono('sine', 3200 + R() * 3800, 5200, 0.5 + R() * 0.7, 0.13, 0.025, { da: R() * 2 - 1 }); tono('sine', 73, 73, 0, 1.4, 0.35, { att: 0.2 }); soffio('highpass', 4000, 9000, 0, 0.75, 0.07, { att: 0.55 });
      wet.gain.value = 0.95; break;
    case 'ombre':
      soffio('bandpass', 180, 2600, 0, 0.8, 0.55, { att: 0.72, q: 2.4, da: -0.9, a: 0 }); for (const [f, d] of [[55, -12], [55, 12], [58.3, 0], [82, 5]]) tono('sawtooth', f, f * 0.72, 0, 1.5, 0.16, { att: 0.6, det: d, lp: [180, 700], sporco: 1, da: d / 14 });
      for (let i = 0; i < 9; i++) soffio('bandpass', 2300 + R() * 2200, 1500 + R() * 1200, 0.12 + i * 0.1 + R() * 0.04, 0.12, 0.1, { att: 0.05, q: 7, da: R() * 2 - 1 });   // sussurri
      tonfo(82, 0.78, 1, 0.85); tono('sine', 311, 293, 0.78, 1.1, 0.06, { att: 0.06, vib: [6, 7], da: 0.5 }); tono('sine', 440, 415, 0.78, 1.1, 0.045, { att: 0.06, vib: [5, 9], da: -0.5 });
      wet.gain.value = 1; break;
    case 'ingranaggi':
      for (let i = 0; i < 11; i++) { const x = 0.055 * i + 0.0022 * i * i, p = i / 10 - 0.5; soffio('bandpass', 2600 + (i % 2) * 900, 1700, x, 0.03, 0.6, { q: 3, da: p }); ferro(620 + (i % 2) * 130, x, 0.07, 0.11, { da: p }); tono('sine', 170, 90, x, 0.05, 0.3); }
      soffio('bandpass', 300, 480, 0, 0.8, 0.16, { q: 5, att: 0.1, passo: 0.6 }); tonfo(120, 0.88, 0.5, 0.85); ferro(212, 0.88, 0.85, 0.24); ferro(337, 0.9, 0.6, 0.13, { da: 0.4 }); soffio('highpass', 3000, 6500, 1.02, 0.42, 0.13, { att: 0.03, da: 0.3 });   // sbuffo di vapore
      wet.gain.value = 0.5; break;
    case 'duello':
      tono('sawtooth', 110, 880, 0, 0.42, 0.16, { att: 0.05, lp: [500, 5200], q: 6, da: -0.6, a: 0.3 }); tono('square', 55, 440, 0, 0.42, 0.07, { att: 0.05, lp: [300, 2500], da: -0.6, a: 0.3 }); soffio('bandpass', 900, 5200, 0, 0.42, 0.22, { att: 0.3, q: 1.4, da: -0.7, a: 0.4 });
      for (let i = 0; i < 3; i++) { const x = 0.42 + i * 0.095; soffio('bandpass', 3400 + i * 700, 1300, x, 0.05, 0.6, { q: 1.6, da: -0.4 + i * 0.4 }); ferro(480 + i * 120, x, 0.16, 0.1, { da: -0.4 + i * 0.4 }); tono('sine', 190, 70, x, 0.09, 0.5); }
      [880, 1318.5, 1760].forEach((f, i) => { tono('triangle', f, f, 0.74 + i * 0.075, 0.5, 0.12, { da: -0.3 + i * 0.3 }); tono('square', f, f, 0.74 + i * 0.075, 0.09, 0.03); }); tono('sawtooth', 110, 110, 0.72, 0.8, 0.1, { att: 0.04, lp: [1600, 200] });
      wet.gain.value = 0.35; break;
    case 'carte':
      for (let i = 0; i < 17; i++) { const x = 0.03 * i + 0.0008 * i * i, p = i / 16 * 1.6 - 0.8; soffio('bandpass', 1900 + i * 230, 5400, x, 0.045, 0.4 + i * 0.012, { q: 1.1, da: p }); tono('triangle', 900 + i * 70, 500, x, 0.018, 0.14, { da: p }); }
      soffio('bandpass', 500, 700, 0.18, 0.72, 0.5, { att: 0.3, q: 0.9, meta: 3400, da: -0.8, a: 0.9 }); soffio('bandpass', 1500, 500, 0.86, 0.09, 0.75, { q: 0.8, da: 0.3 }); tono('sine', 230, 85, 0.86, 0.13, 0.6); [1568, 2093, 3136].forEach((f, i) => tono('sine', f, f, 0.9 + i * 0.045, 0.45, 0.055, { da: 0.3 }));
      wet.gain.value = 0.3; break;
    case 'portale':
      for (let i = 0; i < 9; i++) { const v = i % 2 ? 1 : -1; soffio('bandpass', 350 * 1.22 ** i, 350 * 1.22 ** (i + 1.6), i * 0.1, 0.24, 0.42, { att: 0.1, q: 5, da: v * 0.9, a: -v * 0.9 }); }
      for (const d of [-15, 0, 15]) tono('sawtooth', 65, 262, 0, 1, 0.09, { att: 0.5, det: d, lp: [220, 3000], q: 7, da: d / 18 }); tono('sine', 220, 1320, 0, 0.98, 0.1, { att: 0.6, vib: [11, 42], da: -0.4, a: 0.4 });
      tono('sine', 1320, 110, 0.98, 0.55, 0.2, { scivola: 0.35, da: 0.3 }); tonfo(98, 0.98, 0.8, 0.85); soffio('highpass', 7000, 1500, 0.98, 0.6, 0.2);
      wet.gain.value = 0.8; break;
    case 'fulmine':
      for (let i = 0; i < 20; i++) { const x = R() * 0.45; soffio('highpass', 2000 + R() * 5000, 1400, x, 0.012 + R() * 0.035, 0.2 + R() * 0.45, { q: 2, da: R() * 2 - 1 }); } tono('sawtooth', 120, 120, 0, 0.45, 0.16, { att: 0.03, sporco: 1, lp: [5000, 900], vib: [47, 90], da: -0.7, a: 0.2 });
      soffio('highpass', 900, 350, 0.45, 0.2, 1, { q: 0.4, att: 0.002 }); tono('sawtooth', 1900, 60, 0.45, 0.25, 0.4, { sporco: 1 }); tonfo(130, 0.46, 1.1, 1); soffio('lowpass', 520, 70, 0.52, 1.5, 0.95, { att: 0.07, passo: 0.5, da: -0.3, a: 0.7 }); for (let i = 0; i < 5; i++) soffio('lowpass', 420, 90, 0.75 + i * 0.17 + R() * 0.06, 0.28, 0.5 - i * 0.07, { att: 0.03, da: R() * 1.4 - 0.7 });
      wet.gain.value = 0.7; break;
    case 'deserto':
      soffio('bandpass', 420, 480, 0, 1.6, 0.42, { att: 0.55, q: 3.2, meta: 1150, da: -0.9, a: 0.9 }); soffio('bandpass', 800, 700, 0.15, 1.35, 0.2, { att: 0.5, q: 9, meta: 1900, da: -0.6, a: 0.8 }); soffio('highpass', 5200, 7500, 0.05, 1.3, 0.11, { att: 0.5, da: -0.8, a: 0.8 });
      [293.7, 311.1, 370, 392, 440, 466.2, 587.3].forEach((f, i) => { const x = 0.12 + i * 0.085; tono('triangle', f, f * 0.999, x, 0.85, 0.24, { att: 0.003, lp: [4200, 500], da: -0.6 + i * 0.2 }); tono('sine', f * 2, f * 2, x, 0.4, 0.08, { da: -0.6 + i * 0.2 }); soffio('bandpass', f * 5, f * 3, x, 0.02, 0.16, { q: 2 }); });
      tono('sine', 73.4, 73.4, 0.1, 1.4, 0.28, { att: 0.1 }); wet.gain.value = 0.85; break;
    case 'cinema':
      soffio('bandpass', 220, 5200, 0, 0.62, 0.75, { att: 0.55, q: 0.9, da: -1, a: 0.1 }); tono('sine', 90, 420, 0, 0.6, 0.14, { att: 0.5 });
      tono('sine', 118, 30, 0.6, 1.5, 1, { att: 0.004, scivola: 0.6 }); soffio('lowpass', 2600, 90, 0.6, 0.55, 0.9, { att: 0.003 }); for (const [f, d] of [[55, -9], [55, 9], [82.4, 0], [110, 6]]) tono('sawtooth', f, f * 0.97, 0.61, 1.35, 0.17, { att: 0.015, det: d, sporco: 1, lp: [2300, 110], da: d / 12 }); soffio('highpass', 6000, 3000, 0.62, 0.9, 0.1);
      wet.gain.value = 0.7; break;
  }
  if (c.state) setTimeout(() => nodi.forEach(n => { try { n.disconnect(); } catch { /* già staccato */ } }), (fine + 2.8) * 1000);
  return fine;
}
