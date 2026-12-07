---
type: error
cycle: 014
date: 2026-12-02
title: "Un termine inerte (nucleo nel rapporto a/r del rilevatore) diventa attivo; e il rimedio del collasso peggiora V0.4 constant"
occurred_at: "2026-12-01/02"
what_was_attempted: >
  Attivare EXCL_CORE=10 insieme a kAtt x0.25 per riportare le tre metriche di sim sotto soglia
  (C1 del ciclo 013), senza toccare le soglie dei test.
what_was_observed: >
  (1) detector.test.mjs 17/2: le fixture V2.1 Terra (mu=0,665) e Aria (mu=0,629) scendono sotto 0,7.
  Causa: detector.js:191 sommava pc[5]*u^2 al denominatore del rapporto attrazione/repulsione; con il
  nucleo a 0 (al congelamento del ciclo 011) quel termine era nullo, ora non piu'. Cause e' stata
  rimossa con decisione dell'Owner (D-014-DET) -> detector 19/0, configHash bceeaf72 invariato.
  (2) V0.4 caso constant: da <2% (ciclo 013) a 5,8-8,0% (RED). Il residuo scala con dt (12,4 -> 6,2 ->
  3,4%): errore d'integrazione del nucleo rigido a dt=1/240.
cycle: 014
root_cause: >
  (1) Un valore nullo in fase di test non equivale a un meccanismo assente: pc[5]=0 rendeva il termine
  inerte, non rimosso. Attivare il nucleo ha attivato il termine, cambiando il comportamento di un
  modulo dichiarato "congelato" pur con CONFIG invariato.
  (2) Un rimedio che aumenta la rigidita' (exclK=240) peggiora la conservazione dell'energia a dt
  invariato; il costo non era stato preventivato.
resolution: >
  (1) D-014-DET: ripristinata la semantica congelata (rep += pc[0]*uu). Registrare la deviazione degli
  sourceHashes nel freeze V2.5; non un nuovo freeze (CONFIG invariato).
  (2) Dichiarato come condizione aperta (V0.4 constant): misurare il candidato meno rigido
  (EXCL_CORE=6, kAtt x0,1) e/o valutare dt piu' piccolo.
lesson: >
  Prima di attivare un meccanismo, cercare i punti che lo leggono e che erano "inerti perche' nullo".
  Dopo un rimedio, ri-misurare TUTTI i target che la fisica tocca: chiudere un gate non autorizza a
  ignorarne un altro.
---

# Errori del ciclo 014

Due fatti distinti, entrambi emersi attivando il nucleo di esclusione:

1. **Termine inerte divenuto attivo** — `detector.js:191` (rapporto a/r). Vedi sopra. Risolto (D-014-DET).
2. **Regressione V0.4 `constant`** — da <2% a 5,8–8,0%, scala con `dt`. **Aperto** (condizione del ciclo).

Entrambi sono lo stesso schema: *un cambiamento di fisica rompe un controllo che sembrava indipendente* —
il rilevatore «congelato» e il gate energetico V0.4.
