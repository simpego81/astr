---
artifact: decision
instance: astr
created: 2026-12-09
cycle: 033
supersedes: []
amends: []
related: [2026-11-30-single-session-cycle-derogation, 2026-12-08-modelli-unici-per-ruolo, 2026-12-09-process-review-cycles-001-032]
keywords: [instance rules, rule-evolution, precedence, derogations, enforcement, cycle 033]
language: it
---

# D-033-RULES — Regole d'istanza vincolanti (`.swhouse/rules.md`)

## Decisione

Il ciclo 033 (traccia SA, tipo rule-evolution — primo uso della traccia) codifica i meta-principi emersi con evidenza nei cicli 001–032 in **11 regole d'istanza vincolanti** (`.swhouse/rules.md`), modificabili SOLO con ciclo SA/rule-evolution:

- **Evidenza:** R-001 nessun numero senza evidenza (puntatore `percorso(:riga)` o comando DICHIArato all'enunciato); R-002 prova che il canale possa fallire (controllo positivo nell'harness permanente); R-003 la memoria non e' evidenza (riesecuzione sui numeri decisionali).
- **Governance:** R-004 le deroghe hanno scadenza (criterio misurabile + ciclo target + esito registrato in decisione/rules/metrics; per deroghe Owner: registrazione + escalation, mai rifiuto); R-005 segnale di processo non voti (dichiarazione esplicita sempre, nomination in history, campo `cycle_quality_score`, scores.yaml nullo su monomodello); R-006 metriche minime (durata ricalcolata su tutti i cicli, trend nello Step 11, limite di calendario dichiarato); R-007 matrice di validazione con owner SCIENTIST+LIBRARIAN e status onesto `provisional-owner-assigned` (NON "definitive": serve deroga Owner o VALIDATOR).
- **Memoria:** R-008 supersessione esplicita (STALE con perimetro o supersedes/amends, mai riscritture retroattive); R-009 lingua italiana + `keywords:` inglesi per le nuove voci (corpus esistente non tradotto); R-010 inventario (`docs/MAP.md`: docs/, artefatti di primo livello, decisions/ individuali; patterns/errors/knowledge per directory).
- **Enforcement:** R-011 `rules_touched:` nel frontmatter di ogni ciclo dal 034 (greppabile; assenza = finding al Step 12).

**Precedenza normativa dichiarata** (in `rules.md` E in `AGENTS.md`): ordine Owner registrato come deroga > AGENTS.md > `.swhouse/rules.md` > framework. Le regole non abrogano articoli: restringono o specificano a livello d'istanza (stessa relazione di D-012-EXEC verso `session.md`).

## Cambiamenti concreti oltre al documento

1. **AGENTS.md**: punto 4 in "Before any task, read" + punto 4 nella Session startup checklist + riga "Normative precedence on this instance".
2. **Tabella di stato "Deroghe attive e scadenze"** in `rules.md`: D-012-EXEC → verifica ciclo 034; D-032-MODEL → primi due cicli M/F post-033 con Step 5 E 6 (cap 036 con valutazione parziale).
3. **Sezioni "Verifica programmata"** aggiunte a `2026-11-30-single-session-cycle-derogation.md` e `2026-12-08-modelli-unici-per-ruolo.md` (chiusura delle clausole aperte segnalate dalla review).
4. **`validation_matrix.md`**: owner reale (SCIENTIST+LIBRARIAN, era il VALIDATOR mai esistito) e status onesto.
5. **Baseline retroattiva metriche**: durata media calcolata su tutti i frontmatter (7 giorni/32 cicli, media ~0,21, mediana 0, limite dichiarato) — primo valore non-null dopo 32 cicli.
6. **Knowledge entry della review** (`2026-12-09-process-review-cycles-001-032.md`): artefatto dei numeri-quadro del Step 1 del ciclo 033.

## Perche' (valore)

La review 2026-12-09 ha misurato: ~29 suggerimenti di processo in 32 cicli, ~16 implementati come convenzioni, ~13 persi; metriche `null`; 0 voti; deroghe senza verifica. La traccia SA esisteva nel framework e non era mai stata usata: le lezioni non diventavano regole. Costo di questa decisione: un ciclo. Costo del non-decidere: reimparare le stesse lezioni a ogni ciclo (già misurato: E-2501 dovette ricapitare due volte prima di diventare P-029).

## Limiti dichiarati

- La lettura di `rules.md` resta volontaria: R-011 rende l'omissione RILEVABILE (campo greppabile), non impossibile.
- Il corpus di memoria resta misto IT/EN per sempre (niente traduzioni retroattive, R-008); R-009 vale solo per le nuove voci.
- `cycle_quality_score` parte dal ciclo 033: i 32 record passati non vengono retro-popolati.
- La durata media e' di calendario: quasi sempre 0 sotto sessione unica — dichiarato dentro R-006 stessa.

## Esito

**ACCEPTED WITH CONDITIONS** (Step 12 del ciclo 033, 2026-12-09). Condizioni vincolanti: C-3301 `rules_touched` nel frontmatter dal ciclo 034; C-3302 verifica D-012-EXEC al ciclo 034; C-3303 osservazione D-032-MODEL nei primi due cicli M/F post-033 (cap 036); C-3304 le sei condizioni del ciclo 032 restano in vigore sul prossimo ciclo di prodotto; C-3305 (non vincolante) project-context di AGENTS.md noto-stale, correzione su ordine Owner. Record completo: `cycles/archive/cycle-033.md`.
