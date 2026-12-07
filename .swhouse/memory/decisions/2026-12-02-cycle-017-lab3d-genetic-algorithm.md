---
type: decision
id: D-017-GA
cycle: 017
date: 2026-12-02
title: "Algoritmo genetico di Lab3D: fitness dall'osservatore congelato con pavimenti per fase, popolazione seminata, determinismo per costruzione, verdetto su seed tenuti da parte"
status: accepted-with-conditions
---

# Contesto

Requisiti v2 (D-015-REQ) §"Algoritmo genetico": il genoma deve descrivere i parametri del sistema;
popolazione iniziale, selezione, crossover, mutazione (valori e struttura), controllo della diversità,
archivio delle generazioni, riproducibilità con seed, ripresa dopo interruzione. La **fitness** deve
essere "una misura euristica del ciclo Fuoco→Terra→Aria→Acqua→Fuoco, basata **solo** sull'evidenza di
questa emergenza" (quantità di moto complessiva, indice dei legami…). Il rendering deve restare **live**
durante la ricerca.

Il ciclo 010 aveva già mostrato il rischio che decide tutto: un GA che migliora i seed di screening e
**peggiora** su quelli nuovi. Il costo misurato (ciclo 016: 93–145 ms per secondo simulato a N=200)
dice che la ricerca non può girare nel thread della scena.

# Decisione

**1. Fitness separata e pura** (`lab3d/src/ga/fitness.js`), calcolata **solo** dall'osservatore congelato
`704f3459` applicato allo stato simulato; il genoma non è mai letto dal punteggio. Componenti: frazione di
tempo per fase con trapezio (una fase è "presente" dall'8% del tempo e **monopolizza** oltre il 50%),
cicli completi, catena corretta più lunga, transizioni corrette, **regolarità** del periodo tra due Fuochi,
frazione di cascata. Flag: `invalid` (NaN, fuori dal box), `frozen` (velocità media ~0 nell'ultimo terzo),
`rigid` (legami rotti/legami formati < 0,05), `monopoly`. **Pavimenti obbligatori** con fattore **fisso e
monotono** (0 violazioni = 1,0; 1 = 0,4; 2 = 0,15; ≥3 = 0,02): a differenza del ciclo 010, quattro
pavimenti non possono azzerarsi a vicenda in un sorteggio, perché resta un gradiente. Il costo **non**
entra nel punteggio.

**2. Popolazione iniziale seminata** (`init: 'seeded'`, configurabile in `'random'`). Motivo **misurato**
(`evidence-017/floors-experiment.json`): con 10 individui puramente casuali nessuno chiude un ciclo
(punteggi 0,000–0,066) e **non c'è gradiente**. La popolazione è `C15B` + copie con jitter + 2 casuali per
diversità; `C15B` resta nella popolazione, quindi "il GA batte C15B" ha un significato stretto.

**3. Determinismo per costruzione.** Ogni sorteggio viene da `Rng.unit(seed, gen·4096 + slot, canale)`:
niente stato del generatore da salvare, ripresa **esatta** dall'esportazione (verificato: due passi dopo la
ripresa = due passi diretti, geni **e** punteggi). `Math.random`, `Date.`, `performance.` e il DOM sono
**rifiutati dal build** in `sim/` e in `ga/`.

**4. Operatori a livelli che non azzerano i geni fuori livello.** Il genoma ha 13 geni L1 e 5 L2
(neutrali per i nuovi individui). Crossover e mutazione **conservano** il valore del genitore per i geni
sopra il livello corrente; la promozione L1→L2 aggiunge rumore **intorno al valore corrente**. (Il difetto
iniziale — scrivere il neutro — rendeva morti i figli di C15B: `mu` e `cBond` sono necessari al ciclo.)

**5. Multi-fedeltà con ruoli separati.** `score`/`floorsPassed` = **screening** (N=120, t=20 s, 1–2 seed),
usati per il ranking; `val` = **validazione** (N=200, t=40 s, 2 seed) per i migliori, solo registrata;
il **verdetto** usa seed **tenuti da parte** mai usati per selezionare. Un individuo ha due punteggi: non si
riusa lo stesso campo (difetto E-1702).

**6. Esecuzione in Web Worker con percorso sincrono identico.** Il bundle del worker (core puro + GA) è
incorporato nella pagina in `<script id="ga-src" type="text/plain">`; la CSP guadagna `worker-src blob:`.
La scena resta viva (requisito "rendering live"). Lo **stesso** `Evolve` gira anche sincrono nel thread
principale (`#gatest`) — ed è questo ciò che la verifica senza driver legge — e in Node (`tools/run-ga.mjs`).

**7. Archivio** non dominato su `(cicli, fase minima, robustezza)` con tetto 24, più lo storico per
generazione; diversità con re-iniezione di individui casuali dopo `stallGens` generazioni di ristagno;
budget di **valutazioni** (non di generazioni).

# Alternative scartate

- **GA nel thread principale a pezzi per frame**: blocca la scena per decine di secondi ⇒ nega "rendering
  live". Scartata.
- **GA solo in Node, la pagina solo visualizza**: i requisiti chiedono l'algoritmo **sulla pagina**.
  Resta come strumento complementare, con lo **stesso** codice.
- **Pareto pieno (NSGA)**: rimandato; somma pesata con pavimenti + archivio non dominato basta al perimetro.
- **Co-evolvere la durata della simulazione**, **novelty search**: valutati (Step 4), rimandati.

# Conseguenze (misurate)

- **Meccanica**: core 66/0, worker 9/0, pagina 7/7 (GA sincrono) e 5/5 (pannello, scene, worker che si
  avvia e risponde), scena 6/6 (non regressione).
- **Prima ricerca (screening 1 seed)**: il migliore sale 0,842 → 0,995 in 6 generazioni, ma sui seed tenuti
  da parte **0,471 contro 0,968** di C15B (1,3 contro 3,0 cicli). **Sovradattamento**, come nel ciclo 010.
- **Seconda ricerca (screening 2 seed)**: migliore 0,842 → 0,992; sui tenuti da parte **0,979 contro 0,968**
  e **4,33 contro 3,00 cicli** per minuto. La differenza vera è il **ciclo più rapido**; il guadagno di
  punteggio (+0,011 su 3 seed) è un indizio, non una prova. Geni cambiati: `kBond 30 → 12`, `gamma 0,5 →
  1,69` (legami più morbidi, più attrito → ciclo più rapido).
- **Costo**: screening 1 seed ~1,3 s per individuo; 2 seed ~3,6 s (generazione da pop 16: ~40 s / ~60–75 s
  in Node); confronto finale ~18 s per individuo. Le corse serie vanno fatte in Node.
- **L2 inesplorato**: promosso solo all'ultima generazione.
- **Limiti dichiarati**: il percorso Worker in un browser reale è `PENDING_HUMAN`; C-1603 (N=500–1000) resta
  aperta.

# Condizioni

- **C-1701:** U1/U2/U3 (Aria, durata Acqua, violenza del Fuoco) restano da confermare a occhio.
- **C-1702:** il risultato positivo va confermato con **≥10** seed tenuti da parte.
- **C-1703:** corsa più lunga per dire se i geni L2 aiutano.
- **C-1704:** percorso Worker in browser reale (`lab3d.html#gaworker`) — `PENDING_HUMAN`.
- **C-1705:** robustezza N=500–1000 (C-1603).

# Riferimenti

- `.swhouse/memory/patterns/2026-12-02-cycle-017-screening-seed-overfit.md`
- `.swhouse/memory/errors/2026-12-02-cycle-017-ga-level-and-scaling-defects.md` (E-1701…E-1704)
- `patterns/2026-11-30-cycle-010-hierarchical-fitness-phase-floors.md`, `errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md`
- `.swhouse/cycles/archive/cycle-017.md`, `evidence-017/`
