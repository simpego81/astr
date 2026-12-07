---
type: decision
id: D-021-STREAM
cycle: 021
date: 2026-12-03
title: "Il GA parte da solo all'apertura e la scena mostra ogni simulazione valutata, una alla volta (evento per simulazione + player a coda)"
status: accepted
verified_by_owner: 2026-12-04
---

# Contesto
Feedback dell'Owner sul ciclo 020: la "Diretta" cambiava la scena una volta per generazione (~40-75 s) e "non si capisce bene".
Scelte dell'Owner (domande poste): ogni individuo valutato; vista ~8x in coda; avvio automatico che continua finché non si ferma.

# Decisione
- **`Evolve.step(run, onEval)`**: hook PASSIVO, emette solo le simulazioni davvero eseguite (non cache-hit, non elitisti). Corsa byte-identica con/senza hook (test). Primo intervento in `ga/` dopo il divieto AC-3 dei cicli 019/020: deroga motivata dal requisito (si osserva solo ciò che il worker annuncia) e limitata a modifiche additive.
- **Worker**: `tag` del comando ripetuto in ogni risposta; `step` con `stream:true` posta `individual`.
- **Pagina**: ciclo di passi da 1 generazione con contropressione (`shouldPump`: backlog <= una popolazione), `epoch` che scarta le risposte di una corsa abbandonata, `Interrompi` immediato (il worker è monothread: lo stop vero aspetta la generazione in corso), `autostart()` solo con Worker (`#manuale` lo disattiva).
- **Player** in `makeLive`: coda -> segmento (un segmento per seed; stessi geni/seed/N/t della fitness) -> hold 1,2 s reali, congelato in pausa -> successivo. `state.limit` = numero esatto di sottopassi (nessun overshoot): la traiettoria mostrata è quella valutata (hash fisico).
- Conseguenza dichiarata: la ricerca è legata al ritmo della vista (~1 minuto/generazione a schermo).

# Verifica
stream 34/0, `--stream` 10/10 (hash fisico == simulazione indipendente; mutazione +1 passo -> 12/12 mismatch), `--dom` 8/8, `--live` 8/8, `--ga` 7/7, core 66/0, worker 9/0, live-view 19/0.

# Condizioni
- **C-2101 (L3-7/NRC-H-012): SODDISFATTA il 2026-12-04.** L'Owner ha aperto la pagina e ha dichiarato: "ho fatto la validazione, è tutto perfetto". Verdetto complessivo, non per singola domanda.
- **C-2102:** C-5 dichiarato — i cicli ricontati dalla vista possono differire da quelli del GA; l'etichetta mostra quelli del GA.
- **C-2103:** se ~1 min/generazione è troppo lento: aumentare la velocità o sganciare la ricerca dalla vista (cambia l'ordine di grandezza della coda).
