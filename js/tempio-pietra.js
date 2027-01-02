/* ============================================================
   Duelist Lab 3D · PIETRA E ORO DEL TEMPIO (li usa tempio3d.js)
   Mappe PBR già pronte in assets/tempio/ (le disegna tools/pietre.js): il telefono non calcola niente, le scarica una volta sola.
   Per ogni materiale: -c albedo (colore, con l'ambient occlusion già dentro), -n rilievo, -r ruvidità. L'oro è metallo pieno, la pietra zero.
   - sui telefoni si usa la misura piccola (assets/tempio/m/): meno memoria
   - rilievo (rosso e verde) e ruvidità (blu) si uniscono in UNA immagine: la pietra costa due letture per punto dello schermo
     (il finto rilievo di prima ne faceva quattro). Chi usa queste mappe deve passare da pbr()
   - le immagini vanno alla scheda grafica una alla volta, per non fermare l'animazione
   ============================================================ */
const T = window.THREE;
/* crea le immagini (all'inizio un punto di colore) e le riempie appena arrivano. TX = trame da buttare insieme alla stanza */
export function pietre(R, TX, ridisegna) {
  const tele = Math.min(innerWidth, innerHeight) < 700, coda = [], copie = new Map(); let via = false, gira = false;
  const punto = c => { const q = document.createElement('canvas'); q.width = q.height = 2; const g = q.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, 2, 2); return q; };
  const scarica = (n, piccola) => new Promise((ok, no) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => ok(i)); i.onerror = no; i.src = `assets/tempio/${piccola ? 'm/' : ''}${n}.webp`; }).catch(e => { if (piccola) throw e; return scarica(n, true); });   // senza rete può esserci solo la piccola
  const passo = () => { const f = coda.shift(); if (!f || via) { gira = false; return; } f(); setTimeout(passo, 24); };
  const metti = f => { coda.push(f); if (!gira) { gira = true; setTimeout(passo, 0); } };
  const trama = (n, srgb, c, carica) => {
    const t = TX['pbr-' + n] = new T.Texture(punto(c)); t.encoding = srgb ? T.sRGBEncoding : T.LinearEncoding; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = tele ? 2 : 8; t.needsUpdate = true;
    carica().then(f => metti(() => { const i = f(), tutte = [t, ...(copie.get(t) || [])]; for (const x of tutte) x.dispose(); t.image = i; for (const x of tutte) { x.needsUpdate = true; R.initTexture(x); } ridisegna(); })).catch(() => {});   // niente immagine: resta la tinta unita
    return t;
  };
  /* rilievo + ruvidità: tre disegni sovrapposti, nessun conto punto per punto */
  const unisci = (n, r) => {
    const fai = (i, colore) => { const q = document.createElement('canvas'); q.width = i.width; q.height = i.height; const g = q.getContext('2d'); g.drawImage(i, 0, 0); g.globalCompositeOperation = 'multiply'; g.fillStyle = colore; g.fillRect(0, 0, q.width, q.height); return [q, g]; };
    const [q, g] = fai(n, '#ffff00'), [b] = fai(r, '#0000ff'); g.globalCompositeOperation = 'lighter'; g.drawImage(b, 0, 0); return q;
  };
  return {
    serie: (n, c) => ({ map: trama(n + '-c', true, c, () => scarica(n + '-c', tele).then(i => () => i)),
      normalMap: trama(n + '-nr', false, '#8080a0', () => Promise.all([scarica(n + '-n', tele), scarica(n + '-r', tele)]).then(([a, b]) => () => unisci(a, b))) }),
    /* stessa immagine con un'altra ripetizione o uno scorrimento suo (la scheda grafica ne tiene una sola) */
    copia: (t, nome) => { const q = TX[nome] = t.clone(); copie.set(t, [...(copie.get(t) || []), q]); return q; },
    vena: scarica('vena', true).catch(() => null),
    chiudi: () => { via = true; },
  };
}
/* pezzi di shader: ruvidità e rilievo dalla stessa lettura. terra = la pietra si scurisce dove incontra il pavimento */
export const unaLettura = f => f.replace('#include <roughnessmap_fragment>', 'vec4 nr=texture2D(normalMap,vUv);float roughnessFactor=roughness*nr.b;')
  .replace('#include <normal_fragment_maps>', 'vec3 mapN=vec3(nr.xy*2.-1.,0.);mapN.z=sqrt(max(0.,1.-dot(mapN.xy,mapN.xy)));mapN.xy*=normalScale;normal=perturbNormal2Arb(-vViewPosition,normal,mapN,faceDirection);');
export function pbr(m, terra = false) {
  m.onBeforeCompile = q => {
    q.fragmentShader = unaLettura(q.fragmentShader);
    if (!terra) return;
    q.vertexShader = 'varying float vT;\n' + q.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvT=mix(.45,1.,smoothstep(-.1,1.5,(modelMatrix*vec4(transformed,1.)).y));');
    q.fragmentShader = 'varying float vT;\n' + q.fragmentShader.replace('#include <output_fragment>', 'outgoingLight*=vT;\n#include <output_fragment>');
  };
  m.customProgramCacheKey = () => 'pbr' + terra; return m;
}
