---
type: pattern
id: P-032-ATOMICREPLACE
date: 2026-12-08
cycle: 032
title: "Lock-free reads require an atomic replacement (and a fallback when the OS refuses it)"
status: active
---

# P-032-ATOMICREPLACE — Letture senza lock ⇒ scrittura atomica

## La regola

Se un lettore **non prende un lock**, allora il documento che legge **deve** essere sostituito in modo
atomico (`scrivi un file temporaneo`, poi `rename` sopra il documento). Le due cose vanno **insieme**: un
lettore senza lock su un file riscritto in loco può vedere un documento **troncato**, e la difesa "c'è il
backup" è una sconfitta, non una soluzione.

## Perché è stato necessario (misurato, ciclo 032)

Il documento dello stato veniva riscritto **in loco** a ogni richiesta, sotto lock esclusivo, e le letture
prendevano un lock condiviso. Due problemi:

1. **Ogni lettura era serializzata** con le consegne in corso (`op=state`, `op=population` bloccavano).
2. Con la lettura resa lock-free (per non bloccare la dashboard durante una consegna), la riscrittura in
   loco diventa **insicura per costruzione**.

La misura che ha deciso la forma della scrittura (documento da ~32 KB, mediana di 15, cartella del
repository — **non** la directory temporanea, vedi P-032-CLEANCHANNEL):

| metodo | costo |
|---|---|
| riscrittura in loco (`fopen`+`ftruncate`+`fwrite`+`fflush`) | 1,70 ms |
| `file_put_contents` + `rename` | 3,09 ms |
| come sopra + copia `.bak` | 3,54 ms |

Il `rename` costa ~1,4 ms in più e **non può lasciare un documento troncato**: è il prezzo accettato.

## Il dettaglio che si dimentica

**Il lock non può stare sul documento che viene sostituito**: dopo il `rename` il file è un *inode/nome
nuovo*, e chi aveva aperto il nome vecchio non esclude più nessuno. Il lock va su un **file dedicato e
stabile** (`state.lock`) che non viene mai sostituito. Con il lock sul documento, due processi possono
credere di avere l'esclusiva.

## Quando il sistema operativo rifiuta il `rename`

Misurato su Windows: **un rifiuto ogni qualche migliaio di scritture** (un antivirus che osserva la
cartella). Un `rename` che fallisce **non** deve diventare un errore per l'utente: si **ritenta** (5 volte,
2 ms) e in ultima istanza si **degrada** alla scrittura in loco, contando l'evento. Un fallback silenzioso
è meglio di una consegna persa — ma va **contato e dichiarato**, non nascosto.

## Applicabilità

Vale per qualunque stato persistito su file letto da più processi/richieste concorrenti: contatori,
registri append-only "compattati", cache su disco, file di sessione. Non vale se esiste già un database con
transazioni vere — e infatti in questo progetto MySQL è rimandato proprio perché non verificabile
localmente; nel frattempo la forma minimale corretta è questa.
