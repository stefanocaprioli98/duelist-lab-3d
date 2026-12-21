/* ============================================================
   Duelist Lab 3D · NUCLEI DEI TEMI (sfondo 3D della home, usato da home3d.js)
   - tre temi nuovi, ognuno col suo nucleo: Reattore (sfera di vetro col plasma, anelli cromati, carte in orbita),
     Tesseract (ipercubo che ruota in 4D, cubo di vetro, pioggia al neon), Forgia (nucleo di lava con crepe,
     schegge di ossidiana, braci); gli altri temi tengono la scena classica
   - luce «RTX» (rtx = true): pavimento a specchio (la scena specchiata in una texture), bloom HDR a 4 livelli,
     mappa d'ambiente (PMREM) per metalli e vetro, vetro che rifrange (transmission), tone mapping ACES, vignetta, grana;
     rtx = false: stessa scena con resa normale (un solo disegno per fotogramma)
   - colori dal tema (--h-bg, --h-a1, --h-a2, --h-a3, --h-grid)
   nucleoPer(tema) → nome del nucleo o null · makeNucleo(renderer, nome) → { update(t), render(cam, rtx, t), look, core, dispose() }
   ============================================================ */
const T = window.THREE;
export const nucleoPer = theme => PAL[theme] ? theme : null;
const PAL = {
  reattore:  { bg: '#04050d', a1: '#2a6bff', a2: '#9a3cff', a3: '#ff3f8e', grid: '#7cc4ff' },
  tesseract: { bg: '#01070c', a1: '#00a8e8', a2: '#00e0a4', a3: '#3d5afe', grid: '#3ce6ff' },
  forgia:    { bg: '#050103', a1: '#b0001e', a2: '#3a0a5a', a3: '#ff5a1f', grid: '#ff4655' },
};
const C = h => new T.Color(h);
const H = (h, k) => new T.Color(h).multiplyScalar(k);   // colore HDR (oltre 1 = fa bloom)
const cssVar = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
const hexOk = v => /^#[0-9a-f]{3,8}$/i.test(v) ? v : null;
const rgbHex = v => { const m = (v || '').split(',').map(Number); return m.length === 3 && m.every(n => n >= 0 && n <= 255) ? '#' + m.map(n => n.toString(16).padStart(2, '0')).join('') : null; };
function palette(name) {
  const d = PAL[name];
  return { bg: hexOk(cssVar('--h-bg')) || d.bg, a1: hexOk(cssVar('--h-a1')) || d.a1, a2: hexOk(cssVar('--h-a2')) || d.a2, a3: hexOk(cssVar('--h-a3')) || d.a3, grid: rgbHex(cssVar('--h-grid')) || d.grid };
}
const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
 const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
 vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
 vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
 vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
 i=mod289(i);
 vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
 float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
 vec4 j=p-49.0*floor(p*ns.z*ns.z);
 vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
 vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
 vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
 vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
 vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
 vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
 vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
 p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
 vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
 return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*snoise(p); p*=2.03; a*=0.5; } return s; }
`;

/* ---------- texture di supporto ---------- */
function glowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.2, 'rgba(255,255,255,.6)'); gr.addColorStop(0.5, 'rgba(255,255,255,.12)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}

/* ---------- materiali shader ---------- */
// nucleo di plasma / lava: rumore animato, colori HDR
function plasmaMat(c1, c2, k, lava) {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, c1: { value: C(c1) }, c2: { value: C(c2) }, k: { value: k }, lava: { value: lava ? 1 : 0 } },
    vertexShader: NOISE + `uniform float time, lava; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ vec3 p=position; float d=lava>0.5? fbm(p*1.6+time*0.05)*0.08 : snoise(p*2.5+time*0.6)*0.04; p+=normal*d;
        vP=position; vec4 w=modelMatrix*vec4(p,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz);
        gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `uniform float time, k, lava; uniform vec3 c1, c2; varying vec3 vP; varying vec3 vN; varying vec3 vV;
      void main(){ float rim=pow(1.-max(dot(vN,vV),0.),2.);
        if(lava>0.5){
          float n=fbm(vP*2.2+vec3(0.,time*0.08,0.));
          float crack=1.-smoothstep(0.0,0.09,abs(n));            // crepe sottili dove il rumore passa per 0
          float pulse=0.75+0.25*sin(time*2.+vP.y*4.);
          vec3 crust=vec3(0.035,0.02,0.02)+c2*0.05*(n+0.5);
          vec3 hot=mix(c1,vec3(1.,0.85,0.4),crack*crack)*k*pulse;
          gl_FragColor=vec4(crust*(1.-crack)+hot*crack+c1*rim*0.6,1.);
        } else {
          float n=fbm(vP*3.+vec3(time*0.35,time*0.2,-time*0.3));
          vec3 col=mix(c1,c2,smoothstep(-0.4,0.5,n));
          float core=0.6+0.8*smoothstep(-0.2,0.6,n);
          gl_FragColor=vec4(col*k*core+vec3(1.)*rim*k*0.35,1.);
        } }`,
  });
}
// raggio di luce volumetrico (cono aperto, additivo, sfuma ai bordi e verso il fondo)
function beamMat(col, k) {
  return new T.ShaderMaterial({
    uniforms: { col: { value: H(col, k) }, time: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv=uv; vec4 w=modelMatrix*vec4(position,1.); vN=normalize(mat3(modelMatrix)*normal); vV=normalize(cameraPosition-w.xyz); gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: NOISE + `uniform vec3 col; uniform float time; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ float f=pow(abs(dot(vN,vV)),2.2); float along=smoothstep(0.,0.35,vUv.y)*smoothstep(1.,0.6,vUv.y);
        float dust=0.7+0.3*snoise(vec3(vUv.x*12.,vUv.y*4.-time*0.4,time*0.1));
        gl_FragColor=vec4(col*f*along*dust,1.); }`,
  });
}
// disco di accrescimento
function diskMat(c1, c2, c3) {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, c1: { value: C(c1) }, c2: { value: C(c2) }, c3: { value: C(c3) }, rin: { value: 0.55 }, rout: { value: 2.1 } },
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: `varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: NOISE + `uniform float time, rin, rout; uniform vec3 c1,c2,c3; varying vec3 vP;
      void main(){ float r=length(vP.xy); float a=atan(vP.y,vP.x); float x=(r-rin)/(rout-rin);
        float sw=a+time*1.6/(r*r+0.2);
        float n=fbm(vec3(cos(sw)*r*2.2,sin(sw)*r*2.2,r*3.-time*0.3));
        float bands=0.55+0.45*sin(r*26.-time*3.+n*4.);
        float inten=pow(1.-clamp(x,0.,1.),2.2)*smoothstep(0.,0.04,x)*(0.55+0.7*n)*bands;
        vec3 col=mix(vec3(1.,0.92,0.95),c3,smoothstep(0.,0.25,x)); col=mix(col,c1,smoothstep(0.25,0.6,x)); col=mix(col,c2,smoothstep(0.6,1.,x));
        gl_FragColor=vec4(col*inten*3.2*smoothstep(0.0,0.12,x),1.); }`,
  });
}
// sfondo: gradiente scuro col colore del tema all'orizzonte, stelle
function skyMat(p) {
  return new T.ShaderMaterial({
    uniforms: { bg: { value: C(p.bg) }, a1: { value: C(p.a1) }, a2: { value: C(p.a2) }, time: { value: 0 } }, side: T.BackSide, depthWrite: false,
    vertexShader: `varying vec3 vD; void main(){ vD=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform vec3 bg,a1,a2; uniform float time; varying vec3 vD;
      float h(vec3 p){ return fract(sin(dot(p,vec3(12.9898,78.233,45.164)))*43758.5453); }
      void main(){ float y=vD.y; vec3 c=bg*0.7;
        c+=mix(a1,a2,0.5+0.5*vD.x)*0.22*exp(-abs(y-0.02)*7.);
        vec3 q=floor(vD*220.); float s=step(0.9975,h(q)); c+=vec3(s)*smoothstep(-0.05,0.3,y)*(0.6+0.4*sin(time*2.+h(q)*40.));
        gl_FragColor=vec4(c,1.); }`,
  });
}
// pavimento a specchio: legge la scena specchiata in spazio schermo, sfoca secondo la ruvidità, griglia luminosa
function floorMat(p, o) {
  return new T.ShaderMaterial({
    uniforms: { tRefl: { value: null }, res: { value: new T.Vector2(1, 1) }, time: { value: 0 }, rtx: { value: 1 },
      gridCol: { value: H(p.grid, o.gridK || 1.4) }, baseCol: { value: C(p.bg).multiplyScalar(0.6) }, glowCol: { value: H(o.glow || p.a2, 0.5) },
      rough: { value: o.rough ?? 1.6 }, ripple: { value: o.ripple || 0 }, reflK: { value: o.reflK || 0.75 } },
    transparent: true, depthWrite: false,
    extensions: { derivatives: true },
    vertexShader: `varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `uniform sampler2D tRefl; uniform vec2 res; uniform float time, rough, ripple, reflK, rtx; uniform vec3 gridCol, baseCol, glowCol; varying vec3 vW;
      void main(){ vec2 suv=gl_FragCoord.xy/res; vec2 g=vW.xz; float dist=length(g);
        vec3 r=vec3(0.);
        if(rtx>0.5){
          vec2 off=vec2(sin(g.x*4.+time*2.)+sin(g.y*3.3-time*1.6), cos(g.y*3.7+time*1.7)+cos(g.x*2.9-time*2.2))*ripple;
          float tot=0.; float rr=rough*(1.+dist*0.35);
          for(int i=-2;i<=2;i++) for(int j=-2;j<=2;j++){ vec2 o=vec2(float(i),float(j))*rr/res*2.5; float w=1./(1.+float(i*i+j*j)); r+=texture2D(tRefl,suv+off+o).rgb*w; tot+=w; }
          r/=tot;
        }
        vec3 V=normalize(cameraPosition-vW); float fres=0.35+0.65*pow(1.-max(V.y,0.),4.);
        vec2 gq=g*0.75; vec2 gg=abs(fract(gq-0.5)-0.5)/fwidth(gq); float line=1.-min(min(gg.x,gg.y),1.);
        vec3 c=baseCol+r*fres*reflK+gridCol*line*0.35*smoothstep(12.,1.,dist)+glowCol*exp(-dist*0.9)*0.6;
        gl_FragColor=vec4(c,smoothstep(17.,5.,dist)); }`,
  });
}

/* ---------- post: bloom a più livelli + ACES + vignetta ---------- */
const FSV = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
function pass(frag, uniforms) { const m = new T.ShaderMaterial({ vertexShader: FSV, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false }); const s = new T.Scene(); const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; s.add(q); return { m, s }; }
function makePost(renderer) {
  const opt = { type: T.HalfFloatType, depthBuffer: true };
  const P = { scene: new T.WebGLRenderTarget(4, 4, opt), refl: new T.WebGLRenderTarget(4, 4, opt), bright: new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType }), A: [], B: [], cam: new T.OrthographicCamera(-1, 1, 1, -1, 0, 1) };
  for (let i = 0; i < 4; i++) { P.A.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType })); P.B.push(new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType })); }
  P.br = pass(`uniform sampler2D t; varying vec2 vUv; void main(){ vec3 c=texture2D(t,vUv).rgb; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(1.0,2.4,l),1.); }`, { t: { value: null } });
  P.blur = pass(`uniform sampler2D t; uniform vec2 dir; varying vec2 vUv;
    void main(){ vec3 c=texture2D(t,vUv).rgb*0.227; c+=(texture2D(t,vUv+dir*1.385).rgb+texture2D(t,vUv-dir*1.385).rgb)*0.316; c+=(texture2D(t,vUv+dir*3.231).rgb+texture2D(t,vUv-dir*3.231).rgb)*0.07; gl_FragColor=vec4(c,1.); }`, { t: { value: null }, dir: { value: new T.Vector2() } });
  P.comp = pass(`uniform sampler2D tS,b0,b1,b2,b3; uniform float time, strength; uniform vec2 res; varying vec2 vUv;
    vec3 aces(vec3 x){ return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.,1.); }
    void main(){ vec2 d=vUv-0.5; float ca=0.006*dot(d,d);
      vec3 c=vec3(texture2D(tS,vUv+d*ca*4.).r, texture2D(tS,vUv).g, texture2D(tS,vUv-d*ca*4.).b);
      vec3 b=texture2D(b0,vUv).rgb*0.5+texture2D(b1,vUv).rgb*0.7+texture2D(b2,vUv).rgb*0.9+texture2D(b3,vUv).rgb*1.1;
      c+=b*strength; c=aces(c*1.05); c=pow(c,vec3(1./2.2));
      c*=mix(0.5,1.,smoothstep(0.95,0.25,length(d*vec2(1.,0.85))*1.25));
      float n=fract(sin(dot(vUv*res+fract(time)*91.,vec2(12.9898,78.233)))*43758.5453); c+=(n-0.5)*0.022;
      gl_FragColor=vec4(c,1.); }`, { tS: { value: null }, b0: { value: null }, b1: { value: null }, b2: { value: null }, b3: { value: null }, time: { value: 0 }, strength: { value: 0.6 }, res: { value: new T.Vector2() } });
  P.size = (w, h) => {
    P.scene.setSize(w, h); P.refl.setSize(w >> 1, h >> 1); P.bright.setSize(w >> 1, h >> 1);
    for (let i = 0; i < 4; i++) { const s = 2 << i; P.A[i].setSize(Math.max(1, (w / s) | 0), Math.max(1, (h / s) | 0)); P.B[i].setSize(Math.max(1, (w / s) | 0), Math.max(1, (h / s) | 0)); }
    P.comp.m.uniforms.res.value.set(w, h);
  };
  P.bloom = () => {
    P.br.m.uniforms.t.value = P.scene.texture; renderer.setRenderTarget(P.bright); renderer.render(P.br.s, P.cam);
    let src = P.bright;
    for (let i = 0; i < 4; i++) {
      const w = P.A[i].width, h = P.A[i].height;
      P.blur.m.uniforms.t.value = src.texture; P.blur.m.uniforms.dir.value.set(1 / w, 0); renderer.setRenderTarget(P.B[i]); renderer.render(P.blur.s, P.cam);
      P.blur.m.uniforms.t.value = P.B[i].texture; P.blur.m.uniforms.dir.value.set(0, 1 / h); renderer.setRenderTarget(P.A[i]); renderer.render(P.blur.s, P.cam);
      src = P.A[i];
    }
    const u = P.comp.m.uniforms; u.tS.value = P.scene.texture; [u.b0, u.b1, u.b2, u.b3].forEach((b, i) => b.value = P.A[i].texture);
    renderer.setRenderTarget(null); renderer.render(P.comp.s, P.cam);
  };
  P.dispose = () => { [P.scene, P.refl, P.bright, ...P.A, ...P.B].forEach(r => r.dispose()); };
  return P;
}

/* ---------- mappa d'ambiente: «studio» con pannelli luminosi del tema ---------- */
function makeEnv(renderer, p) {
  const s = new T.Scene();
  s.add(new T.Mesh(new T.BoxGeometry(20, 20, 20), new T.MeshBasicMaterial({ color: C(p.bg).multiplyScalar(0.5), side: T.BackSide })));
  const panel = (col, k, w, h, x, y, z) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: H(col, k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel('#ffffff', 3, 6, 2, 0, 9, 0); panel(p.a1, 4, 3, 8, -9, 1, 2); panel(p.a2, 4, 3, 8, 9, 1, -2); panel(p.a3, 3, 10, 1.2, 0, -2, -9); panel('#ffffff', 1.5, 4, 4, 2, 3, 9);
  const pm = new T.PMREMGenerator(renderer); const rt = pm.fromScene(s, 0.04); pm.dispose();
  return rt.texture;
}

/* ---------- pezzi comuni ---------- */
function glowSprite(tex, col, k, size) { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, color: H(col, k), blending: T.AdditiveBlending, depthWrite: false, transparent: true })); s.scale.setScalar(size); return s; }
function points(n, tex, col, k, size) {
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3));
  const m = new T.PointsMaterial({ map: tex, color: H(col, k), size, sizeAttenuation: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
  return new T.Points(g, m);
}
function cardRing(root, back, n, r, y, env) {
  const g = new T.Group(); root.add(g);
  const tex = new T.TextureLoader().load(back); tex.encoding = T.sRGBEncoding; tex.anisotropy = 4;
  const mat = new T.MeshPhysicalMaterial({ map: tex, roughness: 0.42, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06, side: T.DoubleSide });
  const geo = new T.PlaneGeometry(0.42, 0.61);
  const cards = [];
  for (let i = 0; i < n; i++) { const m = new T.Mesh(geo, mat); g.add(m); cards.push(m); }
  return t => cards.forEach((m, i) => {
    const a = t * 0.18 + i / n * Math.PI * 2;
    m.position.set(Math.cos(a) * r, y + Math.sin(a * 2 + i) * 0.12 + Math.sin(a) * 0.25, Math.sin(a) * r);
    m.lookAt(0, m.position.y, 0); m.rotateY(Math.PI); m.rotateZ(Math.sin(t * 0.7 + i) * 0.12);
  });
}

const V = {};

V.reattore = (ctx) => {
  const { root, p, tex } = ctx, g = new T.Group(); g.position.y = 1.5; root.add(g);
  const core = new T.Mesh(new T.IcosahedronGeometry(0.48, 6), plasmaMat(p.a1, p.a3, 2.2)); g.add(core);
  const shell = new T.Mesh(new T.SphereGeometry(0.92, 64, 48), new T.MeshPhysicalMaterial({ roughness: 0.03, transmission: 1, thickness: 0.9, ior: 1.5, iridescence: 1, iridescenceIOR: 1.35, clearcoat: 1, envMapIntensity: 1.6, attenuationColor: C(p.a2), attenuationDistance: 3 }));
  g.add(shell);
  g.add(glowSprite(tex, p.a2, 0.7, 3.6));
  const rings = [];
  [p.a1, p.a2, p.a3].forEach((col, i) => {
    const r = new T.Group(); g.add(r); rings.push(r);
    r.add(new T.Mesh(new T.TorusGeometry(1.3 + i * 0.24, 0.035, 24, 200), new T.MeshStandardMaterial({ color: 0xdfe6ff, metalness: 1, roughness: 0.12 })));
    r.add(new T.Mesh(new T.TorusGeometry(1.3 + i * 0.24, 0.009, 8, 200).translate(0, 0, 0.04), new T.MeshBasicMaterial({ color: H(col, 5) })));
  });
  const l1 = new T.PointLight(C(p.a1), 3, 7), l2 = new T.PointLight(C(p.a3), 3, 7); g.add(l1, l2);
  const cards = cardRing(root, ctx.back, 12, 3.1, 1.45);
  const sp = points(260, tex, p.a1, 2.5, 0.06); root.add(sp);
  const seeds = Array.from({ length: 260 }, () => [Math.random() * Math.PI * 2, 0.8 + Math.random() * 4.5, Math.random() * 6]);
  return (t) => {
    core.material.uniforms.time.value = t;
    rings[0].rotation.set(t * 0.5, t * 0.3, 0); rings[1].rotation.set(Math.PI / 2 + t * 0.25, 0, t * 0.4); rings[2].rotation.set(t * 0.15, Math.PI / 2 - t * 0.35, t * 0.2);
    const k = 0.85 + 0.15 * Math.sin(t * 3); core.scale.setScalar(k + 0.1); l1.intensity = 3 * k; l2.intensity = 3 * (1.7 - k);
    l1.position.set(Math.sin(t) * 0.3, 0.2, Math.cos(t) * 0.3); l2.position.set(-Math.sin(t) * 0.3, -0.2, -Math.cos(t) * 0.3);
    cards(t);
    const a = sp.geometry.attributes.position.array;
    seeds.forEach((s, i) => { const y = (s[2] + t * 0.35) % 6; a[i * 3] = Math.cos(s[0] + t * 0.1) * s[1]; a[i * 3 + 1] = y; a[i * 3 + 2] = Math.sin(s[0] + t * 0.1) * s[1]; });
    sp.geometry.attributes.position.needsUpdate = true;
  };
};

V.tesseract = (ctx) => {
  const { root, p, tex } = ctx, g = new T.Group(); g.position.y = 1.55; root.add(g);
  const verts = []; for (let i = 0; i < 16; i++) verts.push([i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1, i & 8 ? 1 : -1]);
  const edges = []; for (let i = 0; i < 16; i++) for (let b = 0; b < 4; b++) { const j = i ^ (1 << b); if (j > i) edges.push([i, j, b]); }
  const cyl = new T.CylinderGeometry(0.016, 0.016, 1, 6);
  const mats = [H(p.a1, 5), H(p.a2, 4), H(p.a3, 5)].map(c => new T.MeshBasicMaterial({ color: c }));
  const em = edges.map(([i, j, b]) => { const m = new T.Mesh(cyl, b === 3 ? mats[2] : mats[0]); g.add(m); return m; });
  const dots = verts.map(() => { const s = new T.Mesh(new T.SphereGeometry(0.04, 12, 8), new T.MeshBasicMaterial({ color: H('#e8fbff', 6) })); g.add(s); return s; });
  const glass = new T.Mesh(new T.BoxGeometry(0.75, 0.75, 0.75), new T.MeshPhysicalMaterial({ roughness: 0.02, transmission: 1, thickness: 0.6, ior: 1.6, iridescence: 0.8, clearcoat: 1, attenuationColor: C(p.a2), attenuationDistance: 2 }));
  g.add(glass);
  const heart = new T.Mesh(new T.OctahedronGeometry(0.2, 0), new T.MeshBasicMaterial({ color: H(p.a2, 6) })); g.add(heart);
  g.add(glowSprite(tex, p.a1, 1.2, 3.4));
  const light = new T.PointLight(C(p.a1), 3, 8); g.add(light);
  // pioggia: segmenti che cadono
  const N = 500, rg = new T.BufferGeometry(), ra = new Float32Array(N * 6); rg.setAttribute('position', new T.BufferAttribute(ra, 3));
  const rain = new T.LineSegments(rg, new T.LineBasicMaterial({ color: H(p.a1, 1.2), transparent: true, opacity: 0.4, blending: T.AdditiveBlending, depthWrite: false })); root.add(rain);
  const seeds = Array.from({ length: N }, () => [(Math.random() - 0.5) * 12, Math.random() * 7, (Math.random() - 0.5) * 9, 4 + Math.random() * 3]);
  const v4 = verts.map(() => new T.Vector3()), up = new T.Vector3(0, 1, 0), d = new T.Vector3();
  return (t) => {
    const a = t * 0.45, b = t * 0.3, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
    verts.forEach(([x, y, z, w], i) => {
      const x1 = x * ca - w * sa, w1 = x * sa + w * ca;           // rotazione nel piano XW (4D)
      const y1 = y * cb - z * sb, z1 = y * sb + z * cb;           // e nel piano YZ
      const k = 1.25 / (2.6 - w1); v4[i].set(x1 * k, y1 * k, z1 * k);
    });
    edges.forEach(([i, j], n) => { const m = em[n]; d.subVectors(v4[j], v4[i]); m.position.addVectors(v4[i], v4[j]).multiplyScalar(0.5); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(up, d.normalize()); });
    dots.forEach((s, i) => s.position.copy(v4[i]));
    g.rotation.y = t * 0.12; glass.rotation.set(t * 0.4, -t * 0.55, 0); heart.rotation.set(-t, t * 1.3, 0); heart.scale.setScalar(1 + 0.15 * Math.sin(t * 4));
    seeds.forEach((s, i) => { const y = 7 - ((s[1] + t * s[3]) % 7); ra[i * 6] = ra[i * 6 + 3] = s[0]; ra[i * 6 + 2] = ra[i * 6 + 5] = s[2]; ra[i * 6 + 1] = y; ra[i * 6 + 4] = y + 0.25; });
    rg.attributes.position.needsUpdate = true;
  };
};

V.forgia = (ctx) => {
  const { root, p, tex } = ctx, g = new T.Group(); g.position.y = 1.55; root.add(g);
  const core = new T.Mesh(new T.IcosahedronGeometry(0.85, 30), plasmaMat(p.a3, p.a1, 5, true)); g.add(core);
  g.add(glowSprite(tex, p.a3, 0.7, 4.4));
  const l = new T.PointLight(C('#ff6a2a'), 5, 9); g.add(l);
  const obs = new T.MeshPhysicalMaterial({ color: 0x0c0a0e, metalness: 0.35, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.3 });
  const shards = [];
  for (let i = 0; i < 16; i++) {
    const geo = i % 2 ? new T.TetrahedronGeometry(0.22, 0) : new T.OctahedronGeometry(0.18, 0);
    const m = new T.Mesh(geo.scale(1, 1.8 + Math.random(), 1), obs); g.add(m);
    shards.push({ m, r: i < 9 ? 1.65 + Math.random() * 0.2 : 2.35 + Math.random() * 0.3, a: Math.random() * Math.PI * 2, sp: (i < 9 ? 0.4 : -0.22) * (0.8 + Math.random() * 0.4), y: (Math.random() - 0.5) * 0.5, tilt: i < 9 ? 0.25 : -0.35 });
  }
  const N = 350, emb = points(N, tex, '#ff7a2a', 3, 0.05); root.add(emb);
  const seeds = Array.from({ length: N }, () => [(Math.random() - 0.5) * 3, Math.random() * 6, (Math.random() - 0.5) * 3, 0.3 + Math.random() * 0.6, Math.random() * 6]);
  return (t) => {
    core.material.uniforms.time.value = t; core.rotation.y = t * 0.12;
    l.intensity = 4.5 + Math.sin(t * 3.1) * 0.8 + Math.sin(t * 7.3) * 0.4;
    shards.forEach(s => { const a = s.a + t * s.sp; s.m.position.set(Math.cos(a) * s.r, s.y + Math.sin(a) * s.r * s.tilt, Math.sin(a) * s.r); s.m.rotation.set(t * s.sp * 2, a, t * 0.3); });
    const a = emb.geometry.attributes.position.array;
    seeds.forEach((s, i) => { const y = (s[1] + t * s[3]) % 6; const sp = 1 + y * 0.35; a[i * 3] = s[0] * sp + Math.sin(t + s[4]) * 0.2 * y; a[i * 3 + 1] = y; a[i * 3 + 2] = s[2] * sp + Math.cos(t * 0.8 + s[4]) * 0.2 * y; });
    emb.geometry.attributes.position.needsUpdate = true;
  };
};

const FLOOR = { tesseract: { ripple: 0.006, rough: 0.8, reflK: 0.9, gridK: 2 }, forgia: { rough: 1.4, glow: '#ff5a1f' } };
const CORE_Y = { reattore: 1.5, tesseract: 1.55, forgia: 1.55 };

export function makeNucleo(renderer, name, back) {
  if (!T || !V[name]) return null;
  const p = palette(name);
  const scene = new T.Scene(), root = new T.Group(); scene.add(root);
  const tex = glowTex();
  const sky = new T.Mesh(new T.SphereGeometry(40, 32, 16), skyMat(p)); sky.renderOrder = -1; root.add(sky);
  root.add(new T.AmbientLight(0xffffff, 0.15));
  const key = new T.DirectionalLight(0xffffff, 0.6); key.position.set(3, 6, 4); root.add(key);
  const floor = new T.Mesh(new T.PlaneGeometry(60, 60).rotateX(-Math.PI / 2), floorMat(p, FLOOR[name] || {})); scene.add(floor);
  const envTex = makeEnv(renderer, p);
  const ctx = { root, p, tex, cam: null, back };
  const update = V[name](ctx);
  const post = makePost(renderer);
  const shaders = [];
  root.traverse(o => { const u = o.material && o.material.uniforms; if (u && u.time && o !== sky) shaders.push(u); });
  const buf = new T.Vector2();
  let pw = 0, ph = 0, mode = null;
  return {
    look: new T.Vector3(0, 1.35, 0), core: new T.Vector3(0, CORE_Y[name], 0),
    render(cam, rtx, t) {
      ctx.cam = cam;
      update(t); sky.material.uniforms.time.value = t; floor.material.uniforms.time.value = t;
      for (const u of shaders) if (u.col) u.time.value = t;
      if (mode !== rtx) {   // cambio di resa: ambiente, tone mapping, codifica dei colori
        mode = rtx; scene.environment = rtx ? envTex : null; floor.material.uniforms.rtx.value = rtx ? 1 : 0;
        renderer.toneMapping = rtx ? T.NoToneMapping : T.ACESFilmicToneMapping;
      }
      renderer.outputEncoding = T.sRGBEncoding;
      renderer.getDrawingBufferSize(buf);
      if (buf.x !== pw || buf.y !== ph) { pw = buf.x; ph = buf.y; post.size(pw, ph); floor.material.uniforms.res.value.set(pw, ph); }
      if (rtx) {
        // 1) scena specchiata sotto il pavimento → texture dei riflessi
        floor.visible = false; root.scale.y = -1; renderer.setRenderTarget(post.refl); renderer.render(scene, cam);
        root.scale.y = 1; floor.visible = true; floor.material.uniforms.tRefl.value = post.refl.texture;
        // 2) scena in HDR, poi bloom + ACES + vignetta sullo schermo
        renderer.setRenderTarget(post.scene); renderer.render(scene, cam);
        post.comp.m.uniforms.time.value = t; post.bloom();
      } else { renderer.setRenderTarget(null); renderer.render(scene, cam); }
    },
    dispose() {
      post.dispose(); envTex.dispose();
      scene.traverse(o => { if (o.geometry) o.geometry.dispose(); const ms = o.material ? [].concat(o.material) : []; ms.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); }); });
      renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding;
    },
  };
}

/* pezzi della luce RTX usati anche dalla stanza con i piedistalli (stanza3d.js) */
export const RTX = { glowTex, skyMat, floorMat, makePost, makeEnv, glowSprite, points };
