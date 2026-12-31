/* Duello a due: aspetta i dadi nelle due finestre e fa scegliere a chi li vince, in modo che inizi p[vuole].
   Ritorna { numeri: [[tu, oppo], [tu, oppo]], vince, scritta } (scritta = cosa legge l'altro dopo la scelta) */
module.exports = async (p, vuole, foto, durante) => {
  const numeri = await Promise.all(p.map(async x => { await x.waitForSelector('#dice .dc-res.show', { timeout: 120000 }); return x.evaluate(() => [...document.querySelectorAll('#dice .dc-n')].map(n => +n.textContent)); }));
  const vince = numeri[0][0] > numeri[0][1] ? 0 : 1; if (foto) { await p[vince].screenshot({ path: foto + '-vince.png' }); await p[1 - vince].screenshot({ path: foto + '-perde.png' }); }
  if (durante) await durante(p, vince);
  await p[vince].click(`#dice [data-f=${vuole === vince ? 'me' : 'opp'}]`);
  await p[1 - vince].waitForFunction(() => { const r = document.querySelector('#dice .dc-res'); return !r || /^Inizi/.test(r.textContent); }, null, { timeout: 20000 });
  const scritta = await p[1 - vince].evaluate(() => (document.querySelector('#dice .dc-res') || {}).textContent || '');
  return { numeri, vince, scritta };
};
