---
type: error
cycle: 017
date: 2026-12-02
title: "Il primo GA di lab3d: gli operatori azzeravano i geni sopra il livello, il punteggio di validazione sostituiva quello di screening, e la popolazione casuale non aveva gradiente"
---

## E-1701 — A livello L1 gli operatori azzeravano i geni L2 (i figli di C15B nascevano rotti)
- **Occorso:** 2026-12-02, prima corsa di `node lab3d/tools/run-ga.mjs --gens 6 --pop 16`.
- **Osservato:** la media della popolazione restava a **0,04–0,08** mentre il migliore era 0,564: quasi tutti i figli erano individui morti. Dopo la promozione a L2 il migliore **cadeva** da 0,564 a 0,156.
- **Causa (doppia):** `crossover`/`mutate` scrivevano il **valore neutro** in ogni gene con `level > run.level`, e `promote` riscriveva i geni L2 come `neutro + rumore`. Ma nel preset C15B i geni L2 **non sono neutri**: `mu = 0,8` (la cascata di Mercurio) e `cBond = 1` (lo smorzamento del legame) sono **necessari** al ciclo (ablazione del ciclo 015: con `mu = 0` il ciclo non esiste). Ogni figlio nasceva senza cascata.
- **Risoluzione:** i geni sopra il livello **conservano il valore del genitore** (non vengono neutralizzati) e la promozione aggiunge rumore **intorno al valore corrente**. Dopo la correzione: media 0,19 → 0,53 in 6 generazioni, migliore 0,842 → 0,995.
- **Lezione:** "livello" significa *quali geni la ricerca tocca*, non *quali geni valgono zero*. Il valore neutro è un valore **iniziale** per gli individui casuali, mai una riscrittura degli individui esistenti.

## E-1702 — Il punteggio di validazione sostituiva quello di screening, e mescolava due scale
- **Occorso:** stessa corsa.
- **Osservato:** il pannello mostrava "pavimenti passati 0/16" con il migliore a 0,564; il valore 0,564 era il punteggio di **validazione** di C15B (2 seed), che è più basso di quello di screening (1 seed) non per qualità ma perché **il seed 22 non chiude un secondo ciclo entro 40 s**.
- **Causa:** il top-K veniva rivalutato a fedeltà maggiore e il nuovo punteggio **sovrascriveva** quello usato per il confronto, mescolando due popolazioni di punteggi con lo stesso nome.
- **Risoluzione:** ruoli separati — `score`/`floorsPassed` **sempre di screening** (ranking), `val {score, floorsPassed}` **solo registrato** per i migliori. Il confronto finale usa seed tenuti da parte.
- **Lezione:** con più fedeltà, un individuo ha **due** punteggi: non riusare lo stesso campo.

## E-1703 — Una popolazione puramente casuale non ha gradiente (misurato)
- **Occorso:** 2026-12-02, `--experiment floors --k 10`.
- **Osservato:** su 10 individui casuali, **nessuno** ha un ciclo; i punteggi sono 0,000–0,066; solo C15B passa i pavimenti.
- **Conseguenza adottata:** la popolazione iniziale è **`seeded`** (C15B + jitter + 2 casuali per diversità), configurabile con `init: 'random'` per rispettare la lettera del requisito. Il motivo è **misurato**, non presunto.
- **Lezione:** un GA su 17 geni con un bersaglio stretto non parte da zero: va seminato, e il seminare va dichiarato.

## E-1704 — Un mio test asseriva una proprietà della popolazione che la popolazione non ha
- **Occorso:** 2026-12-02, `core.test.mjs` — "level-1 children keep the L2 genes of their parent" è fallito.
- **Osservato:** `[[0.8,1],[0.8,1],[0.8,1],[0,0],[0.8,1],[0.8,1]]`: un individuo aveva `mu = 0` — era uno dei **2 casuali** previsti dalla configurazione.
- **Risoluzione:** il test usa `initRandom: 0` e un secondo test asserisce che con `init: 'random'` i geni L2 **sono** neutri. Il difetto era nel test, non nel codice.
- **Lezione:** quando un test fallisce, il primo sospetto è il test; ma va **provato** che il codice è corretto, non deciso.
