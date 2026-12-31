/* ============================================================
   🎲 Roll The Dice: chi inizia lo decide un lancio di dadi in 3D
   - Due dadi (Tu e CPU) volano sul tavolo, rimbalzano rotolando e si fermano sulla faccia uscita
   - Vince il numero più alto; in caso di pareggio si rilancia (il pareggio resta scritto sotto)
   - Numeri casuali veri (crypto.getRandomValues), dado girato quasi di fronte: si legge solo la faccia uscita
   - Dadi a cubo veri in CSS 3D (6 facce con i puntini), colori del tema
   - Suono del lancio e dell'atterraggio; più veloce con «Animazioni veloci»; con «riduci movimento» niente volo
   - Chi vince il dado sceglie chi inizia: se vinci tu compaiono «Inizio io» / «Inizia la CPU»; se vince la CPU, inizia lei
   - Un tocco sulla schermata salta l'attesa finale (quando ha vinto la CPU)
   - Duello a due (sfida.js): i numeri arrivano già decisi, uguali sui due dispositivi; chi vince sceglie, l'altro aspetta la sua scelta
   rollDice() → Promise<'me' | 'opp'>
   rollDice({ lanci: [[io, altro], …], nome, attendi }) → come sopra; attendi() = promessa con la scelta dell'altro
   ============================================================ */
import * as A from './audio.js';

// dove stanno i puntini (griglia 3x3, numerata 0..8) per ogni faccia
const PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
// faccia → posizione sul cubo, e rotazione del cubo che la porta davanti
const FACE = { 1: 'rotateY(0deg)', 6: 'rotateY(180deg)', 3: 'rotateY(90deg)', 4: 'rotateY(-90deg)', 2: 'rotateX(90deg)', 5: 'rotateX(-90deg)' };
const SHOW = { 1: [0, 0], 6: [0, 180], 3: [0, -90], 4: [0, 90], 2: [-90, 0], 5: [90, 0] };

const dieHTML = () => `<div class="dc-tilt"><div class="dc-die">${[1, 2, 3, 4, 5, 6].map(n =>
  `<div class="dc-face" style="transform:${FACE[n]} translateZ(var(--h))">${[...Array(9).keys()].map(i => `<i${PIPS[n].includes(i) ? ' class="on"' : ''}></i>`).join('')}</div>`).join('')}</div></div>`;

const fast = () => { try { return JSON.parse(localStorage.getItem('dl3d-settings') || '{}').anim === 'fast'; } catch { return false; } };
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = ms => new Promise(r => setTimeout(r, ms));
// dado vero: numero casuale crittografico (uniforme, senza preferenze); Math.random solo se crypto non c'è
const d6 = () => { if (globalThis.crypto && crypto.getRandomValues) { const u = new Uint8Array(1); do crypto.getRandomValues(u); while (u[0] >= 252); return 1 + u[0] % 6; }
  return 1 + Math.floor(Math.random() * 6); };

/* un dado lanciato: vola da un lato, rimbalza due volte rotolando, si ferma sulla faccia n */
function throwDie(box, n, fromLeft, T) {
  const die = box.querySelector('.dc-die'), sh = box.querySelector('.dc-shadow');
  const [ex, ey] = SHOW[n];
  const spinX = 360 * (2 + (Math.random() * 2 | 0)) * (Math.random() < 0.5 ? 1 : -1), spinY = 360 * (2 + (Math.random() * 2 | 0));
  const r = k => `rotateX(${ex + spinX * (1 - k)}deg) rotateY(${ey + spinY * (1 - k)}deg) rotateZ(${(1 - k) * 200}deg)`;
  const dx = fromLeft ? -260 : 260;
  // traiettoria: arrivo dall'alto, 1° rimbalzo, 2° rimbalzo piccolo, assestamento
  const frames = [
    { transform: `translate3d(${dx}px,-240px,0) ${r(0)}`, offset: 0, easing: 'cubic-bezier(.5,0,1,.6)' },
    { transform: `translate3d(${dx * .35}px,0,0) ${r(.55)}`, offset: .38, easing: 'cubic-bezier(0,.5,.5,1)' },
    { transform: `translate3d(${dx * .15}px,-70px,0) ${r(.75)}`, offset: .58, easing: 'cubic-bezier(.5,0,1,.6)' },
    { transform: `translate3d(${dx * .04}px,0,0) ${r(.92)}`, offset: .78, easing: 'cubic-bezier(0,.5,.5,1)' },
    { transform: `translate3d(0,-14px,0) ${r(.98)}`, offset: .88, easing: 'ease-in' },
    { transform: `translate3d(0,0,0) ${r(1)}`, offset: 1 }];
  const a = die.animate(frames, { duration: T, fill: 'forwards' });
  sh.animate([{ transform: `translateX(${dx}px) scale(.3)`, opacity: 0 }, { transform: `translateX(${dx * .35}px) scale(1)`, opacity: .9, offset: .38 },
    { transform: `translateX(${dx * .15}px) scale(.6)`, opacity: .5, offset: .58 }, { transform: 'translateX(0) scale(1)', opacity: .9, offset: .78 },
    { transform: 'translateX(0) scale(1)', opacity: .9 }], { duration: T, fill: 'forwards' });
  // colpi sul tavolo nei punti di rimbalzo
  [.38, .78].forEach((k, i) => setTimeout(() => A.play('diceHit', { big: i ? 0.3 : 1 }), T * k));
  return a.finished;
}

/* lanci già decisi: si rilancia a ogni pareggio, l'ultimo ha un vincitore */
export function lanci() { const l = []; do l.push([d6(), d6()]); while (l[l.length - 1][0] === l[l.length - 1][1]); return l; }

export async function rollDice(rete = null) {
  const oppo = rete ? String(rete.nome).replace(/[&<>"']/g, '') : 'CPU';
  const ov = document.createElement('div');
  ov.id = 'dice';
  ov.innerHTML = `<div class="dc-box"><h2>🎲 Roll The Dice</h2>
    <div class="dc-table">
      <div class="dc-col me"><div class="dc-stage"><div class="dc-shadow"></div>${dieHTML()}</div><b>Tu</b><span class="dc-n"></span></div>
      <div class="dc-col opp"><div class="dc-stage"><div class="dc-shadow"></div>${dieHTML()}</div><b>${oppo}</b><span class="dc-n"></span></div>
    </div><p class="dc-res" aria-live="polite">&nbsp;</p><p class="dc-log"></p></div>`;
  document.body.appendChild(ov);
  let skip = null;
  ov.addEventListener('pointerdown', () => skip && skip());
  const res = ov.querySelector('.dc-res'), cols = ov.querySelectorAll('.dc-col');
  const T = still() ? 1 : fast() ? 900 : 1500;
  let me, opp;
  const hist = [], log = ov.querySelector('.dc-log');
  for (let round = 0; ; round++) {
    [me, opp] = rete ? rete.lanci[round] : [d6(), d6()];
    cols.forEach(c => { c.classList.remove('win', 'lose'); c.querySelector('.dc-n').textContent = ''; });
    A.play('diceRoll');
    await Promise.all([throwDie(cols[0], me, true, T), sleep(still() ? 0 : 90).then(() => throwDie(cols[1], opp, false, T))]);
    cols[0].querySelector('.dc-n').textContent = me; cols[1].querySelector('.dc-n').textContent = opp;
    if (me !== opp) break;
    hist.push(`${me}–${opp}`);
    res.textContent = `Pareggio ${me} a ${opp}! Si rilancia…`;
    await sleep(fast() ? 1500 : 2200);
    res.innerHTML = '&nbsp;';
    log.textContent = `Pareggi: ${hist.join(' · ')} — ${round + 2}° lancio`;
  }
  const won = me > opp;
  cols[won ? 0 : 1].classList.add('win'); cols[won ? 1 : 0].classList.add('lose');
  A.play(won ? 'heal' : 'phase');
  let first;
  if (won) {
    // hai vinto il dado: scegli tu chi inizia (come nei tornei)
    res.textContent = `${me} contro ${opp}: hai vinto! ${rete ? 'Primo o secondo?' : 'Chi inizia?'}`;
    res.classList.add('show');
    const pick = document.createElement('div');
    pick.className = 'dc-pick';
    pick.innerHTML = `<button class="btn primary" data-f="me">${rete ? 'Inizio primo' : '🙋 Inizio io'}</button><button class="btn" data-f="opp">${rete ? 'Vado secondo' : '🤖 Inizia la CPU'}</button>`;
    res.after(pick);
    first = await new Promise(r => { pick.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { A.play('tap'); r(b.dataset.f); } }); if (rete) setTimeout(r, 30000, 'me'); });   // online l'altro aspetta: dopo 30 secondi inizi tu
    await sleep(150);
  } else if (rete) {
    res.textContent = `${me} contro ${opp}: vince ${oppo} e sceglie se iniziare…`;
    res.classList.add('show');
    try { first = await rete.attendi(); } catch (e) { ov.remove(); throw e; }
    res.textContent = first === 'me' ? 'Inizi tu' : 'Inizia l\'oppo';
    res.classList.remove('show'); void res.offsetWidth; res.classList.add('show');
    A.play('phase');
    await sleep(2000);
  } else {
    // ha vinto la CPU: sceglie lei, e sceglie di iniziare
    first = 'opp';
    res.textContent = `${me} contro ${opp}: vince la CPU e sceglie di iniziare!`;
    res.classList.add('show');
    // risultato fermo ~3 secondi per capire chi ha vinto (un tocco lo salta)
    await Promise.race([sleep(fast() ? 2200 : 3000), new Promise(r => { skip = r; })]);
  }
  ov.classList.add('out');
  await sleep(250);
  ov.remove();
  return first;
}
