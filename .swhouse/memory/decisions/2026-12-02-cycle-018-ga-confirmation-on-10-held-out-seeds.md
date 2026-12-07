---
type: decision
id: D-018-GACONF
cycle: 018
date: 2026-12-02
title: "Il risultato del GA regge su 10 seed nuovi: confermato in punteggio e in cicli, con il test del segno che sfiora la soglia"
status: accepted-with-conditions
---

# Contesto

C-1702 del ciclo 017: il GA aveva superato il preset scritto a mano `C15B` sui seed tenuti da parte
{909, 1111, 1313} — 0,979 contro 0,968 di punteggio e 4,33 contro 3,00 giri al minuto — ma erano **tre**
osservazioni, e quei seed erano ormai **visti**. Il rischio era l'auto-conferma: scegliere campione,
statistica e criterio che fanno passare il risultato.

# Decisione

**Misurare il candidato congelato su 10 seed mai usati prima, con il criterio scritto prima.**

- **Seed tenuti da parte del ciclo 018:** `10001…10010`, dichiarati allo Step 1 (i seed usati in passato —
  1,2,3, 101…606, 11,22, 909,1111,1313 e i seed interni dei test — sono esclusi per costruzione).
- **Candidato congelato:** `bestEver.genes` della corsa del ciclo 017 con screening a 2 seed
  (sha256 `23d09e9e6a7e`). **Non** ri-selezionato, **non** ri-addestrato sui nuovi seed.
- **Configurazione identica** per candidato e `C15B`: N = 200, t = 60 s, dt = 1/240, `minCycle = 2`
  (la stessa del verdetto del ciclo 017).
- **Criterio deciso prima (Step 1):** P1 media punteggio, P2 media cicli, P3 dominio appaiato (≥6 vincite e
  ≤2 sconfitte), P4 nessuna regressione dei pavimenti su nessun seed, P5 test del segno p ≤ 0,05.
  **CONFERMATO** se P1 ∧ P2 ∧ P4 ∧ (P3 ∨ P5).
- **Strumento:** modalità `--confirm` in `lab3d/tools/run-ga.mjs` (nessun modulo nuovo; l'evidenza è
  riproducibile con un comando).

# Esito

| Misura | GA | C15B | Delta |
|---|---|---|---|
| Punteggio medio | **0,9810** | 0,9703 | **+0,0107** |
| Cicli completi / 60 s | **3,90** | 3,10 | **+0,80** |
| Dominio appaiato | 8 vittorie, 0 pareggi, **2 sconfitte** | — | — |
| Pavimenti | passati su **10/10** | passati su 10/10 | — |
| Test del segno | p = **0,0547** | — | **non** passa 0,05 |

**Verdetto: CONFERMATO** (P1 vero, P2 vero, P4 vero, P3 vero; P5 falso — la conferma poggia sul dominio
appaiato, non sul test del segno).

Sanità (AC-1806): `C15B` chiude cicli su **tutti** i 10 seed nuovi → il modello è robusto al campione, non è
un problema di seed. Saturazione: entrambi gli individui hanno ≥ `minCycle` cicli su **tutti** i seed, quindi
la componente "cicli" del punteggio è al **tetto per entrambi** — P1 non è la componente cicli (risposta
all'attacco D3 del Destroyer).

# Le due osservazioni che valgono più del verdetto

1. **Seed 10008**: il GA fa **meno** cicli del baseline (2 contro 3) e ha un punteggio **più alto**
   (+0,0109). È la prova, nei dati, che "punteggio" e "cicli" misurano cose diverse. Un verdetto basato
   solo sul numero di giri sarebbe stato incompleto; uno basato solo sul punteggio avrebbe nascosto la
   varianza.
2. **Seed 10007**: sconfitta netta (2 cicli contro 4). L'individuo trovato è **più rapido in media**, non
   più rapido sempre. La varianza tra seed resta grande e va ricordata in ogni uso pratico.

# Limiti (dichiarati, non arrotondati)

- **Un solo genoma**: il verdetto riguarda *quell'individuo*, non l'affidabilità della **ricerca**
  (misurare le distribuzioni delle popolazioni è il seguito naturale).
- **Il test del segno non conferma da solo**: 8 vittorie su 10 danno p = 0,0547. Servono 9/10 (p = 0,011) o
  un campione di 30 seed.
- **La fitness è la stessa usata per cercare**: non è un giudice indipendente. Per questo le componenti
  grezze (cicli completi, pavimenti, fase minima) sono riportate separate dal punteggio composto.
- Configurazione di giudizio (t=60 s) diversa da quella di selezione (t=20 s): voluto e dichiarato.

# Conseguenze

- Il candidato del ciclo 017 diventa **il miglior individuo noto** di Lab3D, e i fotogrammi già catturati
  (`evidence-017/frames/ga-t*.png`) sono l'aspetto di quell'individuo.
- Restano aperte: C-1701 (giudizio visivo, umano), C-1703 (geni L2), C-1704 (worker in browser reale),
  C-1705 (robustezza N=500–1000).
- Il metodo "criterio prima, campione nuovo, esito comunque" è ora il riferimento del progetto per
  verificare un risultato di ottimizzazione (vedi il pattern del ciclo 017, esteso qui).

# Riferimenti

- `.swhouse/cycles/archive/cycle-018.md`, `evidence-018/` (`confirm.json`, `confirm.out.txt`)
- `patterns/2026-12-02-cycle-017-screening-seed-overfit.md` (esteso con l'esito del ciclo 018)
- `decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md` (C-1702)
- `errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md` (il precedente opposto)
