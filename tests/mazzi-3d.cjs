/* Prova della fase 4: deck di Duelist Lab sul dispositivo, import .ydk, accesso all'account (con credenziali finte:
   deve dare un errore chiaro), duello con il deck scelto, preparazione offline e duello senza rete.
   Server locale come per partita-3d.cjs, poi: node tests/mazzi-3d.cjs [cartella-schermate]
   Il browser della prova è nuovo e vuoto: i dati finti di Duelist Lab esistono solo lì. */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const out = process.argv[2] || path.join(__dirname, '.cache', 'mazzi');
fs.mkdirSync(out, { recursive: true });
const URL0 = process.env.URL || 'http://127.0.0.1:8765/';
const card = (id, name, type, frame, atk) => ({ id, name, type, frame, atk });
const C = {
  bewd: card(89631139, 'Blue-Eyes White Dragon', 'Normal Monster', 'normal', 3000), sage: card(8240199, 'Sage with Eyes of Blue', 'Tuner Monster', 'effect', 0),
  ash: card(14558128, 'Ash Blossom & Joyous Spring', 'Tuner Monster', 'effect', 0), veil: card(97268402, 'Effect Veiler', 'Tuner Monster', 'effect', 0),
  maxx: card(23434538, 'Maxx "C"', 'Effect Monster', 'effect', 500), junk: card(63977008, 'Junk Synchron', 'Tuner Monster', 'effect', 1300),
  dm: card(46986419, 'Dark Magician', 'Normal Monster', 'normal', 2500), called: card(24224830, 'Called by the Grave', 'Spell Card', 'spell'),
  reborn: card(83764718, 'Monster Reborn', 'Spell Card', 'spell'), rai: card(12580477, 'Raigeki', 'Spell Card', 'spell'),
  pot: card(35261759, 'Pot of Desires', 'Spell Card', 'spell'), imp: card(10045474, 'Infinite Impermanence', 'Trap Card', 'trap'),
  spirit: card(59822133, 'Blue-Eyes Spirit Dragon', 'Synchro Monster', 'synchro', 2500), star: card(44508094, 'Stardust Dragon', 'Synchro Monster', 'synchro', 2500)
};
const e = (c, qty) => ({ card: c, qty });
const DL = { combos: [], decks: [
  { id: 'a1', name: 'Blue-Eyes moderno', format: 'modern', updated: 2, main: [e(C.bewd, 3), e(C.sage, 3), e(C.ash, 3), e(C.veil, 3), e(C.maxx, 3), e(C.junk, 3), e(C.dm, 3), e(C.called, 3), e(C.reborn, 1), e(C.rai, 1), e(C.pot, 3), e(C.imp, 3)], extra: [e(C.spirit, 2), e(C.star, 2)], side: [] },
  { id: 'a2', name: 'Classico Edison', format: 'edison', updated: 1, main: [e(C.dm, 3), e(C.bewd, 3), e(C.rai, 1), e(C.reborn, 1)], extra: [], side: [e(C.ash, 3)] },
  { id: 'm1', name: 'Mazzo Magic', game: 'mtg', main: [], extra: [], side: [] },
  { id: 'v0', name: 'Deck vuoto', format: 'modern', main: [], extra: [], side: [] }
] };
(async () => {
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: 390, height: 760 }, deviceScaleFactor: +(process.env.DSF || 1), hasTouch: true, isMobile: true });
  await ctx.addInitScript(d => { if (!localStorage.getItem('combolab.data.v1')) localStorage.setItem('combolab.data.v1', d); }, JSON.stringify(DL));
  const p = await ctx.newPage();
  const errs = [], res = {};
  p.on('pageerror', x => errs.push('pageerror ' + x.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console ' + m.text()); });
  p.on('dialog', d => d.accept());
  p.on('requestfailed', r => /images\.ygoprodeck\.com/.test(r.url()) || console.log('FALLITA', r.url().slice(0, 120), r.failure() && r.failure().errorText));
  const shot = n => p.screenshot({ path: path.join(out, n + '.png') });
  const toasts = () => p.$$eval('#toasts .toast', l => l.map(x => x.textContent));
  await p.goto(URL0);
  await p.waitForSelector('#decks .dk');
  // senza account si apre da sola la finestra «Accedi»: si chiude e si va avanti
  await p.waitForSelector('#sheet.open #accf');
  await p.click('#accf [data-a=back]');
  await p.waitForSelector('#sheet', { state: 'hidden' });
  await shot('0-menu');
  // 1) deck di Duelist Lab sul dispositivo
  await p.evaluate(() => document.querySelector('#menu [data-opt=rules] [data-v=modern]').click());   // l'elenco mostra solo i deck del formato scelto
  await p.click('#decks .dk.mine');
  await p.waitForSelector('#sheet.open .dkrow');
  res.elenco = await p.$$eval('#sheet .dkrow b', l => l.map(x => x.textContent));
  res.soloModern = res.elenco.includes('Blue-Eyes moderno') && !res.elenco.includes('Classico Edison');
  await shot('1-elenco');
  await p.click('#sheet [data-id="device:a1"]');
  await p.waitForTimeout(400);
  res.regoleDopoScelta = await p.$eval('#menu [data-opt=rules] .on', x => x.dataset.v);
  // 2) import .ydk per la CPU
  const ydk = path.join(out, 'prova.ydk');
  fs.writeFileSync(ydk, '#created by test\n#main\n' + Array(20).fill('46986419\n89631139').join('\n') + '\n#extra\n44508094\n!side\n');
  await p.click('#decks .dk.opp');
  await p.waitForSelector('#sheet.open [data-a=ydk]');
  await p.click('#sheet [data-a=ydk]'); await p.waitForSelector('#sheet .imp-f');
  const [fc] = await Promise.all([p.waitForEvent('filechooser'), p.click('#sheet .imp-f')]);
  await fc.setFiles(ydk);
  await p.waitForSelector('#sheet.open [data-r=edison]');
  await p.click('#sheet [data-r=edison]');
  await p.waitForTimeout(400);
  res.riquadri = await p.$$eval('#decks .dk b', l => l.map(x => x.textContent));
  res.regoleDopoYdk = await p.$eval('#menu [data-opt=rules] .on', x => x.dataset.v);
  res.tuttiEdison = res.riquadri.join() === 'Classico Edison,prova' && res.regoleDopoYdk === 'edison';   // importato un deck Edison per la CPU: anche il tuo diventa Edison
  // 3) account con credenziali finte: errore chiaro, niente salvato
  if (!process.env.NO_ACCOUNT) {
    await p.click('#decks .dk.mine');
    await p.waitForSelector('#sheet.open [data-a=acc]');
    await p.click('#sheet [data-a=acc]');
    await p.waitForSelector('#accf');
    await p.fill('#accf [name=email]', 'prova-inesistente@example.invalid');
    await p.fill('#accf [name=pass]', 'password-sbagliata');
    await p.click('#accf .primary');
    await p.waitForFunction(() => /err/.test(document.getElementById('accmsg').className), null, { timeout: 30000 }).catch(() => {});
    res.erroreAccount = await p.$eval('#accmsg', x => x.textContent);
    res.copiaAccount = await p.evaluate(() => localStorage.getItem('dl3d-deck-account'));
    await shot('2-account');
    await p.click('#sheet .sheet-x');
    await p.waitForTimeout(300);
  }
  // 4) duello con i deck scelti
  await p.click('#play');
  await p.click('.firstpick [data-f=me]');
  await p.waitForFunction(() => !document.getElementById('game').hidden, null, { timeout: 120000 });
  await p.waitForTimeout(3500);
  res.toastDuello = await toasts();
  res.mazzi = await p.evaluate(() => { const D = window.__dl3d.M.getDuel(); const s = D.state; return { mano: s ? s.hand?.length : null, me: D.me }; }).catch(x => String(x));
  await shot('3-duello');
  // 5) offline: prepara i deck, poi niente rete, ricarica e gioca
  await p.click('#quit');
  // con almeno una mossa chiede se salvare il replay; prima c'è solo la conferma del browser (accettata in alto)
  await p.click('#menu:not([hidden]) #play, #sheet.open [data-q=nosave]', { trial: true });
  if (await p.$('#sheet.open [data-q=nosave]')) await p.click('#sheet [data-q=nosave]');
  await p.waitForSelector('#menu:not([hidden])');
  await p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 20000 }).catch(() => {});
  res.swAttivo = await p.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
  await p.evaluate(async () => {   // una sleeve per deck: devono esserci anche senza rete
    const { picked } = await import('./js/menu.js'), { salvaSleeve } = await import('./js/sleeve.js');
    salvaSleeve(picked().mine, { sleeve: 'slifer', holo: true }); salvaSleeve(picked().opp, { sleeve: 'jinzo', holo: true });
  });
  await p.evaluate(() => document.getElementById('offline').click());   // sta nella scheda Impostazioni
  await p.waitForSelector('#loadlog #back', { timeout: 300000 });
  res.preparazione = await p.$eval('#loadlog', x => x.innerText);
  await p.click('#loadlog #back');
  await ctx.setOffline(true);
  await p.reload();
  await p.waitForSelector('#decks .dk', { timeout: 20000 });
  res.riquadriOffline = await p.$$eval('#decks .dk b', l => l.map(x => x.textContent));
  await p.click('#play');
  await p.click('.firstpick [data-f=me]');
  const ok = await p.waitForFunction(() => !document.getElementById('game').hidden || document.querySelector('#loadlog .err'), null, { timeout: 120000 }).then(() => true).catch(() => false);
  res.duelloOffline = ok && await p.evaluate(() => !document.getElementById('game').hidden);
  if (!res.duelloOffline) res.erroreOffline = await p.$eval('#loadlog', x => x.innerText).catch(() => '');
  await p.waitForSelector('#hand .hcard', { timeout: 40000 }).catch(() => {});
  res.carteInManoOffline = await p.$$eval('#hand .hcard', l => l.length);
  res.sleeveOffline = await p.evaluate(() => Promise.all(['slifer', 'jinzo'].map(n => fetch(`assets/sleeve/${n}.webp`).then(r => r.ok, () => false))));
  await shot('4-offline');
  console.log(JSON.stringify(res, null, 1));
  console.log(errs.length ? errs.join('\n') : 'nessun errore');
  const ok2 = res.soloModern && res.tuttiEdison && res.swAttivo && res.duelloOffline && res.carteInManoOffline > 0 && res.sleeveOffline.every(Boolean) && /Pronto/.test(res.preparazione) && !errs.length;
  console.log(ok2 ? 'OK' : 'ERRORE');
  await b.close();
  process.exit(ok2 ? 0 : 1);
})();
