/* ============================================================
   Duelist Lab 3D · IMPORTA UN DECK (.ydk), dalla sezione Deck e dalla scelta del deck
   Due strade: scegliere il file o incollare il testo (contenuto del .ydk oppure codice ydke://).
   Il campo del file sta nella finestra e si tocca direttamente: su iPhone un campo creato al volo e mai messo nella pagina
   può perdere il file scelto. Nessun filtro sul tipo: con un filtro iOS mostra i .ydk in grigio.
   ============================================================ */
import * as K from './mazzi.js';
import { openSheet, closeSheet, toast } from './scelte.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* il file in testo; su iCloud può non essere ancora scaricato: si prova in due modi e l'errore si dice */
const leggi = f => (f.text ? f.text() : Promise.reject()).catch(() => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsText(f); }));

/* fatto(deck) viene chiamato quando il deck è salvato */
export function importaDeck(fatto) {
  const s = openSheet(`<h2 class="q">Importa un deck</h2>
    <label class="imp-f"><i aria-hidden="true">📄</i><span><b>Scegli il file .ydk</b><small>Da File, iCloud Drive o Download</small></span><input type="file" aria-label="Scegli il file .ydk"></label>
    <p class="small muted">Oppure incolla qui il contenuto del file o il codice ydke://</p>
    <textarea class="field imp-t" rows="4" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Testo del deck" placeholder="#main&#10;26202165&#10;…"></textarea>
    <p class="err small" role="alert" hidden></p>
    <div class="row"><button class="btn primary" data-ok>Importa il testo</button></div>`);
  const err = t => { const e = s.querySelector('.err'); if (!e) return toast(t); e.textContent = t; e.hidden = false; };
  const inp = s.querySelector('input[type=file]');
  inp.onchange = async () => {
    const f = inp.files && inp.files[0]; if (!f) return;
    let text; try { text = await leggi(f); } catch { inp.value = ''; return err('Non riesco a leggere il file. Se è su iCloud, aprilo prima nell\'app File e riprova.'); }
    inp.value = '';   // così si può riscegliere lo stesso file
    if (!prova(text, f.name)) err(`«${f.name}» non sembra un deck .ydk.`);
  };
  s.querySelector('[data-ok]').onclick = () => { if (!prova(s.querySelector('.imp-t').value, '')) err('Nel testo non c\'è un deck: servono i numeri delle carte di un file .ydk o un codice ydke://'); };
  const prova = (text, file) => { const ydk = K.testoYdk(text); if (!K.parseYdk(ydk).main.length) return false; formato(ydk, file, fatto); return true; };
}
function formato(text, file, fatto) {
  const d = K.parseYdk(text), nome = file.replace(/(\.ydk)?(\.txt)?$/i, '').trim();
  const s = openSheet(`<h2 class="q">Importa un deck</h2>
    <label class="small muted" for="impnome">Nome del deck</label><input class="field" id="impnome" maxlength="60" value="${esc(nome || 'Deck importato')}">
    <p class="small muted">${d.main.length} carte nel Main, ${d.extra.length} nell'Extra, ${d.side.length} nel Side. Con quali regole si gioca?</p>
    <div class="row"><button class="btn" data-r="modern">Modern</button><button class="btn" data-r="edison">Edison (2010)</button></div>`);
  s.querySelector('.row').onclick = e => {
    const b = e.target.closest('[data-r]'); if (!b) return;
    try { const x = K.addYdk(text, s.querySelector('#impnome').value.trim() || nome, b.dataset.r); closeSheet(); toast('Deck importato'); fatto(x); }
    catch (er) { toast(er.message); }
  };
}
