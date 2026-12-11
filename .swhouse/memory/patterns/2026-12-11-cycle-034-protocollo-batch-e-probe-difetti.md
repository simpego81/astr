---
type: pattern
instance: astr
cycle: 034
date: 2026-12-11
title: "Ridurre le richieste non e' ridurre il lavoro; e un probe con verita' nota misura la critica, non la lettura"
keywords: [request batching, parking retryAfter, token bucket, simulator calibration, blind control, defect-finding probe, ground truth, model mapping, ordinal cost]
related: decisions/2026-12-11-meno-richieste-stessa-corsa.md, decisions/2026-12-11-mappatura-modelli-per-ruolo.md
---

# Due lezioni del ciclo 034

## 1. La frequenza e' la variabile, il lavoro no
La corsa necessaria e' piccola (~1000 generazioni, ~2000 richieste a 2 req/gen); il consumo che sospende il sito e' la
frequenza con cui il protocollo per-job la chiede (36 req/gen). Con piu' schede il costo cresce per un motivo
strutturale: la fase e' a barriera (16 job, poi 2), quindi le schede in eccesso **sondano a vuoto**. La leva che
funziona e' rendere il ritmo aggregato dei sondaggi indipendente dal numero di schede (parcheggio con attesa
proporzionale ai contributori attivi), non frammentare meglio il lavoro (v2/v3 peggiori di v0 a 10 schede in
`evidence-034/req-sim.out.txt`).

## 2. Uno strumento che "passa" puo' essere cieco
Il simulatore ha dato controlli verdi che con `dupP:0` / `churn:0` sarebbero rimasti verdi anche per il mutante
(CIECO); due controlli (N3, H1) sono usciti inconclusivi e sono stati **dichiarati cosi'**, non promossi. Un numero
che compare in un testo senza un output salvato (qui "6.523 timeouts") e' stato ritirato dallo Scientist che ha
rieseguito: la riesecuzione ha preso un errore che la rilettura non avrebbe visto (R-003).

## 3. Probe a verita' nota per i ruoli di critica
Il probe del ciclo 032 misurava la lettura precisa; per Critic/Destroyer conta **trovare un difetto che nessuno ha
indicato**. Probe-2 (4 difetti con file:riga, punteggio che penalizza i falsi) ha mostrato che modelli economici e
costosi trovano gli stessi 3 su 4; solo uno ha trovato il quarto. Limiti: n=1, giudice = chi scrive la verita',
verita' trovata da un modello (bias verso il suo modo di ragionare). Il costo non e' nel catalogo: i livelli sono ordinali.
