/* ============================================================
   Duelist Lab 3D · TEMA «PIEDISTALLI» (sfondo 3D della home, usato da home3d.js)
   - 4 piedistalli in cerchio, uno per scheda: Gioca (spade incrociate), Deck (mazzo con una carta che fluttua),
     Replay (bobina di pellicola), Impostazioni (ingranaggi); ognuno ha il suo colore
   - cambiando scheda la telecamera vola all'oggetto (arco più corto, si alza e si allontana a metà volo);
     l'oggetto attivo si illumina, si alza e gira più veloce
   - toccando un oggetto (fuori dai pannelli) si apre la sua scheda: pick(ndc, cam) → indice
   - computer: oggetto a sinistra del pannello; telefono: oggetto a metà schermo e telecamera più lontana
   - volo: zoom out verso l'alto, giro in cima, discesa veloce sull'oggetto scelto
   - stessa luce «RTX» dei nuclei (nuclei3d.js): pavimento a specchio, bloom, mappa d'ambiente
   - colori della stanza: STANZA_COL (6 palette scure), scelti con data-stanza su <html>
   makeStanza(renderer, retro) → { go(i), pick(ndc, cam), render(cam, rtx, t, dt, par), dispose() }
   ============================================================ */
import { RTX } from './nuclei3d.js';
const T = window.THREE;
const { glowTex, skyMat, floorMat, makePost, makeEnv, glowSprite, points } = RTX;
const C = h => new T.Color(h);
const H = (h, k) => new T.Color(h).multiplyScalar(k);
const SEZ = [{ col: '#ff3f8e' }, { col: '#3b8bff' }, { col: '#a35cff' }, { col: '#2bd99f' }];   // Gioca, Deck, Replay, Impostazioni
// colori della stanza (Impostazioni, con il tema Piedistalli): sfondo, luci, griglia, polvere; k = luce dei colori delle schede
export const STANZA_COL = {
  notte:    { bg: '#04050d', a1: '#2a6bff', a2: '#9a3cff', a3: '#ff3f8e', grid: '#7cc4ff', dust: '#9fb2ff', k: 1 },
  abisso:   { bg: '#010409', a1: '#0a2f5c', a2: '#0b4f63', a3: '#1ec8d8', grid: '#3aa6c8', dust: '#5fb8d0', k: 0.8 },
  brace:    { bg: '#060102', a1: '#4a0a10', a2: '#6e1f06', a3: '#ff5a2a', grid: '#c0503a', dust: '#e08060', k: 0.8 },
  smeraldo: { bg: '#010604', a1: '#073a24', a2: '#0f4f3a', a3: '#34d58a', grid: '#3fae7a', dust: '#6fd0a0', k: 0.8 },
  ametista: { bg: '#040108', a1: '#2a0b4f', a2: '#4a0f6b', a3: '#c04dff', grid: '#8a5ad0', dust: '#b08ae0', k: 0.8 },
  carbone:  { bg: '#030304', a1: '#1c1e24', a2: '#2a2d35', a3: '#8a93a8', grid: '#5a6070', dust: '#8890a0', k: 0.7 }
};
function pedestal(sez) {
  const g = new T.Group();
  g.add(new T.Mesh(new T.CylinderGeometry(0.75, 0.9, 0.5, 48).translate(0, 0.25, 0), new T.MeshPhysicalMaterial({ color: 0x0c0e1c, metalness: 0.6, roughness: 0.2, clearcoat: 1 })));
  const ring = new T.Mesh(new T.TorusGeometry(0.78, 0.018, 8, 96).rotateX(Math.PI / 2).translate(0, 0.5, 0), new T.MeshBasicMaterial({ color: H(sez.col, 3) })); g.add(ring);
  return { g, ring };
}

const oggetti = (ctx) => ctx.objs.map((o, i) => {
  const sez = SEZ[i], ped = pedestal(sez); o.add(ped.g);
  const metal = new T.MeshPhysicalMaterial({ color: 0xe8ecff, metalness: 1, roughness: 0.14, clearcoat: 0.5 });
  const glowM = new T.MeshBasicMaterial({ color: H(sez.col, 3) });
  const g = new T.Group(); g.position.y = 1.75; o.add(g);
  if (i === 0) {   // spade incrociate
    for (const r of [-0.65, 0.65]) {
      const s = new T.Group(); s.rotation.z = r; g.add(s);
      s.add(new T.Mesh(new T.BoxGeometry(0.11, 1.5, 0.025).translate(0, 0.35, 0), metal));
      s.add(new T.Mesh(new T.ConeGeometry(0.078, 0.2, 4).rotateY(Math.PI / 4).scale(1, 1, 0.3).translate(0, 1.2, 0), metal));
      s.add(new T.Mesh(new T.BoxGeometry(0.012, 1.4, 0.03).translate(0, 0.38, 0), glowM));
      s.add(new T.Mesh(new T.BoxGeometry(0.42, 0.06, 0.08).translate(0, -0.42, 0), new T.MeshPhysicalMaterial({ color: 0xffc35a, metalness: 1, roughness: 0.25 })));
      s.add(new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.32, 12).translate(0, -0.62, 0), new T.MeshStandardMaterial({ color: 0x2a1a10, roughness: 0.6 })));
    }
  } else if (i === 1) {   // mazzo di carte + una che fluttua
    const back = new T.TextureLoader().load(ctx.back); back.encoding = T.sRGBEncoding;
    const edge = new T.MeshStandardMaterial({ color: 0x1a1208 }), top = new T.MeshPhysicalMaterial({ map: back, clearcoat: 1, roughness: 0.4 });
    for (let k = 0; k < 10; k++) { const m = new T.Mesh(new T.BoxGeometry(0.62, 0.012, 0.9), [edge, edge, top, edge, edge, edge]); m.position.set(Math.sin(k) * 0.015, -0.55 + k * 0.015, Math.cos(k) * 0.015); m.rotation.y = Math.sin(k * 3) * 0.04; g.add(m); }
    const fly = new T.Mesh(new T.BoxGeometry(0.62, 0.9, 0.012), [edge, edge, edge, edge, top, top]); fly.name = 'fly'; g.add(fly);
  } else if (i === 2) {   // bobina di pellicola
    const reel = new T.Group(); reel.name = 'reel'; g.add(reel);
    reel.add(new T.Mesh(new T.TorusGeometry(0.62, 0.06, 16, 96), metal));
    reel.add(new T.Mesh(new T.CylinderGeometry(0.13, 0.13, 0.16, 32).rotateX(Math.PI / 2), metal));
    for (let k = 0; k < 6; k++) { const m = new T.Mesh(new T.BoxGeometry(0.06, 0.5, 0.05).translate(0, 0.37, 0), metal); m.rotation.z = k / 6 * Math.PI * 2; reel.add(m); }
    reel.add(new T.Mesh(new T.TorusGeometry(0.4, 0.01, 8, 96), glowM));
    const strip = new T.Mesh(new T.BoxGeometry(0.9, 0.22, 0.01).translate(0.45, -0.62, 0), new T.MeshPhysicalMaterial({ color: 0x111111, roughness: 0.2, clearcoat: 1 })); g.add(strip);
    for (let k = 0; k < 6; k++) { const m = new T.Mesh(new T.BoxGeometry(0.1, 0.12, 0.012), glowM); m.position.set(0.12 + k * 0.14, -0.62, 0.002); g.add(m); }
  } else {   // ingranaggi
    const gear = (r, n, w) => { const s = new T.Shape(); for (let k = 0; k < n * 2; k++) { const a = k / (n * 2) * Math.PI * 2, rr = k % 2 ? r * 0.8 : r, a2 = a + Math.PI / (n * 2); s.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); s.lineTo(Math.cos(a2) * rr, Math.sin(a2) * rr); }
      const h = new T.Path(); h.absarc(0, 0, r * 0.3, 0, Math.PI * 2, true); s.holes.push(h);
      return new T.Mesh(new T.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2 }).center(), metal); };
    const g1 = gear(0.6, 10, 0.12); g1.name = 'g1'; g.add(g1);
    const g2 = gear(0.32, 6, 0.1); g2.name = 'g2'; g2.position.set(0.78, -0.42, 0.02); g.add(g2);
    g.add(new T.Mesh(new T.TorusGeometry(0.17, 0.012, 8, 64), glowM));
  }
  const glow = glowSprite(ctx.tex, sez.col, 0.5, 3.2); glow.position.set(0, 1.75, -0.4); o.add(glow);
  const light = new T.PointLight(C(sez.col), 0, 5); light.position.set(0, 1.9, 1.3); o.add(light);
  const hit = new T.Mesh(new T.BoxGeometry(1.8, 2.6, 1), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.5; o.add(hit);
  let on = 0;
  return { pick: [hit], update(t, dt, act) {
    on += ((act ? 1 : 0) - on) * Math.min(1, dt * 3);
    g.rotation.y = Math.sin(t * 0.5 + i) * 0.35 + on * Math.sin(t * 0.9) * 0.25; g.position.y = 1.75 + Math.sin(t * 1.1 + i) * 0.05 + 0.15 * on;
    const sp = 0.4 + 1.6 * on;
    const fly = g.getObjectByName('fly'); if (fly) { fly.position.set(0, 0.1 + 0.25 * on + Math.sin(t * 1.4) * 0.06, 0); fly.rotation.set(-0.2, t * sp, 0.1); }
    const reel = g.getObjectByName('reel'); if (reel) reel.rotation.z = -t * sp;
    const g1 = g.getObjectByName('g1'), g2 = g.getObjectByName('g2'); if (g1) { g1.rotation.z = t * sp * 0.5; g2.rotation.z = -t * sp * 0.5 * 10 / 6 + 0.3; }
    const K = ctx.k;   // palette scure: i colori delle schede brillano un po' meno
    light.intensity = 2.5 * on * K; glow.material.color.copy(H(sez.col, (0.3 + 0.6 * on) * K)); glowM.color.copy(H(sez.col, (1.5 + 2.5 * on) * K)); ped.ring.material.color.copy(H(sez.col, (1.5 + 2.5 * on) * K));
  } };
});


const RAD = 3.4;
const ease = k => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

export function makeStanza(renderer, back) {
  const P = STANZA_COL[document.documentElement.dataset.stanza] || STANZA_COL.notte;
  const scene = new T.Scene(), root = new T.Group(); scene.add(root);
  const tex = glowTex();
  const sky = new T.Mesh(new T.SphereGeometry(40, 32, 16), skyMat(P)); sky.renderOrder = -1; root.add(sky);
  root.add(new T.AmbientLight(0xffffff, 0.18));
  const key = new T.DirectionalLight(0xffffff, 0.7); key.position.set(3, 7, 4); root.add(key);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat(P, { rough: 1.3 })); scene.add(floor);
  const envTex = makeEnv(renderer, P);
  const objs = SEZ.map((s, i) => { const o = new T.Group(), a = i * Math.PI / 2; o.position.set(Math.sin(a) * RAD, 0, Math.cos(a) * RAD); o.rotation.y = a; root.add(o); return o; });
  const items = oggetti({ objs, tex, back, k: P.k });
  const dust = points(300, tex, P.dust, 1.4, 0.04); root.add(dust);
  const seeds = Array.from({ length: 300 }, () => [(Math.random() - 0.5) * 16, Math.random() * 6, (Math.random() - 0.5) * 16, Math.random() * 6]);
  const post = makePost(renderer);
  const buf = new T.Vector2(), look = new T.Vector3(), ray = new T.Raycaster();
  let cur = 0, ang = 0, fly = null, pw = 0, ph = 0, mode = null;
  return {
    go(i) {
      i = ((i % 4) + 4) % 4; if (i === cur && !fly) return;
      const d = ((i * Math.PI / 2 - ang) % (Math.PI * 2) + Math.PI * 3) % (Math.PI * 2) - Math.PI;
      fly = { from: ang, d, t0: performance.now(), dur: 1300 + Math.abs(d) * 200 }; cur = i;
    },
    pick(ndc, cam) {
      ray.setFromCamera(ndc, cam);
      let best = -1, bd = 1e9; items.forEach((it, i) => { const h = ray.intersectObjects(it.pick, false)[0]; if (h && h.distance < bd) { bd = h.distance; best = i; } });
      return best;
    },
    render(cam, rtx, t, dt, par, still) {
      renderer.getDrawingBufferSize(buf);
      if (buf.x !== pw || buf.y !== ph) { pw = buf.x; ph = buf.y; post.size(pw, ph); floor.material.uniforms.res.value.set(pw, ph); }
      const wide = pw / ph > 1.15, low = wide && (renderer.domElement.clientHeight || ph) < 520;
      // computer: l'oggetto va a sinistra del pannello centrale; telefono: in alto, sopra i pannelli;
      // telefono in orizzontale (schermo basso): i pannelli prendono tutta la larghezza → oggetto al centro
      if (low) cam.setViewOffset(pw, ph, 0, 0, pw, ph);
      else if (wide) cam.setViewOffset(pw, ph, pw * (pw / ph > 1.5 ? 0.34 : 0.24), 0, pw, ph); else cam.clearViewOffset();   // telefono in verticale: oggetto a metà schermo (0.35.1; prima stava in alto)
      if (Math.abs(cam.fov - (wide ? 40 : 50)) > 0.01) { cam.fov = wide ? 40 : 50; }
      cam.updateProjectionMatrix();
      let lift = 0;
      // volo (0.35.1): prima si allontana verso l'alto (zoom out, ~55% del tempo), gira in cima vedendo tutta la stanza,
      // poi scende veloce sull'oggetto scelto (accelera fino all'arrivo)
      if (fly) {
        const k = still ? 1 : Math.min(1, (performance.now() - fly.t0) / fly.dur), P = 0.55;
        ang = fly.from + fly.d * ease(Math.min(1, Math.max(0, (k - 0.1) / 0.65)));
        lift = k < P ? 1 - Math.pow(1 - k / P, 3) : 1 - Math.pow((k - P) / (1 - P), 2);
        if (k >= 1) { fly = null; lift = 0; }
      }
      const a = ang + par.x * 0.12, dist = RAD + (low ? 7.2 : wide ? 5.8 : 9.5) + lift * 9;
      cam.position.set(Math.sin(a) * dist, 2.3 + lift * 6 - par.y * 0.6, Math.cos(a) * dist);
      look.set(Math.sin(ang) * RAD * (1 - lift * 0.95), 1.55 - lift * 0.6, Math.cos(ang) * RAD * (1 - lift * 0.95)); cam.lookAt(look);
      const camPos = cam.position;
      items.forEach((it, i) => it.update(t, dt, i === cur, camPos));
      sky.material.uniforms.time.value = t; floor.material.uniforms.time.value = t;
      const da = dust.geometry.attributes.position.array;
      seeds.forEach((s, i) => { da[i * 3] = s[0] + Math.sin(t * 0.2 + s[3]) * 0.3; da[i * 3 + 1] = (s[1] + t * 0.12) % 6; da[i * 3 + 2] = s[2] + Math.cos(t * 0.17 + s[3]) * 0.3; });
      dust.geometry.attributes.position.needsUpdate = true;
      if (mode !== rtx) { mode = rtx; scene.environment = rtx ? envTex : null; floor.material.uniforms.rtx.value = rtx ? 1 : 0; renderer.toneMapping = rtx ? T.NoToneMapping : T.ACESFilmicToneMapping; }
      renderer.outputEncoding = T.sRGBEncoding;
      if (rtx) {
        floor.visible = false; root.scale.y = -1; renderer.setRenderTarget(post.refl); renderer.render(scene, cam);
        root.scale.y = 1; floor.visible = true; floor.material.uniforms.tRefl.value = post.refl.texture;
        renderer.setRenderTarget(post.scene); renderer.render(scene, cam); post.comp.m.uniforms.time.value = t; post.bloom();
      } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
    },
    dispose() {
      post.dispose(); envTex.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
      renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding;
    },
  };
}
