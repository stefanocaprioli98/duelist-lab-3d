/* Regole Firestore delle sfide tra amici (firestore.rules), provate sull'emulatore ufficiale: chi può e chi non può.
   Uso: con l'emulatore acceso (tests/LEGGIMI-emulatore.md)   node tests/regole-sfide.mjs */
const B = 'http://127.0.0.1:8080/v1/projects/combo--lab/databases/(default)/documents';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const tok = u => `${b64({ alg: 'none' })}.${b64({ sub: u, user_id: u, aud: 'combo--lab', iss: 'https://securetoken.google.com/combo--lab', iat: 1, exp: 4e9, firebase: { sign_in_provider: 'password', identities: {} } })}.`;
const val = v => typeof v === 'string' ? { stringValue: v } : typeof v === 'number' ? { integerValue: v } : typeof v === 'boolean' ? { booleanValue: v } : Array.isArray(v) ? { arrayValue: { values: v.map(val) } } : { mapValue: { fields: campi(v) } };
const campi = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, val(v)]));
const chiedi = async (chi, url, method = 'GET', body) => (await fetch(url, { method, headers: { ...(chi && { Authorization: 'Bearer ' + (chi === 'owner' ? 'owner' : tok(chi)) }), 'content-type': 'application/json' }, body: body && JSON.stringify(body) })).status;
const NOME = 'projects/combo--lab/databases/(default)/documents/';
/* scrittura; ora: campi con l'ora del server; crea: solo se non c'è ancora */
const scrivi = (chi, p, o, { ora = [], maschera, crea } = {}) => chiedi(chi, B + ':commit', 'POST', { writes: [{ update: { name: NOME + p, fields: campi(o) }, ...(maschera && { updateMask: { fieldPaths: maschera } }), ...(ora.length && { updateTransforms: ora.map(fieldPath => ({ fieldPath, setToServerValue: 'REQUEST_TIME' })) }), ...(crea !== undefined && { currentDocument: { exists: !crea } }) }] });
const elenca = (chi, uid) => chiedi(chi, B + ':runQuery', 'POST', { structuredQuery: { from: [{ collectionId: 'sfide' }], where: { fieldFilter: { field: { fieldPath: 'users' }, op: 'ARRAY_CONTAINS', value: val(uid) } } } });
let male = 0; const prova = async (t, si, p) => { const s = await p, ok = si ? s === 200 : s === 403; console.log(ok ? 'OK  ' : 'MALE', t, s); if (!ok) male++; };
await chiedi('owner', 'http://127.0.0.1:8080/emulator/v1/projects/combo--lab/databases/(default)/documents', 'DELETE');
await scrivi('owner', 'friendships/anna_bruno', { users: ['anna', 'bruno'], status: 'accepted' });
await scrivi('owner', 'friendships/anna_carlo', { users: ['anna', 'carlo'], status: 'pending' });
const R = 'sfide/anna_bruno_ABCDEFGH', nuova = (a, b) => ({ users: [a, b], h: { app: 'x' } }), at = { ora: ['at'] };
await prova('sfida a un amico', true, scrivi('anna', R, nuova('anna', 'bruno'), at));
await prova('anche dal verso opposto', true, scrivi('bruno', 'sfide/bruno_anna_ABCDEFGH', nuova('bruno', 'anna'), at));
await prova('sfida con amicizia non accettata', false, scrivi('anna', 'sfide/anna_carlo_ABCDEFGH', nuova('anna', 'carlo'), at));
await prova('sfida a uno sconosciuto', false, scrivi('anna', 'sfide/anna_dario_ABCDEFGH', nuova('anna', 'dario'), at));
await prova('sfida a nome di un altro', false, scrivi('bruno', 'sfide/anna_bruno_ZZZZZZZZ', nuova('anna', 'bruno'), at));
await prova('nomi diversi da quelli della stanza', false, scrivi('anna', 'sfide/anna_bruno_YYYYYYYY', nuova('anna', 'carlo'), at));
await prova('senza accesso', false, scrivi('', 'sfide/anna_bruno_XXXXXXXX', nuova('anna', 'bruno'), at));
await prova('l\'amico legge', true, chiedi('bruno', `${B}/${R}`)); await prova('un estraneo non legge', false, chiedi('carlo', `${B}/${R}`));
await prova('elenco delle mie', true, elenca('bruno', 'bruno')); await prova('elenco di un altro', false, elenca('carlo', 'bruno'));
await prova('l\'amico scrive la sua parte', true, scrivi('bruno', R, { g: { deck: 'd' } }, { maschera: ['g.deck'] }));
await prova('l\'amico non tocca quella di chi sfida', false, scrivi('bruno', R, { h: { resa: true } }, { maschera: ['h.resa'] }));
await prova('chi sfida non tocca quella dell\'amico', false, scrivi('anna', R, { g: { resa: true } }, { maschera: ['g.resa'] }));
await prova('un estraneo non scrive', false, scrivi('carlo', R, { g: { deck: 'x' } }, { maschera: ['g.deck'] }));
await prova('una scelta', true, scrivi('anna', R + '/mosse/0', { u: 'anna', t: ['a', 'b'] }));
await prova('una scelta non si cambia', false, scrivi('anna', R + '/mosse/0', { u: 'anna', t: ['c'] }));
await prova('una scelta a nome dell\'altro', false, scrivi('anna', R + '/mosse/2', { u: 'bruno', t: ['a'] }));
await prova('un estraneo non aggiunge scelte', false, scrivi('carlo', R + '/mosse/3', { u: 'carlo', t: ['a'] }));
await prova('un estraneo non legge le scelte', false, chiedi('carlo', `${B}/${R}/mosse/0`)); await prova('l\'amico sì', true, chiedi('bruno', `${B}/${R}/mosse/0`));
await prova('un estraneo non cancella', false, chiedi('carlo', `${B}/${R}`, 'DELETE'));
await prova('l\'amico cancella scelte', true, chiedi('bruno', `${B}/${R}/mosse/0`, 'DELETE')); await prova('e stanza', true, chiedi('bruno', `${B}/${R}`, 'DELETE'));
process.exit(male ? 1 : 0);
