---
type: pattern
id: P-027-DEPLOY
cycle: 027
date: 2026-12-07
title: "Un deploy che non si rilegge non e' un deploy verificato; e non far entrare l'automazione dentro il dominio applicativo"
---
- **Leggi indietro cio' che hai pubblicato.** Dopo il caricamento dei file, riscaricali dalla destinazione e confronta gli
  **hash** con il manifest di build. Un deploy "riuscito" senza rilettura e' un'ipotesi, non un fatto (stesso principio di
  P-023-BENCH applicato al rilascio).
- **Il canale di pubblicazione non deve poter toccare i dati.** Tieni i file dell'app e i dati di runtime in posti diversi;
  escludi i dati dal sincronizzamento. Un deploy non deve mai poter cancellare lo stato.
- **L'automazione non entra nel dominio applicativo.** Se il prodotto ha una sua logica di stato, l'automazione di build/deploy
  sta **fuori**: costruisce, controlla il codice, copia. Non diventa un attore del dominio (nel ciclo 025 un "arbitro" in CI
  era entrato nel GA e il ciclo 026 l'ha rimosso). Regola: *build/deploy provano il codice, non prendono decisioni di prodotto*.
- **Meno fiducia in terzi:** preferisci strumenti presenti sull'ambiente (es. `curl` per FTPS) ad azioni di terze parti da
  fidare; con le azioni, pinna a SHA e `permissions: {}`.
- **Verificato nel ciclo 027:** pipeline `deploy.yml` (build + test come controllo di qualita' + FTPS + rilettura con hash), dati
  esclusi, nessun workflow che esegua la ricerca.
- **Correzione del ciclo 027:** l'automazione **puo'** verificare il sito se usa un **vero motore browser** (Playwright + Firefox);
  il controllo anti-bot blocca solo i client che non eseguono JavaScript (`curl`, HTTP semplice). Quindi la verifica del rilascio
  puo' essere automatica senza far entrare il dominio applicativo nell'automazione: e' un test, non un attore.
