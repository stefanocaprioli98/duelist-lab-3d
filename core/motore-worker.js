/* Duelist Lab 3D · corsia separata (Web Worker) dove la CPU Difficile prova le sue alternative
   ("duelli ombra") senza bloccare animazioni e tocchi sulla pagina.
   Copia di duel-worker.js di Duelist Lab v141: sql.js arriva dalla copia locale (vendor/), il motore da motore.js. */
importScripts('../vendor/sqljs/sql-wasm.js');

let mod = null, ready = null;
self.onmessage = async e => {
  const m = e.data;
  if (m.type === 'boot') {
    ready = import('./motore.js').then(x => { mod = x; return mod.workerBoot(m); })
      .then(() => { self.postMessage({ type: 'ready' }); }, err => { self.postMessage({ type: 'error', msg: String((err && (err.stack || err.message)) || err) }); throw err; });
    return;
  }
  if (m.type === 'sim') {
    try { await ready; } catch { return self.postMessage({ id: m.id, error: 'avvio fallito' }); }
    try { self.postMessage({ id: m.id, scores: mod.workerSim(m.job) }); }
    catch (err) { self.postMessage({ id: m.id, error: String((err && err.message) || err) }); }
  }
};
