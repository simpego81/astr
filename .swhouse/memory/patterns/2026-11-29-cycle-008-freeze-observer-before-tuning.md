---
type: pattern
instance: astr
cycle: 008
date: 2026-11-29
status: active
tags: [verification, emergence, energy-ledger, circularity]
related:
  - .swhouse/memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md
  - .swhouse/memory/errors/2026-11-29-cycle-008-adversarial-probes.md
  - .swhouse/memory/knowledge/particle-elements-forces.md
---

# Pattern — Congela l'osservatore prima di tarare la dinamica

## Problema che risolve

Se si tarano i parametri della dinamica guardando un rilevatore mentre lo si modifica, la
validazione diventa circolare: "le fasi emergono" significa solo che dinamica e osservatore sono
stati adattati l'uno all'altro. È l'errore che ha fatto fermare il ciclo 007.

## Regola

1. **Costruisci l'osservatore, validalo contro una verità esterna e congelalo** (hash di config
   **e** sorgenti) **prima** di qualunque esperimento sulla dinamica.
2. **Valida l'osservatore sullo stato che dovrà osservare.** Se il congelamento avviene su
   popolazione omogenea ma l'osservatore poi guarderà popolazione eterogenea, la validazione non
   si trasferisce (caso F-907). Genera la popolazione **prima** di congelare.
3. **Non far leggere all'osservatore i parametri della regia.** Normalizzare con il rumore o un
   parametro che cambia per fase equivale a dire all'osservatore la fase vera. Usa scale fisse
   (es. `T_ref` meccanica), calcolate una volta dalla configurazione costante.
4. **Congelamento a prova di codice:** l'hash deve coprire anche i sorgenti dell'osservatore, non
   solo il file di configurazione (altrimenti basta cambiare una costante nel codice — D-803).
5. **Seed di taratura separati dai riservati**, con report append-only: un secondo run sui
   riservati dopo un ritocco è taratura occulta (D-805).

## Pattern complementare — Registro energetico a conti indipendenti

Il bilancio `ΔE = lavoro − dissipazione` con residuo < 2% **non deve** essere tautologico:

- ogni conto in entrata/uscita si calcola con una **formula indipendente** dal residuo
  (es. dissipazione `Σγ·m·v²·dt`; rumore `Σm·v·ξ + ½m·ξ²`), non "per differenza";
- l'errore dell'integratore è un conto **separato**, che deve dimezzarsi dimezzando `dt`
  (se non scala, è energia non contabilizzata);
- una prova con **energia iniettata di proposito** deve far fallire il gate;
- il denominatore del residuo relativo è l'energia meccanica media della finestra, non
  `Σ|flussi|` (che in condizioni rumorose diluirebbe il residuo — F-903).

## Lezioni dai difetti riprodotti nel ciclo 008

- **Un vincolo con un'eccezione è aggirabile.** `kAtt < 0,6·kRep` era controllato solo se
  `kRep > 0`: con `kRep=0` metà popolazione collassa e il criterio globale (raggio di girazione)
  non lo vede. Verificare il vincolo **senza eccezioni** e sul **caso peggiore** delle
  distribuzioni; riportare anche un indicatore **locale** (`overlap`), non solo globale.
- **I limiti di parametro presuppongono l'uniformità.** Il limite di `bondK` presuppone massa 1;
  con massa individuale piccola il metodo diventa instabile (`ω·dt > 2`). Ogni limite numerico va
  rivalutato sul caso peggiore dopo aver introdotto l'eterogeneità.
- **I contatori che crescono col tempo sono orologi.** Un test di ripresa con orologio azzerato
  deve traslare **tutti** i contatori monotoni, non solo `t` e `step` (D-804).
- **Un test di uguaglianza può passare per vuoto.** Ogni test "A == B" (rilevatore acceso/spento,
  hash invariato) ha bisogno di un **controllo positivo gemello** che deve fallire (D-813).