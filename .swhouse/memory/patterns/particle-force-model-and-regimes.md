---
type: pattern
instance: astr
first_observed: cycle 006 (2026-11-29)
source_deliverable: lab/particle-elements.html
reusability: high (any "one system, several emergent regimes" interactive simulation)
---

# Pattern — Un sistema, più regimi: forza a coppia con distanza d'equilibrio + legami a capacità fissa + snapshot immutabile

**Problema che risolve.** Si vuole che **un solo** sistema di particelle mostri **regimi diversi**
(disperso / coeso / fluido / ordinato / che cede) **per emergenza**, cambiando gradualmente i
parametri, e che il comportamento sia osservabile con numeri — senza sostituire scene né nascondere
"magie". È il cuore di `lab/particle-elements.html` e non è specifico dei "quattro elementi".

**Contesto in cui si applica.** Simulazioni interattive a particelle in cui il committente giudica
l'aspetto e in cui la riproducibilità conta: sandbox fisiche, "materia" che cambia fase, laboratori
didattici. Anche quando il deliverable è serio, serve poter **dire** perché un regime appare.

---

## Il pattern

1. **Una sola forza a coppia, con distanza d'equilibrio.** `f(r)` è repulsiva sotto `r0`
   (soft-core) e attrattiva tra `r0` e `rc`. L'equilibrio è `r* = r0·(1 − kAtt/kRep)` solo se
   `kAtt < 0.6·kRep`; questo **vincolo è anche un test di validazione**. Regimi diversi = valori
   diversi di `kAtt/kRep` e `noise`, **non** leggi diverse. Così "Fuoco" (kAtt≈0) è solo il caso
   senza coesione, e "Terra/Acqua" (kAtt alto) lo stesso sistema coeso.

2. **I legami sono un pool a capacità fissa, non oggetti.** Array SoA (`a, b, age, rest, strain,
   fatigue, strength`) + `Map` chiave→slot + liste di adiacenza con **tetto di grado**. Rimozione
   per swap-remove. L'ordine dei legami **non** deve dipendere dal tempo per essere riproducibile:
   l'hash di stato ordina le chiavi prima di confrontarle.

3. **Anti-sfarfallio come parte del modello.** Isteresi di formazione (`rForm > r0`), età minima,
   **cooldown per coppia** dopo una rottura. Senza, la rete "sfarfalla" e i numeri non sono stabili.

4. **Il regime è parametri, non codice.** Un `Phase` controller produce **solo** i coefficienti
   effettivi (blend smoothstep nelle transizioni). Non tiene stato delle particelle → non può
   scriverlo: è verificabile con un test ("il controller non ha campi delle particelle").

5. **La rottura ha una causa registrata.** Ogni legame che cede incrementa un contatore per causa
   (`strain` / `activation` / `fatigue`). La causa "activation" (energia interna) è provata da
   un'**ablazione**: con **tutti** i parametri congelati al valore d'Acqua, la rottura **avviene
   comunque** → non dipende da una soglia abbassata dalla regia.

6. **Snapshot immutabile → renderer.** Il renderer legge una copia per frame; non tocca lo stato
   vivo. I legami si disegnano a **fasce di alpha**; le particelle con sprite pre-renderizzato.

7. **Il rumore è deterministico.** RNG a contatore `unit(seed, step, id, channel)`: stesso
   seed+config ⇒ stesso hash di stato. Vietare `Math.random`/`Date`/`performance` nel core è un
   test statico, non una raccomandazione.

---

## Trappole osservate (e come sono state evitate)

- **Una metrica che dipende da un campo mancante diventa `NaN` e passa silenziosamente.** Nel ciclo
  006 il motore non esponeva `w/h/r0`; `fit()` produceva `NaN` (canvas vuoto) e la metrica di
  collasso `NaN` (sempre "verde"). **Regola:** ogni metrica va provata su una fixture a valori noti,
  non solo "eseguita".
- **Alzare la rigidità non risolve l'instabilità.** Con Euler esplicito a dt=1/120, `kRep` oltre ~40
  esplode (contatori di sicurezza a 2·10⁵). La soluzione è un integratore semi-implicito/di coppia o
  dt adattivo, non un numero più grande.
- **`shadowBlur`/gradiente per particella non scalano.** Sprite + `lighter` sì.
- **Un `[hidden]` battuto da `display` è un difetto ricorrente** (già visto come E5 nel ciclo 004):
  serviva `[hidden]{display:none!important}` anche qui.

## Cross-references
- ADR: `memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md`
- Conoscenza: `memory/knowledge/particle-elements-forces.md`
- NRC: A-016/A-017/A-018, H-009