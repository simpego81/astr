---
type: error
cycle: 016
date: 2026-12-02
title: "Il box di scena contato come 'particella ferma' e due canali di colore con soglie sovrapposte: verifica del rendering fallita e poi corretta"
---

## E-1601 — Il box wireframe contava come "particella ferma"
- **Occorso:** 2026-12-02, primo giro di `lab3d/tools/verify-page.mjs`.
- **Tentato:** verificare sui pixel che il frame di Fuoco fosse caldo.
- **Osservato:** `t=14s label=F warm=1476 cold=4230` → la pagina sembrava dipingere di blu un Fuoco.
- **Causa:** il box di riferimento era blu-grigio (0.25,0.28,0.4) e il classificatore lo contava come particella lenta. Il numero contava le **linee del box** (migliaia di pixel), non le particelle.
- **Risoluzione:** box grigio neutro (0.32,0.34,0.36), che non cade in nessun bucket.
- **Lezione:** in una scena, ogni elemento non neutrale è rumore per la misura.

## E-1602 — Due canali di colore con la stessa soglia
- **Occorso:** 2026-12-02, secondo giro.
- **Osservato:** dopo E-1601, l'Acqua risultava ancora calda (`warm 5182`).
- **Causa:** il bucket "caldo" era `r > b+20`, che include i **legami gialli** `[255,229,25]`; e il bucket "giallo" (`r>120 && g>120 && b<90`) includeva l'**arancio** delle particelle `[255,128,13]`.
- **Risoluzione:** separare con **due** differenze: freddo `b > r+40`; caldo `r > b+40 && (r-g) > 60`; giallo `r>150 && g>150 && b<80`; verde `g>120 && r<100 && b<100`. Ogni bucket ora è disgiunto e verificato dai test della palette.
- **Lezione:** con più canali di colore, una sola differenza non separa: progetta le soglie perché i bucket siano disgiunti, e prova la separazione sui valori estremi attesi.

## E-1603 — Ambiente
- `node lab3d/tests/core.test.mjs` con `Select-String` esce con codice 1 quando lo script esce con 1: apparente "nessun output". Usare `Select -Last`/`*> file` per leggere l'esito.
- Un gene passato tra le **opzioni** del motore (`v0`) è stato rifiutato da `validate` (geni sconosciuti): comportamento voluto, ha evitato un errore silenzioso.
