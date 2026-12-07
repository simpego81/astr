---
type: error
cycle: 012 (found while checking reuse of the population generator for the planetary sensitivities)
occurred_at: approx 2026-11-30, session of cycle 012
severity: High (silent statistical defect in M2; not fixed — changing it changes every dist-mode hash)
status: OPEN — fix deferred (would alter dist-mode hashes; needs an Owner/Arbiter decision with the sign issue)
---

# Le proprietà «indipendenti» della popolazione sono correlate (canali RNG sovrapposti)

**what was attempted:** verificare che `Rng.gauss` su canali diversi dia gaussiane indipendenti, prima di
riusare lo stesso schema per le sensibilità `S_i,p`.

**what was observed** (`evidence-012/rng-channel-overlap.mjs` → `rng-channel-overlap.out.txt`):
- `Rng.gauss(seed, step, id, chan)` somma `unit(chan)+unit(chan+1)+unit(chan+2)`. `population.js` assegna alle sei
  proprietà i canali **40…45 con passo 1** ⇒ proprietà adiacenti condividono 2 uniformi su 3.
- Pearson delle gaussiane grezze (N=20000): canali a distanza 1 → **0,665 / 0,662 / 0,668 / 0,668 / 0,673**;
  distanza 2 → **0,328 / 0,327 / 0,336 / 0,339**; distanza ≥3 → |r| ≤ 0,007.
- Con `corr = {}` (dichiarate indipendenti) le proprietà realizzate hanno `mass~attM` **0,661**, `attM~repM` **0,645**,
  `repM~bondPM` **0,325**, `bondPM~breakTM` **0,658**.
- Controllo: canali spaziati di 3 → max |r| = 0,0215 (rumore di campionamento atteso ~0,007; 0,0215 è ≈3σ su 15 coppie,
  non dimostra indipendenza perfetta ma esclude la correlazione di 0,3–0,7).

**Impatto (non tutto verificato):**
- L'Esperimento F del ciclo 011 («distribuzioni indipendenti vs correlate») confrontava correlazione dichiarata vs *un'altra
  correlazione non dichiarata*. Il suo esito va riletto. **Non l'ho rieseguito.**
- Le correlazioni dichiarate `attM-bondPM` (+0,4) e `repM-breakTM` (−0,4) vengono mescolate alle sovrapposizioni dei canali:
  `attM~repM` 0,645 non è in `DEFAULT_CORR`.
- Il V1.5 (CV ≥ 0,1) non è influenzato (la sovrapposizione cambia la dipendenza, non la varianza marginale).
- Ipotesi *non testata*: l'AC-1108 negativo (assortatività) può essere influenzato dal fatto che repulsione e attrazione
  individuali sono correlate a 0,65.

**Perché non è emerso prima:** la suite `population` verifica che le correlazioni *dichiarate* si realizzino (V1.x) e che i CV
siano > 0,1, non che le proprietà non dichiarate siano indipendenti.

**Cosa NON faccio in questo ciclo:** correggere `population.js` (cambierebbe gli hash `dist` e la sequenza delle proprietà).
**Cosa faccio:** il nuovo generatore planetario usa canali con passo 3 e un test lo verifica; la correzione di `population.js`
resta una condizione dell'Arbiter.

**root cause:** `CHAN` con passo 1 + `gauss` che consuma tre canali consecutivi. **resolution:** pending.
**lesson (proposta):** `gauss`/`unit` devono essere indirizzati da un allocatore di canali che garantisce intervalli disgiunti
(canale base × 3), e ogni generatore deve avere un test di indipendenza a coppie.
