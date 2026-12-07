# Ciclo 010 — Valutazione visiva (M2 / §5.2)

**Valutatore:** Visual Evaluator (istanza multimodale). **Nota di governo:** lo stesso modello
interpreta piu ruoli (§13); questa auto-valutazione e mitigata dal giudizio umano richiesto (§5.3,
§10.5) e dal test cieco (§5.4). Non e una dichiarazione di qualita artistica.

**Protocollo (comparabile, §5.1):** render identico, `960x540`, `lab/particle-elements.html`,
fotogrammi presi al **centro** di ciascuna fase e di ciascuna transizione del **secondo ciclo**
(stato assestato), via `#selftest&t=<sec>` deterministico.
Comando: `node lab/tools/capture.mjs`. File: `frames/` + `frames/labels.json`.

## Punteggi (0–1) per fase

| Fase | Riconoscibile senza etichetta | Evidenza visiva | Difetto piu importante | Confidenza |
|---|---|---|---|---|
| **Fuoco** | 0.4 | Nuvola arancione con aloni, particelle separate, nessun legame; trama **clumpy** | Non legge come **espansione/repulsione** da stato compatto; il campo resta in parte vuoto | media |
| **Terra** | 0.6 | Rete di legami gia estesa con aggregati ambrati | L'aggregazione appare **gia completa**: poco "in formazione" | media |
| **Aria** | 0.35 | Mesh connessa, abbastanza uniforme | **Nessun cluster mobile percepibile, nessuna selezione**: sembra una maglia statica | media |
| **Acqua** | 0.5 | Rete persistente e diffusa | **Quasi indistinguibile da Aria**; non si vedono tensioni/deformazioni locali | media |

## Transizioni

- **Fuoco→Terra:** non verificata in modo affidabile da un singolo frame; la fase Terra appare gia
  satura di legami, quindi il passaggio potrebbe non essere graduale. Da rivedere come clip.
- **Terra→Aria:** coerente con il `P8 FAILED` del ciclo 006: la distinzione tra aggregazione stabile
  e cluster dinamici non e visivamente evidente.
- **Aria→Acqua:** le due rese sono **simili**: transizione poco leggibile.
- **Acqua→Fuoco:** non valutabile da un frame; da rivedere come clip.

## Test cieco (§5.4)

Mostrando i quattro fotogrammi **senza etichetta**, la coppia **Aria/Acqua** non e distinguibile con
confidenza; Fuoco e Terra sono parzialmente separabili (Terra mostra legami, Fuoco no). Questo
**conferma quantitativamente** la bassa `coherence`/`churn` di Aria e il `lowChurn` di Acqua
calcolati dalla baseline: il difetto non e solo percettivo, ha una causa nella dinamica.

## Diagnosi (§8)

- **Fuoco (Caso A, calibrazione):** repulsione/rumore della fase vanno resi espansivi (la dinamica
  possiede gia la repulsione). → ottimizzare `kRep`, `noise`, `damping` di Fuoco.
- **Aria (Caso B, possibile modello):** la selezione e il **trasferimento del moto** tramite legami
  sono deboli; le misure (`clusterMobility`, `velocityAlign`, `clusterCoherence`) sono basse. Il
  modello attuale **potrebbe non possedere** il meccanismo; da valutare una modifica strutturale
  (interazione selettiva dipendente dallo stato / trasferimento del moto), con approvazione umana.
- **Acqua (Caso A/B):** persistenza e deformazione da calibrare; la griglia troppo uniforme suggerisce
  legami troppo rigidi o stress assente.

## Suggerimento per il prossimo ciclo

1. Calibrazione mirata di **Fuoco** (espansione) e **Terra** (formazione graduale).
2. Verifica clip completa delle **transizioni** (non solo frame).
3. Valutazione umana dell'Owner sui fotogrammi (checkpoint §5.3).