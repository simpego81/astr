---
type: decision
id: D-030-PUBLISHCLIENT
cycle: 030
date: 2026-12-08
title: "Il client di simulazione Lab3D viene pubblicato sul sito (astropeg.page.gd/lab3d.html); la decisione rinviata dal ciclo 027 viene presa dall'Owner"
status: accepted
---

# Context

Il ciclo 027 aveva creato la pipeline di deploy ma pubblicato **solo una landing segnaposto**, rinviando
esplicitamente la pubblicazione del tool di ricerca "finche' l'Owner non lo decide". Verificato il
2026-12-08: `deploy/assemble.mjs` copiava **solo** `deploy/htdocs/`, quindi in `dist/` c'era una sola
pagina e **nessuno** poteva fare simulazioni dal sito. L'Owner ha chiesto che il sito fosse usufruibile.

# Decision

- La pipeline di deploy **pubblica il client costruito** `lab3d/lab3d.html` come **`/lab3d.html`**
  (file singolo autosufficiente: nessuna risorsa esterna, nessuna rete, worker da Blob, WebGL2).
- `deploy/assemble.mjs` e' l'**unica fonte** di "cosa si pubblica" (landing + client) e scrive il manifest;
  **fallisce** se il client non e' stato costruito.
- Nuovo gate **`deploy/check.mjs`** (eseguito in CI **prima** dell'upload): il client e' presente, la landing
  lo **linka**, il client contiene il marcatore `lab3d-engine/2` e l'hook `#selftest`, ogni file combacia col
  manifest. Un client mancante/vecchio rende il deploy **rosso**, non silenzioso.
- La landing **invita** ad aprire il client e **dice la verita'**: le simulazioni girano **nel browser di chi
  visita**; la condivisione su server e la dashboard **non sono ancora online**.

# Consequences / limits (dichiarati)

- Cio' che il visitatore puo' fare **oggi**: aprire `https://astropeg.page.gd/lab3d.html` e vedere il GA
  girare nel proprio browser (una simulazione alla volta, vista in diretta), senza installare nulla e senza
  inviare dati.
- Cio' che **non** e' incluso: gli **endpoint HTTP/MySQL**, l'**autenticazione dei contributori**, la
  **dashboard** e l'**aggregazione dei risultati** (il server esiste come *algoritmo* PHP — D-028-SERVERGA —
  non come servizio). Sono i cicli successivi.
- **Follow-up C-3001:** avviso per dispositivi senza WebGL2 (il client richiede WebGL2). **C-3002:** H-013
  (pool nel browser reale) resta esonerato dall'Owner; la pubblicazione offre l'occasione di osservarlo con
  un motore reale, ma non lo riapre formalmente.

# Cross-references

D-026-DEPLOYONLY (GitHub solo deploy), D-028-SERVERGA (il server e' un algoritmo, non un servizio),
D-029-EXACTV1 (il client pubblicato e' il motore esatto), ciclo 027 (deploy/ creato, landing rinviata),
AC-2609 (nessun workflow esegue la ricerca). NRC: A-033 aggiunto. Matrice: L3-12.
