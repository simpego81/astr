---
type: pattern
cycle: 016
date: 2026-12-02
title: "Verifica un rendering leggendo i pixel con criteri stretti, non guardando l'immagine; e tieni separati i canali di colore"
---

# Verifica del rendering sui pixel

**Contesto.** Una pagina WebGL non si verifica leggendo il codice né guardando uno screenshot: entrambi
lasciano passare scene vuote, canali confusi e "fasi" disegnate a mano. In questo ciclo la verifica sui
pixel ha trovato un difetto che l'occhio non avrebbe visto.

**Pratica.**
1. La pagina espone una modalità `#selftest&t=<s>` che avanza il motore **senza rAF**, disegna **un** frame
   e pubblica in un `<pre>` un JSON (`label`, `cycles`, pixel caldi/freddi, `nan`, hash dell'osservatore).
   Si legge con `--dump-dom` di un browser headless: nessun driver, nessun canale di debug.
2. `readPixels` subito dopo il disegno, nella stessa attività: la classificazione è **misura**, non stima.
3. **Criteri stretti e non sovrapposti.** Due canali di colore (particelle calde/fredde, legami
   giallo/verde) si separano guardando *due* differenze, non una: una particella calda ha `g ≈ r/2`, un
   legame giallo ha `g ≈ r`. Un arancio `[255,128,13]` finisce nel bucket "giallo" se la soglia è solo
   `r>120 && g>120`.
4. **Elementi di scena neutrali.** Un box di riferimento colorato inquina la misura: colore grigio
   (`r≈g≈b`) perché non cada in nessun bucket.
5. Prima di scrivere il renderer, prova in 5 minuti che il contesto esista in headless (qui WebGL2 con
   `--disable-gpu` funziona in software).

**Limite.** La lettura dei pixel dice che *qualcosa* è disegnato e di che colore; non dice se è bello.
Il giudizio estetico resta umano (PENDING_HUMAN).
