/* Sfida online tra due amici (js/sfida.js, js/stanza-online.js): due «dispositivi» separati, ognuno col suo account,
   su un Firebase finto in locale (emulatore ufficiale, tests/LEGGIMI-emulatore.md). Quello vero non viene mai toccato.
   Uso: node tests/sfida-online.cjs inviti|partita|rete|match|rivincita [cartella-schermate]     (le tre parti possono girare insieme)
     inviti   rifiuta, annulla, occupato, versione diversa, sfide incrociate, accetta, resa
     partita  duello intero giocato da solo; a metà il secondo chiude l'app, la riapre e rientra (secondo duello di un match)
     match    al meglio di 3: Side, chi ha perso sceglie chi inizia, app chiusa durante il Side, punteggio, messaggi rapidi
     rivincita  dadi uguali sui due dispositivi, rivincita, match lasciato a metà
     rete     il secondo perde la connessione, le scelte partono quando torna; musica e orologio */
const { chromium } = require('playwright'), dadi = require('./dadi.cjs'), http = require('http'), fs = require('fs'), path = require('path');
const PARTE = process.argv[2] || 'inviti', out = process.argv[3] || path.join(__dirname, '.cache', 'schermate'), root = path.join(__dirname, '..'), MAXT = +(process.env.MAXT || 480000);
fs.mkdirSync(out, { recursive: true });
const TIPI = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.mp3': 'audio/mpeg', '.wasm': 'application/wasm', '.webp': 'image/webp' };
const brani = fs.readdirSync(root + '/music').filter(f => f.endsWith('.mp3'));
const FB = 'http://127.0.0.1:8080', AU = 'http://127.0.0.1:9099', DOC = 'projects/combo--lab/databases/(default)/documents/';
const srv = http.createServer((q, r) => {
  const u = decodeURIComponent(q.url.split('?')[0]); if (u === '/music/playlist.json') return r.end(JSON.stringify(brani.map(file => ({ file }))));
  const f = path.join(root, u === '/' ? 'index.html' : path.normalize(u)); if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.statusCode = 404; return r.end(); }
  let buf = null;
  if (u === '/js/mazzi.js') {   // solo qui: l'app parla con l'emulatore invece che con Firebase
    const s = fs.readFileSync(f, 'utf8'), a = s.replace("fb = { A, F, auth, db: F.getFirestore(app) };", `A.connectAuthEmulator(auth, '${AU}', { disableWarnings: true }); fb = { A, F, auth, db: F.getFirestore(app) }; F.connectFirestoreEmulator(fb.db, '127.0.0.1', 8080);`)
      .replace(/return \{ F, auth, db: (F\.initializeFirestore\(.*?\{ ignoreUndefinedProperties: true \}\)) \};/, "const db = $1; F.connectFirestoreEmulator(db, '127.0.0.1', 8080); return { F, auth, db };");
    if (a.split('Emulator').length < 4) throw new Error('mazzi.js è cambiato: aggiornare la prova'); buf = Buffer.from(a);
  }
  const n = buf ? buf.length : fs.statSync(f).size, m = /bytes=(\d+)-(\d*)/.exec(q.headers.range || ''), a = m ? +m[1] : 0, z = m && m[2] ? +m[2] : n - 1;
  r.writeHead(m ? 206 : 200, { 'content-type': TIPI[path.extname(f)] || 'application/octet-stream', 'accept-ranges': 'bytes', 'content-length': z - a + 1, ...(m && { 'content-range': `bytes ${a}-${z}/${n}` }) });
  if (buf) r.end(buf); else fs.createReadStream(f, { start: a, end: z }).pipe(r);
});
const S = v => ({ stringValue: v }), scrivi = (p, fields) => fetch(`${FB}/v1/${DOC}${p}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
const stanze = async uid => ((await (await fetch(`${FB}/v1/${DOC}sfide?pageSize=300`, { headers: { Authorization: 'Bearer owner' } })).json()).documents || []).filter(d => d.name.includes(uid));
(async () => {
  await new Promise(s => srv.listen(0, '127.0.0.1', s));
  const URL0 = `http://127.0.0.1:${srv.address().port}/`, sigla = Date.now().toString(36) + PARTE;
  const errs = []; let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
  const chi = []; for (const [n, x] of [['Anna', 'a'], ['Bruno', 'b']]) {
    const email = `${x}-${sigla}@prova.test`, j = await (await fetch(`${AU}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password: 'prova123', returnSecureToken: true }) })).json();
    chi.push({ n, email, uid: j.localId }); await scrivi('social/' + j.localId, { name: S(n), code: S('ABCD2345'), hide: { booleanValue: false } });
  }
  const [A, B] = chi, coppia = [A.uid, B.uid].sort();
  await scrivi('friendships/' + coppia.join('_'), { users: { arrayValue: { values: coppia.map(S) } }, from: S(A.uid), status: S('accepted'), names: { mapValue: { fields: { [A.uid]: S('Anna'), [B.uid]: S('Bruno') } } } });
  const b = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: '127.0.0.1' } : undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--disable-background-timer-throttling'] });
  const { ydk } = await import('./mazzi-prova.mjs'), SIDE = [73642296, 73642296, 97268402, 84815190], testi = [ydk('sacred'), ydk('destiny')].map(t => t + '\n' + SIDE.join('\n'));   // Ghost Belle, Effect Veiler e un Synchro nel Side
  const senti = (p, n) => { p.on('pageerror', e => errs.push(n + ' ' + e.message + '\n' + e.stack)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::ERR|Could not reach|WebChannel/.test(m.text())) errs.push(n + ' ' + m.text()); }); };
  const pronta = async p => { await p.goto(URL0); await p.waitForSelector('#decks .dk'); await p.waitForSelector('#amicibtn:not([hidden])', { timeout: 40000 }); };
  const apri = async (x, i) => {
    x.ctx = await b.newContext({ viewport: { width: 420, height: 760 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' }); await x.ctx.route('https://firestore.googleapis.com/**', r => r.abort());
    x.p = await x.ctx.newPage(); senti(x.p, x.n); await x.p.goto(URL0); await x.p.waitForSelector('#decks .dk');
    x.deck = await x.p.evaluate(async ({ email, testo }) => { const K = await import('./js/mazzi.js'); window.__dl3d.M.setSettings({ theme: 'grafite', terrExp: false, anim: 'fast', start_anim: 'fast', start_quality: 'bassa', start_fps: '30' }); const d = K.addYdk(testo, 'Prova', 'modern').id; await K.loadAccount(email, 'prova123'); return d; }, { email: x.email, testo: testi[i] });
    await pronta(x.p); return x.p;
  };
  const [a, g0] = await Promise.all([apri(A, 0), apri(B, 1)]); let g = g0;
  const aspetta = (p, f, t = 30000) => p.waitForFunction(f, null, { timeout: t }).then(() => true, () => false);
  const testo = (p, r, t = 20000) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), r, { timeout: t }).then(() => true, () => false);
  let voluto = 0;   // chi deve iniziare: 0 = Anna, 1 = Bruno (lo sceglie chi vince i dadi)
  const manda = async (x, primo, foto, cieco, bo = '1') => {
    const p = x.p; await p.click('#amicibtn'); await p.waitForSelector('#amlista [data-am=sfida]', { timeout: 30000 }); if (foto) await p.screenshot({ path: out + '/on-1-amici.png' });
    await p.click('#amlista [data-am=sfida]'); await p.selectOption('#sheet [data-deck]', x.deck); voluto = (x === A) === (primo === 'h') ? 0 : 1; await p.selectOption('#sheet [data-bo]', bo); await p.waitForTimeout(400); if (foto) await p.screenshot({ path: out + '/on-2-sfida.png' });
    await p.click('#sheet [data-via]'); if (!cieco) await p.waitForSelector('#sheet.open [data-no]', { timeout: 20000 });
  };
  const accetta = async (x, foto) => {
    await x.p.waitForSelector('#invito', { timeout: 20000 }); if (foto) await x.p.screenshot({ path: out + '/on-3-invito.png' });
    await x.p.click('#invito [data-i=si]'); await x.p.waitForSelector('#sheet.open [data-deck]'); await x.p.selectOption('#sheet [data-deck]', x.deck); await x.p.waitForTimeout(400); if (foto) await x.p.screenshot({ path: out + '/on-4-accetta.png' });
    await x.p.click('#sheet [data-via]'); await dadi([A.p, B.p], voluto); for (const p of [A.p, B.p]) await p.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 120000 });
  };
  const chiuso = async p => { try { await p.waitForSelector('#sheet', { state: 'hidden', timeout: 10000 }); } catch { ok(false, 'finestra rimasta aperta: ' + (p === a ? 'Anna' : 'Bruno') + ' ' + (await p.innerText('body')).slice(-300)); } };
  const stato = p => p.evaluate(() => { const D = window.__dl3d.M.getDuel(), t = document.getElementById('thinking'); return D && { me: D.me, n: D.history.length, lp: D.lp, over: D.over, imp: D.impronta, fine: !document.getElementById('end').hidden && document.getElementById('end').innerText, attesa: !t.hidden && t.innerText }; });
  const robot = p => p.evaluate(() => { const { M, V, UIx } = window.__dl3d; let ultimo = null; setInterval(() => { const D = M.getDuel(), r = D && D.req; if (!D || D.over || V.isBusy() || !r || r.player !== D.me || r === ultimo) return; ultimo = r; setTimeout(() => { if (M.getDuel() === D && D.req === r) { UIx.dismissSheet(); M.answer(M.proxyAnswer(r) || M.bot(r)); } }, 40); }, 40); });
  const uguali = async (t = 25000) => { let x, y; for (const z = Date.now(); Date.now() - z < t; await a.waitForTimeout(300)) { [x, y] = [await stato(a), await stato(g)]; if (x && y && x.n === y.n && x.imp === y.imp) return x; } return null; };
  const cancellata = async () => { for (let i = 0; i < 30; i++) { if (!(await stanze(A.uid)).length) return true; await a.waitForTimeout(500); } return false; };

  const inGioco = t => Promise.all([a, g].map(p => p.waitForFunction(() => { const D = window.__dl3d.M.getDuel(); return !document.getElementById('game').hidden && document.getElementById('end').hidden && D && !D.over; }, null, { timeout: t || 60000 })));
  const resa = async p => { await p.waitForTimeout(1500); if (await p.$('#sheet.open')) { await p.click('#sheet .sheet-x'); await p.waitForTimeout(400); } await p.click('#quit'); await p.click('#sheet [data-q=resa]'); await Promise.all([a, g].map(p => p.waitForSelector('#end:not([hidden])', { timeout: 30000 }))); };
  const lati = () => Promise.all([a, g].map(p => p.evaluate(() => { const D = window.__dl3d.M.getDuel(); return { me: D.me, io: document.querySelector('.lp.me>span').textContent, oppo: document.querySelector('.lp.opp>span').textContent, carte: D.cfg.mine.cards }; })));
  if (PARTE === 'inviti') {
    await manda(A, 'h', true); await g.waitForSelector('#invito'); await g.click('#invito [data-i=no]'); ok(await testo(a, 'Bruno ha rifiutato'), 'rifiutata: chi sfida lo legge'); ok(await cancellata(), 'e la stanza sparisce'); await chiuso(a);
    await manda(A, 'h'); await g.waitForSelector('#invito'); await g.click('#invito [data-i=si]'); await g.waitForSelector('#sheet.open [data-deck]'); await a.click('#sheet [data-no]'); ok(await testo(g, 'Anna ha annullato'), 'annullata mentre l\'amico sceglie'); await chiuso(g); await chiuso(a);
    await manda(A, 'h'); await g.waitForSelector('#invito'); await a.click('#sheet [data-no]'); ok(await aspetta(g, () => !document.getElementById('invito')), 'annullata: l\'invito sparisce'); await chiuso(a); ok(await cancellata(), 'nessuna stanza rimasta');
    // sfide incrociate nello stesso momento
    await Promise.all([manda(A, 'h', false, true), manda(B, 'h', false, true)]); await a.waitForTimeout(8000);
    const inv = await Promise.all([a, g].map(p => p.evaluate(() => !!document.getElementById('invito')))); ok(inv.filter(Boolean).length === 1 && (await stanze(A.uid)).length === 1, 'sfide incrociate: ne resta una ' + inv);
    const [t, o] = inv[0] ? [a, g] : [g, a]; await t.click('#invito [data-i=no]'); await testo(o, 'ha rifiutato'); await chiuso(o); await chiuso(t); await cancellata();
    // versione diversa
    await manda(A, 'h'); await g.waitForSelector('#invito'); const s = (await stanze(A.uid))[0]; await fetch(`${FB}/v1/${s.name}?updateMask.fieldPaths=h.app`, { method: 'PATCH', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { h: { mapValue: { fields: { app: S('0.0.1') } } } } }) });
    await g.click('#invito [data-i=si]'); ok(await testo(g, 'versioni diverse') && await testo(a, 'versioni diverse'), 'versioni diverse: lo leggono tutti e due'); await chiuso(a); await cancellata();
    // l'amico sta giocando contro la CPU
    await g.click('#play'); await g.click('.firstpick [data-f=me]'); await aspetta(g, () => window.__dl3d.M.getDuel(), 60000); await manda(A, 'h', false, true); ok(await testo(a, 'sta giocando un altro duello'), 'occupato: chi sfida lo sa subito'); await chiuso(a); await cancellata();
    g.once('dialog', d => d.accept()); await g.click('#quit'); await g.click('[data-q=nosave]', { timeout: 3000 }).catch(() => {}); await g.waitForSelector('#menu:not([hidden])');
    // accetta, poi resa di chi è entrato
    await manda(A, 'g'); await accetta(B, true); await a.waitForTimeout(5000); const [x, y] = [await stato(a), await stato(g)]; ok(x.me === 1 && y.me === 0, 'accettata: inizia chi è stato scelto'); ok(/Bruno sta scegliendo/.test(x.attesa || '') || /Anna sta scegliendo/.test(y.attesa || ''), 'chi aspetta legge il nome dell\'amico: ' + (x.attesa || y.attesa));
    await a.screenshot({ path: out + '/on-5-duello.png' }); await g.click('#quit'); await g.click('#sheet [data-q=resa]'); for (const p of [a, g]) await p.waitForSelector('#end:not([hidden])', { timeout: 30000 });
    ok(/Hai vinto/i.test((await stato(a)).fine) && /Hai perso/i.test((await stato(g)).fine), 'resa vista da tutti e due'); await a.click('#menub'); await g.click('#menub'); ok(await cancellata(), 'usciti tutti e due: stanza cancellata'); await manda(B, 'h'); ok(await a.waitForSelector('#invito', { timeout: 20000 }).then(() => true, () => false), 'dopo un duello si può sfidare di nuovo');
  }
  if (PARTE === 'partita') {
    // match: il primo duello finisce per resa, il secondo si gioca tutto (così si prova anche il rientro nel secondo)
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco(); await resa(g); await a.click('#avantib'); await g.click('#avantib'); await g.waitForSelector('#side img'); await a.waitForSelector('#side img'); await a.click('#side [data-a=ok]'); await g.click('#side [data-a=ok]'); await inGioco(); await robot(a); await robot(g); let chiusa = false, x, y; const t0 = Date.now();
    while (Date.now() - t0 < MAXT) {
      await a.waitForTimeout(1000); [x, y] = [await stato(a), await stato(g)];
      if (!chiusa && y && y.n > 40 && !x.over) {
        chiusa = true; await g.close(); await a.waitForTimeout(1500); g = B.p = await B.ctx.newPage(); senti(g, 'Bruno2'); await pronta(g);
        ok(await g.waitForSelector('#sheet.open [data-si]', { timeout: 40000 }).then(() => true, () => false), 'app chiusa e riaperta: chiede di rientrare'); ok(/con Anna/.test(await g.innerText('#sheet')), 'dice con chi'); await g.waitForTimeout(400); await g.screenshot({ path: out + '/on-6-rientra.png' });
        await g.click('#sheet [data-si]'); await g.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 90000 }); await g.waitForTimeout(1500); ok((await stato(g)).n >= 40, 'rientrato alla scelta ' + (await stato(g)).n); await robot(g);
        const doc = (await (await fetch(`${FB}/v1/${(await stanze(A.uid))[0].name}/mosse?pageSize=300`, { headers: { Authorization: 'Bearer owner' } })).json()).documents.length; console.log('     scritture per le scelte finora:', doc);
      }
      if (x && y && x.fine && y.fine) break;
    }
    ok(x.fine && y.fine && x.imp === y.imp && x.n === y.n && x.over.winner === y.over.winner, `finiscono identici: ${x.n}/${y.n} scelte, ${Math.round((Date.now() - t0) / 1000)} s`); ok(/Match:? \d – \d/.test(x.fine), 'punteggio: ' + (/Match.*/.exec(x.fine) || [])[0]);
  }
  if (PARTE === 'match') {
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco();
    await a.click('#msgb'); await a.waitForTimeout(300); await a.screenshot({ path: out + '/on-7-messaggi.png' }); await a.click('#msgp [data-f="1"]'); ok(await testo(g, 'Anna: Bella mossa'), 'messaggio rapido arrivato');
    await resa(g); ok(/Match: 1 – 0/.test(await a.innerText('#end')) && /Match: 0 – 1/.test(await g.innerText('#end')), 'punteggio dopo il primo duello'); await a.waitForTimeout(600); await a.screenshot({ path: out + '/on-8-fine1.png' });
    await a.click('#avantib'); await g.click('#avantib'); await g.waitForSelector('#side img'); await a.waitForSelector('#side img');
    ok(await g.isVisible('.sd-chi') && !(await a.isVisible('.sd-chi')), 'sceglie chi inizia solo chi ha perso');
    await g.click('.sd-griglia [data-s=side][data-i="0"]'); ok(await g.isDisabled('#side [data-a=ok]'), 'numero di carte sbagliato: niente Pronto'); await g.waitForTimeout(1500); await g.screenshot({ path: out + '/on-9-side.png' });
    await g.click('.sd-griglia [data-s=main][data-i="0"]'); ok(!(await g.isDisabled('#side [data-a=ok]')), 'di nuovo giusto: Pronto'); await g.click('.sd-griglia [data-s=side][data-i="2"]'); ok(/Extra Deck \d+ \/ 15/.test(await g.innerText('.sd-corpo')), 'un Synchro dal Side va nell\'Extra'); await g.click('.sd-griglia [data-s=extra][data-i="0"]');
    await g.click('.sd-griglia [data-s=side][data-i="0"]', { button: 'right' }); ok(await g.waitForSelector('#sheet.open.zoom', { timeout: 3000 }).then(() => true, () => false), 'tasto destro: testo della carta'); await g.waitForTimeout(400); await g.click('#sheet .sheet-x'); await chiuso(g);
    await g.click('#side [data-p=altro]'); await g.click('#side [data-a=ok]'); ok(await testo(a, 'Bruno è pronto') && await testo(g, 'Aspetto Anna'), 'chi aspetta e chi è pronto'); await a.click('#side [data-a=ok]'); await inGioco();
    let [x, y] = await lati(); ok(x.me === 0 && y.me === 1, 'ha perso Bruno e ha scelto di andare secondo'); ok(x.io === 'Tu · 1' && y.oppo === 'Oppo · 1', 'punteggio nel duello: ' + x.io); ok(y.carte.includes(73642296), 'il deck ha la carta del Side');
    await resa(a); ok(/Match: 1 – 1/.test(await a.innerText('#end')), '1 – 1'); await a.click('#avantib'); await g.click('#avantib'); await g.waitForSelector('#side img');
    await g.close(); g = B.p = await B.ctx.newPage(); senti(g, 'Bruno2'); await pronta(g); await g.waitForSelector('#sheet.open [data-si]', { timeout: 40000 }); ok(/1 – 1/.test(await g.innerText('#sheet')), 'app chiusa durante il Side: rientra col punteggio'); await g.waitForTimeout(400); await g.click('#sheet [data-si]'); await g.waitForSelector('#side img', { timeout: 60000 });
    ok(await g.locator('.sd-griglia .nuova').count() > 0, 'ritrova il Side fatto prima'); await g.click('#side [data-a=ok]'); await a.click('#side [data-a=ok]'); await inGioco(); [x, y] = await lati(); ok(x.me === 0, 'ha perso Anna: inizia lei');
    await resa(g); ok(/Match 2 – 1: hai vinto il match/.test(await a.innerText('#end')) && /Match 1 – 2: hai perso il match/.test(await g.innerText('#end')), 'match 2 – 1'); await a.waitForTimeout(600); await a.screenshot({ path: out + '/on-10-match.png' });
    await a.click('#menub'); ok(await testo(g, 'Anna è uscito'), 'chi resta vede che l\'altro è uscito'); await g.click('#menub'); ok(await cancellata(), 'stanza cancellata');
    ok(await g.evaluate(id => window.__dl3d.M && JSON.parse(localStorage.getItem('dl3d-deck-ydk')).find(d => d.id === id).side.length === 4, B.deck), 'il deck salvato non è cambiato');
  }
  if (PARTE === 'rivincita') {
    const lancio = async (v, foto) => { const d = await dadi([a, g], v, foto && out + '/on-11'), n = d.numeri; ok(n[0][0] === n[1][1] && n[0][1] === n[1][0], 'dadi uguali: ' + JSON.stringify(n)); ok(d.scritta === (v === d.vince ? 'Inizia l\'oppo' : 'Inizi tu'), 'l\'altro legge: ' + d.scritta); await inGioco(); ok((await lati())[v].me === 0, 'inizia chi è stato scelto'); };
    await manda(A, 'h'); await g.waitForSelector('#invito'); await g.click('#invito [data-i=si]'); await g.waitForSelector('#sheet.open [data-deck]'); ok(/coi dadi/.test(await g.innerText('#sheet')), 'l\'invito dice dadi'); await g.selectOption('#sheet [data-deck]', B.deck); await g.waitForTimeout(300); await g.click('#sheet [data-via]'); await lancio(0, true);
    await resa(g); await a.click('#rivinc'); ok(/Aspetto/.test(await a.innerText('#rivinc')) && await testo(g, 'Accetta la rivincita'), 'rivincita chiesta'); await g.click('#rivinc'); await lancio(1); const u = await uguali(); ok(u, 'il secondo duello parte uguale'); await resa(a); ok(await a.innerText('#rivinc') === 'Rivincita', 'si può rifare ancora');
    await a.click('#menub'); await g.click('#menub'); await cancellata();
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco(); await a.click('#quit'); await a.waitForTimeout(400); await a.screenshot({ path: out + '/on-12-lascia.png' }); await a.click('#sheet [data-q=lascia]'); await g.waitForSelector('#end:not([hidden])', { timeout: 30000 }); ok(/hai vinto il match per abbandono/.test(await g.innerText('#end')), 'match lasciato durante il duello'); await a.waitForSelector('#menub'); await a.click('#menub'); await g.click('#menub'); await cancellata();
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco(); await resa(g); await a.click('#lasciab'); await a.click('#sheet [data-q=lascia]'); ok(await testo(g, 'Anna ha lasciato il match'), 'match lasciato tra un duello e l\'altro'); await g.click('#sheet [data-ok]'); ok(await g.waitForSelector('#menu:not([hidden])').then(() => true, () => false), 'e si torna al menu'); await cancellata();
  }
  if (PARTE === 'rete') {
    await manda(A, 'h'); await accetta(B); await a.waitForTimeout(6000);
    const mus = p => p.evaluate(async () => (await import('./js/audio.js')).statoMusica()); let m, n; for (let i = 0; i < 50; i++) { [m, n] = await Promise.all([mus(a), mus(g)]); if (m.suona && n.suona && m.file === n.file && Math.abs(m.punto - n.punto) < 0.4) break; await a.waitForTimeout(400); }
    ok(m.suona && n.suona && m.file === n.file && Math.abs(m.punto - n.punto) < 0.4, `stessa musica: ${m.file}, scarto circa ${Math.round(Math.abs(m.punto - n.punto) * 1000)} ms`);
    await robot(a); await robot(g); await a.waitForTimeout(6000); await B.ctx.setOffline(true); ok(await testo(g, 'senza connessione', 15000), 'chi perde la rete lo legge');
    await a.waitForTimeout(8000); const f = await stato(a); await a.waitForTimeout(3000); ok((await stato(a)).n === f.n || f.over, 'l\'altro aspetta, alla scelta ' + f.n);
    ok(await testo(a, 'Bruno si è scollegato', 100000), 'dopo un po\' legge che si è scollegato'); await a.click('#quit'); ok(await a.waitForSelector('#sheet [data-q=chiudi]', { timeout: 3000 }).then(() => true, () => false), 'e può chiudere il duello'); await a.click('#sheet [data-q=stay]');
    await B.ctx.setOffline(false); let r; for (let i = 0; i < 60; i++) { await a.waitForTimeout(1000); r = await stato(a); if (r.n > f.n + 10 || r.over) break; } ok(r.n > f.n || r.over, `torna la rete: si va avanti (${f.n} → ${r.n})`); await a.waitForTimeout(2000); ok(!/scollegato/.test((await stato(a)).attesa || ''), 'e la scritta sparisce'); 
  }
  console.log(errs.length ? errs.join('\n').slice(0, 3000) : 'nessun errore'); await b.close(); srv.close(); process.exit(male || errs.length ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
