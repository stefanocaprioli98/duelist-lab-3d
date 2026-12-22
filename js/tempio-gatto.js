/* ============================================================
   Duelist Lab 3D · IL GATTO DEL TEMPIO (stanza Gioca, lo chiama tempio3d.js)
   - gatto nero con gli occhi gialli che gira nel buio: cammina, si ferma, si siede, ti guarda (gli occhi brillano),
     si lecca la zampa e riparte
   - PC e tablet in orizzontale: va da un lato all'altro della stanza passando dietro il tavolo; telefono: passa sotto il tavolo
   - corpo, zampe e coda sono un disegno solo, ricalcolato dalla posa (POSE): nessun file da scaricare
   - «riduci movimento»: resta seduto a guardarti
   gatto(stanza, { P, alone, anim, tela, TX }) → il gruppo del gatto
   ============================================================ */
const T = window.THREE;
const mix = (a, b, k) => a + (b - a) * k, lim = (v, a, b) => Math.max(a, Math.min(b, v)), dolce = k => k * k * (3 - 2 * k), caso = (a, b) => a + Math.random() * (b - a);
const angolo = a => Math.atan2(Math.sin(a), Math.cos(a));

/* posa = punti nel corpo del gatto, in metri: x avanti, y su. S = schiena (dalla groppa al collo), T = testa, C = coda (x, y, lato) */
const POSE = {
  piedi: { S: [[-0.215, 0.255], [-0.17, 0.262], [-0.07, 0.262], [0.05, 0.25], [0.15, 0.255], [0.205, 0.295], [0.262, 0.343]], T: [0.28, 0.35],
    C: [[-0.23, 0.265, 0], [-0.3, 0.25, 0], [-0.37, 0.22, 0], [-0.44, 0.225, 0], [-0.49, 0.27, 0], [-0.5, 0.33, 0]] },
  seduto: { S: [[-0.135, 0.05], [-0.13, 0.095], [-0.085, 0.175], [-0.015, 0.245], [0.045, 0.295], [0.068, 0.35], [0.085, 0.405]], T: [0.102, 0.416],
    C: [[-0.15, 0.04, 0], [-0.2, 0.022, 0.05], [-0.17, 0.02, 0.13], [-0.08, 0.02, 0.165], [0.02, 0.02, 0.16], [0.1, 0.022, 0.125]] },
};
const RS = [[0.026, 0.03], [0.05, 0.06], [0.044, 0.05], [0.054, 0.068], [0.052, 0.07], [0.04, 0.047], [0.036, 0.036]];   // spessore della schiena: di lato, in altezza
const N = 10;   // lati di ogni tubo

export function gatto(stanza, { P, alone, anim, tela, TX }) {
  const g = new T.Group(), corpo = new T.Group(); g.add(corpo); corpo.scale.setScalar(1.5); stanza.add(g);
  /* pelo nero: un filo di luce calda sul contorno lo stacca dal buio */
  const luce = new T.Color(P.luce), pelo = new T.MeshLambertMaterial({ color: '#09080b' });
  pelo.onBeforeCompile = q => {
    q.uniforms.orlo = { value: luce };
    q.fragmentShader = 'uniform vec3 orlo;\n' + q.fragmentShader.replace('#include <output_fragment>', 'float bordoP=1.-clamp(dot(normalize(vViewPosition),normal),0.,1.);outgoingLight+=orlo*.03*pow(bordoP,3.);\n#include <output_fragment>');
  };

  /* ---- tubi: schiena + coda + 4 zampe in una geometria sola ---- */
  const ANELLI = [20, 13, 11, 11, 11, 11], tot = ANELLI.reduce((a, b) => a + b, 0), pos = new Float32Array(tot * N * 3), nor = new Float32Array(tot * N * 3), ind = [];
  { let v = 0; for (const n of ANELLI) { for (let i = 0; i < n - 1; i++) for (let j = 0; j < N; j++) { const a = v + i * N + j, b = v + i * N + (j + 1) % N; ind.push(a, a + N, b, b, a + N, b + N); } v += n * N; } }
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.BufferAttribute(nor, 3)); geo.setIndex(ind);
  const pelle = new T.Mesh(geo, pelo); pelle.frustumCulled = false; corpo.add(pelle);
  const cr = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);   // curva morbida per i punti
  let cur = 0;
  function tubo(L, n) {   // L = [x, y, z, spessore di lato, spessore in altezza]
    const K = L.length - 1, at = u => { const s = Math.min(K - 1e-4, Math.max(0, u * K)), i = s | 0, t = s - i, p = k => L[lim(k, 0, K)]; return [0, 1, 2, 3, 4].map(k => cr(p(i - 1)[k], p(i)[k], p(i + 1)[k], p(i + 2)[k], t)); };
    for (let i = 0; i < n; i++) {
      const u = i === 1 ? 0.35 / (n - 1) : i === n - 2 ? 1 - 0.35 / (n - 1) : i / (n - 1), c = at(u), a = at(Math.max(0, u - 0.03)), b = at(Math.min(1, u + 0.03));
      let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2]; const l = Math.hypot(dx, dy, dz) || 1; dx /= l; dy /= l; dz /= l;
      // lato = direzione × alto (se il tubo sale dritto si usa «avanti»), su = lato × direzione
      let sx = -dz, sy = 0, sz = dx; const v = Math.hypot(sx, sz); if (v < 0.05) { sx = 0; sz = 1; } else { sx /= v; sz /= v; }
      const ux = sy * dz - sz * dy, uy = sz * dx - sx * dz, uz = sx * dy - sy * dx, e = Math.min(i, n - 1 - i), punta = e === 0 ? 0.02 : e === 1 ? 0.72 : 1, asse = (e === 0 ? 1 : e === 1 ? 0.6 : 0) * (i < n / 2 ? -1 : 1), cor = Math.sqrt(1 - asse * asse);   // estremità arrotondate e chiuse
      for (let j = 0; j < N; j++) {
        const w = j / N * Math.PI * 2, co = Math.cos(w), si = Math.sin(w), q = cur++ * 3, r1 = c[3] * punta, r2 = c[4] * punta;
        pos[q] = c[0] + sx * co * r1 + ux * si * r2; pos[q + 1] = Math.max(0.002, c[1] + sy * co * r1 + uy * si * r2); pos[q + 2] = c[2] + sz * co * r1 + uz * si * r2;
        nor[q] = (sx * co + ux * si) * cor + dx * asse; nor[q + 1] = (sy * co + uy * si) * cor + dy * asse; nor[q + 2] = (sz * co + uz * si) * cor + dz * asse;
      }
    }
  }
  const piega = (ax, ay, bx, by, l1, l2, v) => {   // ginocchio tra a e b, piegato in avanti (v = 1) o indietro (-1)
    const dx = bx - ax, dy = by - ay, d = Math.min(Math.hypot(dx, dy) || 1e-3, (l1 + l2) * 0.999), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    return [ax + dx / d * a - dy / d * h * v, ay + dy / d * a + dx / d * h * v];
  };

  /* ---- testa ---- */
  const testa = new T.Group(); corpo.add(testa);
  const palla = (r, x, y, z, sx, sy, sz, m = pelo) => { const o = new T.Mesh(new T.SphereGeometry(r, 18, 14), m); o.position.set(x, y, z); o.scale.set(sx, sy, sz); testa.add(o); return o; };
  palla(0.056, 0, 0, 0, 1, 0.94, 1.02); palla(0.03, 0.041, -0.017, 0, 1.05, 0.78, 1.15); for (const s of [-1, 1]) palla(0.026, 0.018, -0.018, s * 0.028, 1, 0.9, 1);
  palla(0.0075, 0.071, -0.007, 0, 0.8, 0.75, 1.2, new T.MeshStandardMaterial({ color: '#3a2426', roughness: 0.45 }));
  const gOre = new T.ConeGeometry(0.03, 0.062, 12); gOre.scale(0.55, 1, 1);
  const orecchie = [-1, 1].map(s => { const o = new T.Mesh(gOre, pelo); o.position.set(-0.008, 0.062, s * 0.034); o.rotation.set(s * 0.26, 0, 0.1); testa.add(o); return o; });
  const lingua = palla(0.011, 0.074, -0.03, 0, 1.5, 0.35, 0.9, new T.MeshStandardMaterial({ color: '#c8596a', roughness: 0.5 })); lingua.visible = false;
  // occhi: mandorla gialla con la pupilla a fessura; più luminosi del resto, così col bagliore brillano
  TX.occhioGatto = tela(128, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.beginPath(); c.moveTo(4, 54); c.quadraticCurveTo(58, -18, 124, 40); c.quadraticCurveTo(70, 108, 4, 54); c.closePath(); c.clip();
    const q = c.createRadialGradient(64, 46, 4, 64, 46, 62); q.addColorStop(0, '#fff6a0'); q.addColorStop(0.45, '#ffd21e'); q.addColorStop(1, '#b87400'); c.fillStyle = q; c.fillRect(0, 0, w, h);
    c.fillStyle = '#050403'; c.beginPath(); c.ellipse(64, 46, 9, 36, 0, 0, 7); c.fill();
  });
  const mOcchio = new T.MeshBasicMaterial({ map: TX.occhioGatto, color: new T.Color(2.2, 2, 1.5), transparent: true, depthWrite: false, side: T.DoubleSide });
  const occhi = [-1, 1].map(s => {
    const o = new T.Group(); o.position.set(0.0475, 0.011, s * 0.0255); o.rotation.y = Math.PI / 2 - s * 0.42; testa.add(o);
    const m = new T.Mesh(new T.PlaneGeometry(0.031, 0.025), mOcchio); m.position.z = 0.004; if (s > 0) m.scale.x = -1; o.add(m);
    const b = alone(testa, '#ffcf1a', 0.19, 0.066, 0.011, s * 0.03, 0); b.material.map = TX.aura; return { m, b };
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
    giro = basso() ? SOTTO : LATI; corpo.scale.setScalar(giro === SOTTO ? 0.78 : 1.45); lato = 0; const [x, z] = giro.soste[0]; g.position.set(x, giro.y, z); dir = giro === SOTTO ? -0.9 : -0.75;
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
    const fianchi = Math.sin(f * Math.PI * 2) * 0.008 * anda;
    cur = 0;
    tubo(S.map(([x, y], i) => [x, y, i < 2 ? fianchi : i > 3 ? -fianchi : 0, RS[i][0] * (1 + (i < 3 ? 0.22 * k : 0)), RS[i][1] * (1 + (i < 2 ? 0.2 * k : 0)) + resp]), 20);
    tubo(A.C.map((p, i) => { const q = B.C[i], w = i / 5; return [mix(p[0], q[0], k), mix(p[1], q[1], k) + Math.sin(t * 1.5 - i * 0.6) * 0.022 * w * (1 - k) + (i === 5 ? Math.max(0, Math.sin(t * 1.1)) * 0.03 * k : 0), mix(p[2], q[2], k) + Math.sin(t * 1.2 - i * 0.7) * 0.05 * w * (1 - k), mix(0.019, 0.012, w), mix(0.019, 0.012, w)]; }), 13);
    const orma = q => { q -= Math.floor(q); return q < 0.62 ? [0.13 - q / 0.62 * 0.26, 0] : [-0.13 + dolce((q - 0.62) / 0.38) * 0.26, Math.sin((q - 0.62) / 0.38 * Math.PI) * 0.045]; };
    // zampe davanti: spalla, gomito, polso, piede. La sinistra (s = 1) è quella che si lecca
    const lk = dolce(lecca), sfrega = lim(Math.sin(t * 0.8) * 3 - 1, 0, 1), ciclo = Math.sin(t * 5.2);   // ogni tanto passa la zampa dietro l'orecchio
    for (const s of [-1, 1]) {
      const [ox, oy] = orma(f + (s < 0 ? 0.25 : 0.75)), sp = [S[4][0] + 0.005, S[4][1] - 0.035]; let px = mix(0.155 + ox * anda, 0.098, k), py = oy * anda * (1 - k) + 0.012, pz = s * mix(0.034, 0.028, k);
      if (s > 0 && lk > 0) { px = mix(px, mix(0.2 + ciclo * 0.006, 0.175 + ciclo * 0.02, sfrega), lk); py = mix(py, mix(0.352 + ciclo * 0.012, 0.43 + ciclo * 0.025, sfrega), lk); pz = mix(pz, mix(0.012, 0.05, sfrega), lk); }
      const su2 = s > 0 ? lk : 0, [gx, gy] = piega(sp[0], sp[1], px, py + 0.03 * (1 - su2), 0.115, 0.115, mix(-1, 1, su2) < 0 ? -1 : 1);
      tubo([[sp[0], sp[1] + 0.02, s * 0.035, 0.03, 0.042], [mix(sp[0], gx, 0.5), mix(sp[1], gy, 0.5), s * 0.042, 0.025, 0.032], [gx, gy, s * 0.04, 0.018, 0.021], [mix(gx, px, 0.7), mix(gy, py + 0.02 * (1 - su2), 0.7), mix(s * 0.04, pz, 0.7), 0.0135, 0.014], [px, py + 0.004, pz, 0.016, 0.014], [px + 0.024 * (1 - su2), py + 0.018 * su2, pz, 0.013, 0.01]], 11);
    }
    // zampe dietro: anca, ginocchio (avanti), garretto (indietro), piede; da seduto la coscia è raccolta
    for (const s of [-1, 1]) {
      const [ox, oy] = orma(f + (s < 0 ? 0 : 0.5)), an = [S[1][0] + 0.01, S[1][1] - 0.01], px = mix(-0.165 + ox * anda, 0.03, k), py = mix(oy * anda, 0, k) + 0.012, hx = px - mix(0.05, 0.095, k), hy = py + mix(0.085, 0.012, k);
      const [gx, gy] = piega(an[0], an[1], hx, hy, 0.115, 0.115, 1), kz = s * mix(0.045, 0.075, k), x1 = mix(gx, 0.015, k), y1 = mix(gy, 0.105, k);
      tubo([[an[0], an[1] + 0.015, s * 0.03, 0.036, 0.058], [mix(an[0], x1, 0.5), mix(an[1], y1, 0.5), s * mix(0.042, 0.062, k), mix(0.032, 0.036, k), mix(0.045, 0.06, k)], [x1, y1, kz, 0.021, mix(0.026, 0.036, k)], [hx, hy, kz, 0.0125, 0.015], [px, py + 0.002, kz, 0.015, 0.013], [px + 0.026, py, kz, 0.012, 0.0095]], 11);
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true;

    /* testa: guarda chi guarda (telecamera della stanza: 2.75 di altezza, 5.3 davanti al centro) */
    const base = m2(A.T, B.T), wx = -g.position.x, wy = 2.6 - g.position.y - base[1] * 1.5, wz = 5.3 - g.position.z, ti = siede || stato === 'fermo', att = ti ? 1 - lk : 0.12;
    const verso = angolo(Math.atan2(-wz, wx) - dir), vy = lim(verso, -1.35, 1.35) * att + (stato === 'cammina' ? Math.sin(t * 0.7) * 0.25 : 0) + (ti ? 0 : 0), vp = Math.atan2(wy, Math.hypot(wx, wz)) * att;
    yaw = versi(yaw, vy, 4); pit = versi(pit, mix(vp - 0.06, mix(-0.42 + ciclo * 0.1, -0.5, sfrega), lk), 5); rol = versi(rol, lk * mix(0.12, 0.45, sfrega), 4);
    if (!dt && !tS) { yaw = vy; pit = vp; }
    testa.position.set(base[0] + (stato === 'cammina' ? Math.sin(f * Math.PI * 4) * 0.004 : 0) - lk * 0.004, base[1] + onda * 0.6 + resp - lk * 0.012, 0); testa.rotation.set(rol, yaw, pit, 'YZX');
    lingua.visible = lk > 0.8 && sfrega < 0.2 && ciclo > -0.2; lingua.position.x = 0.07 + ciclo * 0.006;
    orecchie.forEach((o, i) => { o.rotation.y = Math.max(0, Math.sin(t * 0.9 + i * 2) - 0.93) * 5; });
    // occhi: battito ogni tanto, socchiusi mentre si lecca; il bagliore c'è solo se guarda verso di te
    batti -= dt; if (batti < -0.22) batti = caso(2.5, 6); const palp = batti < 0 ? Math.abs(batti + 0.11) / 0.11 : 1, ap = Math.max(0.06, palp * mix(1, 0.3, lk));
    const fronte = Math.max(0, Math.cos(angolo(verso - yaw)) * Math.cos(vp - pit * (att > 0.5 ? 1 : 0)));
    acceso = versi(acceso, ti ? 1 : 0.6, 2); mOcchio.color.setRGB(2.4 * acceso, 2.1 * acceso, 1.5 * acceso);
    for (const o of occhi) { o.m.scale.y = ap; o.b.material.opacity = 0.4 * acceso * fronte * fronte * fronte * ap * (1 + Math.sin(t * 2.3) * 0.12); }
  });
  return g;
}
