/* ============================================================
   Duelist Lab 3D · LA FINESTRA DI GIOCA (la chiama tempio3d.js)
   - finestra tonda in cima al muro di fondo, sopra l'occhio di Horus: muro forato davvero, cornice di pietra e oro, niente griglia
   - il cielo vive: il sole sorge a sinistra, attraversa la finestra e tramonta a destra, poi passa la luna con le stelle.
     Un giorno intero dura GIORNO secondi e parte dall'ora vera di chi gioca; con «riduci movimento» resta fermo a quell'ora
   - la luce segue il cielo: direzione, colore e forza del raggio, macchia sul tavolo e sui muri, luce diffusa, candele più basse di notte
   - leggera: nessuna luce in più (si presta il faro del soffitto, vedi posa()), il raggio è una formula sola per punto, ombre rifatte poche volte al secondo
   - cielo: nuvole e luna sono due immagini piccole fatte da tools/cielo.py; il resto lo disegna la scheda grafica, solo dentro al tondo
   muroForato(stanza, materiale, add) → il muro · finestra(stanza, {…}) → { posa(w, {…}) } · ORA.fissa = 0…1 ferma l'ora (per le prove)
   ============================================================ */
const T = window.THREE, PI = Math.PI;
const GIORNO = 180, Y = 4.02, RG = 0.7, Z = -2.95, SP = 0.3, ZQ = -9.9;   // durata del giorno; centro, raggio, faccia e spessore del muro; posto della stanza
export const ORA = { fissa: null };
const d0 = new Date(), T0 = performance.now(), INIZIO = (d0.getHours() * 60 + d0.getMinutes()) / 1440;   // 0 = mezzanotte, 0,5 = mezzogiorno
export const adesso = fermo => ORA.fissa ?? (INIZIO + (fermo ? 0 : (performance.now() - T0) / 1000 / GIORNO)) % 1;
const lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), dolce = (a, b, v) => { v = lim((v - a) / (b - a)); return v * v * (3 - 2 * v); };

/* ---- i momenti del giorno: fra uno e l'altro si sfuma.
   c = cielo dall'alto all'orizzonte, n = nuvole (luce, ombra), s = colore della luce, f = forza, r = raggio nell'aria, a/ak = luce diffusa, i = candele, st = stelle, gi = pieno giorno (cielo più limpido) ---- */
const rgb = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255);
const M = (o, c, n, s, f, r, a, ak, i, st, gi = 0) => ({ o, v: [...c.map(rgb), ...n.map(rgb), rgb(s), rgb(a), [f, r, ak], [i, st, gi]] });
const NOTTE = [['#03050f', '#060c20', '#101d40'], ['#2c3c66', '#070c1e'], '#9dbcff', 1.25, 0.36, '#4f78e0', 0.9, 0.55, 1];
const MOMENTI = [
  M(0, ...NOTTE), M(0.215, ...NOTTE),
  M(0.28, ['#5a6aa8', '#e58a9c', '#ffb37a'], ['#ffd0b4', '#a8638c'], '#ffab80', 1.8, 0.48, '#ff9a94', 1, 0.8, 0),
  M(0.38, ['#2f78c8', '#66a8e4', '#b4d8f2'], ['#ffffff', '#a9bfd6'], '#ffe3a6', 1.15, 0.36, '#cfe0f5', 1.5, 0.75, 0, 1),
  M(0.62, ['#2f78c8', '#66a8e4', '#b4d8f2'], ['#ffffff', '#a9bfd6'], '#ffe3a6', 1.15, 0.36, '#cfe0f5', 1.5, 0.75, 0, 1),
  M(0.715, ['#47346e', '#d4503c', '#ff9a3c'], ['#ffb05c', '#7c2a48'], '#ff8440', 1.9, 0.52, '#ff7a3c', 1, 0.75, 0),
  M(0.785, ...NOTTE), M(1, ...NOTTE),
];
function momento(o) {
  let i = 0; while (i < MOMENTI.length - 2 && o >= MOMENTI[i + 1].o) i++;
  const a = MOMENTI[i], b = MOMENTI[i + 1], k = dolce(a.o, b.o, o); return a.v.map((v, j) => v.map((x, q) => x + (b.v[j][q] - x) * k));
}
/* dove sta l'astro: p = strada fatta da sinistra a destra (0…1); x, y dal centro della finestra, in raggi */
const arco = p => ({ p, x: (p - 0.5) * 2.5, y: 0.34 - 3.1 * (p - 0.5) ** 2 });

/* ---- muro col buco ---- */
const estr = (s, d) => { const g = new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 48 }), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) / 2.4, u.getY(i) / 2.4); return g; };
const buco = s => { const p = new T.Path(); p.absarc(0, Y, RG, 0, PI * 2, true); s.holes.push(p); return s; };
export function muroForato(q, m, add) {
  const s = new T.Shape(); s.moveTo(-3.5, 0); s.lineTo(3.5, 0); s.lineTo(3.5, 6); s.lineTo(-3.5, 6); s.closePath();
  return add(q, estr(buco(s), SP), m, 0, 0, Z - SP);
}

const VERT = 'varying vec3 w;varying vec2 v;void main(){v=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}', FINE = '\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}';
export function finestra(q, { add, pietra, oro, TX, ridisegna }) {
  /* cornice: anello di pietra, due cordoni d'oro e raggi alternati a perle */
  const s = new T.Shape(); s.absarc(0, Y, RG + 0.27, 0, PI * 2, false); add(q, estr(buco(s), 0.1), pietra(1.15), 0, 0, Z);
  for (const [r, t, z] of [[RG + 0.005, 0.03, 0.1], [RG + 0.265, 0.026, 0.09]]) add(q, new T.TorusGeometry(r, t, 12, 72), oro, 0, Y, Z + z);
  const gR = new T.ConeGeometry(0.036, 0.16, 4), gP = new T.SphereGeometry(0.024, 12, 8), O = new T.Object3D();
  for (const g of [gR, gP]) { const m = new T.InstancedMesh(g, oro, 12); for (let i = 0; i < 12; i++) { const a = (i * 2 + (g === gP)) * PI / 12; O.position.set(Math.cos(a) * (RG + 0.135), Y + Math.sin(a) * (RG + 0.135), Z + 0.1); O.rotation.z = a - PI / 2; O.scale.z = 0.5; O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.frustumCulled = false; q.add(m); }

  /* cielo: un tondo appena dietro al muro */
  const car = n => { const t = new T.TextureLoader().load('assets/tempio/cielo-' + n + '.webp', ridisegna); t.wrapS = t.wrapT = T.RepeatWrapping; return t; };
  TX.nuvole = car('nuvole'); TX.luna = car('luna');
  const v3 = () => ({ value: new T.Vector3() }), C = { nu: { value: TX.nuvole }, lu: { value: TX.luna }, c0: v3(), c1: v3(), c2: v3(), n0: v3(), n1: v3(), so: v3(), sole: { value: new T.Vector3() }, luna: { value: new T.Vector3() }, st: { value: 0 }, t: { value: 0 }, no: { value: 0 }, gi: { value: 0 } };
  const cielo = new T.Mesh(new T.CircleGeometry(1.3, 48), new T.ShaderMaterial({ uniforms: C, fog: false, vertexShader: VERT, fragmentShader: `varying vec2 v;uniform sampler2D nu,lu;uniform vec3 c0,c1,c2,n0,n1,so,sole,luna;uniform float st,t,no,gi;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float stelle(vec2 p,float n){vec2 i=floor(p*n),f=fract(p*n)-.5;float a=h(i),b=h(i+7.1);vec2 o=(vec2(h(i+3.3),b)-.5)*.7;float r=.05+.11*pow(b,6.);return step(.55,a)*smoothstep(r,r*.25,length(f-o))*(.35+.65*b)*(.8+.2*sin(t*(1.+3.*b)+a*40.));}
void main(){vec2 p=(v-.5)*2.6/${RG.toFixed(2)};float k=clamp(.5-p.y*.5,0.,1.);
vec3 c=k<.55?mix(c0,c1,k/.55):mix(c1,c2,(k-.55)/.45);
float ds=length(p-sole.xy),dl=length(p-luna.xy);
c+=st*vec3(.85,.9,1.)*(stelle(p,7.)+.6*stelle(p+3.7,13.))*smoothstep(.36,.5,dl);
c=mix(c,so,sole.z*mix(.75*exp(-ds*3.2),.5*exp(-ds*6.),gi));c+=vec3(.16,.22,.4)*luna.z*exp(-max(0.,dl-.32)*3.6);
vec2 m=(p-luna.xy)/.34;float lm=luna.z*smoothstep(1.,.95,length(m));vec3 tm=vec3(1.,.97,.9)*pow(texture2D(lu,m*.5+.5).r,1.7)*1.05*(1.-.35*dot(m,m)*dot(m,m));c=mix(c,tm,lm);
c=mix(c,vec3(1.,.97,.86),sole.z*smoothstep(.17,.145,ds));
vec2 u=p*vec2(.17,.25)+vec2(t*.0035,0.);float d=texture2D(nu,u).r,e=texture2D(nu,u+(sole.xy*sole.z+luna.xy*luna.z-p)*vec2(.012,.02)).r,g=smoothstep(.47+.1*gi,.72+.08*gi,d)*mix(.9,.55,no);
vec3 nb=mix(n1,n0,clamp(.55+(d-e)*4.+.45*exp(-min(ds+2.*(1.-sole.z),dl+2.*(1.-luna.z))*2.2),0.,1.));c=mix(c,nb,g*(1.-.55*lm));
c=pow(c,vec3(2.2));c+=sole.z*so*so*4.*smoothstep(.19,.1,ds)*(1.-.6*g);c*=mix(mix(.5,.62,gi),.8,no);
#ifdef TONE_MAPPING
c*=mix(.55,.8,no);
#endif
gl_FragColor=vec4(c,1.);${FINE}` }));
  cielo.position.set(0, Y, Z - SP - 0.16); q.add(cielo);

  /* raggio nell'aria: un cilindro di luce storto che parte dal tondo. Per ogni punto: dove la vista entra ed esce dal cilindro, fermandosi su altare, tavolo, deck e colonne */
  const U = { nu: C.nu, L: v3(), K: v3(), t: C.t };
  const aria = new T.Mesh(new T.BoxGeometry(6.7, 5.8, 8.4), new T.ShaderMaterial({ uniforms: U, side: T.BackSide, transparent: true, blending: T.AdditiveBlending, depthTest: false, depthWrite: false, fog: false, vertexShader: VERT, fragmentShader: `varying vec3 w;uniform sampler2D nu;uniform vec3 L,K;uniform float t;
void sc(vec3 o,vec3 i,vec3 a,vec3 b,inout float T){vec3 x=(a-o)*i,y=(b-o)*i,n=min(x,y),f=max(x,y);float p=max(n.x,max(n.y,n.z));if(p>0.&&p<min(f.x,min(f.y,f.z)))T=min(T,p);}
void co(vec3 o,vec3 d,vec2 c,inout float T){vec2 p=o.xz-c;float a=dot(d.xz,d.xz),b=dot(p,d.xz),q=b*b-a*(dot(p,p)-.073);if(q>0.){float s=(-b-sqrt(q))/a;if(s>0.)T=min(T,s);}}
void main(){if(cameraPosition.y<0.)discard;vec3 o=cameraPosition-vec3(0.,0.,${ZQ.toFixed(2)}),d=normalize(w-cameraPosition);
vec2 l=L.xy/L.z,e=o.xy-vec2(0.,${Y.toFixed(2)})-l*(o.z-(${Z.toFixed(2)})),g=d.xy-l*d.z;float a=dot(g,g),b=dot(e,g),r2=${(RG * RG).toFixed(3)},q=b*b-a*(dot(e,e)-r2);if(q<=0.)discard;
float s=sqrt(q),A=max(0.,(-b-s)/a),T=(-b+s)/a;vec3 i=1./d,x=(vec3(-3.35,.02,${Z.toFixed(2)})-o)*i,y=(vec3(3.35,5.8,5.4)-o)*i,n=min(x,y),f=max(x,y);A=max(A,max(n.x,max(n.y,n.z)));T=min(T,min(f.x,min(f.y,f.z)));
sc(o,i,vec3(-1.52,.9,-1.2),vec3(1.52,1.1,1.2),T);sc(o,i,vec3(-1.65,0.,-2.85),vec3(1.65,1.9,-2.35),T);sc(o,i,vec3(-1.75,0.,-2.4),vec3(1.75,1.45,-2.),T);sc(o,i,vec3(-1.05,1.37,-.14),vec3(-.23,2.5,.14),T);sc(o,i,vec3(.23,1.37,-.14),vec3(1.05,2.5,.14),T);
co(o,d,vec2(-2.15,-2.2),T);co(o,d,vec2(2.15,-2.2),T);co(o,d,vec2(-2.75,.5),T);co(o,d,vec2(2.75,.5),T);
if(T<=A)discard;float m=(A+T)*.5;vec3 p=o+d*m;vec2 u=e+g*m;float z=(p.z-(${Z.toFixed(2)}))/L.z;
float fa=.5+texture2D(nu,u*.33+vec2(t*.006,.3)).r;
gl_FragColor=vec4(K*(T-A)*smoothstep(0.,.55,q/(a*r2))*exp(-z*.2)*smoothstep(0.,.9,z)*fa*.32,1.);${FINE}` }));
  aria.position.set(0, 2.9, 1.2); aria.renderOrder = 60; aria.frustumCulled = false; aria.raycast = () => {}; q.add(aria);

  const col = new T.Color(), dir = new T.Vector3(), centro = new T.Vector3(0, Y, Z + ZQ); let ultima = -1e9, acceso = false;
  return {
    /* w = quanto si è in Gioca (0…1). sole = faro del soffitto: w > 0 diventa il sole o la luna, a 0 torna al suo posto con forza «su»; base = valori di partenza.
       Restituisce true quando vanno rifatte le ombre */
    posa(w, { sole, diffusa, base, su, t, fermo, telefono }) {
      aria.visible = w > 0;
      if (w <= 0) {
        sole.intensity = base.forza * su; if (!acceso) return false;
        acceso = false; sole.position.set(0, 9, 0); sole.target.position.set(0, 0, 0.01); sole.color.copy(base.luce); sole.angle = 0.95; sole.penumbra = 0.7; sole.distance = 20; sole.decay = 1.2; sole.shadow.bias = -0.0008;
        diffusa.color.copy(base.amb); diffusa.intensity = base.ambk; return true;
      }
      const o = adesso(fermo), v = momento(o), S = arco(lim((o - 0.22) / 0.56, -0.2, 1.2)), N = arco(lim(((o + 0.5) % 1 - 0.22) / 0.56, -0.2, 1.2)), giorno = o > 0.25 && o < 0.75, A = giorno ? S : N;
      [C.c0, C.c1, C.c2, C.n0, C.n1, C.so].forEach((u, i) => u.value.fromArray(v[i]));
      C.sole.value.set(S.x, S.y, S.p > -0.1 && S.p < 1.1 ? 1 : 0); C.luna.value.set(N.x, N.y, N.p > -0.1 && N.p < 1.1 ? dolce(0, 0.6, v[8][1]) : 0); C.st.value = v[8][1]; C.no.value = v[8][1]; C.gi.value = v[8][2]; C.t.value = fermo ? 0 : t;
      // la luce nasce quando l'astro spunta dalla cornice e muore quando sparisce
      const [f, r, ak] = v[7], luce = dolce(1.3, 0.8, Math.hypot(A.x, A.y)) * w, el = (30 + 10 * (1 - Math.min(1, Math.abs(A.x)))) * PI / 180; dir.set(-A.x * 0.72, -Math.tan(el), 1).normalize();
      U.L.value.copy(dir); U.K.value.fromArray(v[5]).multiply(U.K.value).multiplyScalar(r * luce);
      // luce diffusa: quella della stanza più quella del cielo
      col.setRGB(...v[6]); const p = ak * w * (0.55 + 0.45 * luce); diffusa.intensity = base.ambk + p; diffusa.color.copy(base.amb).lerp(col, p / (base.ambk + p));
      this.candele = 1 - (1 - v[8][0]) * w;
      sole.intensity = f * luce; if (acceso && w >= 1 && performance.now() - ultima < (telefono ? 300 : 120)) return false;   // il faro si sposta insieme alle sue ombre
      ultima = performance.now(); acceso = true; col.setRGB(...v[5]); sole.color.copy(col); sole.position.copy(centro).addScaledVector(dir, -9); sole.target.position.copy(centro).addScaledVector(dir, 4);
      sole.angle = 0.13; sole.penumbra = 0.2; sole.distance = 0; sole.decay = 0; sole.shadow.bias = -0.0006;
      return luce > 0;
    },
    candele: 1,
  };
}
