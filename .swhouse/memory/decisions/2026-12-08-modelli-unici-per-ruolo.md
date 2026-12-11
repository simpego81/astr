---
type: decision
id: D-032-MODEL
date: 2026-12-08
cycle: 032 (ordine ricevuto a ciclo aperto, dopo lo Step 8)
title: "Un solo modello per tutti i ruoli: agw/DeepSeek-V4.1-Flash (istanza astr)"
status: SUPERSEDED il 2026-12-11 (ciclo 034) da D-034-MODEL (`2026-12-11-mappatura-modelli-per-ruolo.md`) per ordine dell'Owner; la verifica programmata NON e' mai stata eseguita (ne' superata ne' fallita). Contenuto sotto lasciato leggibile (R-008).
superseded_by: D-034-MODEL
ordered_by: Owner, in sessione
supersedes: la mappatura per ruolo del ciclo 032 (`.swhouse/instance.yaml`, prima versione)
---

# D-032-MODEL — Tutti i ruoli sullo stesso modello

## Decisione

L'Owner ha ordinato che **tutti i ruoli** dell'istanza `astr` girino su **un solo modello**:
`agw/DeepSeek-V4.1-Flash`. `.swhouse/instance.yaml` e' stato riscritto: gli undici ruoli operativi
(COORDINATOR, PRODUCT_OWNER, ARCHITECT, EXPLORER, CRITIC, DESTROYER, BUILDER, OPTIMIZER, SCIENTIST,
LIBRARIAN, EVOLUTION_MASTER) e l'ARBITER puntano ora tutti a quell'identificativo.

Sostituisce la mappatura precedente dello stesso ciclo, scelta con una prova comparativa a 5 domande a
risposta fissata (`.swhouse/cycles/evidence-032/model-probe.md`) e con le coppie contrapposte su famiglie
diverse. Quella prova **resta nella storia** del ciclo e non e' piu' la base dell'assegnazione.

## Giustificazione

Ordine dell'Owner, non una proposta dell'agente. Nessuna motivazione tecnica e' stata dichiarata
dall'Owner; il compito dell'agente e' applicarlo e **dichiararne le conseguenze misurabili**.

## Conseguenze dichiarate (non nascoste)

1. **Cade l'indipendenza di famiglia** fra le coppie contrapposte: ARCHITECT↔CRITIC, BUILDER↔DESTROYER,
   BUILDER↔SCIENTIST. Era l'unica indipendenza che restava dopo la deroga di sessione unica
   (D-012-EXEC), perche' in una sola sessione Critic e Destroyer leggono comunque il testo dei
   predecessori.
2. **Resta l'indipendenza strutturale**, che il framework richiede comunque e che non dipende dal modello:
   ruoli e formati distinti con domande diverse; ogni Step dichiara se e' girato come subagent o inline;
   chi verifica **riesegue** i comandi e confronta i numeri invece di riusare l'output del costruttore;
   le divergenze si registrano invece di appianarle; l'Arbiter decide su prove.
3. **Il costo di una verifica debole cresce.** Con un solo modello, un errore di lettura condiviso dai
   ruoli non viene intercettato dalla diversita': l'unico contrasto sono le **prove grezze** (comandi,
   output, byte) e i test automatici. Conseguenza operativa: nei ruoli di critica e verifica si riduce la
   quota di giudizio e cresce la quota di misura.
4. **Cosa NON cambia nel ciclo 032, per onesta' storiografica:** gli Step 3, 4, 5, 6 e 8 sono stati
   eseguiti come subagent sui modelli della mappatura precedente (opus-5-5, FW-GLM-5.3, Kimi-K3.1-Pro,
   gpt-6.1-terra, claude-haiku-5-5) e restano dichiarati come tali. L'ordine dell'Owner e' arrivato **a
   ciclo aperto, dopo lo Step 8**: gli Step 9-12 girano sul modello unico, inline.

## Verifica (Art. 11.3-11.4) — aperta

- **Non c'e' una verifica sperimentale** del nuovo assetto: il ciclo 032 e' il primo che ne misura gli
  effetti, e solo in parte (la mappatura e' cambiata a meta' ciclo, quindi il ciclo 032 **non** e' una
  prova pulita del modello unico).
- **Approvazione dell'Arbiter: non ancora espressa.** Lo Step 11 (EVOLUTION_MASTER) e lo Step 12
  (ARBITER) del ciclo 032 devono valutare questa deroga insieme a D-012-EXEC e, se serve, proporne la
  revoca.
- **Criterio di revoca proposto (da ratificare):** se in due cicli consecutivi lo Step 11 registra che la
  critica (Step 5) e la distruzione (Step 6) hanno aggiunto **solo** conferme di quanto gia' dichiarato
  dall'Architect, la diversita' di modello va ripristinata sulle coppie contrapposte.

## Cose che questa decisione NON cambia

- Il protocollo: step, track, formati, prefissi di ruolo, checklist di chiusura, Art. 20 e Art. 25.
- D-012-EXEC (sessione unica) e le sue mitigazioni.
- La regola del framework per cui il verificatore non deve riusare l'output del costruttore: resta un
  requisito, ora soddisfatto **solo** con prove rieseguite e non con la diversita' di modello.

## Verifica programmata (ciclo 033, regola R-004) — registrata, non ancora eseguita

- **Ciclo target: i primi due cicli traccia M/F successivi al 033 che eseguono Step 5 E Step 6** (il criterio
  originale osserva Critic E Destroyer). Se non arrivano entro il ciclo 036: valutazione parziale dichiarata
  e scalata all'Owner.
- Criterio keep: due cicli consecutivi in cui Critic E Destroyer aggiungono difetti reali (non solo conferme)
  → il modello unico regge; altrimenti la diversita' di modello va ripristinata sulle coppie contrapposte.
- Stato di questa verifica: `.swhouse/rules.md` § "Deroghe attive e scadenze" (riga D-032-MODEL).
- Alla verifica: esito qui (status + sezione Verifica), nella tabella di `rules.md` e in `metrics/summary.yaml`.
