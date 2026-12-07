---
type: decision
instance: astr
cycle: 007
date: 2026-11-29
title: "Particle Elements: ciclo 007 interrotto; le fasi diventano stime emergenti, non comandi"
status: active (proposta di piano, soglie in attesa di ratifica dell'Owner)
supersedes: criteri AC-701…AC-712 del ciclo 007
---

# Ciclo 007 SUPERSEDED dall'integrazione dei requisiti

**Contesto.** Dopo lo Step 6 l'Owner ha interrotto il ciclo 007, dedicato a ritarare Terra→Aria
dentro la timeline, e ha fornito `integrazione_requisiti_sistema_emergente.md`. Il documento
prevale sulla specifica principale per i punti che tratta.

**Decisioni:**
1. Il motore attuale, basato su quattro preset globali pilotati da un timer, è **insufficiente**
   (integrazione §13). Si mantiene l'infrastruttura (RNG, griglia, pool dei legami, build,
   test); si rivede il modello dinamico.
2. La fase è un **output** di un rilevatore puro, validato e congelato **prima** di tarare la
   dinamica. Questo evita la circolarità tra osservatore e osservato.
3. La validazione dell'emergenza (V0–V7) richiede regole stazionarie e assenza di orologio
   nascosto (test con ripristino dello stato a clock azzerato). Richiede anche controlli
   positivi e negativi del rilevatore, la grammatica F→T→A→W→F, precedenze causali per ogni
   transizione, modelli nulli N1–N7 e un parametro d'ordine anti-sincronizzazione dei cicli.
4. Le soglie sono **proposte**: sono dell'Owner. Lezione del ciclo 007: un PRODUCT OWNER aveva
   fissato soglie mai confermate, e queste avevano spostato il requisito.

**Ratifica dell'Owner (2026-11-29, stessa giornata):** soglie V2–V6 approvate; **nessuna
deviazione** dalla sequenza F→T→A→W→F; ciclo di **4 fasi ordinate di durata circa uguale,
~5 s ciascuna**; feedback debole accettato come soluzione finale; ciclo 008 = **M0+M1+M2**.
Le soglie derivate (V4.1 al 100%, stallo 10 s, ≥24 cicli in 10 min, fase 5 ± 1,5 s con CV
0,1–0,3, rilevatore con finestra di 1 s) sono in §7.1 del documento di convergenza.

**Riferimento:** `docs/particle-elements/convergenza-sistema-emergente.md`.
**Lezione di processo:** quando il feedback del committente mette in dubbio il **modello**, e
non i parametri, il COORDINATOR deve verificare la coerenza con la specifica **prima** di
produrre sei step di analisi su un'impostazione che poteva essere superata.
