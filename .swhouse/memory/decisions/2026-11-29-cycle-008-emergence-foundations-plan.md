---
type: decision
instance: astr
cycle: 008
date: 2026-11-29
status: open (awaiting Arbiter, Step 12)
supersedes: none
related:
  - .swhouse/memory/decisions/2026-11-29-cycle-007-superseded-emergent-requirements.md
  - docs/particle-elements/convergenza-sistema-emergente.md
  - .swhouse/memory/decisions/2026-11-29-cycle-008-owner-genetic-search-suggestion.md
---

# Ciclo 008 — Fondamenta, rilevatore emergente, particelle eterogenee (M0+M1+M2)

## Decisione in corso

Avviare la convergenza del laboratorio Particle Elements verso il sistema emergente richiesto
da `integrazione_requisiti_sistema_emergente.md`, in tre milestone:

- **M0** — fondamenta di verifica: hash completo, swap-remove dei legami, cooldown come tempo
  residuo, rimozione dell'impulso fisso alla rottura, `bondK=0` non salta età/rottura, sorteggio
  di formazione per coppia, fail-fast sui non-finiti, registro energetico e della quantità di moto.
- **M1** — rilevatore puro delle fasi (globale e locale, con isteresi), validato su V2 **prima**
  di tarare la dinamica e poi **congelato** con hash di config e sorgenti.
- **M2** — particelle eterogenee: proprietà individuali da distribuzioni con seed (normale
  troncata, uniforme, bimodale, correlazioni di rango via copula), forze di coppia combinate,
  massa individuale, pannello delle distribuzioni.

## Architettura scelta (Approach A — un solo motore)

Un solo `Engine` con parametri globali **costanti** finché un cliente esterno non chiama
`setGlobals()`. Il motore **non conosce le fasi**: `regista.js` (ex `phase.js` ridotto) è la regia
del vecchio prototipo a timeline e vive **fuori** dall'engine; il rilevatore è un **osservatore
puro** (`observe()`, non scrive). Indicazioni di dipendenza a senso unico. La modalità `adaptive`
e i modelli A/B vengono **rimossi**; il Regista conserva il solo comportamento del modello C.

**Ordine di costruzione (riordinato dall'EXPLORER, confermato dal CRITIC):** M0 → popolazione e
massa (M2 senza esperimenti) → M1 con congelamento → Esperimenti A/F. Motivo: il rilevatore va
congelato **dopo** che esiste la popolazione eterogenea che M5 osserverà, altrimenti V2.2 è
validato solo su popolazioni omogenee (F-907 appendice).

## Vincoli di governance (ratificati il 2026-11-29, §7 del documento di convergenza)

| ID | Decisione |
|---|---|
| O-1 | Soglie V2–V6 approvate; V2 è il gate di M1, nessun allentamento |
| O-2 | Nessuna deviazione dalla sequenza F→T→A→W |
| O-3 | 4 fasi ordinate, ~5 s ciascuna |
| O-4 | Feedback debole accettato (non implementato ora) |
| O-5 | Ambito ciclo 008 = M0 + M1 + M2 |

## Perché è importante

Ogni affermazione futura ("questa è Aria", "la transizione è avvenuta per stress") deve essere
verificabile da un osservatore indipendente e da un bilancio energetico. M3–M5 poggiano su dati
affidabili (M0), su un osservatore non circolare (M1) e su una popolazione realmente eterogenea
(M2). Sbagliare qui invaliderebbe tutta la validazione successiva — è lo stesso errore che ha
fatto fermare il ciclo 007, ripetuto su scala più grande.

## Risultato atteso di questo ciclo

Il ciclo consegna **strumenti di misura e specifica costruibile**, non una dimostrazione di
emergenza. **Nessuna parte del ciclo 008 può dichiarare che le fasi emergono:** lo dimostreranno
V3–V6 in M5.

## Riusabilità

- **Riutilizzabile subito:** il pattern "congela l'osservatore prima di tarare la dinamica" e il
  registro a conti indipendenti (vedi `memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md`).
- **Riutilizzabile in M3–M5:** il runner `validate.mjs`, il rilevatore congelato, il pannello
  delle distribuzioni, il registro energetico.
- **Da riprendere:** il suggerimento dell'Owner sulla ricerca dei parametri con algoritmo genetico
  (M5, non ora).