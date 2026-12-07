---
type: pattern
cycle: 015
date: 2026-12-02
title: "Per far emergere una sequenza di regimi, usa uno stato interno lento che abilita le forze (gate), non forze che cambiano nel tempo"
---

# Gate di stato prima delle forze

**Contesto.** Cicli 006–014 (2D): forze modulate nel tempo o regia a timer. L'ordine dei regimi non è mai emerso (0/8). Ciclo 015 (3D): emerso al primo modello con un gate di stato (9/9).

**Pratica.**
1. Individua **una variabile interna lenta** per particella (qui la carica `q`) che si accumula da una sorgente e si azzera in un evento (la scarica).
2. Fai dipendere le forze "costruttive" (attrazione, cattura) da una **soglia intermedia** di quella variabile. Così, tra il reset e la soglia, esiste un regime "quieto ma non ancora legato" (la Terra). Senza il gate la Terra sparisce (`qBond = 0` → solo A↔W).
3. **Non scaricare** la variabile lenta con lo stato veloce (`drain = 0`). Altrimenti il regime intermedio (Aria) la azzera e il ciclo si blocca.
4. Per avere una **maggioranza** serve un accoppiamento al reset (trasferimento ai vicini: Mercurio). Senza, gli eventi sono sparsi e non c'è sincronia (`μ = 0` → 0 cicli).
5. Prova con **ablazione** ogni meccanismo, sullo stesso osservatore congelato.

**Limite.** Provato su un solo genoma e una sola scala (N = 200, box 12). Il sincronismo per cascata dà un Fuoco "esplosivo".
