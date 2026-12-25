/* ============================================================
   Duelist Lab 3D · GESTO «INDIETRO» sul telefono
   dito dal bordo sinistro verso destra: la pagina segue il dito; oltre 90 px (o con uno scatto veloce) si torna indietro,
   altrimenti torna al suo posto. Se il dito va più in su/giù che di lato è uno scorrimento normale.
   gestoIndietro(elemento, { attivo() → si può?, ferma() → c'è una carta in mano, inizia(), segui(dx), annulla(), torna() })
   ============================================================ */
export function gestoIndietro(el, { attivo, ferma = () => false, inizia = () => {}, segui, annulla, torna }) {
  let g = null;
  el.addEventListener('touchstart', e => {
    const t = e.touches[0];
    g = (e.touches.length === 1 && t.clientX < 32 && attivo() && !document.querySelector('.sheet.open')) ? { x: t.clientX, y: t.clientY, t: performance.now(), dx: 0, on: false } : null;
  }, { passive: true });
  el.addEventListener('touchmove', e => {
    if (!g) return;
    if (!g.on && ferma()) { g = null; return; }
    const t = e.touches[0], dx = t.clientX - g.x, dy = t.clientY - g.y;
    if (!g.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { g = null; return; }   // scorrimento in verticale: non è il gesto
      if (dx < 10) return;
      g.on = true; inizia();
    }
    g.dx = Math.max(0, dx); segui(g.dx);
    if (e.cancelable) e.preventDefault();   // mentre si trascina di lato la pagina non scorre
  }, { passive: false });
  const end = () => {
    if (!g) return;
    const { on, dx, t } = g; g = null;
    if (on) (dx > 90 || (dx > 40 && dx / (performance.now() - t) > 0.5) ? torna : annulla)();
  };
  el.addEventListener('touchend', end); el.addEventListener('touchcancel', end);
}

/* CLIC FUORI dal riquadro = tasto indietro (PC e schermi larghi: serve almeno 40 px di spazio libero ai lati).
   Conta solo se anche la pressione è partita da fuori: trascinando una carta o selezionando un testo e rilasciando fuori non succede niente.
   clicFuori({ attivo() → si può?, riquadro() → elemento, torna }) */
export function clicFuori({ attivo, riquadro, torna }) {
  const menu = document.getElementById('menu');
  const fuori = e => {
    if (e.button || !e.target.closest || e.target.closest('button,a,input,select,textarea,label,.tabbar') || !attivo() || document.querySelector('.sheet.open')) return false;
    const r = riquadro().getBoundingClientRect(), largo = Math.min(r.left, innerWidth - r.right) >= 40;
    return largo && (e.clientX < r.left || e.clientX > r.right || !!e.target.closest('.home-top'));
  };
  let giu = false;
  menu.addEventListener('pointerdown', e => { giu = fuori(e); });
  menu.addEventListener('click', e => { const ok = giu && fuori(e); giu = false; if (ok) torna(); });
}
