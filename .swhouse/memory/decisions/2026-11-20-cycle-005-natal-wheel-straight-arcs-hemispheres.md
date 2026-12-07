---
type: decision
record: ADR-style
instance: astr
cycle: 005
date: 2026-11-20
title: "Carta natale: archi dritti per quadrato/opposizione, emisferi delle case, layer particelle locale al sito"
status: deferred (cycle 005 outcome DEFERRED; decisions stand)
owner: ARCHITECT/CRITIC (Steps 3/5), recorded by LIBRARIAN (Step 10)
supersedes: none
---

# ADR — Migliorie visive della carta natale (ciclo 005)

**Contesto.** In validazione umana del sito (ciclo 004) l'operatore ha chiesto tre migliorie alla carta
natale: archi dritti per quadrato e opposizione; particelle Acqua/Aria visibili; sfondo a due emisferi.
Vincolo ereditato: **`src/` e `transiti.html` sono congelati** (il PoC non si tocca per una modifica del sito).

## Decisioni

### D-501 — Geometria: il quadrato sono due raggi, l'opposizione un diametro
Il **quadrato** è disegnato come **due segmenti dritti** `M bordoPianeta L (CX,CY)`, uno per pianeta, nel
colore del rispettivo pianeta (niente gradiente su segmenti divergenti): formano 90° al centro.
L'**opposizione** è un **unico segmento** costruito **sull'asse A–B passante per il centro** — così passa
per `(CX,CY)` anche quando i due pianeti stanno su corsie/raggi diversi (vedi errore E-501). Gli altri
aspetti restano **curvi** (Bézier). Il tratteggio distingue il quadrato dalle congiunzioni continue.

### D-502 — Emisferi delle case e l'invariante dell'orizzonte
Lo sfondo è ritagliato al cerchio interno (`r = R_SIGN_IN`) e diviso a `y = CY`: **case 1–6** (sotto)
blu scurissimo; **case 7–12** (sopra) `linearGradient` blu chiaro→verde che parte **dall'orizzonte** e
sale. **Invariante chiave:** la rotazione è ancorata all'Ascendente (`rot = asc` ⇒ `thetaFor(asc,rot)=180`
⇒ Asc a sinistra), quindi l'asse Asc–Disc è **orizzontale** e il taglio a `y = CY` coincide con
l'orizzonte. Se un giorno la rotazione cambiasse, questo taglio andrebbe rivisto.

### D-503 — Il layer particelle è **del sito**, non del PoC
Le particelle Acqua/Aria non erano visibili. Il layer del PoC (`src/fx.js`) è **congelato** e non offre
tinte per-elemento. Scelta: il sito possiede il suo layer (`site/public/js/particles.js`) — come già
possiede la sua vista — con tinte schiarite, **alone scuro** (contrasto su entrambi gli emisferi) e alpha
composito 0,34 (≤ AC-120b 0,35). `core/fx.js` **non è più copiato** dal build. Coerente con D-101
(il client presenta soltanto) e con il criterio già accettato di non spedire codice del PoC non adatto.

### D-504 — Leggibilità sul nuovo sfondo
Sul chiaro i numerali delle case ricevono un **alone scuro** (`paint-order: stroke`) e i pittogrammi un
`drop-shadow` leggero; lo sfondo superiore è tenuto **medio** (non quasi-bianco) per non affossare gli archi.

## Conseguenze
- **Positive:** la carta è più chiara e leggibile; nessun impatto sul calcolo né sul tier gratuito; il PoC
  resta verificabile e congelato.
- **Costo:** ~150 righe duplicate dal PoC `fx.js` (accettato, come per la vista).
- **Rischio residuo:** la resa su browser reali/360 px è `PENDING_HUMAN`.

## Evidenza
- Suite: natal **46/0**, site **70/0**, PoC **36/6/9** (non toccato).
- DOM: `asp-quadrato straight` con `d="… L 500 500"`; un solo `asp-opposizione straight` sulla retta per
  `(500,500)`; `hemi-clip`/`hemi-grad` presenti. Screenshot 1280×720 coerente.
- Reduced-motion: `animName:"none"`, particelle ferme. Console: 0 errori. Errore di ciclo: E-501.

## Cross-references
- Errore: `memory/errors/2026-11-20-cycle-005-opposition-not-through-centre.md`
- Estende: ADR ciclo 004 (D-101 server-snapshot / client presenta), NRC-A-012 (particelle), NRC-H-008.
- Evidenza completa: `.swhouse/cycles/archive/cycle-005.md`