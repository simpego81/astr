occurred_at: 2026-11-29 (ora locale non rilevata)
what was attempted: leggere `software-house-ai/agents/03-architect.md` seguendo il numero dello step 3
what was observed: file non trovato; la directory contiene `01-architect.md` (numero dell'agente, non dello step)
cycle: 007
root cause: numerazione degli agenti diversa dalla numerazione degli step nel protocollo
resolution: leggere `software-house-ai/agents/01-architect.md`
lesson: verificare i nomi effettivi degli agenti prima di costruire il percorso dal numero dello step

follow-up: la ricerca glob `software-house-ai/agents/*architect*` non ha restituito file pur
  essendoci `01-architect.md` (osservato elencando la directory); la ricerca non è stata usata
  come prova di assenza. Causa del mancato match del glob non diagnosticata.

---
occurred_at: 2026-11-29 (ora locale non rilevata)
what was attempted: leggere `lab/src/render/snapshot.js` assumendo che lo snapshot fosse accanto al renderer
what was observed: file non trovato; l'elenco delle sorgenti mostra `lab/src/sim/snapshot.js`
cycle: 007
root cause: percorso inferito anziché verificato; lo snapshot appartiene al core della simulazione
resolution: leggere `lab/src/sim/snapshot.js`
lesson: verificare i percorsi effettivi prima di assumere la collocazione di un modulo
