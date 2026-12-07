---
occurred_at: 2026-12-03, ciclo 020, Step 7 self-test
what was attempted: prima esecuzione di verify-page --live (modo #galive nuovo)
what was observed: 7 PASS / 1 FAIL sul check DEC-1a ("nothing is applied at start") — ma il comportamento
  della pagina era CORRETTO (etichetta "in attesa della prima generazione…", nessuna applicazione a gen 0):
  il FAIL veniva dal dump: `started.appliedGen` era letto quando l'oggetto resL veniva costruito, cioè A FINE
  corsa (gen 3), non al momento dell'evento 'started'
cycle: 020
root cause: il valore era incorporato nella costruzione dell'oggetto dump invece di essere catturato al
  momento dell'evento che doveva dimostrare (snapshot ritardato di uno stato vivo)
resolution: catturare `startedAppliedGen = ctlL.info().appliedGen` immediatamente dopo l'handle dell'evento
  'started' e usarlo nel dump; seconda esecuzione 8/8
lesson: quando un dump registra lo stato di un evento passato, catturare il valore ALL'EVENTO, non alla
  serializzazione — altrimenti il test misura lo stato finale e attribuisce il difetto alla pagina sbagliata.
  Nota operativa correlata: eseguire --dom e --live in concorrenza fa andare i due browser headless in timeout
  per contesa (eseguire in serie); non è un difetto del codice.
---
