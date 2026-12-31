/* Riquadro «Edison / Modern» (js/formati.js): spiega tutte e sole le carte che il motore tratta in modo diverso, e di ognuna ha il testo di tutti e due i formati.
   Uso: node tests/formati.mjs */
import fs from 'node:fs';
const src = fs.readFileSync(new URL('../core/motore.js', import.meta.url), 'utf8'), js = fs.readFileSync(new URL('../js/formati.js', import.meta.url), 'utf8'), err = JSON.parse(fs.readFileSync(new URL('../errata.json', import.meta.url), 'utf8'));
const pezzo = src.slice(src.indexOf('const EDISON_SCRIPT'), src.indexOf('function edisonScript') > 0 ? src.indexOf('function edisonScript') : src.indexOf('const ED_ORIG =')), orig = Object.assign({}, ...['ED_ORIG', 'ED_ORIG7', 'ED_ORIG13', 'ED_ORIG14'].map(n => eval('(' + new RegExp(`const ${n} = (\\{[\\s\\S]*?\\});`).exec(src)[1] + ')')));
const motore = new Set([...[...pezzo.matchAll(/'c(\d+)\.lua'/g)].map(m => +m[1]).filter(n => n < 500000000 && !Object.values(orig).includes(n)), ...Object.keys(orig).map(Number)]);
const blocco = js.slice(js.indexOf('DIVERSE = {'), js.indexOf('/* testi originali')), spiegate = new Set([...blocco.matchAll(/(?:^|[ ,])(\d{6,9}): \[/gm)].map(m => +m[1]));
let male = 0; const ok = (v, t) => { console.log(v ? 'OK  ' : 'MALE', t); if (!v) male++; };
const manca = [...motore].filter(x => !spiegate.has(x)), troppe = [...spiegate].filter(x => !motore.has(x)), senza = [...motore].filter(o => !(err.edison[o] || '').trim() || !(err.modern[o] || '').trim());
ok(!manca.length, `carte del motore spiegate: ${motore.size - manca.length}/${motore.size} ${manca}`); ok(!troppe.length, `nessuna spiegazione di troppo ${troppe}`); ok(!senza.length, `testo Edison e Modern presenti per ${motore.size - senza.length}/${motore.size} ${senza}`);
const nuovi = Object.entries(err.edison).filter(([, x]) => /;|:|\bGY\b/.test(x.replace(/FLIP:/g, ''))); ok(!nuovi.length, `testi Edison scritti come nel 2010 ${nuovi.map(x => x[0])}`);
process.exit(male ? 1 : 0);
