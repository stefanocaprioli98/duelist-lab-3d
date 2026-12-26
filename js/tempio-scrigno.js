/* ============================================================
   Duelist Lab 3D · INTERNO DELLO SCRIGNO DEI DECK (lo chiama tempio3d.js)
   - cofano d'ebano: bordo di assi tagliate a 45 gradi con filetti d'oro, tasselli di lapislazzuli e angolari; dentro è foderato di velluto
     imbottito opaco (blu notte, verde nei colori verdi); dentro del coperchio con lo scarabeo alato. La penombra la fa tempio3d.js
   - ogni deck è un mazzetto di carte un po' sfalsate con in cima la carta scelta, dentro un filo d'oro, con la targhetta d'ebano del nome
   - telecamera: dall'alto, agganciata al riquadro .db-cassa della pagina. Il fondo della vasca coincide con quel riquadro e ogni mazzetto
     sta sotto al suo bottone trasparente: scorrendo la pagina è la telecamera che si sposta. Col telefono in piedi la vista fa un quarto
     di giro (il lato lungo della cassa va in verticale); se l'elenco è lungo la cassa si allunga
   vasca({ … }) → { lista(l, corpo), misura(), passo(ap, su, t, dt, still), posa(cam, e), tuffo(id), via() }
   ============================================================ */
import { scolpisci } from './tempio-glifi.js';
const T = window.THREE, mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
export const LARGA = 1.84, FONDA = 0.99, GIU = 0.3, FOV = 34;   // misure dentro la cassa; GIU = quanto il fondo sta sotto al bordo; FOV = obiettivo della vista dall'alto

/* g = scrigno, ca = cassa (si allunga), lid = coperchio, bordo = altezza del bordo, L/D = misure esterne */
export function vasca({ P, E, std, add, schiera, tela, TX, g, ca, lid, bordo, L, D, DD, carta, nome, R, ridisegna }) {
  let sd = 5; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647, verde = /^#0[4-7]1/.test(P.tappeto), VV = [-1, 1];
  const velluto = verde ? '#0b3a29' : '#16245a', yF = bordo - GIU;
  /* ---- velluto imbottito: rombi cuciti con le pieghe, opaco, un filo di luce solo di taglio ---- */
  const Q = 128, rombi = f => { for (let r = -1; r < 5; r++) for (let c = -1; c < 5; c++) for (const k of [0, 1]) f((c + k / 2) * Q, (r + k / 2) * Q); };
  const cuscino = (c, x, y, dentro, mezzo, orlo) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 4); const m = Q * 0.35355, q = c.createRadialGradient(0, 0, 0, 0, 0, m * 1.38); q.addColorStop(0, dentro); q.addColorStop(0.55, mezzo); q.addColorStop(1, orlo); c.fillStyle = q; c.fillRect(-m, -m, m * 2, m * 2); c.restore(); };
  const borchie = (c, r, col) => rombi((x, y) => { c.fillStyle = col; c.beginPath(); c.arc(x + Q / 2, y, r, 0, 7); c.fill(); });
  const rf = scolpisci(512, 512, { ripeti: true, forza: 3.2, ombra: 0.5, grana: 0.05, liscio: 1,
    colore(c, w, h) { rombi((x, y) => cuscino(c, x, y, '#ffffff', '#d2d2d2', '#4c4c4c')); for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.08)'; c.fillRect(rnd() * w, rnd() * h, 1, 2 + rnd() * 3); } },
    alto(c) { rombi((x, y) => cuscino(c, x, y, 'rgb(205,205,205)', 'rgb(175,175,175)', 'rgb(60,60,60)')); borchie(c, 5, 'rgb(150,150,150)'); },
    luce(c) { borchie(c, 4.5, '#6e4a16'); borchie(c, 2, '#c08a34'); } });
  TX.fondoS = rf.map; TX.fondoN = rf.normalMap; TX.fondoE = rf.emissiveMap;
  const vell = (o = {}) => new T.MeshPhysicalMaterial({ color: new T.Color(velluto).multiplyScalar(1.5), ...rf, emissive: '#fff', emissiveIntensity: 0.6, roughness: 0.96, metalness: 0, sheen: 1, sheenColor: new T.Color(velluto).lerp(new T.Color('#8fa6ff'), verde ? 0.1 : 0.25), sheenRoughness: 0.45, ...o });
  add(ca, new T.PlaneGeometry(LARGA, FONDA), vell(), 0, yF, 0, [-Math.PI / 2, 0, 0]);
  /* ---- pareti interne foderate, dentro del coperchio ---- */
  const fodera = new T.MeshPhysicalMaterial({ color: velluto, roughness: 0.96, sheen: 1, sheenColor: new T.Color(velluto).multiplyScalar(2), sheenRoughness: 0.5 });
  for (const v of VV) { add(ca, new T.PlaneGeometry(LARGA, GIU), fodera, 0, bordo - GIU / 2, v * (FONDA / 2 - 0.003), [0, v > 0 ? Math.PI : 0, 0]); add(ca, new T.PlaneGeometry(FONDA, GIU), fodera, v * (LARGA / 2 - 0.003), bordo - GIU / 2, 0, [0, -v * Math.PI / 2, 0]); }
  const dentroL = E.targa('targaN', 1300, 760, f => { for (let r = 0; r < 6; r++) for (let c = 0; c < 12; c++) f.glifo('stella', 95 + c * 100 + (r % 2) * 50, 90 + r * 118, 20); f.ali(650, 330, 540, 250); f.glifo('scarabeo', 650, 420, 330); f.glifo('sole', 650, 190, 110); }, { cornice: 26, fondo: '#120c08', scuro: 0.5 });
  add(lid, new T.PlaneGeometry(L - 0.06, DD - 0.12), dentroL, 0, -0.024, DD / 2, [Math.PI / 2, 0, 0]);
  /* ---- bordo: ebano, due filetti d'oro, tasselli di lapislazzuli incastonati, angolari d'oro ---- */
  const F2 = FONDA / 2, L2 = LARGA / 2, e1 = L / 2 + 0.065, e2 = D / 2 + 0.065, y1 = bordo + 0.001;
  const asse = (P4, lungo) => { const G = new T.BufferGeometry(), po = [], uv = []; for (const k of [0, 1, 2, 0, 2, 3]) { const [x, z] = P4[k]; po.push(x, 0, z); uv.push(...(lungo ? [x * 0.5, z * 2] : [z * 0.5, x * 2])); } G.setAttribute('position', new T.Float32BufferAttribute(po, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); G.computeVertexNormals(); return add(ca, G, E.ebano, 0, y1, 0); };   // assi tagliate a 45 gradi, venature per il lungo
  asse([[-L2, F2], [-e1, e2], [e1, e2], [L2, F2]], true); asse([[L2, -F2], [e1, -e2], [-e1, -e2], [-L2, -F2]], true); asse([[L2, F2], [e1, e2], [e1, -e2], [L2, -F2]]); asse([[-L2, -F2], [-e1, -e2], [-e1, e2], [-L2, F2]]);
  const cordone = (r, w, x, z, o) => add(ca, new T.CylinderGeometry(r, r, w, 10), E.oro, x, bordo, z, o), gira = [0, 0, Math.PI / 2], lato = [Math.PI / 2, 0, 0], mx = (L2 + e1) / 2, mz = (F2 + e2) / 2;
  for (const v of VV) { cordone(0.008, LARGA + 0.016, 0, v * F2, gira); cordone(0.008, FONDA + 0.016, v * L2, 0, lato); cordone(0.007, e1 * 2, 0, v * (e2 - 0.006), gira); cordone(0.007, e2 * 2, v * (e1 - 0.006), 0, lato); }
  const lapis = std(verde ? '#0f6b45' : '#1a3f9a', { roughness: 0.3, metalness: 0.05, envMap: E.oro.envMap, envMapIntensity: 0.5 }), ta = [], tb = [];
  for (const v of VV) { for (let i = -4; i <= 4; i++) ta.push([i * 0.21, bordo, v * mz]); for (let i = -2; i <= 2; i++) tb.push([v * mx, bordo, i * 0.2]); }
  const rombo = (a, b, h) => new T.CylinderGeometry(1, 1.12, h, 4).scale(a, 1, b); schiera(ca, rombo(0.05, 0.024, 0.008), E.oro, ta); schiera(ca, rombo(0.04, 0.0175, 0.014), lapis, ta); schiera(ca, rombo(0.024, 0.05, 0.008), E.oro, tb); schiera(ca, rombo(0.0175, 0.04, 0.014), lapis, tb);
  { const s = new T.Shape([[0, 0], [0.24, 0], [0.2, 0.05], [0.13, 0.062], [0.1, 0.1], [0.062, 0.13], [0.05, 0.2], [0, 0.24]].map(p => new T.Vector2(...p))), G = new T.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2 }); G.rotateX(Math.PI / 2);
    for (const [x, z, r] of [[-1, -1, 0], [1, -1, -1], [1, 1, 2], [-1, 1, 1]]) { add(ca, G, E.oro, x * (e1 - 0.004), bordo + 0.008, z * (e2 - 0.004), [0, r * Math.PI / 2, 0]); } }
  /* ---- piano dello schermo: x a destra, y in su, z verso chi guarda; ci stanno i deck ---- */
  const piano = new T.Group(); piano.position.set(0, yF, 0); g.add(piano);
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
  const gScomp = cornice(1.16, 1.63, 0.012, 0.06), gBuio = new T.PlaneGeometry(1.12, 1.6), gFaccia = new T.PlaneGeometry(1, H), gTarga = new T.PlaneGeometry(1.14, 0.42), gTargaB = cornice(1.16, 0.44, 0.014, 0.05), gOmbra = new T.PlaneGeometry(1.5, 2);
  TX.ombraD = tela(96, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'none'; for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,.075)'; c.fillRect(i, i, w - i * 2, h - i * 2); } });
  const mBuio = std(verde ? '#03100a' : '#070b1e', { roughness: 0.98 }), mTaglio = std('#fff', { map: TX.taglio, roughness: 0.8 }), mOmbra = new T.MeshBasicMaterial({ map: TX.ombraD, color: '#000', transparent: true, depthWrite: false });
  function mazzo() {
    const p = new T.Group(), y = -0.8, tc = tela(320, 466, (c, w, h) => { c.fillStyle = P.tappeto; c.fillRect(0, 0, w, h); }), tn = tela(384, 142, () => {});
    add(p, gBuio, mBuio, 0, y, 0.006); add(p, gScomp, E.oro, 0, y, 0.004); add(p, gOmbra, mOmbra, 0.06, y - 0.07, 0.012);
    const m = new T.Group(); m.position.set(-0.05, y + 0.06, 0.012); p.add(m); add(m, pila, mTaglio);
    add(m, gFaccia, std('#fff', { map: tc, roughness: 0.62, emissive: '#fff', emissiveMap: tc, emissiveIntensity: 0.4 }), 0, 0, SP + 0.002);
    add(p, gTargaB, E.oro, 0, y - 1.05, 0.004); add(p, gTarga, std('#fff', { map: tn, roughness: 0.6, emissive: '#fff', emissiveMap: tn, emissiveIntensity: 0.5 }), 0, y - 1.05, 0.03);
    p.userData = { tc, tn, m }; return p;
  }
  /* ---- elenco e misure prese dalla pagina ---- */
  const mazzi = new Map(), rq = { x: 0, y: 0, w: 0, h: 0 }; let corpo = null, inPiedi = innerHeight > innerWidth, u = 0, giri = 0, sopra = null, tuf = null, tufUlt = null, tk = 0, s1 = 1, ora = 0;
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
    corpo.querySelectorAll('.db-deck[data-id]').forEach(b => { const m = mazzi.get(b.dataset.id), c = b.getBoundingClientRect(); if (m) Object.assign(m, { x: (c.left + c.width / 2 - r.left - r.width / 2) * u, y: -(c.top - r.top - r.height / 2) * u, s: c.width / 1.1 * u }); });
  }
  /* scrigno appena toccato o ancora chiuso: posti provvisori, così i mazzi si vedono già mentre il coperchio si alza */
  function finta() {
    if (rq.w) return; inPiedi = innerHeight > innerWidth; const c = inPiedi ? 3 : 5, A = inPiedi ? FONDA : LARGA, B = inPiedi ? LARGA : FONDA, s = A * 0.93 / c; let i = 0;
    for (const m of mazzi.values()) Object.assign(m, { x: (i % c - (c - 1) / 2) * s, y: B / 2 - 0.04 - Math.floor(i++ / c) * s * 1.95, s: s / 1.28 });
  }
  const qa = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0, 0, 1), new T.Vector3(1, 0, 0), new T.Vector3(0, 1, 0))), qb = new T.Quaternion().setFromEuler(new T.Euler(-Math.PI / 2, 0, 0));
  /* a ogni fotogramma: dove sta il riquadro (la pagina scorre), quanto è lunga la cassa, i mazzi */
  function passo(ap, su, t, dt, still) {
    ora = t; const vedi = ap > 0.004; piano.visible = vedi; if (!vedi) return false;
    const f = corpo && corpo.isConnected && corpo.querySelector('.db-cassa'), r = f && f.getBoundingClientRect(); if (r && r.width) { rq.x = r.left; rq.y = r.top; rq.w = r.width; rq.h = r.height; u = (inPiedi ? FONDA : LARGA) / r.width; }
    piano.quaternion.copy(inPiedi ? qa : qb); const B = inPiedi ? LARGA : FONDA, s = mix(1, Math.max(1, rq.w ? rq.h * u / B : 1), smooth(su)), cambia = Math.abs(s - s1) > 1e-3; s1 = s;
    ca.scale.set(inPiedi ? s : 1, 1, inPiedi ? 1 : s); lid.scale.x = inPiedi ? s : 1; lid.position.z = -D / 2 * (inPiedi ? 1 : s) - 0.03;
    const rx = 5 * (inPiedi ? s : 1), ry = 2.7 * (inPiedi ? 1 : s); for (const x of [rf.map, rf.normalMap, rf.emissiveMap]) x.repeat.set(rx, ry);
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
  return { alto: () => bordo + g.getWorldPosition(po).y, lista, misura, passo, posa, tuffo(id) { tuf = id; if (id) tufUlt = id; ridisegna(); }, via() { occhi.disconnect(); for (const m of mazzi.values()) m.p.userData.tn.dispose(); } };
}
