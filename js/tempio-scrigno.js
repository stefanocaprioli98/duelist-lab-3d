/* ============================================================
   Duelist Lab 3D · INTERNO DELLO SCRIGNO DEI DECK (lo chiama tempio3d.js)
   - cofano d'ebano: bordo di assi tagliate a 45 gradi con filetti d'oro, tasselli di lapislazzuli e angolari; dentro è foderato di velluto
     imbottito opaco (blu notte, verde nei colori verdi); dentro del coperchio con lo scarabeo alato. La penombra la fa tempio3d.js
   - aperto il coperchio, dalla cassa sale una gradinata d'ebano e velluto: su ogni gradino i deck stanno IN PIEDI, con la carta scelta
     rivolta a chi guarda, tra due fermalibri d'oro; il nome è una targhetta d'ebano sull'alzata del gradino
   - telecamera: di fronte, un po' dall'alto (PHI), perpendicolare alla pendenza della gradinata e agganciata al riquadro .db-cassa della
     pagina: ogni deck sta sotto al suo bottone trasparente e scorrendo la pagina è la telecamera che si sposta.
     Con tanti deck la gradinata ha più gradini; un gradino per ogni riga della pagina
   vasca({ … }) → { lista(l, corpo), misura(), passo(ap, su, t, dt, still), posa(cam, e), tuffo(id), via() }
   ============================================================ */
import { scolpisci } from './tempio-glifi.js';
const T = window.THREE, mix = (a, b, k) => a + (b - a) * k, smooth = k => k * k * (3 - 2 * k);
export const LARGA = 1.84, FONDA = 0.99, GIU = 0.3, FOV = 34, PHI = 0.36;   // misure dentro la cassa; GIU = quanto il fondo sta sotto al bordo; FOV = obiettivo davanti alla gradinata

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
  for (const x of [rf.map, rf.normalMap, rf.emissiveMap]) x.repeat.set(1, 1);
  const pianta = new T.PlaneGeometry(LARGA, FONDA); { const a = pianta.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) * 5, a.getY(i) * 2.7); }
  add(ca, pianta, vell(), 0, yF, 0, [-Math.PI / 2, 0, 0]);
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
  /* ---- piano della gradinata, parallelo allo schermo: x a destra, y in su lungo la pendenza, z verso chi guarda ---- */
  const CO = Math.cos(PHI), SI = Math.sin(PHI), ZB = 0.36, piano = new T.Group(); piano.rotation.x = -PHI; g.add(piano);
  /* ---- un mazzo in piedi, largo 1 (0 = spigolo del gradino): carte sfalsate, carta scelta davanti, fermalibri d'oro, targhetta sull'alzata ---- */
  const N = 7, SP = 0.32, H = 1.457;
  TX.taglio = tela(64, 128, (c, w, h) => { for (let y = 0; y < h; y++) { const v = y % 4 < 1 ? 120 : 205 + rnd() * 40; c.fillStyle = `rgb(${v},${v * 0.95 | 0},${v * 0.84 | 0})`; c.fillRect(0, y, w, 1); } });
  const pila = (() => {   // N blocchetti in una forma sola; quelli dietro escono un poco di lato
    const po = [], no = [], uv = []; sd = 11;
    for (let i = 0; i < N; i++) { const k = N - 1 - i, b = new T.BoxGeometry(1, H, SP / N * 0.94).toNonIndexed(), a = b.attributes, r = k ? (rnd() - 0.5) * 0.02 : 0;
      for (let j = 0; j < a.uv.count; j++) if (j >= 24) a.uv.setXY(j, 0.5, 0.3); else if (j < 12) { const u = a.uv.getX(j); a.uv.setXY(j, a.uv.getY(j), u); }   // lati: le righe delle carte vanno per lungo
      b.rotateZ(r); b.translate(k * 0.009 + (k ? (rnd() - 0.5) * 0.03 : 0), k ? rnd() * 0.02 : 0, (i + 0.5) * SP / N); po.push(...a.position.array); no.push(...a.normal.array); uv.push(...a.uv.array); b.dispose(); }
    const G = new T.BufferGeometry(); for (const [n, v, k] of [['position', po, 3], ['normal', no, 3], ['uv', uv, 2]]) G.setAttribute(n, new T.Float32BufferAttribute(v, k)); return G;
  })();
  const ret = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; };
  const cornice = (w, h, b, r) => { const s = ret(w, h, r); s.holes.push(ret(w - b * 2, h - b * 2, Math.max(0.01, r - b))); return new T.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.014, bevelThickness: 0.016, bevelSegments: 2, curveSegments: 4 }); };
  const gFaccia = new T.PlaneGeometry(1, H), gTarga = new T.PlaneGeometry(1.1, 0.4), gTargaB = cornice(1.12, 0.42, 0.014, 0.05), gOmbra = new T.PlaneGeometry(1.5, 2), gFermo = cornice(0.36, 0.66, 0.05, 0.06).rotateY(Math.PI / 2), gFermoP = new T.PlaneGeometry(0.3, 0.6).rotateY(Math.PI / 2);
  TX.ombraD = tela(96, 128, (c, w, h) => { c.clearRect(0, 0, w, h); c.filter = 'none'; for (let i = 0; i < 16; i++) { c.fillStyle = 'rgba(0,0,0,.075)'; c.fillRect(i, i, w - i * 2, h - i * 2); } });
  const mTaglio = std('#fff', { map: TX.taglio, roughness: 0.8 }), mOmbra = new T.MeshBasicMaterial({ map: TX.ombraD, color: '#000', transparent: true, depthWrite: false });
  function mazzo() {
    const p = new T.Group(), tc = tela(320, 466, (c, w, h) => { c.fillStyle = P.tappeto; c.fillRect(0, 0, w, h); }), tn = tela(384, 142, () => {});
    p.rotation.x = PHI; add(p, gOmbra, mOmbra, 0.03, 0.004, -0.3, [-Math.PI / 2, 0, 0]).scale.set(0.92, 0.36, 1); const om = add(p, gOmbra, mOmbra, 0.12, 0.72, -0.7);
    for (const v of VV) { add(p, gFermo, E.oro, v * 0.58 - 0.025, 0.33, -0.24); add(p, gFermoP, E.ebano, v * 0.58 + 0.03, 0.33, -0.24); }
    const m = new T.Group(); m.position.set(-0.02, H / 2 + 0.008, -0.08 - SP); p.add(m); add(m, pila, mTaglio);
    add(m, gFaccia, std('#fff', { map: tc, roughness: 0.62, emissive: '#fff', emissiveMap: tc, emissiveIntensity: 0.4 }), 0, 0, SP + 0.002);
    add(p, gTargaB, E.oro, 0, -0.25, -0.02); add(p, gTarga, std('#fff', { map: tn, roughness: 0.6, emissive: '#fff', emissiveMap: tn, emissiveIntensity: 0.5 }), 0, -0.25, 0.012);
    p.userData = { tc, tn, m, om }; return p;
  }
  /* ---- gradinata: un gradino per riga (alzata d'ebano con le targhette, piano e schienale di velluto), due montanti e l'architrave ---- */
  const scala = new T.Group(), righe = [], ALZ = 0.48; piano.add(scala); let W = 1, Hc = 1, firma = '';
  const mGrad = vell(), foglio = (w, h) => { const G = new T.PlaneGeometry(w, h), a = G.attributes.uv; for (let i = 0; i < 4; i++) a.setXY(i, a.getX(i) * w / 0.62, a.getY(i) * h / 0.62); return G; };
  const legno = (w, h, d) => { const G = new T.BoxGeometry(w, h, d), a = G.attributes.uv, l = Math.max(w, h, d); for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * l * 0.5, a.getY(i) * 0.12); return G; };
  const filo = (p, r, l, x, y, z, o) => add(p, new T.CylinderGeometry(r, r, l, 10), E.oro, x, y, z, o), gRo = rombo(0.024, 0.034, 0.008).rotateX(Math.PI / 2), gRl = rombo(0.0165, 0.0245, 0.014).rotateX(Math.PI / 2);
  const gemma = (p, x, y, z, r = 0) => { add(p, gRo, E.oro, x, y, z, [0, 0, r]); add(p, gRl, lapis, x, y, z, [0, 0, r]); };
  function gradini() {   // si rifà solo quando cambiano le righe o le misure
    let L = []; for (const m of [...mazzi.values()].filter(m => m.s).sort((a, b) => a.y - b.y)) { const u = L.at(-1); if (!u || m.y - u.y > 0.3 * m.s) L.push({ y: m.y, s: m.s }); }
    const cima = Hc / 2; if (!L.length) L.push({ y: -cima + W * 0.16, s: W / 3.6 });
    const pp = L.length > 1 ? L[1].y - L[0].y : L[0].s * 2.2; while (cima - L.at(-1).y > pp * 1.75) L.push({ y: L.at(-1).y + pp, s: L.at(-1).s });   // spazio in più: gradini vuoti
    const f = [W, Hc, ...L.map(r => r.y)].map(v => v.toFixed(3)).join(); if (f === firma) return; firma = f;
    scala.traverse(o => { if (o.geometry && o.geometry !== gRo && o.geometry !== gRl) o.geometry.dispose(); }); scala.clear(); righe.length = 0;
    L.forEach((r, i) => {
      const q = new T.Group(), passo = (L[i + 1] ? L[i + 1].y : cima) - r.y, run = passo * SI, su = passo * CO, al = i ? ALZ * r.s : Math.max(ALZ * r.s, (r.y + cima) / CO), ds = i + 1 < L.length ? su - ALZ * L[i + 1].s : su;
      q.rotation.x = PHI; scala.add(q); righe.push({ q, y: r.y, s: r.s, run });
      add(q, legno(W, al, 0.02), E.ebano, 0, -al / 2, -0.012); add(q, foglio(W, run), mGrad, 0, 0, -run / 2, [-Math.PI / 2, 0, 0]); add(q, foglio(W, ds + 0.01), mGrad, 0, ds / 2, -run + 0.001);
      filo(q, 0.006, W, 0, -0.002, 0, [0, 0, Math.PI / 2]); if (!i) filo(q, 0.006, W, 0, -al, 0, [0, 0, Math.PI / 2]);
      for (const v of VV) gemma(q, v * (W / 2 + 0.032), su * 0.36, -su * 0.36 * SI / CO + 0.062);
    });
    const pr = Math.max(...righe.map(r => r.run)) * CO + 0.04, mo = new T.Group(); scala.add(mo); scala.userData.mo = mo;   // montanti: crescono insieme alla gradinata
    for (const v of VV) { add(mo, legno(0.062, Hc, pr + 0.05), E.ebano, v * (W / 2 + 0.031), Hc / 2, 0.05 - (pr + 0.05) / 2); for (const x of [0.004, 0.058]) filo(mo, 0.005, Hc, v * (W / 2 + x), Hc / 2, 0.05); }
    const ar = new T.Group(); ar.position.y = Hc; mo.add(ar); add(ar, legno(W + 0.16, 0.07, pr + 0.1), E.ebano, 0, 0.035, 0.075 - (pr + 0.1) / 2); for (const y of [0.004, 0.066]) filo(ar, 0.006, W + 0.165, 0, y, 0.075, [0, 0, Math.PI / 2]); for (let i = -3; i <= 3; i++) gemma(ar, i * W / 7, 0.035, 0.078, Math.PI / 2);
  }
  /* ---- elenco e misure prese dalla pagina ---- */
  const mazzi = new Map(), rq = { x: 0, y: 0, w: 0, h: 0 }; let corpo = null, inPiedi = innerHeight > innerWidth, u = 0, giri = 0, sopra = null, tuf = null, tufUlt = null, tk = 0, k1 = 1, ora = 0;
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
    inPiedi = innerHeight > innerWidth; W = inPiedi ? 0.98 : 1.68; u = W / r.width; Object.assign(rq, { x: r.left, y: r.top, w: r.width, h: r.height }); Hc = r.height * u; for (const m of mazzi.values()) m.s = 0;
    corpo.querySelectorAll('.db-deck[data-id]').forEach(b => { const m = mazzi.get(b.dataset.id), c = b.getBoundingClientRect(), s = c.width / 1.1 * u; if (m) Object.assign(m, { x: (c.left + c.width / 2 - r.left - r.width / 2) * u, y: -(c.bottom - r.top - r.height / 2) * u + ALZ * s * CO, s }); });
    gradini();
  }
  /* scrigno appena toccato o ancora chiuso: posti provvisori, così i mazzi si vedono già mentre il coperchio si alza */
  function finta() {
    if (rq.w) return; inPiedi = innerHeight > innerWidth; const c = inPiedi ? 3 : 5; W = inPiedi ? 0.98 : 1.68; const l = W * 0.93 / c, n = Math.max(2, Math.ceil(mazzi.size / c)), pp = l * 1.85; Hc = n * pp + 0.08; let i = 0;
    for (const m of mazzi.values()) Object.assign(m, { x: (i % c - (c - 1) / 2) * l, y: Hc / 2 - 0.02 - (Math.floor(i++ / c) + 0.76) * pp, s: l / 1.22 });
    gradini();
  }
  /* a ogni fotogramma: dove sta il riquadro (la pagina scorre), la gradinata che sale, i mazzi */
  function passo(ap, su, t, dt, still) {
    ora = t; const vedi = ap > 0.004; piano.visible = vedi; if (!vedi) return false;
    const f = corpo && corpo.isConnected && corpo.querySelector('.db-cassa'), r = f && f.getBoundingClientRect(); if (r && r.width) { rq.x = r.left; rq.y = r.top; rq.w = r.width; rq.h = r.height; }
    // chiusa: gradini uno dentro l'altro in fondo alla cassa; aprendosi salgono a ventaglio, l'ultimo più in alto di tutti
    const k = smooth(Math.min(1, Math.max(0, (ap - 0.3) / 0.7))), giu = y => (1 - k) * ((y + Hc / 2) * CO + 0.64), cambia = Math.abs(k - k1) > 1e-3; k1 = k;
    piano.position.set(0, bordo - 0.03 + Hc / 2 * CO, ZB - Hc / 2 * SI);
    for (const r of righe) { const d = giu(r.y); r.q.position.set(0, r.y - d * CO, -d * SI); }
    { const d = giu(-Hc / 2), mo = scala.userData.mo; if (mo) { mo.position.set(0, -Hc / 2 - d * CO, -d * SI); mo.scale.y = Math.max(0.02, k); } }
    for (const [id, m] of mazzi) {
      const e = still ? 1 : Math.min(1, Math.max(0, (t - m.nato) / 0.34)), cade = 1 - smooth(e), al = id === sopra && su > 0.95 ? 1 : 0; m.al = still ? al : (m.al || 0) + (al - (m.al || 0)) * Math.min(1, dt * 14);
      m.p.visible = !!m.s && e > 0; if (!m.p.visible) continue; const d = giu(m.y), M = m.p.userData.m; m.p.position.set(m.x, m.y - d * CO, 0.002 - d * SI); m.p.scale.setScalar(m.s);
      const r = righe.find(r => Math.abs(r.y - m.y) < 0.3 * m.s); if (r) m.p.userData.om.position.z = -r.run / m.s + 0.012;
      M.position.y = H / 2 + 0.008 + cade * 0.9 + m.al * 0.1; M.position.z = -0.08 - SP + m.al * 0.22; M.rotation.x = -m.al * 0.06;   // sotto il dito il mazzo si sfila un po'
    }
    const v = tuf && mazzi.has(tuf) ? 1 : 0; tk = still ? v : v > tk ? Math.min(1, tk + dt / 0.36) : Math.max(0, tk - dt / 0.3);
    return cambia;
  }
  const vista = new T.Vector2(), po = new T.Vector3(), qu = new T.Quaternion();
  /* mette la telecamera davanti alla gradinata: e = quanto (0 vista di prima … 1 arrivata) */
  function posa(cam, e) {
    const w = innerWidth, h = R.domElement.clientHeight || innerHeight, U = u || W / (w * 0.83), x0 = rq.w ? (w / 2 - rq.x - rq.w / 2) * U : 0, y0 = rq.w ? -(h / 2 - rq.y - rq.h / 2) * U : 0;
    let d = h * U / 2 / Math.tan(FOV * Math.PI / 360), x = x0, y = y0; const m = tk > 0 && mazzi.get(tufUlt); if (m && m.s) { const k = smooth(tk); x = mix(x, m.x, k); y = mix(y, m.y + 0.72 * m.s, k); d = mix(d, m.s * 1.5 + 0.1, k); }
    piano.updateWorldMatrix(true, false); piano.getWorldQuaternion(qu); piano.localToWorld(po.set(x, y, d)); vista.set(x, y);
    cam.position.lerp(po, e); cam.quaternion.slerp(qu, e); cam.fov = mix(cam.fov, FOV, e); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  }
  return { fondo: () => Math.max(0, Hc * SI - ZB + 0.5 - 1.7), lume: () => piano.localToWorld(po.set(vista.x + 0.12, vista.y + 0.42, 1)), lista, misura, passo, posa, tuffo(id) { tuf = id; if (id) tufUlt = id; ridisegna(); }, via() { occhi.disconnect(); for (const m of mazzi.values()) m.p.userData.tn.dispose(); } };
}
