/* ============================================================
   Duelist Lab 3D · COLPI FINALI: le scene che chiudono il duello, una per terreno
   Forgia di brace, Ghiacciaio, Marmo e oro, Ossidiana viola. Sugli altri campi resta il finale di vista.js (ultimate)
   - prepara(art): all'attacco letale carica in anticipo i file della scena e l'illustrazione
   - gioca({...}): schermo nero, costruisce la scena, la mostra a tutto schermo. Un tocco, un clic o un tasto la salta.
     Restituisce false se non è riuscita (allora parte il finale normale), 'esito' se ha già mostrato VITTORIA/SCONFITTA
   - ferma(): il duello è stato chiuso, si toglie tutto subito
   - se il telefono non tiene il passo abbassa la risoluzione; se resta quasi fermo chiude la scena
   Le scene stanno in js/finali/ e si caricano solo quando servono.
   ============================================================ */
import * as FPS from './fps.js';
import { ritaglia } from './ritaglio.js';
import { creaEsito, DURATA, ZERO, SCOPPIO, SALDA, USCITA } from './esito.js';
export const CAMPI = ['brace', 'ghiaccio', 'avorio', 'ossidiana'];
/* suoni già presenti nel gioco, all'istante di scena (senza contare i rallentatori) */
const SUONI = { brace: [[8.5, 'strike'], [10.2, 'destroy'], [14.45, 'strike']], ghiaccio: [[9, 'attack'], [11.2, 'strike'], [12.35, 'destroy']], avorio: [[14.6, 'strike'], [18.2, 'strike'], [18.6, 'destroy']], ossidiana: [[5.4, 'attack'], [9.25, 'strike'], [12.9, 'destroy']] };
/* istante di scena in cui i Life Points crollano: da lì parte js/esito.js (conto → 0 → parola) */
const FINE = { brace: 16.4, ghiaccio: 16.3, avorio: 21.6, ossidiana: 13.6 };
export const prova = { lento: false, t: null };   // solo per le prove automatiche: lento = non chiudere se va piano, t = istante fisso

let moduli = null, corrente = null;
const carica = () => moduli || (moduli = Promise.all([import('./finali/regia.js'), import('./finali/mosse.js'), import('./finali/mille-lame.js')]).catch(e => { moduli = null; throw e; }));
const attesa = ms => new Promise(r => setTimeout(r, ms));
const foto = url => new Promise(r => { if (!url) return r(null); const i = new Image(); i.onload = () => r(ritaglia(i, url)); i.onerror = () => r(null); i.src = url; });

export function prepara(art) { carica().catch(() => {}); foto(art); }

/* l'illustrazione diventa un'apparizione: bordi sfumati e irregolari, così non si vede il quadrato */
function apparizione(img) {
  const n = 768, c = document.createElement('canvas'), m = document.createElement('canvas'); c.width = c.height = m.width = m.height = n;
  const g = c.getContext('2d'), q = m.getContext('2d'), l = Math.min(img.width, img.height);
  g.imageSmoothingQuality = 'high'; g.drawImage(img, (img.width - l) / 2, (img.height - l) / 2, l, l, 0, 0, n, n);
  const macchia = (x, y, r, a) => { const s = q.createRadialGradient(x, y, r * 0.35, x, y, r); s.addColorStop(0, `rgba(0,0,0,${a})`); s.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = s; q.fillRect(0, 0, n, n); };
  macchia(n / 2, n / 2, n * 0.5, 1);
  for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, d = n * (0.26 + 0.06 * Math.sin(i * 2.7)); macchia(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d, n * (0.13 + 0.05 * Math.sin(i * 4.1 + 1)), 0.8); }
  g.globalCompositeOperation = 'destination-in'; g.drawImage(m, 0, 0);
  return c;
}

export function ferma() { if (corrente) corrente(); }

export async function gioca({ campo, modern, sobrio = false, lp, faccia, dorso, art, riserva, carte, bassa, tipo = 'won', certo = () => true, suono = () => {}, copri = () => {} }) {
  const tela = document.createElement('div');
  tela.className = 'finale'; tela.innerHTML = '<div class="fi-box"><canvas></canvas><canvas></canvas><canvas></canvas></div><small>Tocca per saltare</small>';
  document.body.appendChild(tela);
  let R = null, es = null, buio = 0, visto = false, giro = 0, basta = null, salta = false, chiusa = false, ok = false;
  const fine = new Promise(r => { basta = r; });
  const tocco = e => { e.preventDefault(); e.stopPropagation(); if (performance.now() - nato > 500) { salta = true; basta(true); } };
  const nato = performance.now(), misura = () => { if (R) R.misura(); if (es) es.misura(); };
  const togli = () => { if (chiusa) return; chiusa = true; cancelAnimationFrame(giro); removeEventListener('keydown', tocco, true); removeEventListener('resize', misura); copri(false); if (R) try { R.chiudi(); } catch (e) { /* già persa */ } R = null; corrente = null; };
  corrente = () => { salta = true; basta(true); togli(); tela.remove(); };
  tela.addEventListener('pointerdown', tocco); tela.addEventListener('click', e => e.stopPropagation());
  addEventListener('keydown', tocco, true); addEventListener('resize', misura);
  try {
    void tela.offsetWidth; tela.classList.add('buio');
    const [[{ creaRegia }, { creaMosse }, { creaMilleLame }], img] = await Promise.all([carica(), Promise.race([foto(art), attesa(2500)]), attesa(420)]);
    if (salta) ok = true;
    else {
      copri(true);
      const [cv, ov, ev] = tela.querySelectorAll('canvas');
      R = creaRegia(cv, ov, { faccia, dorso, campo: carte, modern, buio: () => buio });
      cv.addEventListener('webglcontextlost', () => { if (!chiusa) basta(false); });
      R.sobrio = sobrio; R.leggero = bassa || Math.min(innerWidth, innerHeight) < 700; R.misura();
      const m = campo === 'avorio' ? creaMilleLame(R) : creaMosse(R)[campo];
      const scena = m.monta(apparizione(img || riserva)); R.scene.add(scena.G);
      const quadro = t => { const p = R.cam.position.clone(); R.azzera(); scena.su(t); if (p.distanceTo(R.cam.position) > 0.8) { R.azzera(); scena.su(t); } R.disegna(t); };
      R.prepara();
      /* a schermo ancora nero si disegnano alcuni momenti: la scheda grafica prepara tutto e poi non ci sono scatti */
      for (const k of [0.1, 0.3, 0.5, 0.65, 0.8, 0]) { await attesa(0); if (salta) break; quadro(m.dur * k); }
      if (!salta) {
        const coda = SUONI[campo].map(([t, n]) => [scena.reale ? scena.reale(t) : t, n]);
        /* i Life Points vanno a zero solo se è già sicuro; se l'avversario può ancora rispondere la scena sfuma e decide il duello */
        const inizio = scena.reale ? scena.reale(FINE[campo]) : FINE[campo]; let sicuro = null;
        es = creaEsito(ev, { tipo, lp, calmo: R.calmo }); es.misura();
        const colpi = [[ZERO, 'destroy'], [SCOPPIO, 'strike'], [SALDA, 'strike']];
        let t = 0, prima = 0, somma = 0, n = 0, piano = 0;
        tela.classList.add('via');
        const passo = ora => {
          giro = requestAnimationFrame(passo);
          if (!FPS.tocca(ora, 'finale')) return;
          FPS.conta();
          const dt = prima ? (ora - prima) / 1000 : 0; prima = ora;
          t = prova.t ?? t + Math.min(dt, 0.25);
          while (coda.length && t >= coda[0][0]) suono(coda.shift()[1]);
          const k = t - inizio; if (k >= 0 && sicuro === null) sicuro = !!certo();
          buio = k < 0 ? 0 : sicuro ? Math.min(1, Math.max(0, (k - USCITA) / (DURATA - USCITA))) : Math.min(1, k / 1.2);
          if (sicuro) { while (colpi.length && k >= colpi[0][0]) suono(colpi.shift()[1]); if (k > SALDA + 0.3) visto = true; }
          try { quadro(t); if (sicuro) es.disegna(k); } catch (e) { console.error('colpo finale', e); basta(false); return; }
          if (k >= (sicuro ? DURATA : 1.3)) { basta(true); return; }
          if (dt && dt < 1) { somma += dt; n++; }
          if (somma > 1.2) {
            const fps = n / somma; somma = n = 0;
            if (fps < FPS.soglia(34) && R.scala > 0.5) { R.scala = Math.max(0.5, R.scala * 0.75); R.misura(); }
            else if (fps < 9 && !prova.lento) { if (++piano >= 3) basta(true); } else piano = 0;
          }
        };
        giro = requestAnimationFrame(passo);
        ok = await fine;
      } else ok = true;
    }
  } catch (e) { console.error('colpo finale non riuscito: resta quello normale', e); ok = false; }
  if (chiusa) return true;
  /* si torna al campo passando dal nero */
  tela.classList.remove('via'); await attesa(salta ? 220 : 60);
  togli(); await attesa(60);
  tela.classList.remove('buio'); setTimeout(() => tela.remove(), 500);
  return ok && visto ? 'esito' : ok;
}
