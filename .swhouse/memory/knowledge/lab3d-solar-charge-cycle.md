---
type: knowledge
instance: astr
first_recorded: cycle 015 (2026-12-02)
source_deliverable: lab3d/
confidence: medium-high (Node, 9 seed, un solo genoma)
---

# Lab3D — ciclo elementale da carica solare (misure del ciclo 015)

## Definizioni dell'osservatore (congelato, `704f3459`)
- Veloce = `|v| > 1` (diametri al secondo); legata = grado ≥ 1.
- F = veloce e libera, T = lenta e libera, A = veloce e legata, W = lenta e legata.
- Maggioranza > 50%, campioni ogni 0,1 s, permanenza minima 0,3 s.
- Ciclo = `FTAWF` nella sequenza delle permanenze.
- Nel piano velocità–legami il ciclo F→T→A→W→F è una **figura a otto** (la velocità fa due periodi per ogni periodo dei legami): **l'area con segno non è una fitness valida**.

## Dinamica tipica (C15B, seed 1)
- **F** (5–6 s): energia cinetica media fino a ~110, poi decade con `γ = 0,5`.
- **T** (2–3 s): lente, cariche sotto `qBond·qTh`.
- **A** (5–10 s): le cariche superano 1,6; attrazione e cattura; caduta nelle buche; grado medio ~8,5; moto d'insieme dei cluster 18–20% dell'energia cinetica.
- **W** (1–3 s): grado ~10; prime scariche; cascata (~93% delle scariche innescate da un vicino) → F.
- Periodo ~15 s; 3–4 cicli in 60 s.

## Rendering e verifica (ciclo 016, P2)
- Pagina a file singolo `lab3d/lab3d.html` (WebGL2 scritto a mano, nessuna dipendenza, CSP senza rete). Costruita da `lab3d/src/**` con `node lab3d/tools/build.mjs`.
- Palette (display): velocità → blu (ferma) / arancio (veloce) con `V_REF = 2,5` diametri/s; legame → giallo (giovane o stirato) / verde (vecchio e rilassato) con `AGE_REF = 1 s`, `STRAIN_REF = 0,3`. **L'osservatore resta `vT = 1,0`**: palette e osservatore sono indipendenti.
- Verifica: `node lab3d/tools/verify-page.mjs` (headless, `--dump-dom` del `#selftest`) — 6/6 controlli sui **pixel** (Fuoco caldo, Acqua freddo e verde). WebGL2 funziona in `msedge --headless --disable-gpu` (software).
- Costo: **fisica** 93–145 ms per secondo simulato a N=200 e ~500 ms/s a N=800; **disegno** 30–36 ms/frame in software. La fisica domina: a N=800 il tempo accelerato utile è ~2×.
- Elementi di scena non neutri (un box colorato) falsano le misure sui pixel.

## Numeri utili
- `kRep = 50` → compenetrazione nelle fasi legate (fino a 2 coppie con d < 0,5 per particella). `kRep = 200` → ≤ 0,07, ciclo invariato.
- Costo: 80–210 ms per secondo simulato a N = 200, dt = 1/240, Node 26. Domina il numero di legami.
- La scarica di una particella isolata non conserva la quantità di moto (raro, dichiarato).

## Algoritmo genetico (ciclo 017, P3)
- `lab3d/src/ga/fitness.js` (puro): misura del ciclo **dall'osservatore congelato**. Trapezio per fase
  (`phaseLo` 8%, `phaseHi` 50%), cicli, catena, transizioni corrette, regolarità del periodo tra due Fuochi,
  cascata. Flag `invalid`/`frozen`/`rigid`/`monopoly`. Pavimenti con fattore fisso e monotono 1 / 0,4 / 0,15 / 0,02.
  Hash della calibrazione al ciclo 017: `dbafced1` (**calibrazione dell'ottimizzatore, non un gate di progetto**).
- `lab3d/src/ga/evolve.js` (puro): determinismo per costruzione `Rng.unit(seed, gen·4096+slot, canale)`;
  livelli L1 (13 geni) → L2 (5 geni); ripresa esatta da `exportRun`/`importRun`; archivio non dominato.
- **Popolazione casuale = nessun gradiente**: 10/10 individui casuali senza ciclo (punteggi ≤ 0,066).
  La ricerca utile è **locale attorno a `C15B`** (popolazione seminata, `init` configurabile).
- **Cicli in 60 s, seed tenuti da parte {909, 1111, 1313}**: `C15B` **3,00**; migliore del GA (screening 2 seed)
  **4,33**. Periodo del migliore ~10–12 s contro ~15–18 s. Geni cambiati: `kBond 30→12`, `gamma 0,5→1,69`,
  `kAtt 1→1,70`, `vS 0,8→0,62`.
- **Conferma su 10 seed nuovi (`10001…10010`, ciclo 018)**: candidato congelato (`sha256 23d09e9e6a7e`, N=200,
  t=60 s, `minCycle=2`). Punteggio medio **0,9810 vs 0,9703** (+0,0107); cicli **3,90 vs 3,10** (+0,80);
  appaiato **8 vittorie / 0 pareggi / 2 sconfitte**; pavimenti 10/10 per entrambi; test del segno **p = 0,0547**
  (non passa 0,05). Confronto con i 3 seed del ciclo 017: delta punteggio quasi identico (+0,0107 vs +0,011),
  delta cicli **più piccolo** (+0,80 vs +1,33) → i 3 seed **sovrastimavano** i cicli.
  Casi da ricordare: seed **10008** GA con **meno** cicli e punteggio **più alto** (componenti diverse);
  seed **10007** sconfitta netta (2 contro 4 cicli). Modello robusto al campione: `C15B` chiude cicli su
  tutti i 10 seed; cicli **saturi** (≥2) per entrambi su tutti i seed.
  Comando: `node lab3d/tools/run-ga.mjs --evid evidence-018 --confirm <run.json> [--seeds a,b,c]` (8,3–8,8 s per
  simulazione a N=200, t=60 s; 166,8–175,2 s per i 20 confronti).
- **Costo del GA**: screening N=120/t=20 s: ~1,3 s per individuo con 1 seed, ~3,6 s con 2 (pop 16 → 40–75 s per
  generazione in Node). Confronto finale N=200/t=60 s/3 seed: ~18 s per individuo. In pagina (worker, headless
  software): 37 s di evoluzione + 64 s di confronto per 2 generazioni di pop 8.
- Un genoma può viaggiare nell'indirizzo: `lab3d.html#selftest&t=10&g=<encodeURIComponent(JSON)>` — rende un
  individuo riproducibile e condivisibile (è come sono stati catturati i fotogrammi del migliore).

