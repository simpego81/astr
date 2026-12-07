# Validazione visiva — come funziona (sintesi operativa)

**Ambito:** laboratorio Particle Elements (`lab/`). **Regola guida:** il **risultato visivo è il
criterio di accettazione di primo livello**; i numeri servono a *spiegare e diagnosticare*, non a
sostituire il giudizio. Un indicatore alto **non** significa "fatto".

---

## 1. Il ciclo (6 passi)

```
acquisisci → misura → guarda → testa alla cieca → giudica → decidi
```

| Passo | Cosa faccio | Strumento |
|---|---|---|
| 1. Acquisizione | Catturo **frame** delle 4 fasi e delle 4 transizioni con protocollo **identico** (stesso canvas, stessa inquadratura, stessa palette) | `node lab/tools/capture.mjs` |
| 2. Misurazione | Calcolo indicatori di supporto per fase e transizione (proxy) | `node lab/tools/baseline.mjs` |
| 3. Osservazione | **Guardo davvero** i frame e descrivo cosa vedo (non solo i numeri) | lettura dei PNG |
| 4. Test cieco | Riguardo i frame **senza etichetta** e provo a nominare la fase | `frames/labels.json` tenuto separato |
| 5. Giudizio | Do un punteggio 0–1 per fase/transizione + difetto principale + confidenza | `evidence-010/visual-evaluation.md` |
| 6. Decisione | Confronto visivo ↔ proxy; se concordano, la diagnosi è affidabile | report |

Il passo 3–5 lo fa **lo stesso modello** che scrive la dinamica: è un rischio di **auto-valutazione
compiacente**. Per questo il passo 6 richiede sempre il **giudizio umano**.

---

## 2. Perché i frame sono comparabili

- Stesso file, stessa risoluzione (**960×540**), stesso momento del ciclo (**secondo ciclo**, stato
  assestato), presi al **centro** di ogni fase e di ogni transizione.
- La pagina è deterministicamente avanzata a un tempo **t** via `#selftest&t=<sec>` (nessun `rAF`),
  poi il browser fa uno screenshot: **stessa scena, stesso framing** per ogni fase.

## 3. Le rubriche (cosa guardo per fase)

| Fase | Cosa deve comunicare | Indicatori di supporto |
|---|---|---|
| **Fuoco** | espansione, dispersione, agitazione | crescita di `rgRatio`, `radialVel`, `meanKE`, nessuna fuga |
| **Terra** | condensazione, cluster, legami | `rgRatio` in calo, `clustersGte3`, `formedPerSec`, `meanSpeed` in calo |
| **Aria** | attrazione **selettiva**, cluster mobili, trasferimento del moto | `clusterMobility`, `clusterCoherence`, `velocityAlign`, ricambio legami |
| **Acqua** | rete persistente **ma viva** | `largestFraction`, `meanBondAge`, micro-moto, deformazione; **penalizzo** congelato o griglia rigida |

Vincoli anti-scorciatoia: Aria **non** è "veloce" (richiede coerenza); Acqua **non** è "ferma".

## 4. Punteggio e gate

- Ogni fase ha **più criteri**; il suo punteggio è la loro media, entro [0,1].
- **Soglia minima obbligatoria per fase** (`PHASE_FLOOR = 0.5`): è un **gate**, non una pendenza.
  Nessuna fase può essere compensata da un'altra.
- Poi: transizioni, ciclo completo, robustezza tra seed, penalità (fughe, collasso, immobilità,
  griglia rigida).
- **Importante:** le costanti della fitness sono di **calibrazione dell'ottimizzatore**, non gate di
  progetto. Abbassarle non rende verde un target approvato.

## 5. Chi decide cosa

| Ruolo | Compito |
|---|---|
| Indicatori (proxy) | diagnosticano e guidano la ricerca |
| Valutatore multimodale (stesso modello) | descrive difetti; **non** promuove (rischio §13) |
| **Committente umano** | **approva** la qualità artistica (gate finale) |

## 6. Cosa questa validazione **non** garantisce

- Un frame **non** giudica una **transizione** (serve una clip).
- Il valutatore multimodale qui **coincide** con l'autore della dinamica.
- Il budget di ricerca può **overfittare** i seed di screening: per questo la promozione richiede
  seed **mai usati** e il rispetto del pavimento di fase.

---

## 7. Comandi

```
node lab/tools/capture.mjs     # frame comparabili → .swhouse/cycles/evidence-010/frames/
node lab/tools/baseline.mjs    # indicatori per fase/transizione + elenco dei criteri falliti
node lab/tools/optimize.mjs    # ricerca (screening) + validazione su seed riservati
node lab/tools/dashboard.mjs   # lab/dashboard.html
```

**Esito corrente (ciclo 010):** Fuoco non si espande; **Aria ≈ Acqua** (nessun cluster mobile).
Difetto principale: **Aria**. Decisione richiesta al committente: calibrazione o modifica di modello.