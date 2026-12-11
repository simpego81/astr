---
type: decision
id: D-034-MODEL
date: 2026-12-11
cycle: 034
title: "Mappatura dei modelli per ruolo: qualita' dove l'errore costa, costo basso dove si misura (istanza astr)"
status: active — ordine dell'Owner; verifica programmata (v. sotto)
ordered_by: Owner, in sessione
supersedes: D-032-MODEL (`memory/decisions/2026-12-08-modelli-unici-per-ruolo.md`) — cessa per SUPERSESSIONE, non per verifica
keywords: [model mapping, roles, cost ordinal, family independence, opposed pairs, supersession, D-032-MODEL, probe-2]
---

# D-034-MODEL — Rimappatura dei modelli per ruolo

## Decisione

L'Owner ha ordinato (2026-12-11) di rimappare i modelli sui ruoli bilanciando qualita' di ragionamento e costo.
La nuova assegnazione e' in `.swhouse/instance.yaml` (12 ruoli, ciascuno con motivo e puntatore di evidenza o
assunzione dichiarata). Sintesi:

| Fascia (costo ORDINALE assunto) | Ruoli |
|---|---|
| 4 (alto) | ARCHITECT, ARBITER — `claude-opus-5-5#high` |
| 3 | CRITIC (Kimi-K3.1-Pro), DESTROYER (gpt-6.1-terra#high), BUILDER e COORDINATOR (sonnet-5-5) |
| 2 | EXPLORER (FW-GLM-5.3) |
| 1 (basso) | OPTIMIZER (FW-GLM-5.3-Flash), SCIENTIST e EVOLUTION_MASTER (DeepSeek-V4.1-Flash), LIBRARIAN e PRODUCT_OWNER (haiku-5-5) |

Le coppie contrapposte ARCHITECT/CRITIC, BUILDER/DESTROYER, BUILDER/SCIENTIST sono su famiglie diverse (AC-3408).

## Supersessione (R-008, R-004)

D-032-MODEL (tutti i ruoli su `agw/DeepSeek-V4.1-Flash`) **cessa per ordine dell'Owner**, non per la verifica che
prevedeva (due cicli M/F con Step 5 e 6). Quella verifica NON e' mai stata eseguita; non si dichiara ne' superata ne'
fallita. Il suo contenuto resta leggibile nel file originale. Tabella in `rules.md`, riga D-032-MODEL, e
`metrics/summary.yaml` aggiornati nello stesso ciclo.

## Evidenza e limiti (R-001, R-003)

- Probe-1 (ciclo 032): `.swhouse/cycles/evidence-032/model-probe.md`. Probe-2 (ciclo 034):
  `.swhouse/cycles/evidence-034/model-probe-2.md`, sezione Risultati.
- **n=1 per modello; il giudice e' chi ha scritto la verita'; la verita' (T1-T4) viene dal Destroyer.** Le differenze di un
  punto non provano superiorita'. Il probe-2 dice che nessun modello economico e' misurabilmente sotto i costosi su
  questo compito; non dice che siano equivalenti in generale.
- **Il costo non e' misurato:** `tools.opencode.models` restituisce `cost: []` per `agw/*`. I livelli 1-4 sono ordinali,
  dedotti dalla famiglia e dalla taglia nel nome. **Se l'Owner ha i prezzi, la colonna va ricontrollata.**
- Dato di processo del ciclo 034 (Step 3-6 su quattro famiglie): Critic 9 finding NEW, Destroyer 2 CRITICI NEW
  (`cycles/archive/cycle-034.md`, Step 5-6). E' la prima misura di diversita' di famiglia dal 032.
- gemini-4-neon: errore di schema degli strumenti (`Unknown name "exclusiveMinimum"`): inutilizzabile con questo harness.

## Rischi dichiarati

1. ARBITER e ARCHITECT sulla stessa famiglia (Anthropic): compensazione = l'Arbiter riesegue almeno un numero decisionale.
2. DESTROYER: a `medium` ha prodotto 1 punto con 1 falso nel probe-2; usare `high` e far verificare dal Coordinator ogni
   `file:riga` prima che diventi finding.
3. Per COORDINATOR e gli Step inline (1, 2, 7, 10) il modello e' quello con cui l'Owner avvia la sessione: la mappatura
   e' una raccomandazione d'avvio. Nel ciclo 034 la sessione girava su `claude-sonnet-5-5`.
4. SCIENTIST e EVOLUTION_MASTER su un modello economico: assunzione che il lavoro sia di misura/conteggio. Il
   controllo e' che l'output grezzo sia in `evidence-NNN/`.

## Verifica programmata (R-004)

- Ciclo target: **primi due cicli M/F successivi al 034 che eseguono Step 5 E Step 6 con questa mappatura**; se non
  arrivano entro il ciclo 038, valutazione parziale scalata all'Owner.
- Criterio keep (misurabile): in ciascuno dei due cicli, Critic E Destroyer producono almeno un finding reale
  (verificato dal Coordinator su file:riga) assente dallo Step 3, **e** nessun finding falso del Destroyer sopravvive
  alla verifica del Coordinator. Altrimenti: rimappare il ruolo che ha fallito.
- Costo: se l'Owner fornisce i prezzi, ricalcolare la colonna e riesaminare le fasce.
