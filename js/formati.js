/* ============================================================
   Duelist Lab 3D · CARTE DIVERSE TRA EDISON E MODERN
   Riquadro «Edison / Modern» nella scheda della carta (duello, Side, editor dei deck).
   - Ci sono solo le carte che il motore tratta davvero in modo diverso nei due formati: quelle con la versione originale
     (ED_VERSIONI in core/motore.js) e quelle con lo script ritoccato per i ruling del 2010 (EDISON_*).
     tests/formati.mjs controlla che i due elenchi coincidano: aggiungendo una carta là va spiegata anche qui
   - Ogni riga è [Edison, Modern]. I testi originali completi (inglese) stanno in errata.json: edison = stampato entro aprile 2010, modern = oggi
   ============================================================ */
import * as M from '../core/motore.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FLIP = ['L\'effetto si applica subito dopo il calcolo dei danni, prima degli effetti FLIP', 'L\'effetto si attiva insieme agli effetti FLIP'];
const CALCOLO = ['Si può attivare prima e durante il calcolo dei danni', 'Si può attivare solo prima del calcolo dei danni'];
const DD = ['Si attiva solo se questa carta è ancora sul Terreno', 'Si attiva anche se questa carta ha già lasciato il Terreno'];
export const DIVERSE = {
  // effetto diverso: il testo è cambiato
  87910978: [['Prende il controllo di qualsiasi mostro scoperto dell\'avversario', 'Prende il controllo solo di un mostro che può essere Evocato Normalmente o Posizionato']],   // Brain Control
  50321796: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno'], ['Fa tornare in mano carte di entrambi i giocatori', 'Fa tornare in mano solo carte dell\'avversario']],   // Brionac
  95727991: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno']],   // Catapult Turtle
  80168720: [['Il mostro viene coperto mantenendo la sua posizione: se è in Attacco, resta in Attacco', 'Il mostro viene coperto in Posizione di Difesa']],   // Darkness Approaches
  77565204: [['I materiali vengono mandati al Cimitero quando la carta si risolve', 'I materiali vengono mandati al Cimitero durante la tua prima Standby Phase dopo l\'attivazione']],   // Future Fusion
  7391448: [['Basta un Tuner di qualsiasi Attributo', 'Serve un Tuner TERRA']],   // Goyo Guardian
  47355498: [['Annulla solo gli effetti che bersagliano una carta nel Cimitero, con poche eccezioni', 'Annulla tutti gli effetti che sposterebbero una carta dal Cimitero, anche se non la bersagliano']],   // Necrovalley
  14878871: [['Gli effetti dei due mostri non sono annullati', 'Gli effetti dei due mostri sono annullati'], ['Si può usare più volte per turno', 'Si può usare una sola volta per turno']],   // Rescue Cat
  21502796: [['Bersaglia: la carta da distruggere si sceglie all\'attivazione', 'Non bersaglia: la carta da distruggere si sceglie alla risoluzione']],   // Ryko
  26202165: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno, contando tutte le copie'], ['La carta aggiunta alla mano si può usare subito', 'Fino alla fine del turno non puoi attivare la carta aggiunta alla mano, i suoi effetti e quelli delle carte con lo stesso nome']],   // Sangan
  80604091: [['Si può usare in qualsiasi momento, anche nel turno dell\'avversario', 'Si può usare solo durante la tua Main Phase o la Battle Phase dell\'avversario']],   // Ultimate Offering
  43586926: [['L\'effetto è obbligatorio', 'L\'effetto è facoltativo'], ['Una volta per Duello per ogni copia', 'Una sola volta per Duello, contando tutte le copie']],   // Twin-Headed Behemoth
  15894048: [['Se è scoperto in Attacco all\'inizio della Battle Phase, deve attaccare per primo e attaccare tutti i mostri dell\'avversario', 'Può attaccare tutti i mostri dell\'avversario, ma non è obbligato. Finché può attaccare, gli altri tuoi mostri non possono farlo']],   // Ultimate Tyranno
  12923641: [['Copre solo i mostri che l\'avversario controllava al momento dell\'attivazione', 'Copre tutti i mostri che l\'avversario controlla al momento della risoluzione'], ['I Segna-Mostro passano in Posizione di Difesa', 'I Segna-Mostro non cambiano posizione']],   // Swords of Concealing Light
  45894482: [['Bersaglia: l\'avversario sceglie il mostro all\'attivazione', 'Non bersaglia: l\'avversario sceglie il mostro alla risoluzione']],   // Gilasaurus
  10248389: [['Con 3 mostri dell\'avversario annulla solo gli effetti attivi o attivati sul Terreno: per esempio, Sangan nel Cimitero funziona', 'Con 3 mostri dell\'avversario annulla anche gli effetti attivati fuori dal Terreno, per esempio nel Cimitero']],   // Cyber Blader
  15341821: [['L\'effetto si può usare più volte per turno', 'L\'effetto si può usare una sola volta per turno, contando tutte le copie'], ['I Segna-Mostro non possono essere offerti per un\'Evocazione tramite Tributo nel turno in cui arrivano', 'Finché controlli i Segna-Mostro, puoi Evocare Specialmente solo mostri di Livello 5 o superiore']],   // Dandylion
  57421866: [['Si può usare più volte per turno', 'Si può usare al massimo due volte per turno'], ['Nessun limite alle Evocazioni Speciali', 'Finché controlli questa carta Evocata Specialmente, dall\'Extra Deck puoi Evocare Specialmente solo mostri Synchro']],   // Level Eater
  93369354: [['Si può usare più volte per turno', 'Si può usare al massimo due volte per turno']],   // Fishborg Blaster
  69015963: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno'], ['Il mostro Fusione mantiene i suoi effetti', 'Gli effetti del mostro Fusione sono annullati fino alla fine del turno dell\'avversario, e il mostro viene bandito quando lascia il Terreno']],   // Cyber-Stein
  // vietate in Edison, ma con un effetto diverso
  82301904: [['Si può usare più volte per turno, attivando anche altre carte', 'Si può usare una sola volta per turno, e in quel turno non puoi attivare altre carte o effetti'], ['I danni contano tutte le carte mandate al Cimitero', 'I danni contano solo le carte mandate al Cimitero dell\'avversario']],   // Chaos Emperor Dragon
  57728570: [['Colpisce anche le carte pescate dall\'avversario per 3 dei suoi turni', 'Colpisce solo la mano e i mostri sul Terreno al momento della risoluzione'], ['L\'avversario può subire danni normalmente', 'L\'avversario non subisce danni fino alla fine del turno successivo'], ['L\'avversario non distrugge carte dal suo Deck', 'L\'avversario può distruggere fino a 3 mostri con 1500 o più ATK nel suo Deck']],   // Crush Card Virus
  40737112: [['La Magia torna in mano subito, quando il mostro viene Evocato', 'La Magia torna in mano durante la End Phase del turno in cui il mostro è stato Evocato'], ['Si può usare più volte per turno', 'Si può usare una sola volta per turno']],   // Dark Magician of Chaos
  32646477: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno'], ['Si può usare in entrambe le Main Phase', 'Si può usare solo durante la Main Phase 1']],   // Dark Strike Fighter
  56570271: [['Si può Evocare Specialmente dal Cimitero anche nel turno in cui ci è finita', 'Non si può Evocare Specialmente dal Cimitero nel turno in cui ci è finita'], ['L\'effetto è obbligatorio e si può usare più volte', 'L\'effetto è facoltativo e si può usare una sola volta per Duello']],   // Destiny HERO - Disk Commander
  17484499: [['Bastano 15 carte nel tuo Cimitero', 'Servono 15 carte nel Cimitero di entrambi i giocatori'], ['Si può attivare più volte per Duello', 'Si può attivare una sola volta per Duello']],   // Exchange of the Spirit
  61740673: [['Si pagano 700 Life Points solo nella tua Standby Phase', 'Si pagano 700 Life Points nella Standby Phase di entrambi i giocatori'], ['Puoi scegliere di non pagare e distruggere la carta', 'Se puoi pagare, sei obbligato a farlo']],   // Imperial Order
  21593977: [['Funziona anche se viene mandata al Cimitero dalla mano o dal Deck', 'Funziona solo se viene mandata al Cimitero dalla Zona Mostri'], ['In quel turno puoi attivare dalla mano quante Trappole vuoi', 'In quel turno puoi attivare dalla mano una sola Trappola']],   // Makyura the Destructor
  83555666: [['Si può attivare in qualsiasi turno', 'Si può attivare solo nel turno dell\'avversario'], ['Bersaglia qualsiasi mostro scoperto', 'Bersaglia solo un mostro dell\'avversario con ATK non superiore ai suoi Life Points'], ['I due giocatori subiscono i danni nello stesso momento', 'Prima subisci i danni tu, poi l\'avversario']],   // Ring of Destruction
  8131171: [['Torna in mano a ogni tua Standby Phase, senza conseguenze', 'Dopo che è tornata in mano, nella End Phase successiva dell\'avversario bandisci un "Sinister Serpent" dal tuo Cimitero']],   // Sinister Serpent
  78010363: [['Si può usare più volte per turno', 'Si può usare una sola volta per turno, contando tutte le copie'], ['La carta aggiunta alla mano si può usare subito', 'Fino alla fine del turno non puoi attivare la carta aggiunta alla mano, i suoi effetti e quelli delle carte con lo stesso nome']],   // Witch of the Black Forest
  // limiti e ruling diversi
  88264978: [['Si può Evocare Specialmente bandendo un Drago più volte per turno', 'Si può Evocare Specialmente in questo modo una sola volta per turno'], ['Ogni copia può usare il suo effetto una volta per turno', 'L\'effetto si può usare una sola volta per turno, contando tutte le copie']],   // Red-Eyes Darkness Metal Dragon
  41006930: [['Ogni copia può usare l\'effetto una volta per turno', 'L\'effetto si può usare una sola volta per turno, contando tutte le copie']],   // Strike Ninja
  12538374: [['L\'effetto si può attivare più volte nella stessa Standby Phase', 'L\'effetto si può attivare una sola volta per turno']],   // Treeborn Frog
  76263644: [['L\'effetto nel Cimitero si può attivare più volte nella stessa Standby Phase', 'L\'effetto nel Cimitero si può attivare una sola volta per turno']],   // Destiny End Dragoon
  25862681: [['Ogni copia può usare i suoi effetti una volta per turno', 'Ogni effetto si può usare una sola volta per turno, contando tutte le copie'], ['La Magia Terreno aggiunta può avere lo stesso nome di quella distrutta', 'La Magia Terreno aggiunta deve avere un nome diverso da quella distrutta']],   // Ancient Fairy Dragon
  9126351: [['Ogni copia può far tornare in mano un mostro, anche se hai già ottenuto l\'Evocazione Normale aggiuntiva', 'Dopo aver ottenuto l\'Evocazione Normale aggiuntiva, le altre copie non possono far tornare in mano un mostro in quel turno']],   // Swap Frog
  68005187: [['Puoi offrire come Tributo il mostro bersagliato, ma non sei obbligato', 'Se offri un mostro come Tributo in quel turno, deve essere quello bersagliato']],   // Soul Exchange
  37742478: [CALCOLO], 85215458: [CALCOLO],   // Honest, Kalut
  70902743: [FLIP], 31305911: [FLIP],         // Red Dragon Archfiend, Marshmallon
  7572887: [DD], 37043180: [DD], 70074904: [DD],   // D.D. Warrior Lady, D.D. Warrior, D.D. Assailant
  69279219: [['Non si può attivare durante il Damage Step', 'Si può attivare anche durante il Damage Step']],   // My Body as a Shield
  29071332: [['Il danno è pari all\'ATK che il mostro aveva sul Terreno, anche se il mostro lascia il Cimitero', 'Il danno è pari all\'ATK del mostro nel Cimitero: se non è più lì, non c\'è danno']],   // Armory Arm
  9748752: [['Nessun danno se il mostro viene bandito per una sua condizione (per esempio Battle Fader)', 'Il danno viene inflitto anche in quel caso']],   // Caius
  26205777: [['Il danno viene inflitto solo se il mostro scartato arriva nel Cimitero', 'Il danno viene inflitto anche se il mostro scartato va altrove, per esempio se viene bandito']],   // Thestalos
  15800838: [['Se l\'avversario non ha la carta dichiarata, ti mostra la mano', 'Se l\'avversario non ha la carta dichiarata, non deve mostrarti la mano']],   // Mind Crush
  43711255: [['La carta dichiarata può ancora essere Evocata Specialmente dal Cimitero, dal Deck o tra le carte bandite, ma poi non può attaccare né usare effetti', 'La carta dichiarata non può essere Evocata in nessun modo'], ['Se era già sul Terreno, il suo effetto nel Cimitero funziona la prima volta', 'Il suo effetto nel Cimitero non si può usare']],   // Prohibition
  89312388: [['Il mostro viene mandato al Cimitero alla risoluzione, solo se Prisma è ancora scoperto', 'Il mostro viene mandato al Cimitero all\'attivazione, come costo']]   // Elemental HERO Prisma
};

/* testi originali in inglese (errata.json è nell'app anche offline). Quello Modern si prende dal motore se è già caricato: segue le errata nuove */
/* carte con lo stesso effetto nei due formati, applicato in modo diverso */
const SOLO_RULING = new Set([80168720, 37742478, 85215458, 70902743, 31305911, 7572887, 37043180, 70074904, 69279219, 9748752, 26205777, 15800838, 89312388]);
const edison = new Map(), modern = new Map();
fetch('errata.json').then(r => r.json()).then(d => {
  for (const i in d.edison) edison.set(+i, d.edison[i]);
  for (const i in d.modern) modern.set(+i, d.modern[i]);
}).catch(e => console.warn('[formati]', e));
const dalMotore = code => { try { return M.info(code); } catch { return null; } };   // null se il motore non è ancora caricato
const DI_OGGI = new Map(Object.entries(M.ED_VERSIONI).map(([o, e]) => [e, +o]));   // versione Edison → carta di oggi
const base = code => { code = +code; if (DIVERSE[code]) return code; if (DI_OGGI.has(code)) return DI_OGGI.get(code); const a = ((dalMotore(code) || {}).data || {}).alias; return DIVERSE[a] ? +a : 0; };

/* riquadro per la scheda: sempre il testo originale di tutti e due i formati, poi le differenze. regole: formato del duello o del deck ('' = non si sa) */
export function diversaHTML(code, regole = '') {
  const o = base(code); if (!o) return '';
  // nel duello conta la versione che c'è davvero (nei replay vecchi può essere quella di oggi anche in Edison)
  const usa = DI_OGGI.has(+code) ? 'edison' : regole, te = edison.get(o) || '', tm = (dalMotore(o) || {}).desc || modern.get(o) || '';
  const uso = f => usa === f ? ' <small>in uso</small>' : '', ora = f => usa === f ? ' ora' : '', br = t => esc(t.trim()).replace(/\r?\n/g, '<br>');
  const testo = (f, n, t) => `<h4>${n}${uso(f)}</h4><p class="fd-testo${ora(f)}" lang="en">${br(t)}</p>`;
  return `<section class="fmtdiff" aria-label="Differenze tra Edison e Modern"><h3>⚖ Edison e Modern</h3>
    ${te ? testo('edison', 'Testo Edison', te) : ''}${tm ? testo('modern', 'Testo Modern', tm) : ''}
    ${SOLO_RULING.has(o) ? '<p class="fd-nota">L\'effetto è lo stesso: cambia solo il ruling.</p>' : ''}
    <h4>Cosa cambia</h4>
    <div class="fd-righe"><b>Edison${uso('edison')}</b><b>Modern${uso('modern')}</b>${DIVERSE[o].map(([e, m]) => `<p class="${ora('edison').trim()}">${esc(e)}</p><p class="${ora('modern').trim()}">${esc(m)}</p>`).join('')}</div></section>`;
}
/* testo stampato all'epoca di Edison ('' se la carta non cambia): nei deck Edison la scheda apre con questo */
export const testoEdison = code => edison.get(base(code)) || '';
/* in duello: testo Edison per le carte che nel motore hanno il numero (e quindi il testo) di oggi. '' = va bene il testo del motore.
   Se cambia solo il ruling e c'è un effetto da evidenziare resta quello del motore, che è uguale e si può colorare */
export const testoDuello = (code, regole, evidenzia) => regole !== 'edison' || DI_OGGI.has(+code) || evidenzia && SOLO_RULING.has(base(code)) ? '' : testoEdison(code);
/* etichetta: porta al riquadro */
export const diversaTag = code => base(code) ? '<button type="button" class="fd-tag" data-fd>⚖ Diversa tra Edison e Modern</button>' : '';
document.addEventListener('click', e => { const b = e.target.closest('[data-fd]'), r = b && b.closest('.sheet-body,.sheet'), s = r && r.querySelector('.fmtdiff'); if (s) s.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
