/* Un mostro che attacca viene coperto a metà attacco (Libro della Luna): la carta deve tornare al centro della sua casella.
   Il duello è vero; lo stato del campo lo mette la prova, sulla zona 4 della CPU. Senza la correzione dà KO.
   Server locale sulla porta 8765, poi: node tests/coperta-in-attacco.cjs [schermata.png] */
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(), errs = []; p.on('pageerror', e => errs.push(e.message)); p.setDefaultTimeout(60000);
  await p.goto(process.env.URL || 'http://127.0.0.1:8765/'); await p.waitForSelector('#decks .dk', { state: 'attached' }); await p.waitForTimeout(1000);
  await p.evaluate(() => { window.__dl3d.UIx.dismissSheet(); document.querySelector('#menu [data-opt=quality] [data-v=media]').click(); }); await p.waitForTimeout(500);
  await p.evaluate(() => document.querySelector('#play').click()); await p.click('.firstpick [data-f=me]');
  await p.waitForFunction(() => !document.getElementById('game').hidden && document.querySelector('#hand .g-sum, #hand .g-eff'));
  const r = await p.evaluate(async () => {
    const { M, V, S } = window.__dl3d, D = M.getDuel(), cpu = 1 - D.me, key = `${cpu}|4|3`, fine = async () => { V.render(); await V.whenIdle(); await S.wait(0.6); };
    const metti = position => { D.state[cpu].m[3] = { code: 89631139, position, attack: 3000, defense: 2500, owner: cpu, overlayCards: [] }; };
    const dove = () => { let c = null; S.get().scene.traverse(o => { if (o.userData.key === key) c = o; }); return c.position.toArray().map(v => +v.toFixed(3)); };
    const esiti = {};
    metti(1); await fine(); const casa = dove(); esiti.casa = casa;
    D.fx.push({ kind: 'attack', key, attacker: cpu, tkey: null }); await fine(); esiti.attacca = dove();
    metti(8); await fine(); esiti.coperta = dove();
    D.fx.push({ kind: 'atkcancel' }); await fine(); esiti.fine = dove();
    // attacco annullato con il mostro ancora scoperto: torna a posto come sempre
    metti(1); await fine(); D.fx.push({ kind: 'attack', key, attacker: cpu, tkey: null }); await fine(); D.fx.push({ kind: 'atkcancel' }); await fine(); esiti.annullato = dove();
    metti(8); await fine();
    const ok = a => a.every((v, i) => Math.abs(v - casa[i]) < 0.005);
    return { ...esiti, siMuove: !ok(esiti.attacca), ok: ok(esiti.coperta) && ok(esiti.fine) && ok(esiti.annullato) };
  });
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] });
  console.log(JSON.stringify(r)); console.log(errs.join('\n') || 'nessun errore'); const bene = r.ok && r.siMuove && !errs.length; console.log(bene ? 'OK' : 'KO'); await b.close(); process.exit(bene ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
