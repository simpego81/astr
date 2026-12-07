---
type: error
cycle: 012 (found during Step 2→3, while preparing G-M1a)
occurred_at: approx 2026-11-30, session of cycle 012
severity: Critical (invalidates the physical premise of cycles 006–011; not yet fixed)
status: FIXED in cycle 013 (2026-12-01) - sign in engine.js, negative well in pairPotential; side effect: the network collapses (see decisions/2026-12-01-cycle-013-pair-sign-fix.md)
---

# Il segno della forza di coppia nel motore è opposto a quello documentato

**what was attempted:** preparare G-M1a (test di H-G1, «profilo di coppia discontinuo → rattle»). Prima di
progettare il confronto ho verificato su una coppia isolata che il motore faccia ciò che `forces.js` dichiara.

**what was observed** (file: `evidence-012/pair-sign-audit.mjs` → `pair-sign-audit.out.txt`,
`pair-sign-fullrun.mjs` → `pair-sign-fullrun.out.txt`; `lab/` non modificato, la variante «flip» è una patch
in memoria con `vm`):

1. `forces.js` documenta `pairForce(r)`: **positivo = repulsione** (`r<r0`: `+kRep·u`; `r0≤r<rc`: `−kAtt(1−u)` = attrazione).
2. `engine.js` righe ~164–165 applica `ax[i] += dx·f/d` con `dx = x[j]−x[i]`: con `f>0` la particella *i* è spinta
   **verso** *j*. Il segno è quindi **opposto** a quello documentato, in entrambi i tratti.
3. Coppia isolata, nessuna dissipazione, 0,5 s:
   - `kAtt=0`, partenza `d=0,8 < r0=1,2` (solo repulsione): separazione `0,74 0,55 0,17 −0,34 −0,64 −0,79` →
     le particelle **si attraggono e si attraversano**.
   - `kAtt=6, kRep=24`, partenza `d=2,0` (campo attrattivo): `2,03 → 2,88` → **si respingono**.
4. Confronto forza del motore vs `−dU/dr` del potenziale del ledger (`pairPotential`), stesso parametri:
   per `r<r0` **in disaccordo** (es. d=0,8: motore −8,000, ledger +8,000); per `r>r0` in accordo (+5,478 a d=1,4).
   Il ledger usa quindi una convenzione che coincide col motore solo a `r>r0` e con la documentazione solo a `r<r0`.
5. Variante con il segno corretto (patch in memoria): `kAtt=0` d=0,8 → separazione `0,86 … 1,84` (si respingono);
   `kAtt=6` d=2,0 → `1,97 … 0,94` (si attraggono). **Ma** l'energia di una coppia isolata deriva del **153%**
   (il termine di attrazione di `pairPotential` ha il segno sbagliato rispetto a `pairForce`: una buca dovrebbe
   essere negativa, il codice la dà come gobba positiva) e la corsa di default (N=500, seed 1, Regista di default)
   **collassa**: overlap 89–95%, meanNN 0,20–0,27 contro overlap 20–36%, meanNN 0,66–0,85 del motore attuale.

**Cosa NON ho dimostrato** (ipotesi, da non citare come fatto):
- che questo difetto sia la causa del «rattle» (overlap 89% in Aria) e dell'AC-1108 negativo (assortatività 0,89–1,00):
  è coerente — una «attrazione» che respinge non può produrre coppie affini, una «repulsione» che attrae cade nel nucleo —
  ma nessun esperimento causale è stato eseguito;
- quanto del comportamento visivo accettato finora (cicli 006–011, detector V2) dipenda dal segno invertito;
- che il segno invertito sia involontario: la documentazione in `forces.js` e il pattern
  `particle-force-model-and-regimes.md` lo dicono corretto; i test che passano (sim 27, params 22, m0 23, opt 23,
  population 25, detector 19, static 4 — rieseguiti in questa sessione) **non fissano** il segno.

**Perché non è emerso prima:** nessun test confronta la direzione della forza con la sua definizione; il ledger
è «indipendente» ma il suo potenziale non è mai stato derivato numericamente contro la forza del motore; i bond
(molle) hanno il segno corretto e producono i cluster, mascherando il difetto.

**Impatto sul ciclo 012:** H-G1 (profilo discontinuo) non è più l'unica ipotesi: serve un confronto fattoriale
2×2 (segno attuale/corretto × profilo attuale/continuo) e il potenziale del ledger va riscritto in
coerenza. Ogni conclusione fisica dei cicli 006–011 (incluso V2 del rilevatore, congelato `bceeaf72`, che
resta byte-identico ma è stato validato su questa dinamica) va riletta.

**Nota sul metodo (fallimenti propri, registrati):** due sonde precedenti di questa sessione erano
**contaminate** (spettatori entro `rc`: «spectators within rc: 2») e una usava un campo con `model C`
(rumore locale); le ho scartate e rifatte con coppia isolata, `model A`, `noise=damping=flow=0`, spettatori
a distanza > `rc`. Le prove conservate in `evidence-012/pair-sign-*` sono solo quelle pulite.

**root cause:** pending (verosimilmente una convenzione `dx = x[j]−x[i]` non propagata nel segno).
**resolution:** fixed in cycle 013 (Owner decision A). Verified on the real engine: direction, F=-dU/dr rel.error <= 3e-11, isolated-pair drift 153% -> 0.03%. Consequence: with the correct sign the default keyframes collapse (overlap 0.94); 3 sim tests are expected-red (D-013-RECAL = B).
**lesson (proposta):** ogni legge di forza deve avere un test di *direzione* (separazione che cresce/decresce) e
un test `F = −dU/dr` per differenze finite sul motore reale, non su funzioni isolate.
