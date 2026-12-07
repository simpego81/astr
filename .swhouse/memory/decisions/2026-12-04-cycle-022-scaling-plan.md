---
type: decision
id: D-022-SCALE
cycle: 022
date: 2026-12-04
title: "Piano di scala di Lab3D oltre i mille oggetti (target ~5000): esatto prima, statistico poi, GA parallelo, geni da riottimizzare"
status: accepted
---

# Contesto
L'Owner vuole N > 1000 (target ~5000), densita' costante, vista + GA + offline. Tolleranza: prima solo ottimizzazioni esatte, poi statistiche con criterio fissato prima.

# Decisione (piano; nessun codice modificato)
- Tappe: 0 misure (caldo a 2000/5000, render, banco T6) -> 1 esatti E1-E3 -> 2 GA parallelo (pool di Worker, riordino per indice) -> 3 vista non bloccante/ritmo adattivo -> 4 O1/O2/O4 (celle fini, Verlet, Wasm) solo dopo i numeri -> 5 riottimizzare i geni a N alto. Un ciclo per tappa (023-027).
- Test T0-T9 con soglie fisse (cfr. cycle-022.md): hash esatto per E; ombra <=1e-9 fino a 10 s; TOST su 30 semi (+-0,5 cicli, occupazioni +-0,03); mutazioni che devono fallire.
- Un intervento O/A fuori da T3 non entra, anche se piu' veloce.

# Fatti misurati che guidano il piano
- N=1000 caldo ~3,6-4,3 ms/passo; N=5000 freddo ~11 ms; 14-15% dei candidati utili; `forPairs` 56%.
- Orizzonte caotico ~14 s (1e-13 -> 1e-3): niente confronto di stato intero oltre ~10 s.
- C15B a N=1000 non chiude il ciclo (0-1 cicli/60 s): serve ricalibrare i geni.
- dt piu' grande: cicli medi 2,33 / 2,33 / 3,0 / 3,67 per 1/240, 1/120, 1/60, 1/40.

# Condizioni
C-2201, C-2202, C-2203 (vedi cycle-022.md).
