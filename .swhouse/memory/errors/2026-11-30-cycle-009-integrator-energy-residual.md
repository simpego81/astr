---
type: error
instance: astr
cycle: 009
date: 2026-11-30
status: closed (root cause identified; escalated to the Owner for the threshold meaning)
---

# Ciclo 009 — due difetti del registro energetico e il residuo dell'integratore

## E-901 — Smorzatore delle molle non contabilizzato (trovato e corretto in sessione)

occurred_at: 2026-11-30, durante la prima esecuzione di `validate.mjs`
what was attempted: bilancio energetico del regime di default (V0.4) sul seed 1
what was observed: residuo relativo ≈ 145% (timeline) e ≈ 30% (constant); il residuo **non**
  cambiava dimezzando `dt` → non era errore d'integrazione ma un conto mancante.
root cause: il termine dissipativo `−0,3·rvn` nella forza di molla (`engine.js`) non aveva un
  conto nel registro. È una sorgente/pozzo reale e, su 6 s, vale decine di migliaia di unità.
resolution: aggiunto il conto `damper` con formula indipendente
  `(v_a−v_b)·dv + |dv|²` sul termine dello smorzatore. Residuo timeline da 145% a ~5%.
lesson: un residuo che **non scala con `dt`** è un conto mancante, non errore numerico: la prova
  di convergenza è lo strumento diagnostico che lo distingue.

## E-902 — Lavoro della regia non contabilizzato (trovato e corretto in sessione)

occurred_at: 2026-11-30
what was attempted: bilancio nel modo timeline (Regista), dove `kRep/kAtt/bondK` variano per fase
what was observed: residuo timeline ≈ 119% mentre il modo constant era ≈ 5%.
root cause: il cambio di parametri globali cambia il potenziale a posizioni fisse (lavoro della
  regia, previsto da F-810/F-913) ma non era contato.
resolution: conto `regia` = `U(params_nuovi) − U(params_vecchi)` a posizioni fisse, calcolato nel
  ciclo di forze quando i globali cambiano. Residuo timeline ≈ 4,7%, coerente col modo constant.
lesson: ogni immediata riduzione di residuo passando da timeline a constant indicava la regia.

## E-903 — `bonds.decayCooldown` iterava sul numero di legami invece che di particelle

occurred_at: 2026-11-30
what was attempted: primo `node lab/tests/sim.test.mjs` dopo M0-03
what was observed: `TypeError: Cannot read properties of undefined (reading '0')` in
  `decayCooldown`, perché `this.n` in `Bonds` è il numero di legami vivi, non di particelle.
root cause: i ring di cooldown sono per particella; mancava un campo `particleCount`.
resolution: aggiunto `this.particleCount = n` nel costruttore; `decayCooldown` itera su quello.
lesson: un pool SoA ha **due** conteggi (capacità/slot vivi e particelle); non riusare `n`.

## E-904 — Residuo V0.4 ≈ 4–5% a dt=1/120 (aperto → escalation all'Owner)

occurred_at: 2026-11-30, Step 9
what was attempted: `node lab/tools/validate.mjs --seeds ... --seconds ...` (V0.4)
what was observed: residuo energetico relativo ≈ 4–5% per finestra, > soglia approvata 2%;
  converge dimezzando `dt` (3,9% → 1,7% → 1,6%): è errore d'integrazione del metodo del primo
  ordine (Euler-Cromer), non energia nascosta. I conti sono tutti presenti (E-901/E-902 chiusi).
cycle: 009
root cause: l'integratore semplice ha un'oscillazione energetica O(dt) che alla scala dei
  parametri di default supera il 2% per finestra; il criterio V0.4 non distingue oscillazione
  numerica da deriva (sorgente nascosta).
resolution: **escalation all'Owner** (clausola dello Step 7 del ciclo 008): ridefinire il
  significato del 2% (es. escludere esplicitamente l'errore d'integrazione, oppure adottare un
  integratore del secondo ordine, oppure un passo `dt` diverso dichiarato). Non si è introdotta
  una tolleranza nascosta.
lesson: un gate di conservazione senza una definizione di "errore numerico" è ambiguo; meglio
  fissarne il significato **prima** di misurarlo.