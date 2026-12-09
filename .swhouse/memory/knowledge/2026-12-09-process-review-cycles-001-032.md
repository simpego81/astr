---
artifact: knowledge
instance: astr
created: 2026-12-09
cycle: 033
keywords: [process review, efficiency, evolution, meta-principles, rule-evolution, software-house-ai, cycle metrics]
language: it
---

# Review del processo — cicli 001–032 (baseline per R-001..R-011)

Review condotta il 2026-12-09 prima del ciclo 033 (traccia SA/rule-evolution), che l'ha codificata nelle regole d'istanza `.swhouse/rules.md`. Questo file e' l'ARTEFATTO dei numeri-quadro citati dal ciclo 033 (AC-3302 estesa, finding F-05 del Critic).

## Metodo

3 subagent a contesto fresco (archivio cicli; memoria+reputazione; prodotto+framework) + sintesi inline. File letti: 32 `cycles/archive/cycle-*.md`; 34 decisions + 23 patterns + 29 errors + 5 knowledge; `memory/validation/{validation_matrix,non_regression_checklist}.md`; `reputation/scores.yaml` + 32 `reputation/history/`; `software-house-ai/protocols/operational-cycle.md` v1.1 + `agents/11-evolution-master.md` + `CONSTITUTION.md`; `docs/MAP.md`; `AGENTS.md`; reflog git.

## Numeri-quadro (con evidenza)

| Numero | Valore | Evidenza |
|---|---|---|
| Cicli completati | 32 in 24 giorni (2026-11-15 → 2026-12-08) | `cycles/archive/` + frontmatter |
| Esiti | 29 decided + 3 superseded; **8 dei 29 chiusi per waiver Owner** (2026-12-07) | `metrics/summary.yaml` r.4–13; `memory/decisions/2026-12-07-owner-backlog-closure-waiver-supersede.md` |
| Cicli con codice prodotto | ~19 su 32; 6 plan-only (008, 019, 022, 025, 026) + 007 interrotto | archivi per ciclo |
| Linea abbandonata | `lab/` = cicli 006–014 (9 cicli, 2 escalation mai risposte: residuo V0.4 rimesurato nei cicli 009→010→013→014) | archivi; D-BACKLOG |
| Suggerimenti di processo (Step 11) | ~29 emessi; **~16 implementati con credito esplicito**, ~13 mai attuati | tabella per-ciclo nella review; crediti espliciti es. ciclo 009 ("la proposta del ciclo 008 ha funzionato"), 013 ("applicata e ha retto"), 014 ("la lezione del ciclo 013 e' stata applicata") |
| Metriche di processo | `average_cycle_duration_days` / `knowledge_reuse_rate` / `evidence_rate` = `null` per 32 cicli | `metrics/summary.yaml` r.23–30 |
| Reputazione | 0 voti in 32 history; protocollo v0.1 multi-votante SOSPESO su monomodello (quindi conforme, ma il Cycle Quality Score v0.2 non era persistito) | `reputation/history/*.yaml`; `software-house-ai/protocols/reputation.md` r.5 |
| Durata media (baseline retroattiva, calcolata nel ciclo 033) | **somma 7 giorni, media 0,21–0,22, mediana 0** | comando: PowerShell su 32/33 frontmatter `opened`/`closed` (v. ciclo 033 Step 7); LIMITE: durata di calendario, quasi sempre 0 sotto D-012-EXEC — non misura lo sforzo |
| Traccia SA usata | mai, prima del ciclo 033 | `operational-cycle.md` r.26 + archivi (nessun `track: SA`) |

## Trovate principali

**Punti di forza (auto-correzione reale):** pipeline errore→pattern→NRC (i difetti di prodotto corretti una volta non ricompaiono; cio' che ricorre e' attrito ambientale: PowerShell, antivirus, glob); supersessione esplicita (`supersedes:`/`amends:`, banner STALE perimetrati); risultati negativi dichiarati, mai sepolti (AC-1108, segno invertito, overfit 1-seed, benchmark falsificato da A/A control, difetto di sicurezza ciclo 032); pattern piano→implementazione con gate "zero deviazioni" (019→020, 022→023/024); Playwright ha convertito ex-gate umani in controlli macchina (da DEFERRED dominante 001–010 ad ACCEPTED dominante 019–032); `current.md` come state carrier ha retto a ogni interruzione.

**Debiti (motivo del ciclo 033):** l'istanza impara ma non istituzionalizza — le regole scoperte restavano convenzioni; domande bloccanti senza scadenza (proposta P4 ciclo 001 mai adottata); deroghe D-012-EXEC/D-032-MODEL con verifica mai programmata; reputazione e metriche come cerimonia senza segnale; accettazioni sottili seguite da difetti reali (031→032: registry scaricabile dal sito live); il deliverable del ciclo 020 accettato dall'Arbitro e rifiutato dall'Owner come incomprensibile (i criteri verificavano il funzionamento, non il valore comunicativo).

## Sugerimenti mai attuati (elenco, per futuro recupero)

Metriche di processo (ciclo 001); deadline/default per domande bloccanti (001-P4); naming del loop Step 9→fix→riverifica max 2 giri (001-P1); deduplica check ricorrenti (001-P3); conversione H→A degli item umani automatizzabili (006, ribadito 029); `protocols/frontend-checklist.md` locale (006); "no number without evidence" come regola (011 — ora R-001); mini-Critic su meccanismi aggiunti a meta' ciclo (015); mostra all'Owner l'ordine di grandezza prima di scegliere UX (021).

## Cosa ne e' derivato

Ciclo 033 → `.swhouse/rules.md` (R-001..R-011), tabella "Deroghe attive e scadenze", programmazione verifiche D-012-EXEC (ciclo 034) e D-032-MODEL (primi due M/F, cap 036), campo `rules_touched` dal ciclo 034, `cycle_quality_score` nei record history dal ciclo 033.
