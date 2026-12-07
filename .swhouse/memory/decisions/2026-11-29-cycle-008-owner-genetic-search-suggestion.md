---
type: decision
instance: astr
cycle: 008
date: 2026-11-29
status: recorded (suggestion of the Owner; not in scope for cycle 008)
source: Owner, during session of cycle 008 Step 6→7
---

# Ciclo 008 — suggerimento dell'Owner: ricerca dei parametri con algoritmo genetico

## Contenuto

Se la Software House fatica a convergere su una soluzione (in particolare sui parametri che
dovrebbero far **emergere** le fasi), l'Owner suggerisce di considerare un **algoritmo genetico**
che faccia emergere il miglior set di parametri per l'obiettivo.

## Perché è rilevante

- Il ciclo 008 costruisce gli **strumenti di misura** (registro energetico, rilevatore congelato,
  runner V0/V2) e non taratura. Un algoritmo genetico che ottimizza i parametri **prima** che il
  rilevatore sia congelato sarebbe circolare: ottimizzerebbe contro un osservatore ancora
  modificabile (viola §5.1.1 del documento di convergenza).
- Diventa invece pertinente in **M5** (ciclo emergente completo e taratura del ritmo), **dopo**
  che rilevatore ed esperimenti M0–M2 sono congelati e verificati. Lì un ottimizzatore può
  cercare scale di tempo fisiche (smorzamento, tassi di legame) e le manopole delle distribuzioni
  per soddisfare V3–V6.
- Il vincolo O-2 ("nessuna deviazione dalla sequenza F→T→A→W") e la separazione seed di
  taratura (1–20) / riservati (101–130) valgono anche per una ricerca automatica: l'ottimizzatore
  deve usare **solo** i seed di taratura e non toccare i riservati, oppure i riservati perdono
  valore probante.
- Un ottimizzatore che massimizza "accuratezza del rilevatore" rischia di riprodurre l'errore che
  questo ciclo vuole evitare (adattare la dinamica all'osservatore). Se adottato, la funzione
  obiettivo deve includere i **modelli nulli** (V2.3/V5/V6) come vincolo, non solo la sequenza.

## Decisione

**Registrato, non pianificato in ciclo 008.** Fuori da O-5 (ambito M0+M1+M2). Va ripreso come
proposta allo Step 2 (PRODUCT OWNER) del ciclo che introdurrà M5, con i vincoli sopra esplicitati.
Non autorizza di per sé nuove soglie né l'uso dei seed riservati.