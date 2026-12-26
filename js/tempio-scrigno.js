/* ============================================================
   Duelist Lab 3D · INTERNO DELLO SCRIGNO DEI DECK (lo chiama tempio3d.js)
   - vasca: fondo di smalto a stelle d'oro (come i soffitti delle tombe), pareti interne coi geroglifici, bordo d'oro con pietre
     incastonate e scarabei agli angoli, dentro del coperchio con lo scarabeo alato, monete d'oro dove non ci sono deck
   - ogni deck è un mazzetto di carte un po' sfalsate con in cima la carta scelta, in uno scomparto d'oro con la targhetta del nome
   - telecamera: dall'alto, agganciata al riquadro .db-cassa della pagina. Il fondo della vasca coincide con quel riquadro e ogni mazzetto
     sta sotto al suo bottone trasparente: scorrendo la pagina è la telecamera che si sposta. Col telefono in piedi la vista fa un quarto
     di giro (il lato lungo della cassa va in verticale); se l'elenco è lungo la cassa si allunga
   vasca({ … }) → { lista(l, corpo), misura(), passo(ap, su, t, dt, still), posa(cam, e), tuffo(id), via() }
   ============================================================ */
import { glifo, sporge, scolpisci } from './tempio-glifi.js';
const T = window.THREE, mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
export const LARGA = 1.84, FONDA = 0.99, GIU = 0.3, FOV = 34;   // misure dentro la cassa; GIU = quanto il fondo sta sotto al bordo; FOV = obiettivo della vista dall'alto

/* g = scrigno, ca = cassa (si allunga), lid = coperchio, bordo = altezza del bordo, L/D = misure esterne */
export function vasca({ P, E, std, add, schiera, tela, TX, g, ca, lid, bordo, L, D, DD, carta, nome, R, ridisegna }) {
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, verde = /^#0[4-7]1/.test(P.tappeto), VV = [-1, 1];
  const smalto = verde ? '#0b3326' : '#12264f', yF = bordo - GIU;
  /* ---- fondo: smalto e stelle d'oro, si ripete ---- */
  const stelle = f => { for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) for (const k of [0, 1]) f(c * 128 + (r % 2) * 64 + k * 0 - (r % 2 && c === 3 && k ? 512 : 0), r * 128 + 64); };
  const rf = scolpisci(512, 512, { ripeti: true, forza: 2.6, ombra: 0.9, grana: 0.02,
    colore(c, w, h) { c.fillStyle = smalto; c.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { c.fillStyle = i % 2 ? 'rgba(120,170,255,.05)' : 'rgba(0,0,0,.12)'; const r = 3 + rnd() * 22; c.beginPath(); c.arc(rnd() * w, rnd() * h, r, 0, 7); c.fill(); } c.fillStyle = '#d8a63c'; stelle((x, y) => glifo(c, 'stella', x, y, 46, 'sagoma')); },
    alto(c, w, h) { c.fillStyle = 'rgb(90,90,90)'; c.fillRect(0, 0, w, h); stelle((x, y) => sporge(c, 'stella', x, y, 46, 95)); } });
  TX.fondoS = rf.map; TX.fondoN = rf.normalMap;
  add(ca, new T.PlaneGeometry(LARGA, FONDA), std('#fff', { ...rf, roughness: 0.42, metalness: 0.25 }), 0, yF, 0, [-Math.PI / 2, 0, 0]);
  /* ---- pareti interne, coperchio di dentro, pietre sul bordo ---- */
  const fila = (n, passo) => f => n.split(' ').forEach((s, i) => f.glifo(s, 90 + i * passo, 130, 150, { largo: 92 }));
  const lungo = E.targa('targaI', 1600, 260, fila('ankh occhio djed scarabeo was sole nodo falco nodo sole was scarabeo djed occhio ankh', 101.5), { cornice: 26, fondo: smalto }), corto = E.targa('targaJ', 860, 260, fila('was ankh occhio scarabeo sole occhio ankh was', 97), { cornice: 26, fondo: smalto });
  for (const v of VV) { add(ca, new T.PlaneGeometry(LARGA, GIU), lungo, 0, bordo - GIU / 2, v * (FONDA / 2 - 0.003), [0, v > 0 ? Math.PI : 0, 0]); add(ca, new T.PlaneGeometry(FONDA, GIU), corto, v * (LARGA / 2 - 0.003), bordo - GIU / 2, 0, [0, -v * Math.PI / 2, 0]); }
  const dentroL = E.targa('targaN', 1300, 760, f => { for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) f.glifo('stella', 95 + c * 100 + (r % 2) * 50, 90 + r * 118, 24); f.ali(650, 330, 540, 250); f.glifo('scarabeo', 650, 420, 330); f.glifo('sole', 650, 190, 110); for (const v of VV) { f.glifo('cobra2', 650 + v * 500, 560, 210, { sp: v, largo: 120 }); f.glifo('ankh', 650 + v * 330, 590, 150); } }, { cornice: 44, fondo: smalto, scuro: 0.8 });
  add(lid, new T.PlaneGeometry(L - 0.06, DD - 0.12), dentroL, 0, -0.024, DD / 2, [Math.PI / 2, 0, 0]);
  const gemma = new T.SphereGeometry(0.021, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), posti = [[], [], []]; let q = 0;
  for (const v of VV) { for (let i = 0; i < 21; i++) posti[q++ % 3].push([-0.86 + i * 0.086, bordo - 0.003, v * (D / 2 - 0.002)]); for (let i = 0; i < 11; i++) posti[q++ % 3].push([v * (L / 2 - 0.002), bordo - 0.003, -0.43 + i * 0.086]); }
  ['#1c8f86', '#b03a1c', '#2348a8'].forEach((c, i) => schiera(ca, gemma, std(c, { roughness: 0.12, metalness: 0.15, envMap: E.oro.envMap, emissive: c, emissiveIntensity: 0.25 }), posti[i]));
  const cordone = (w, x, z, o) => add(ca, new T.CylinderGeometry(0.011, 0.011, w, 10), E.oro, x, bordo - 0.004, z, o);
  for (const v of VV) { cordone(LARGA, 0, v * FONDA / 2, [0, 0, Math.PI / 2]); cordone(FONDA, v * LARGA / 2, 0, [Math.PI / 2, 0, 0]); }
  const mScar = std('#1b7d74', { roughness: 0.2, metalness: 0.3, envMap: E.oro.envMap, emissive: '#0c4a44', emissiveIntensity: 0.5 });
  for (const v of VV) for (const w of VV) { const s = E.gioiello(ca, 'scarabeo', 0.13, mScar, E.oro, 0.02, 0.008); s.position.set(v * (L / 2 - 0.004), bordo - 0.004, w * (D / 2 - 0.004)); s.rotation.set(-Math.PI / 2, 0, Math.atan2(-v, -w) + Math.PI); }
  /* ---- piano dello schermo: x a destra, y in su, z verso chi guarda; ci stanno deck e monete ---- */
  const piano = new T.Group(); piano.position.set(0, yF, 0); g.add(piano);
  const monete = new T.InstancedMesh(new T.CylinderGeometry(0.03, 0.03, 0.007, 22), std('#e0a53a', { metalness: 0.75, roughness: 0.42, envMap: E.oro.envMap, envMapIntensity: 1.1, emissive: '#7a4a08', emissiveIntensity: 0.25 }), 420); monete.count = 0; monete.material.map = TX.moneta = tela(128, 128, (c, w) => { c.fillStyle = '#ffdf9a'; c.fillRect(0, 0, w, w); c.strokeStyle = '#7a4a10'; c.lineWidth = 5; c.beginPath(); c.arc(64, 64, 50, 0, 7); c.stroke(); c.fillStyle = '#6a3c0c'; glifo(c, 'occhio', 64, 64, 66, 'sagoma', { largo: 74 }); }); monete.frustumCulled = false; piano.add(monete);

  /* ---- un mazzetto, largo 1: pila di carte sfalsate, carta scelta in cima, scomparto d'oro, targhetta ---- */
  const N = 7, SP = 0.3, H = 1.457;
  TX.taglio = tela(64, 128, (c, w, h) => { for (let y = 0; y < h; y++) { const v = y % 4 < 1 ? 120 : 205 + rnd() * 40; c.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.84 | 0})`; c.fillRect(0, y, w, 1); } });
  const pila = (() => {   // N blocchetti in una forma sola; quelli sotto escono un poco in basso a destra
    const po = [], no = [], uv = []; sd = 11;
    for (let i = 0; i < N; i++) { const k = N - 1 - i, b = new T.BoxGeometry(1, H, SP / N * 0.94).toNonIndexed(), a = b.attributes, r = k ? (rnd() - 0.5) * 0.034 : 0;
      for (let j = 0; j < a.uv.count; j++) if (j >= 24) a.uv.setXY(j, 0.5, 0.3); else if (j < 12) { const u = a.uv.getX(j); a.uv.setXY(j, a.uv.getY(j), u); }   // lati: le righe delle carte vanno per lungo
      b.rotateZ(r); b.translate(k * 0.017 + (k ? (rnd() - 0.5) * 0.02 : 0), -k * 0.019, (i + 0.5) * SP / N); po.push(...a.position.array); no.push(...a.normal.array); uv.push(...a.uv.array); b.dispose(); }
    const G = new T.BufferGeometry(); for (const [n, v, k] of [['position', po, 3], ['normal', no, 3], ['uv', uv, 2]]) G.setAttribute(n, new T.Float32BufferAttribute(v, k)); return G;
  })();
  const ret = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const cornice = (w, h, b, r) => { const s = ret(w, h, r); s.holes.push(ret(w - b * 2, h - b * 2, Math.max(0.01, r - b))); return new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 2, curveSegments: 4 }); };
  const gScomp = cornice(1.17, 1.64, 0.035, 0.07), gBuio = new T.PlaneGeometry(1.12, 1.6), gFaccia = new T.PlaneGeometry(1, H), gTarga = new T.PlaneGeometry(1.14, 0.42), gTargaB = cornice(1.17, 0.45, 0.022, 0.05), gOmbra = new T.PlaneGeometry(1.34, 1.8);
  TX.ombraD = tela(96, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'none'; for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,.09)'; c.fillRect(i, i, w - i * 2, h - i * 2); } });
  const mBuio = std(verde ? '#04110b' : '#080d1c', { roughness: 0.95 }), mTaglio = std('#fff', { map: TX.taglio, roughness: 0.8 }), mOmbra = new T.MeshBasicMaterial({ map: TX.ombraD, color: '#000', transparent: true, depthWrite: false });
  function mazzo() {
    const p = new T.Group(), y = -0.8, tc = tela(320, 466, (c, w, h) => { c.fillStyle = P.tappeto; c.fillRect(0, 0, w, h); }), tn = tela(384, 142, () => {});
    add(p, gBuio, mBuio, 0, y, 0.006); add(p, gScomp, E.oro, 0, y, 0.004); add(p, gOmbra, mOmbra, 0.05, y - 0.06, 0.012);
    const m = new T.Group(); m.position.set(-0.05, y + 0.06, 0.012); p.add(m); add(m, pila, mTaglio);
    add(m, gFaccia, std('#fff', { map: tc, roughness: 0.5, emissive: '#fff', emissiveMap: tc, emissiveIntensity: 0.34 }), 0, 0, SP + 0.002);
    add(p, gTargaB, E.oro, 0, y - 1.05, 0.004); add(p, gTarga, std('#fff', { map: tn, roughness: 0.8, emissive: '#fff', emissiveMap: tn, emissiveIntensity: 0.22 }), 0, y - 1.05, 0.03);
    p.userData = { tc, tn, m }; return p;
  }
  /* ---- elenco e misure prese dalla pagina ---- */
  const mazzi = new Map(), rq = { x: 0, y: 0, w: 0, h: 0 }; let corpo = null, inPiedi = innerHeight > innerWidth, u = 0, giri = 0, sopra = null, tuf = null, tufUlt = null, tk = 0, chiave = '', s1 = 1, ora = 0;
  const occhi = new ResizeObserver(() => { misura(); ridisegna(); });
  const suBottone = e => { const b = e.type === 'pointerleave' ? null : e.target.closest('.db-deck[data-id]'); sopra = b && b.dataset.id; };
  const butta = m => { piano.remove(m.p); m.p.userData.tc.dispose(); m.p.userData.tn.dispose(); m.p.userData.m.children[1].material.dispose(); m.p.children.at(-1).material.dispose(); };
  function immagine(m, F) { if (!F.length) return; const im = new Image(), d = m.d; im.onload = () => { if (m.d.card === d.card && m.d.art === d.art) { carta(P, m.p.userData.tc, im); ridisegna(); } }; im.onerror = () => immagine(m, F.slice(1)); im.src = F[0]; }
  function lista(l, el) {
    if (el !== corpo) { occhi.disconnect(); if (corpo) for (const e of ['pointerover', 'pointerleave', 'pointerdown']) corpo.removeEventListener(e, suBottone); corpo = el; if (el) { occhi.observe(el); for (const e of ['pointerover', 'pointerleave', 'pointerdown']) el.addEventListener(e, suBottone); } }
    const visti = new Set(l.map(d => d.id)); for (const [id, m] of mazzi) if (!visti.has(id)) { butta(m); mazzi.delete(id); }
    l.forEach((d, i) => {
      let m = mazzi.get(d.id); if (!m) { mazzi.set(d.id, m = { p: mazzo(), d: {}, nato: ora + i * 0.035 }); piano.add(m.p); }
      if (m.d.name !== d.name) nome(P, m.p.userData.tn, d.name, true);
      const nuova = m.d.card !== d.card || m.d.art !== d.art; m.d = d; if (nuova) immagine(m, [d.card, d.art].filter(Boolean));
    });
    misura(); ridisegna();
  }
  function misura() {
    const f = corpo && corpo.isConnected && corpo.querySelector('.db-cassa'), r = f && f.getBoundingClientRect(); if (!r || !r.width) return finta();
    inPiedi = innerHeight > innerWidth; u = (inPiedi ? FONDA : LARGA) / r.width; Object.assign(rq, { x: r.left, y: r.top, w: r.width, h: r.height });
    let basso = r.top, ult = null;
    corpo.querySelectorAll('.db-deck[data-id]').forEach(b => { const m = mazzi.get(b.dataset.id), c = b.getBoundingClientRect(); if (m) Object.assign(m, { x: (c.left + c.width / 2 - r.left - r.width / 2) * u, y: -(c.top - r.top - r.height / 2) * u, s: c.width / 1.1 * u }); if (c.bottom >= basso) { basso = c.bottom; ult = c; } });
    spargi(ult, basso, r);
  }
  /* scrigno appena toccato o ancora chiuso: posti provvisori, così i mazzi si vedono già mentre il coperchio si alza */
  function finta() {
    if (rq.w) return; inPiedi = innerHeight > innerWidth; const c = inPiedi ? 4 : 7, A = inPiedi ? FONDA : LARGA, B = inPiedi ? LARGA : FONDA, s = A * 0.93 / c; let i = 0;
    for (const m of mazzi.values()) Object.assign(m, { x: (i % c - (c - 1) / 2) * s, y: B / 2 - 0.04 - Math.floor(i++ / c) * s * 1.95, s: s / 1.28 });
  }
  /* monete nel posto libero: sotto all'ultima riga e accanto all'ultimo deck */
  const O = new T.Object3D();
  function spargi(ult, basso, r) {
    const ch = [r.width, r.height, basso - r.top, ult && ult.right - r.left].map(v => Math.round(v)).join(); if (ch === chiave) return; chiave = ch;
    const zone = [], m = 0.035, sx = -r.width * u / 2 + m, dx = -sx, giu = -r.height * u / 2 + m, y1 = -(basso - r.top - r.height / 2) * u - 0.03; if (y1 - giu > 0.05) zone.push([sx, dx, giu, y1]);
    if (ult && dx - (ult.right - r.left - r.width / 2) * u > 0.12) zone.push([(ult.right - r.left - r.width / 2) * u + 0.06, dx, y1 + 0.02, -(ult.top - r.top - r.height / 2) * u - 0.03]);
    sd = 91; let n = 0; const aree = zone.map(z => Math.max(0, (z[1] - z[0]) * (z[3] - z[2]))), tot = aree.reduce((a, b) => a + b, 0), quante = Math.min(420, Math.round(tot * 620));
    zone.forEach((z, i) => { const k = Math.round(quante * aree[i] / (tot || 1)); for (let j = 0; j < k && n < 420; j++) { const a = Math.pow(rnd(), 1.25);
      O.position.set(mix(z[0], z[1], rnd()), mix(z[2], z[3], a), 0.006 + rnd() * 0.075 * (1 - a)); O.rotation.set(Math.PI / 2 + (rnd() - 0.5) * 0.34, rnd() * 6, (rnd() - 0.5) * 0.34); O.scale.setScalar(0.8 + rnd() * 0.4); O.updateMatrix(); monete.setMatrixAt(n++, O.matrix); } });
    monete.count = n; monete.instanceMatrix.needsUpdate = true;
  }
  const qa = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0))), qb = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  /* a ogni fotogramma: dove sta il riquadro (la pagina scorre), quanto è lunga la cassa, i mazzi */
  function passo(ap, su, t, dt, still) {
    ora = t; const vedi = ap > 0.004; piano.visible = vedi; if (!vedi) return false;
    const f = corpo && corpo.isConnected && corpo.querySelector('.db-cassa'), r = f && f.getBoundingClientRect(); if (r && r.width) { rq.x = r.left; rq.y = r.top; rq.w = r.width; rq.h = r.height; u = (inPiedi ? FONDA : LARGA) / r.width; }
    piano.quaternion.copy(inPiedi ? qa : qb); const B = inPiedi ? LARGA : FONDA, s = mix(1, Math.max(1, rq.w ? rq.h * u / B : 1), smooth(su)), cambia = Math.abs(s - s1) > 1e-3; s1 = s;
    ca.scale.set(inPiedi ? s : 1, 1, inPiedi ? 1 : s); lid.scale.x = inPiedi ? s : 1; lid.position.z = -D / 2 * (inPiedi ? 1 : s) - 0.03;
    const rx = 4 * (inPiedi ? s : 1), ry = 2.15 * (inPiedi ? 1 : s); for (const x of [rf.map, rf.normalMap]) x.repeat.set(rx, ry);
    const giusta = rq.w ? s / Math.max(1, rq.h * u / B) : 1; piano.scale.y = Math.min(1, giusta);   // mentre la cassa si allunga i mazzi ci stanno sempre dentro
    for (const [id, m] of mazzi) {
      const e = still ? 1 : Math.min(1, Math.max(0, (t - m.nato) / 0.34)), cade = 1 - smooth(e), al = id === sopra && su > 0.95 ? 1 : 0; m.al = still ? al : (m.al || 0) + (al - (m.al || 0)) * Math.min(1, dt * 14);
      m.p.visible = !!m.s && e > 0; if (!m.p.visible) continue; m.p.position.set(m.x, m.y, 0); m.p.scale.setScalar(m.s); m.p.userData.m.position.z = 0.012 + cade * 1.6 + m.al * 0.28; m.p.userData.m.rotation.x = -m.al * 0.07;
    }
    const v = tuf && mazzi.has(tuf) ? 1 : 0; tk = still ? v : v > tk ? Math.min(1, tk + dt / 0.36) : Math.max(0, tk - dt / 0.3);
    return cambia;
  }
  const po = new T.Vector3(), qu = new T.Quaternion();
  /* mette la telecamera sopra la cassa: e = quanto (0 vista di prima … 1 dall'alto) */
  function posa(cam, e) {
    const w = innerWidth, h = R.domElement.clientHeight || innerHeight, U = u || (inPiedi ? FONDA : LARGA) / (w * 0.83), x0 = rq.w ? (w / 2 - rq.x - rq.w / 2) * U : 0, y0 = rq.w ? -(h / 2 - rq.y - rq.h / 2) * U : 0;
    let d = h * U / 2 / Math.tan(FOV * Math.PI / 360), x = x0, y = y0; const m = tk > 0 && mazzi.get(tufUlt); if (m && m.s) { const k = smooth(tk); x = mix(x, m.x, k); y = mix(y, m.y - 0.8 * m.s, k); d = mix(d, m.s * 1.5 + 0.1, k); }
    piano.updateWorldMatrix(true, false); piano.getWorldQuaternion(qu); const sy = piano.scale.y; piano.localToWorld(po.set(x, y / sy, d));
    cam.position.lerp(po, e); cam.quaternion.slerp(qu, e); cam.fov = mix(cam.fov, FOV, e); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  return { lista, misura, passo, posa, tuffo(id) { tuf = id; if (id) tufUlt = id; ridisegna(); }, via() { occhi.disconnect(); for (const m of mazzi.values()) m.p.userData.tn.dispose(); } };
}
