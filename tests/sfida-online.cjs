/* Sfida online tra due amici (js/sfida.js, js/stanza-online.js): due «dispositivi» separati, ognuno col suo account,
   su un Firebase finto in locale (emulatore ufficiale, tests/LEGGIMI-emulatore.md). Quello vero non viene mai toccato.
   Uso: node tests/sfida-online.cjs inviti|partita|rete|match|rivincita|chat|emote [cartella-schermate]     (le tre parti possono girare insieme)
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
const scritto = p => p.evaluate(() => document.body.innerText.replace(/\s+/g, ' ').slice(0, 600)).catch(e => e.message);   // cosa c'è sullo schermo quando la prova si blocca
const S = v => ({ stringValue: v }), scrivi = (p, fields) => fetch(`${FB}/v1/${DOC}${p}`, { method: 'PATCH', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ fields }) });
const stanze = async uid => ((await (await fetch(`${FB}/v1/${DOC}sfide?pageSize=300`, { headers: { Authorization: 'Bearer owner' } })).json()).documents || []).filter(d => d.name.includes(uid));
(async () => {
  await new Promise(s => srv.listen(0, '127.0.0.1', s));
  const URL0 = `http://127.0.0.1:${srv.address().port}/`, sigla = Date.now().toString(36) + process.pid + PARTE;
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
  let [a, g] = await Promise.all([apri(A, 0), apri(B, 1)]);
  const aspetta = (p, f, t = 30000) => p.waitForFunction(f, null, { timeout: t }).then(() => true, () => false);
  const testo = (p, r, t = 20000) => p.waitForFunction(r => new RegExp(r).test(document.body.innerText), r, { timeout: t }).then(() => true, () => false);
  let voluto = 0;   // chi deve iniziare: 0 = Anna, 1 = Bruno (lo sceglie chi vince i dadi)
  const manda = async (x, primo, foto, cieco, bo = '1') => {
    const p = x.p; await p.click('#amicibtn'); await p.waitForSelector('#amlista [data-am=sfida]', { timeout: 30000 }); if (foto) await p.screenshot({ path: out + '/on-1-amici.png' });
    await p.click('#amlista [data-am=sfida]'); await p.click('#sheet [data-fmt=modern]'); await p.selectOption('#sheet [data-deck]', x.deck); voluto = (x === A) === (primo === 'h') ? 0 : 1; await p.selectOption('#sheet [data-bo]', bo); await p.waitForTimeout(400); if (foto) await p.screenshot({ path: out + '/on-2-sfida.png' });
    await p.click('#sheet [data-via]'); if (!cieco) await p.waitForSelector('#sheet.open [data-no]', { timeout: 20000 });
  };
  const accetta = async (x, foto) => {
    await x.p.waitForSelector('#invito', { timeout: 20000 }); if (foto) await x.p.screenshot({ path: out + '/on-3-invito.png' });
    await x.p.click('#invito [data-i=si]'); await x.p.waitForSelector('#sheet.open [data-deck]'); await x.p.selectOption('#sheet [data-deck]', x.deck); await x.p.waitForTimeout(400); if (foto) await x.p.screenshot({ path: out + '/on-4-accetta.png' });
    await x.p.click('#sheet [data-via]').catch(async e => { console.log('BLOCCO accetta:', await scritto(A.p), '||', await scritto(B.p)); throw e; }); await dadi([A.p, B.p], voluto, null, x.durante); for (const p of [A.p, B.p]) await p.waitForFunction(() => !document.getElementById('game').hidden && window.__dl3d.M.getDuel(), null, { timeout: 120000 });
  };
  const chiuso = async p => { try { await p.waitForSelector('#sheet', { state: 'hidden', timeout: 10000 }); } catch { ok(false, 'finestra rimasta aperta: ' + (p === a ? 'Anna' : 'Bruno') + ' ' + (await p.innerText('body')).slice(-300)); } };
  const stato = p => p.evaluate(() => { const D = window.__dl3d.M.getDuel(), t = document.getElementById('thinking'); return D && { me: D.me, n: D.history.length, lp: D.lp, over: D.over, imp: D.impronta, fine: !document.getElementById('end').hidden && document.getElementById('end').innerText, attesa: !t.hidden && t.innerText }; });
  const robot = p => p.evaluate(() => { const { M, V, UIx } = window.__dl3d; let ultimo = null; setInterval(() => { const D = M.getDuel(), r = D && D.req; if (!D || D.over || V.isBusy() || !r || r.player !== D.me || r === ultimo) return; ultimo = r; setTimeout(() => { if (M.getDuel() === D && D.req === r) { UIx.dismissSheet(); M.answer(M.proxyAnswer(r) || M.bot(r)); } }, 40); }, 40); });
  const uguali = async (t = 25000) => { let x, y; for (const z = Date.now(); Date.now() - z < t; await a.waitForTimeout(300)) { [x, y] = [await stato(a), await stato(g)]; if (x && y && x.n === y.n && x.imp === y.imp) return x; } return null; };
  const cancellata = async () => { for (let i = 0; i < 30; i++) { if (!(await stanze(A.uid)).length) return true; await a.waitForTimeout(500); } return false; };

  const inGioco = t => Promise.all([a, g].map(p => p.waitForFunction(() => { const D = window.__dl3d.M.getDuel(); return !document.getElementById('game').hidden && document.getElementById('end').hidden && D && !D.over; }, null, { timeout: t || 60000 }))).catch(async e => { console.log('BLOCCO duello:', await scritto(a), '||', await scritto(g)); throw e; });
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
  if (PARTE === 'chat') {
    const scrivi = async (p, t) => { await p.fill('#chat input', t); await p.press('#chat input', 'Enter'); };
    const lista = p => p.evaluate(() => [...document.querySelectorAll('.ch-lista p')].map(x => (x.className === 'mio' ? 'io: ' : 'lui: ') + x.firstChild.textContent));
    const spunte = p => p.evaluate(() => [...document.querySelectorAll('.ch-lista .mio small')].map(x => x.textContent)), spunta = async (p, l, t) => { let x; for (let i = 0; i < 40; i++) { x = (await spunte(p)).join(' '); if (x === l) break; await p.waitForTimeout(300); } ok(x === l, `${t}: ${x}`); };
    const apri = p => p.click('#msgb');   // anche con una domanda del gioco aperta
    const legge = (p, l) => p.waitForFunction(l => JSON.stringify([...document.querySelectorAll('.ch-lista p')].map(x => (x.className === 'mio' ? 'io: ' : 'lui: ') + x.firstChild.textContent)) === l, JSON.stringify(l), { timeout: 15000 }).then(() => true, async () => (console.log(await lista(p)), false));
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco(); await a.waitForTimeout(1500);
    const cattivo = '<img src=x onerror="window.bucato=1"> ciao & "tu"';
    await apri(a); await scrivi(a, '   '); ok((await lista(a)).join() === 'lui: Ancora nessun messaggio.', 'messaggio vuoto: non parte');
    await scrivi(a, cattivo); ok(await testo(g, 'Anna: <img src=x'), 'avviso in alto a chi ha la chat chiusa'); await scrivi(a, 'secondo'); await scrivi(a, 'terzo');
    ok(await aspetta(g, () => document.getElementById('msgb').dataset.nuovi === '3'), 'tre da leggere su 💬'); await g.screenshot({ path: out + '/on-13-avviso.png' });
    await a.waitForTimeout(1500); await spunta(a, '✓ ✓ ✓', 'inviati ma non letti');
    await apri(g); await spunta(a, '✓✓ ✓✓ ✓✓', 'chat aperta dall\'altro: letti'); await a.screenshot({ path: out + '/on-29-spunte.png' }); ok(await legge(g, ['lui: ' + cattivo, 'lui: secondo', 'lui: terzo']), 'arrivati in ordine, come testo'); ok(!(await g.evaluate(() => window.bucato)) && await g.locator('.ch-lista img').count() === 0, 'il codice scritto in un messaggio non parte');
    ok(await g.evaluate(() => !document.getElementById('msgb').dataset.nuovi), 'letti: il numero sparisce');
    await scrivi(g, 'x'.repeat(400)); const lungo = 'x'.repeat(200); await g.click('.ch-rapide button:nth-child(7)'); const tutti = ['io: ' + cattivo, 'io: secondo', 'io: terzo', 'lui: ' + lungo, 'lui: Ahah 😂'];
    ok(await legge(a, tutti), 'risposta, tagliata a 200 lettere, e frase pronta'); await a.screenshot({ path: out + '/on-14-chat.png' }); await a.setViewportSize({ width: 844, height: 390 }); await a.waitForTimeout(800); await a.screenshot({ path: out + '/on-15-chat-o.png' }); await a.setViewportSize({ width: 1280, height: 720 }); await a.waitForTimeout(800); await a.screenshot({ path: out + '/on-16-chat-pc.png' }); await a.setViewportSize({ width: 420, height: 760 });
    // senza rete: resta in attesa e parte da solo quando torna
    await B.ctx.setOffline(true); await scrivi(g, 'offline'); await g.waitForTimeout(2500); ok((await spunte(g)).pop() === 'invio…', 'senza rete: «invio…»'); await B.ctx.setOffline(false); tutti.push('lui: offline'); ok(await legge(a, tutti), 'torna la rete: arriva');
    // Side, app chiusa e riaperta, fine partita
    await a.click('#chat [data-x]'); await g.click('#chat [data-x]'); await resa(g); await a.click('#avantib'); await g.click('#avantib'); await g.waitForSelector('#side img'); await a.waitForSelector('#side img');
    await g.click('#side [data-chat]'); await scrivi(g, 'nel side'); tutti.push('lui: nel side'); ok(await aspetta(a, () => document.querySelector('#side [data-chat]').dataset.nuovi === '1'), 'da leggere anche nel Side'); await g.waitForTimeout(400); await g.screenshot({ path: out + '/on-17-side.png' });
    await a.close(); await scrivi(g, 'mentre non c\'eri'); tutti.push('lui: mentre non c\'eri'); await g.waitForTimeout(1500); a = A.p = await A.ctx.newPage(); senti(a, 'Anna2'); await pronta(a); await a.waitForSelector('#sheet.open [data-si]', { timeout: 40000 }); await a.waitForTimeout(400); await a.click('#sheet [data-si]'); await a.waitForSelector('#side img', { timeout: 60000 });
    ok(await aspetta(a, () => document.querySelector('#side [data-chat]').dataset.nuovi === '2'), 'rientro: i due non letti si vedono'); await a.click('#side [data-chat]'); ok(await legge(a, tutti), 'rientro: chat intera'); await spunta(a, '✓✓ ✓✓ ✓✓', 'spunte ritrovate'); await spunta(g, '✓✓ ✓✓ ✓✓ ✓✓ ✓✓', 'letti anche quelli arrivati mentre non c\'era'); await scrivi(a, 'eccomi'); await a.click('#chat [data-x]');
    ok(await legge(g, tutti.map(x => x.startsWith('io') ? 'lui' + x.slice(2) : 'io' + x.slice(3)).concat('lui: eccomi')), 'chi scrive dopo il rientro non perde i messaggi di prima'); await g.click('#chat [data-x]');
    await a.click('#side [data-a=ok]'); await g.click('#side [data-a=ok]'); await inGioco(); await resa(g); await a.click('#msgb'); await scrivi(a, 'bella!'); ok(await testo(g, 'Anna: bella!'), 'chat a match finito'); await a.click('#chat [data-x]');
    await a.click('#menub'); await g.click('#menub'); ok(await cancellata(), 'stanza cancellata, e la chat con lei'); ok(await a.evaluate(() => document.getElementById('chat').hidden && !document.getElementById('msgb').offsetParent), 'nel menu niente chat');
  }
  if (PARTE === 'emote') {
    B.durante = async ([p, q]) => { await q.click('#emob'); await q.waitForTimeout(300); await q.screenshot({ path: out + '/on-28-dadi.png' }); await q.click('#emo [data-e=indica]'); ok(await p.waitForSelector('#emvista .sua[data-e=indica]', { timeout: 8000 }).then(() => true, () => false), 'durante i dadi'); };
    const vede = (p, dove, id) => p.waitForSelector(`#emvista .${dove}[data-e=${id}]`, { timeout: 15000 }).then(() => true, () => false);
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco(); await a.waitForTimeout(1500); console.log('     domanda aperta:', await Promise.all([a, g].map(p => p.evaluate(() => !!document.querySelector('#sheet.open')))));
    await a.click('#emob'); await a.waitForTimeout(500); await a.screenshot({ path: out + '/on-18-emote.png' }); await a.click('#emo [data-e=risata]');
    const [x, y] = await Promise.all([vede(g, 'sua', 'risata'), vede(a, 'mia', 'risata')]); ok(x && y, 'la vedono tutti e due'); await g.waitForTimeout(500); await g.screenshot({ path: out + '/on-19-emote.png' }); ok(/Anna/.test(await g.innerText('#emvista').catch(() => '')), 'col nome di chi la manda');
    // di fianco al Deck di chi la manda, non in mezzo
    const posto = (p, dove, id) => p.evaluate(async ([dove, mio]) => { const V = window.__dl3d.V, d = document.querySelector('#emvista .' + dove); if (!d) return null; const e = { left: d.offsetLeft, top: d.offsetTop, w: d.offsetWidth, h: d.offsetHeight }, r = V.postoDeck(mio);
      return { distanza: Math.round(Math.max(r.left - e.left - e.w, e.left - r.right)), centro: innerWidth / 2 > e.left && innerWidth / 2 < e.left + e.w, alta: Math.round(e.top + e.h / 2 - (r.top + r.bottom) / 2), dentro: e.left >= 0 && e.left + e.w <= innerWidth && e.top >= 0 && e.top + e.h <= innerHeight }; }, [dove, dove === 'mia']);
    const accanto = (x, t) => ok(x && x.distanza >= 0 && x.distanza < 20 && !x.centro && x.dentro, t + ' ' + JSON.stringify(x));
    ok(await a.isHidden('#emo'), 'il pannello si chiude'); 
    // subito dopo un'altra, e tutti e due insieme: nessuna si perde e nessuna cancella l'altra
    await a.click('#emob'); await a.click('#emo [data-e=serio]'); ok(await vede(g, 'sua', 'serio'), 'subito dopo un\'altra: parte lo stesso'); await a.waitForTimeout(3200);
    await Promise.all([a, g].map(p => p.click('#emob'))); await Promise.all([a.click('#emo [data-e=indica]'), g.click('#emo [data-e=gatto]')]); ok(await a.waitForFunction(() => document.querySelector('#emvista .mia[data-e=indica]') && document.querySelector('#emvista .sua[data-e=gatto]'), null, { timeout: 6000 }).then(() => true, () => false), 'insieme: si vedono tutte e due'); accanto(await posto(a, 'mia'), 'la mia accanto al mio Deck'); accanto(await posto(a, 'sua'), 'la sua accanto al suo Deck');
    const misura = (p, dove) => p.evaluate(d => { const i = document.querySelector('#emvista .' + d + ' img'); return i && i.offsetWidth + 'x' + i.offsetHeight; }, dove), mis = await Promise.all([misura(a, 'mia'), misura(g, 'sua'), misura(g, 'mia'), misura(a, 'sua')]); ok(mis[0] && mis[0] === mis[1] && mis[2] && mis[2] === mis[3], 'grande uguale per chi la manda e per chi la riceve: ' + mis); await a.waitForTimeout(400); await a.screenshot({ path: out + '/on-30-accanto.png' });
    // cronologia e testo di una carta aperti
    const copre = p => p.evaluate(() => { const b = document.getElementById('emob').getBoundingClientRect(), e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return !e || e.id !== 'emob'; });
    await a.click('#hist').catch(() => {}); if (await a.isVisible('#histp')) { await a.waitForTimeout(400); ok(!(await copre(a)), 'con la cronologia aperta'); await a.screenshot({ path: out + '/on-25-crono.png' }); await a.click('#histx'); }
    await a.evaluate(() => { const { UIx } = window.__dl3d; UIx.openSheet('<h3>Prova</h3>' + '<p>riga</p>'.repeat(60), { tall: true }); }); await a.waitForTimeout(500); ok(!(await copre(a)), 'con una finestra alta aperta'); await a.screenshot({ path: out + '/on-26-alta.png' }); await a.click('#sheet .sheet-x'); await a.waitForTimeout(400);
    await a.waitForTimeout(3200); ok(await g.locator('#emvista > div').count() === 0, 'dopo un po\' sparisce');
    for (const id of ['indica', 'bambola', 'serio', 'gatto', 'stupito', 'pensa', 'sforzo', 'fissa', 'endboard']) { await g.click('#emob'); await g.click(`#emo [data-e=${id}]`); ok(await vede(a, 'sua', id) && await a.evaluate(() => document.querySelector('#emvista img').decode().then(() => true, () => false)), 'arriva: ' + id); if (id === 'endboard') { await a.waitForTimeout(500); await a.screenshot({ path: out + '/on-23-endboard.png' }); await a.waitForTimeout(3000); for (const [w, h, n] of [[844, 390, 'o'], [1280, 720, 'pc']]) { await a.setViewportSize({ width: w, height: h }); await a.waitForTimeout(900); await Promise.all([a, g].map(p => p.click('#emob'))); await Promise.all([a.click('#emo [data-e=stupito]'), g.click('#emo [data-e=endboard]')]); await a.waitForFunction(() => document.querySelector('#emvista .mia') && document.querySelector('#emvista .sua'), null, { timeout: 6000 }).catch(() => {}); accanto(await posto(a, 'sua'), n + ': la sua'); accanto(await posto(a, 'mia'), n + ': la mia'); await a.waitForTimeout(400); await a.screenshot({ path: out + `/on-31-${n}.png` }); await a.waitForTimeout(3000); } await a.setViewportSize({ width: 420, height: 760 }); } await g.waitForTimeout(3200); }
    await a.setViewportSize({ width: 844, height: 390 }); await a.waitForTimeout(800); await a.click('#emob'); await a.waitForTimeout(400); await a.screenshot({ path: out + '/on-20-emote-o.png' }); await a.click('#emob');
    await a.setViewportSize({ width: 1280, height: 720 }); await a.waitForTimeout(800); await a.click('#emob'); await a.waitForTimeout(400); await a.screenshot({ path: out + '/on-21-emote-pc.png' }); await a.click('#emob'); await a.setViewportSize({ width: 420, height: 760 }); await a.waitForTimeout(500);
    // un nome che non è nell'elenco non mostra niente
    const s = (await stanze(A.uid))[0]; await fetch(`${FB}/v1/${s.name}?updateMask.fieldPaths=g.emote`, { method: 'PATCH', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify({ fields: { g: { mapValue: { fields: { emote: S('json:' + JSON.stringify({ n: Date.now() + 5000, id: '../../x' })) } } } } }) }); await a.waitForTimeout(2500); ok(await a.locator('#emvista > div').count() === 0, 'nome sconosciuto: niente');
    await resa(g); await a.waitForTimeout(700); await a.click('#emob'); await a.waitForTimeout(300); await a.screenshot({ path: out + '/on-22-emote-fine.png' }); await a.click('#emo [data-e=indica]'); ok(await vede(g, 'sua', 'indica'), 'anche a fine partita');
    await a.click('#lasciab'); await a.waitForSelector('#sheet.open'); ok(await a.evaluate(() => document.getElementById('emob').getBoundingClientRect().top < 120), 'con una finestra aperta 😜 va in alto'); await a.click('#emob'); await a.waitForTimeout(400); await a.screenshot({ path: out + '/on-24-domanda.png' }); ok(await a.isVisible('#emo'), 'e si può usare'); await a.click('#emob'); await a.click('#sheet [data-q=stay]'); await a.waitForTimeout(400); await a.click('#avantib'); await g.click('#avantib'); await a.waitForSelector('#side img'); await g.waitForSelector('#side img'); await g.click('#side [data-emote]'); await g.waitForTimeout(400); await g.screenshot({ path: out + '/on-27-side.png' }); await g.click('#emo [data-e=risata]'); ok(await vede(a, 'sua', 'risata'), 'anche nel Side'); await a.click('#side [data-a=lascia]'); await a.click('#sheet [data-q=lascia]'); await a.waitForSelector('#menu:not([hidden])'); ok(!(await a.evaluate(() => document.getElementById('emob').offsetParent)), 'nel menu niente emote');
  }
  if (PARTE === 'match') {
    await manda(A, 'h', false, false, '3'); await accetta(B); await inGioco();
    await a.click('#msgb'); await a.waitForTimeout(300); await a.screenshot({ path: out + '/on-7-messaggi.png' }); await a.click('.ch-rapide button:nth-child(2)'); ok(await testo(g, 'Anna: Bella mossa'), 'frase pronta arrivata'); await a.click('#chat [data-x]');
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
    const mus = p => p.evaluate(async () => (await import('./js/audio.js')).statoMusica()); let m, n; for (let i = 0; i < 50; i++) { [m, n] = await Promise.all([mus(a), mus(g)]); if (m.suona && n.suona) break; await a.waitForTimeout(400); }
    await a.evaluate(async () => { (await import('./js/audio.js')).skipTrack(); }); await a.waitForTimeout(4000); const [m2, n2] = await Promise.all([mus(a), mus(g)]); ok(m.suona && n.suona && m2.file !== m.file && n2.file === n.file, `ognuno la sua musica: ${m2.file} / ${n2.file}`);
    await robot(a); await robot(g); await a.waitForTimeout(6000); await B.ctx.setOffline(true); ok(await testo(g, 'senza connessione', 15000), 'chi perde la rete lo legge');
    await a.waitForTimeout(8000); const f = await stato(a); await a.waitForTimeout(3000); ok((await stato(a)).n === f.n || f.over, 'l\'altro aspetta, alla scelta ' + f.n);
    ok(await testo(a, 'Bruno si è scollegato', 100000), 'dopo un po\' legge che si è scollegato'); await a.click('#quit'); ok(await a.waitForSelector('#sheet [data-q=chiudi]', { timeout: 3000 }).then(() => true, () => false), 'e può chiudere il duello'); await a.click('#sheet [data-q=stay]');
    await B.ctx.setOffline(false); let r; for (let i = 0; i < 60; i++) { await a.waitForTimeout(1000); r = await stato(a); if (r.n > f.n + 10 || r.over) break; } ok(r.n > f.n || r.over, `torna la rete: si va avanti (${f.n} → ${r.n})`); await a.waitForTimeout(2000); ok(!/scollegato/.test((await stato(a)).attesa || ''), 'e la scritta sparisce'); 
  }
  console.log(errs.length ? errs.join('\n').slice(0, 3000) : 'nessun errore'); await b.close(); srv.close(); process.exit(male || errs.length ? 1 : 0);
})().catch(e => { console.error('MALE', e); process.exit(1); });
