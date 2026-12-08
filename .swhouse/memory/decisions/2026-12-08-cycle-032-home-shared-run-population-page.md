---
type: decision
id: D-032-HOME
date: 2026-12-08
cycle: 032
title: "The home is the shared run that starts by itself; a population page; a slim wire; the run's state out of the served tree"
status: active — implemented and verified locally; one acceptance criterion (AC-11) NOT met and declared
order_ref: Owner's five requests, in session
---

# D-032-HOME — Cinque richieste dell'Owner in un ciclo

## Cosa è stato deciso

1. **La home del sito è la corsa condivisa**, che **parte da sola** all'apertura. Il client è pubblicato
   **due volte, identico** (`/index.html` e `/lab3d.html`, confronto byte per byte nel cancello di deploy);
   la presentazione è diventata `/come-funziona.html`. Il laboratorio locale resta, ma esplicito:
   `lab3d.html#locale` (e `file://`). **Mai** GA locale e contributore insieme.
2. **Nuova `op=population`** (sola lettura) e nuova pagina **`/popolazione.html`**: per individuo
   `i`, `status`, `genes`, `score`, `vector`, `floorsPassed`, `val`, più `geneSpec` derivato da
   `Genome::GENES`. **Niente storia, niente oracolo, niente `perSeed`.**
3. **Interfaccia responsive e gesti touch**: media query a 760 px (colonne impilate, `#stage` ad altezza
   **definita** `55dvh`/min `45vh`), fascia 761-1023 px, aree toccabili ≥44 px, testo ≥16 px,
   **Pointer Events** (un dito ruota, due pizzicano) installati per **tutte** le modalità.
4. **Protocollo magro**: le risposte di `job` e `submit` portano **solo** `gen`, `evaluations`, `budget`,
   `best` (numero), `contributors`; la consegna porta **solo** `jobId` + `perSeed` (la forma del 031 è
   ancora accettata per le schede aperte durante il deploy); la storia si chiede con `op=state&full=1`.
5. **Costo del server**: `submit()` fa **un solo** replay e poi continua; le letture **non scrivono**; il
   documento è **sostituito atomicamente** (`tmp` + `rename`, lock su `state.lock` stabile) con fallback in
   loco se il sistema rifiuta il `rename`; un file danneggiato usa la copia precedente e altrimenti
   **rifiuta**; la cartella dati sta **fuori dall'albero servito** con guardia di diniego dentro.

## Perché

Ordine dell'Owner (cinque punti, ciclo unico). Il vincolo dichiarato dall'Owner — «la corsa già sul host
è **migrata, non azzerata**» — è rispettato: nessun campo persistito è cambiato significato e il formato
del registro (config + oracle) è lo stesso del ciclo 031. Il `version` dello stato resta **2**.

## Misure che sostengono le scelte (controllate)

| Grandezza | Prima | Dopo |
|---|---|---|
| risposta `job` a gen 20 | 5.449 B | **1.126 B** |
| risposta `submit` a gen 20 | 4.578 B | **119 B** |
| richiesta di consegna a gen 20 | 941 B | **738 B** |
| `submit` a gen 20 | 128,76 ms | **62,98 ms** |
| rapporto di rete gen20/gen0 | 11,2× | **1,1×** |
| job duplicati dopo 3 stop/avvio | **42 su 58** | **0** |
| `GET /api/data/state.json` (sito reale) | **200, 525.817 B** | vietato (da riverificare live) |

## Cosa NON è stato fatto, e perché

- **AC-11/AC-3205 non raggiunto**: il costo per richiesta cresce ancora con le generazioni
  (**8,9×** `job`, **8,6×** `submit` a gen 20/gen 0, contro l'obiettivo ≤1,5×). Causa **misurata**: il
  replay deterministico, **~2,9 ms per generazione** (≈3 s per richiesta al budget della corsa). La
  correzione proposta (**checkpoint derivato**, chiave = prefisso dell'oracolo, rigioco di controllo
  periodico) **non** è stata implementata: richiede una prova di equivalenza che non c'era tempo di fare
  bene. Non si inventa una cache senza la prova.
- **Nessun rate limit / quota / verifica indipendente**: toccano il modello di fiducia del §6 e richiedono
  una decisione dell'Owner. Registrati come condizioni, non silenziati.
- **La fedeltà della vista a N=1000 non è stata ridotta**: la scena satura ancora il thread principale
  (97% del tempo attribuito). È una decisione dell'Owner, non dell'agente.

## Emendamenti / relazioni

- **Rispetta** D-031-SHAREDRUN (il registro e la sua semantica non cambiano).
- **Convive con** D-012-EXEC (sessione unica) e **D-032-MODEL** (un solo modello per tutti i ruoli, ordine
  dell'Owner ricevuto a ciclo aperto).
- **Estende** D-030-PUBLISHCLIENT (il client pubblicato ora è **la home**).
