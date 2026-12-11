---
type: decision
id: D-034-REQUESTS
date: 2026-12-11
cycle: 034
title: "Ridurre le richieste client-server (host con limite di hit) mantenendo la coerenza della corsa: valutazione e piano"
status: accepted-with-conditions (VALUTAZIONE: nessun codice di prodotto modificato)
keywords: [hit limit, InfinityFree, request reduction, protocol v3, op=work, lease, parking, token bucket, leader tab, dashboards, hardening, lease hoarding, store.php empty file, flags unbounded, flood D1]
---

# D-034-REQUESTS — Meno richieste, stessa corsa

## Problema
L'host (InfinityFree) sospende l'account per 24 h oltre 50.000 hit/giorno per account; ogni richiesta e' un hit. Il
protocollo attuale costa 2 richieste per job (`lab3d/src/ui/contributor.js:133,162`): ~36 richieste/generazione.

## Decisione (raccomandata, da implementare in cicli successivi)
Protocollo **v3**: un'unica `POST op=work` che consegna, rilascia e chiede; lease dell'intera fase a un solo detentore;
parcheggio con `retryAfter` deciso dal server; secchio globale di gettoni **dentro `state.json`** (non `budget.json`);
token `rev` monotona per corsa per le letture condizionali; dashboard a 60 s solo se visibili con backoff adattivo;
leader per browser come miglioramento **opzionale**; vecchi client: 426 su `op=job` senza `v`, `op=submit` vecchio accettato.
**Prima**, un ciclo di **hardening** sui difetti gia' sfruttabili oggi (indipendente dal protocollo).

## Numeri (MODELLO calibrato, non misura sul host; `evidence-034/req-sim-v5.out.txt`)
Corsa da 1000 generazioni: 36.000 -> 2.001 richieste (1 scheda, 18x); a 10 browser 61.548 -> 2.439 (25x; 4,9% del limite
giornaliero contro 123%). **AC-3402 (<= 20.000/giorno API a 10 schede) NON e' soddisfatto in modo robusto:** 20.346 con
leader, 23.738 senza leader a 10x3; richiede taratura dopo la lettura del contatore reale.

## Difetti verificati nel codice, sfruttabili OGGI (indipendenti dal batching)
`coordinator.php:63-66` (lease hoarding), `store.php:149` (file vuoto => corsa nuova senza consultare `.bak`),
`store.php:101` (raw corrotto sovrascrive `.bak`), `coordinator.php:338-340`+`fitness.php:71` (`flags` senza limite sui
valori), `coordinator.php:96-110` (`submit` senza controllo lease), `coordinator.php:68` (`stats.by` senza limite).

## Condizioni vincolanti
1. Nessun checkpoint/cache derivata dalla corsa senza prova bit-a-bit su exact-v1 (condizione 1 del ciclo 032 invariata).
2. Ciclo H (hardening) PRIMA del ciclo P (protocollo); ogni difetto ha un test che fallisce sul codice attuale.
3. Nessuna implementazione senza PHP verificabile: il ciclo P richiede una macchina con PHP o il test su un host.
4. Cache HTTP delle dashboard solo dopo la sonda del proxy (PENDING_HUMAN).

## Limiti dichiarati (non nascosti)
- N3 (rinnovo lease per dispositivi lenti) **inconcluso**; H1 (cooldown contro l'hoarder) **cieco/inatteso**: ferma un cookie fisso, non cookie a rotazione (serve C-3101).
- I2 e I5 non hanno mutanti eseguibili qui. I controlli I1/I3 falliscono solo sotto stress iniettato (`dupP`, `churn`).
- A replay 16,3 ms/gen v5 non finisce (I3 FAIL): il costo per richiesta, non il numero, diventa il collo.

## Decisioni che spettano all'Owner (non risolvibili dal ciclo)
1. **D1 — flood pubblico:** ogni richiesta e' un hit prima che giri il PHP; nessun protocollo server-side protegge
   il contatore. Opzioni: fronting con filtro e origine non aggirabile / cambio host / accettare il rischio.
2. **C-3101 — inviti/token**: unica protezione reale da sybil e cookie a rotazione.
3. **Leggere il contatore hit** del pannello InfinityFree (prima/dopo) per tarare `B_day` e per sapere se e' davvero
   cio' che ha sospeso il sito (PENDING_HUMAN).
