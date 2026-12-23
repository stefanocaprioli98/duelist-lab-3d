/* ============================================================
   Duelist Lab 3D · IL GATTO DEL TEMPIO (stanza Gioca, lo chiama tempio3d.js)
   - gatto nero con gli occhi gialli che gira nel buio: cammina, si ferma, si siede, ti guarda (gli occhi brillano),
     si lecca la zampa e riparte
   - PC e tablet in orizzontale: va da un lato all'altro della stanza passando dietro il tavolo; telefono: passa sotto il tavolo
   - corpo, zampe e coda sono una pelle sola, ricalcolata dalla posa (POSE), con muscoli e dita; pelo, testa, orecchie e baffi in gatto-pelo.js
   - occhi sferici lucidi con iride e pupilla, palpebre vere che si chiudono: nessun file da scaricare
   - «riduci movimento»: resta seduto a guardarti
   gatto(stanza, { P, alone, anim, tela, TX }) → il gruppo del gatto
   ============================================================ */
import { peloGeo, peloMat, testaGeo, orecchio, baffi, OCCHIO } from './gatto-pelo.js';
const T = window.THREE;
const mix = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dolce = k => k * k * (3 - 2 * k), caso = (a, b) => a + Math.random() * (b - a);
const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));

/* posa = punti nel corpo del gatto, in metri: x avanti, y su. S = schiena (dalla groppa al collo), T = testa, C = coda (x, y, lato) */
const POSE = {
  piedi: { S: [[-0.215, 0.255], [-0.17, 0.262], [-0.07, 0.262], [0.05, 0.254], [0.14, 0.262], [0.205, 0.293], [0.262, 0.335]], T: [0.283, 0.348],
    C: [[-0.19, 0.272, 0], [-0.28, 0.262, 0], [-0.37, 0.22, 0], [-0.44, 0.225, 0], [-0.49, 0.27, 0], [-0.5, 0.33, 0]] },
  seduto: { S: [[-0.135, 0.05], [-0.13, 0.095], [-0.085, 0.175], [-0.015, 0.245], [0.045, 0.295], [0.068, 0.35], [0.085, 0.405]], T: [0.102, 0.416],
    C: [[-0.11, 0.04, 0], [-0.19, 0.024, 0.045], [-0.17, 0.02, 0.13], [-0.08, 0.02, 0.165], [0.02, 0.02, 0.16], [0.1, 0.022, 0.125]] },
};
const RS = [[0.03, 0.036], [0.052, 0.06], [0.046, 0.052], [0.055, 0.066], [0.056, 0.066], [0.047, 0.052], [0.041, 0.041]];   // spessore della schiena: di lato, in altezza
const N = 20;   // lati di ogni tubo
const gob = (v, c, l) => Math.exp(-(((v - c) / l) ** 2));

export function gatto(stanza, { P, alone, anim, tela, TX }) {
  const g = new T.Group(), corpo = new T.Group(); g.add(corpo); corpo.scale.setScalar(1.5); stanza.add(g);
  /* pelo nero: un filo di luce calda sul contorno e il riflesso lungo il pelo lo staccano dal buio */
  const luce = new T.Color(P.luce), strati = innerWidth < innerHeight ? 7 : 14, grande = innerWidth >= innerHeight, pelo = peloMat(luce, grande), pelo2 = peloMat(luce, grande, T.DoubleSide);

  /* ---- tubi: schiena + coda + 4 zampe in una geometria sola ---- */
  const ANELLI = [38, 24, 24, 24, 16, 20, 16, 20], tot = ANELLI.reduce((a, b) => a + b, 0), V = tot * N, pos = new Float32Array(V * 3), nor = new Float32Array(V * 3), ver = new Float32Array(V * 3), filo = new Float32Array(V * 4), cute = new Float32Array(V * 2), ind = [];
  // per ogni tubo: peli per giro, file di peli per il lungo, lunghezza del pelo dall'inizio alla fine
  const PELO = [[190, 210, u => 0.0085 + 0.003 * gob(u, 0.86, 0.12)], [84, 150, u => 0.012 * (1 - 0.35 * u)], ...Array(6).fill([92, 130, u => mix(0.0075, 0.0018, lim(u * 1.5, 0, 1))])];
  { let v = 0; ANELLI.forEach((n, k) => {
    const [giro, file, lun] = PELO[k];
    for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) {
      const w = j / N * Math.PI * 2, q = v + i * N + j, u = i / (n - 1); filo.set([Math.cos(w), Math.sin(w), u * file, giro], q * 4); cute.set([lun(u), 0], q * 2);
      if (i < n - 1) { const a = q, b = v + i * N + (j + 1) % N; ind.push(a, a + N, b, b, a + N, b + N); }
    }
    v += n * N; }); }
  const geo = new T.BufferGeometry(); for (const [k, a, n] of [['position', pos, 3], ['normal', nor, 3], ['verso', ver, 3], ['filo', filo, 4], ['cute', cute, 2]]) geo.setAttribute(k, new T.BufferAttribute(a, n)); geo.setIndex(ind);
  const pelle = new T.Mesh(peloGeo(geo, strati), pelo); pelle.frustumCulled = false; corpo.add(pelle);
  // ombra morbida sotto il corpo
  const ombra = new T.Mesh(new T.PlaneGeometry(0.62, 0.34), new T.MeshBasicMaterial({ map: TX.ombraGatto = tela(64, 64, (c, w) => { c.clearRect(0, 0, w, w); const q = c.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(0,0,0,.85)'); q.addColorStop(0.5, 'rgba(0,0,0,.45)'); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }), transparent: true, depthWrite: false })); ombra.rotation.x = -Math.PI / 2; ombra.position.y = 0.004; corpo.add(ombra);
  if (grande) { const c = alone(g, P.luce, 1.9, 0, 0.45, -0.55, 0.13); if (TX.aura) c.material.map = TX.aura; }   // chiarore sul muro dietro: stacca la sagoma dal buio
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);   // curva morbida per i punti
  let cur = 0;
  function tubo(L, n, scol) {   // L = [x, y, z, spessore di lato, spessore in altezza] · scol(u, lato, su) = muscoli: quanto gonfiare in quel punto
    const K = L.length - 1, at = u => { const s = Math.min(K - 1e-4, Math.max(0, u * K)), i = s | 0, t = s - i, p = k => L[lim(k, 0, K)]; return [0, 1, 2, 3, 4].map(k => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], t)); }, v0 = cur; let lx = 0, ly = 0, lz = 1;
    for (let i = 0; i < n; i++) {
      const u0 = i / (n - 1), u = u0 < 0.5 ? 0.5 * Math.pow(2 * u0, 1.25) : 1 - 0.5 * Math.pow(2 - 2 * u0, 1.25), c = at(u), a = at(Math.max(0, u - 0.03)), b = at(Math.min(1, u + 0.03));
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // lato: parte da z e si porta dietro lungo il tubo, così le giunture non si girano mai; su = lato × direzione
      const w0 = lx * dx + ly * dy + lz * dz; let sx = lx - dx * w0, sy = ly - dy * w0, sz = lz - dz * w0; { const v = Math.hypot(sx, sy, sz) || 1; lx = sx /= v; ly = sy /= v; lz = sz /= v; }
      const ux = sy * dz - sz * dy, uy = sz * dx - sx * dz, uz = sx * dy - sy * dx, e = Math.min(i, n - 1 - i), punta = [0.02, 0.55, 0.84, 0.97][e] ?? 1;   // estremità arrotondate e chiuse
      for (let j = 0; j < N; j++) {
        const w = j / N * Math.PI * 2, co = Math.cos(w), si = Math.sin(w), q = cur++ * 3, m = punta * (scol ? scol(u, co, si) : 1), r1 = c[3] * m, r2 = c[4] * m;
        pos[q] = c[0] + sx * co * r1 + ux * si * r2; pos[q + 1] = Math.max(0.002, c[1] + sy * co * r1 + uy * si * r2); pos[q + 2] = c[2] + sz * co * r1 + uz * si * r2;
        ver[q] = versoPelo * dx; ver[q + 1] = versoPelo * dy; ver[q + 2] = versoPelo * dz;
      }
    }
    // normali dalla forma vera (muscoli compresi)
    for (let i = 0; i < n; i++) for (let j = 0; j < N; j++) {
      const q = (v0 + i * N + j) * 3, a = (v0 + i * N + (j + 1) % N) * 3, b = (v0 + i * N + (j + N - 1) % N) * 3, i1 = Math.min(n - 1, i + 1), i0 = Math.max(0, i - 1), c = (v0 + i1 * N + j) * 3, d = (v0 + i0 * N + j) * 3;
      const ax = pos[a] - pos[b], ay = pos[a + 1] - pos[b + 1], az = pos[a + 2] - pos[b + 2], bx = pos[c] - pos[d], by = pos[c + 1] - pos[d + 1], bz = pos[c + 2] - pos[d + 2];
      let x = by * az - bz * ay, y = bz * ax - bx * az, z = bx * ay - by * ax; const l = Math.hypot(x, y, z) || 1; nor[q] = x / l; nor[q + 1] = y / l; nor[q + 2] = z / l;
    }
  }
  let versoPelo = -1;   // sulla schiena il pelo va dal collo alla coda, su zampe e coda verso la punta
  const piega = (ax, ay, bx, by, l1, l2, v) => {   // ginocchio tra a e b, piegato in avanti (v = 1) o indietro (-1)
    const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy) || 1e-3, (l1 + l2) * 0.999), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [ax + dx / d * a - dy / d * h * v, ay + dy / d * a + dx / d * h * v];
  };

  /* ---- testa ---- */
  const testa = new T.Group(); corpo.add(testa);
  const pezzo = (geo, m, n = strati) => { const o = new T.Mesh(peloGeo(geo, n), m); o.frustumCulled = false; return o; };
  testa.scale.setScalar(1.15); testa.add(pezzo(testaGeo(), pelo));
  const orecchie = [-1, 1].map(s => { const o = new T.Group(); o.position.set(-0.012, 0.037, s * 0.0275); o.rotation.set(s * 0.3, -s * 0.5, 0.06, 'YXZ'); o.add(pezzo(orecchio(s, false), pelo2), pezzo(orecchio(s, true), pelo2)); testa.add(o); return o; });
  const giroBaffi = innerWidth < innerHeight ? 0.16 : 0.32;   // sul telefono è piccolo: baffi appena accennati
  const mBaffi = new T.LineBasicMaterial({ color: '#4a4338', transparent: true, opacity: giroBaffi }); testa.add(new T.LineSegments(baffi(), mBaffi));
  const lingua = new T.Mesh(new T.SphereGeometry(0.0085, 16, 12), new T.MeshStandardMaterial({ color: '#c8596a', roughness: 0.4 })); lingua.scale.set(1.5, 0.3, 0.85); lingua.position.set(0.062, -0.0245, 0); lingua.visible = false; testa.add(lingua);
  // occhi: sfera con l'iride a raggi e la pupilla a fessura, lucida; sopra girano due palpebre nere
  TX.occhioGatto = tela(256, 256, (c, w) => {
    c.fillStyle = '#0a0705'; c.fillRect(0, 0, w, w); c.save(); c.translate(128, 128);
    const q = c.createRadialGradient(0, 0, 14, 0, 0, 112); q.addColorStop(0, '#e9f07a'); q.addColorStop(0.35, '#ffd83a'); q.addColorStop(0.8, '#e09a10'); q.addColorStop(1, '#3a2204'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, 112, 0, 7); c.fill();
    for (let i = 0; i < 260; i++) { const a = i * 2.39996, r0 = 26 + (i * 37 % 30), r1 = 70 + (i * 53 % 42); c.strokeStyle = i % 3 ? 'rgba(90,50,0,.28)' : 'rgba(255,250,170,.35)'; c.lineWidth = 1 + i % 2; c.beginPath(); c.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); c.lineTo(Math.cos(a + 0.04) * r1, Math.sin(a + 0.04) * r1); c.stroke(); }
    c.fillStyle = '#030202'; c.beginPath(); c.moveTo(0, -84); c.quadraticCurveTo(40, 0, 0, 84); c.quadraticCurveTo(-40, 0, 0, -84); c.fill();
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.ellipse(30, -42, 13, 10, -0.5, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.beginPath(); c.arc(-34, 40, 7, 0, 7); c.fill(); c.restore();
  });
  const mOcchio = new T.MeshBasicMaterial({ map: TX.occhioGatto }), mPalp = new T.MeshStandardMaterial({ color: '#050404', roughness: 0.75, side: T.DoubleSide });
  const gIride = new T.SphereGeometry(OCCHIO.r * 0.93, 28, 20, 0, Math.PI, 0, Math.PI), uvI = gIride.attributes.uv, pI = gIride.attributes.position;   // mezza sfera rivolta in avanti (z), immagine proiettata di fronte
  for (let i = 0; i < uvI.count; i++) uvI.setXY(i, 0.5 + pI.getX(i) / OCCHIO.r * 0.5, 0.5 + pI.getY(i) / OCCHIO.r * 0.5);
  const gPalp = new T.SphereGeometry(OCCHIO.r * 0.99, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  const occhi = [-1, 1].map(s => {
    const o = new T.Group(); o.position.set(OCCHIO.x, OCCHIO.y, s * OCCHIO.z); o.rotation.set(0, Math.PI / 2 - s * OCCHIO.fuori, s * -0.2, 'YXZ'); testa.add(o);
    const m = new T.Mesh(gIride, mOcchio), pa = new T.Mesh(gPalp, mPalp), pb = new T.Mesh(gPalp, mPalp); o.add(m, pa, pb);
    const b = alone(testa, '#ffcf1a', innerWidth < innerHeight ? 0.1 : 0.13, OCCHIO.x + 0.018, OCCHIO.y, s * (OCCHIO.z + 0.005), 0); b.material.map = TX.aura; return { m, b, pa, pb };
  });

  /* ---- dove cammina: tappe [x, z]; la pedana sotto il tavolo è alta 0.18 ---- */
  const LATI = { y: 0, soste: [[-2.33, -0.62], [2.33, -0.62]], via: [[-2.42, -1.2], [-1.75, -1.53], [0, -1.55], [1.75, -1.53], [2.42, -1.2]] };
  const SOTTO = { y: 0.18, soste: [[-0.62, 0.62], [0.6, 0.66]], fuori: 2.6 };
  const V3 = (x, z) => new T.Vector3(x, 0, z), basso = () => innerWidth < innerHeight || innerHeight <= 520;
  let giro, lato = 0, strada = null, su = 0, lung = 1;
  function parti() {   // sceglie la prossima strada, dalla posizione attuale
    const p = g.position, da = V3(p.x, p.z);
    if (giro === SOTTO) {   // sotto il tavolo: attraversa, esce nel buio di lato e rientra dall'altra parte
      const v = p.x >= 1.9 ? -1 : p.x <= -1.9 ? 1 : lato ? 1 : -1, dentro = Math.abs(p.x) >= 1.9;
      if (dentro) { lato = Math.random() < 0.5 ? 0 : 1; const [x, z] = SOTTO.soste[lato]; strada = [da, V3(x - v * 0.7, z + 0.02), V3(x, z)]; } else { strada = [da, V3(v * 1.5, 0.45), V3(v * SOTTO.fuori, 0.2)]; lato = v > 0 ? 1 : 0; }
      return prendi(dentro);
    }
    lato = 1 - lato; const L = LATI.via.map(([x, z]) => V3(x, z)); if (!lato) L.reverse();
    strada = [da, ...L, V3(...LATI.soste[lato])]; prendi(true);
  }
  let sosta = true; const prendi = s => { strada = new T.CatmullRomCurve3(strada, false, 'centripetal'); lung = strada.getLength(); su = 0; sosta = s; };
  function piazza() {   // primo posto: seduto a guardare chi entra
    giro = basso() ? SOTTO : LATI; corpo.scale.setScalar(giro === SOTTO ? 0.74 : 1.65); lato = 0; const [x, z] = giro.soste[0]; g.position.set(x, giro.y, z); dir = giro === SOTTO ? -0.9 : -0.75;
    stato = 'guarda'; fine = 6; seduta = 1; passo = 0; vel = 0;
  }

  /* ---- comportamento ---- */
  let stato = 'guarda', tS = 0, fine = 6, seduta = 1, lecca = 0, vel = 0, passo = 0, dir = 0, prima = 0, yaw = 0, pit = 0, rol = 0, batti = 2, acceso = 1;
  const vai = (s, d) => { stato = s; tS = 0; fine = d; };
  const PROSSIMO = {
    cammina: () => (sosta ? vai('fermo', caso(0.8, 1.8)) : (parti(), vai('cammina', 99))),
    fermo: () => vai(Math.random() < 0.85 ? 'guarda' : 'riparte', caso(3, 5)),
    guarda: () => vai('lecca', caso(5, 8)),
    lecca: () => vai(Math.random() < 0.4 ? 'guarda2' : 'riparte', caso(2, 3.5)),
    guarda2: () => vai('riparte', 0.1),
    riparte: () => { parti(); vai('cammina', 99); },
  };
  piazza();
  anim.push(t => {
    if (!stanza.visible) { prima = t; return; }
    const dt = Math.min(0.1, Math.max(0, t - prima)); prima = t; tS += dt;
    if ((basso() ? SOTTO : LATI) !== giro) piazza();   // schermo girato: cambia strada
    const versi = (v, a, r) => v + (a - v) * (1 - Math.exp(-dt * r));
    const siede = stato === 'guarda' || stato === 'lecca' || stato === 'guarda2';
    seduta = lim(seduta + (siede ? dt / 0.9 : -dt / 0.75), 0, 1); lecca = lim(lecca + (stato === 'lecca' && seduta > 0.9 ? dt / 0.6 : -dt / 0.5), 0, 1);
    // cammina lungo la strada; dietro al tavolo non si vede e tira dritto più svelto
    let vuole = 0;
    if (stato === 'cammina' && seduta < 0.15) { const resta = lung - su, nascosto = giro === LATI && Math.abs(g.position.x) < 1.6; vuole = (nascosto ? 1.1 : 0.42) * (sosta ? lim(resta / 0.3, 0.25, 1) : 1); }
    vel = versi(vel, vuole, 5);
    if (stato === 'cammina') {
      su = Math.min(lung, su + vel * dt); passo += vel * dt / 1.5;
      const k = su / lung, p = strada.getPointAt(k), d = strada.getTangentAt(Math.min(0.999, k)); g.position.set(p.x, giro.y, p.z);
      dir += angolo(Math.atan2(-d.z, d.x) - dir) * (1 - Math.exp(-dt * 4.5)); if (su >= lung - 0.004) PROSSIMO.cammina();
    } else if (tS > fine && (stato !== 'lecca' || seduta >= 1)) PROSSIMO[stato]();
    corpo.rotation.y = dir;

    /* posa: tra in piedi e seduto, più il passo e il respiro */
    const k = dolce(seduta), A = POSE.piedi, B = POSE.seduto, resp = Math.sin(t * 2.1) * 0.0025, anda = Math.min(1, vel / 0.3), f = passo / 0.42;   // 0.42 = metri di un ciclo di passi
    const m2 = (a, b) => [mix(a[0], b[0], k), mix(a[1], b[1], k)], onda = Math.sin(f * Math.PI * 4) * 0.005 * anda, S = A.S.map((p, i) => { const q = m2(p, B.S[i]); q[1] += onda * (i < 3 ? 1 : -1) + resp * (i > 1 && i < 5 ? 1 : 0); return q; });
    const gobba = Math.sin(f * Math.PI * 2);   // le scapole si alzano una alla volta
    const fianchi = Math.sin(f * Math.PI * 2) * 0.008 * anda;
    cur = 0; versoPelo = -1;
    tubo(S.map(([x, y], i) => [x, y, i < 2 ? fianchi : i > 3 ? -fianchi : 0, RS[i][0] * (1 + (i < 3 ? 0.22 * k : 0)), RS[i][1] * (1 + (i < 2 ? 0.2 * k : 0)) + resp]), 38, (u, co, si) => {
      const giu = Math.max(0, -si), sopra = Math.max(0, si), fia = Math.abs(co);
      return 1 + gob(u, 0.2, 0.12) * fia * 0.14 - gob(u, 0.36, 0.13) * giu * mix(0.2, 0.05, k) + gob(u, 0.66, 0.13) * giu * 0.2 + gob(u, 0.7, 0.07) * sopra * fia * (0.22 + 0.12 * anda * gobba * Math.sign(co)) - gob(u, 0.45, 0.2) * fia * 0.06 + gob(u, 0.9, 0.08) * giu * 0.16 + gob(u, 0.5, 0.35) * sopra * (1 - fia) * 0.04;
    });
    versoPelo = 1;
    tubo(A.C.map((p, i) => { const q = B.C[i], w = i / 5; return [mix(p[0], q[0], k), mix(p[1], q[1], k) + Math.sin(t * 1.5 - i * 0.6) * 0.022 * w * (1 - k) + (i === 5 ? Math.max(0, Math.sin(t * 1.1)) * 0.03 * k : 0), mix(p[2], q[2], k) + Math.sin(t * 1.2 - i * 0.7) * 0.05 * w * (1 - k), mix(0.017, 0.0085, Math.sqrt(w)), mix(0.017, 0.0085, Math.sqrt(w))]; }), 24);
    // zampa: polpaccio pieno in alto, polso asciutto, piede largo con quattro dita
    const zampa = (u, co, si) => 1 + gob(u, 0.12, 0.16) * 0.1 + gob(u, 0.95, 0.07) * (0.16 + 0.13 * Math.cos(co * 9.4) * Math.max(0, si + 0.4)) - gob(u, 0.72, 0.1) * 0.06;
    const orma = q => { q -= Math.floor(q); return q < 0.62 ? [0.13 - q / 0.62 * 0.26, 0] : [-0.13 + dolce((q - 0.62) / 0.38) * 0.26, Math.sin((q - 0.62) / 0.38 * Math.PI) * 0.045]; };
    // zampe davanti: spalla, gomito, polso, piede. La sinistra (s = 1) è quella che si lecca
    const lk = dolce(lecca), sfrega = lim(Math.sin(t * 0.8) * 3 - 1, 0, 1), ciclo = Math.sin(t * 5.2);   // ogni tanto passa la zampa dietro l'orecchio
    for (const s of [-1, 1]) {
      const [ox, oy] = orma(f + (s < 0 ? 0.25 : 0.75)), sp = [S[4][0] + 0.005, S[4][1] - 0.035]; let px = mix(0.155 + ox * anda, 0.098, k), py = oy * anda * (1 - k) + 0.012, pz = s * mix(0.034, 0.028, k);
      if (s > 0 && lk > 0) { px = mix(px, mix(0.2 + ciclo * 0.006, 0.175 + ciclo * 0.02, sfrega), lk); py = mix(py, mix(0.352 + ciclo * 0.012, 0.43 + ciclo * 0.025, sfrega), lk); pz = mix(pz, mix(0.012, 0.05, sfrega), lk); }
      const su2 = s > 0 ? lk : 0, [gx, gy] = piega(sp[0], sp[1], px, py + 0.03 * (1 - su2), 0.115, 0.115, mix(-1, 1, su2) < 0 ? -1 : 1);
      tubo([[sp[0], sp[1] + 0.02, s * 0.031, 0.028, 0.044], [mix(sp[0], gx, 0.5), mix(sp[1], gy, 0.5), s * 0.037, 0.024, 0.031], [gx, gy, s * 0.04, 0.018, 0.021], [mix(gx, px, 0.7), mix(gy, py + 0.02 * (1 - su2), 0.7), mix(s * 0.04, pz, 0.7), 0.0135, 0.014], [px, py + 0.004, pz, 0.016, 0.014], [px + 0.024 * (1 - su2), py + 0.018 * su2, pz, 0.013, 0.01]], 24, zampa);
    }
    // zampe dietro: anca, ginocchio (avanti), garretto (indietro), piede; da seduto la coscia è raccolta
    for (const s of [-1, 1]) {
      const [ox, oy] = orma(f + (s < 0 ? 0 : 0.5)), an = [S[1][0] + 0.01, S[1][1] - 0.01], px = mix(-0.165 + ox * anda, 0.03, k), py = mix(oy * anda, 0, k) + 0.012, hx = px - mix(0.042, 0.095, k), hy = py + mix(0.078, 0.012, k);
      const [gx, gy] = piega(an[0], an[1], hx, hy, 0.115, 0.115, 1), kz = s * mix(0.045, 0.075, k), x1 = mix(gx, 0.015, k), y1 = mix(gy, 0.105, k);
      // coscia e gamba sono due pezzi che si sovrappongono: la piega del ginocchio resta piena anche da seduto
      tubo([[mix(an[0] - 0.012, -0.125, k), mix(an[1] + 0.02, 0.075, k), s * mix(0.024, 0.035, k), 0.034, 0.05], [mix(mix(an[0], x1, 0.45), -0.055, k), mix(mix(an[1], y1, 0.45), 0.088, k), s * mix(0.036, 0.056, k), 0.036, mix(0.05, 0.064, k)], [mix(x1 - 0.004, 0.005, k), mix(y1 - 0.012, 0.074, k), kz * 0.94, 0.024, mix(0.027, 0.046, k)]], 16);
      tubo([[mix(x1, -0.03, k), mix(y1 + 0.02, 0.05, k), kz * 0.94, 0.022, mix(0.028, 0.03, k)], [mix(mix(x1, hx, 0.5), -0.055, k), mix(mix(y1, hy, 0.5), 0.034, k), kz, 0.0165, 0.02], [hx, hy, kz, 0.0125, 0.0145], [mix(hx, px, 0.6), mix(hy, py + 0.006, 0.6), kz, 0.0125, 0.0125], [px, py + 0.003, kz, 0.0155, 0.0135], [px + 0.026, py, kz, 0.0135, 0.01]], 20, zampa);
    }
    for (const a of ['position', 'normal', 'verso']) geo.attributes[a].needsUpdate = true;
    ombra.scale.set(mix(1, 0.72, k), mix(1, 1.15, k), 1); ombra.position.x = mix(0, -0.02, k);

    /* testa: guarda chi guarda (telecamera della stanza: 2.75 di altezza, 5.3 davanti al centro) */
    const base = m2(A.T, B.T), wx = -g.position.x, wy = 2.6 - g.position.y - base[1] * 1.5, wz = 5.3 - g.position.z, ti = siede || stato === 'fermo', att = ti ? 1 - lk : 0.12;
    const verso = angolo(Math.atan2(-wz, wx) - dir), vy = lim(verso, -1.35, 1.35) * att + (stato === 'cammina' ? Math.sin(t * 0.7) * 0.25 : 0) + (ti ? 0 : 0), vp = Math.atan2(wy, Math.hypot(wx, wz)) * att;
    yaw = versi(yaw, vy, 4); pit = versi(pit, mix(vp - 0.06, mix(-0.42 + ciclo * 0.1, -0.5, sfrega), lk), 5); rol = versi(rol, lk * mix(0.12, 0.45, sfrega), 4);
    if (!dt && !tS) { yaw = vy; pit = vp; }
    testa.position.set(base[0] + (stato === 'cammina' ? Math.sin(f * Math.PI * 4) * 0.004 : 0) - lk * 0.004, base[1] + onda * 0.6 + resp - lk * 0.012, 0); testa.rotation.set(rol, yaw, pit, 'YZX');
    lingua.visible = lk > 0.8 && sfrega < 0.2 && ciclo > -0.2; lingua.position.x = 0.06 + ciclo * 0.006;
    orecchie.forEach((o, i) => { const s = i ? 1 : -1; o.rotation.y = -s * (0.5 + Math.max(0, Math.sin(t * 0.9 + i * 2) - 0.93) * 7); o.rotation.x = s * (0.3 + 0.05 * Math.sin(t * 0.37 + i)); });
    // occhi: battito ogni tanto, socchiusi mentre si lecca; il bagliore c'è solo se guarda verso di te
    batti -= dt; if (batti < -0.22) batti = caso(2.5, 6); const palp = batti < 0 ? Math.abs(batti + 0.11) / 0.11 : 1, ap = Math.max(0.06, palp * mix(1, 0.3, lk));
    const fronte = Math.max(0, Math.cos(angolo(verso - yaw)) * Math.cos(vp - pit * (att > 0.5 ? 1 : 0)));
    acceso = versi(acceso, ti ? 1 : 0.6, 2); mOcchio.color.setRGB(1.75 * acceso, 1.6 * acceso, 1.3 * acceso);
    for (const o of occhi) { o.pa.rotation.x = mix(0.05, -0.6, ap); o.pb.rotation.x = Math.PI + mix(-0.05, 0.72, ap); o.b.material.opacity = 0.24 * acceso * fronte * fronte * fronte * ap * (1 + Math.sin(t * 2.3) * 0.12); }
  });
  return g;
}
