---
type: pattern
id: P-024-TRANSPORT
cycle: 024
date: 2026-12-05
title: "Il trasporto del calcolo non e' parte della corsa: riordino per indice, decisioni seriali, degradazione = lo stesso codice con K=0"
---
- Parallelizzare SOLO le simulazioni indipendenti; ogni decisione (ranking, inserimento in cache, conteggio valutazioni, breeding) resta seriale e nello stesso ordine.
- I risultati si riconciliano per INDICE di job, mai per ordine di arrivo; i mutanti "risultato nello slot sbagliato" e "combine per ordine di arrivo" devono essere catturati dai test.
- Lo stato di trasporto (`run.pre`, la dimensione del pool) non entra mai nell'export: l'identita' seriale/parallelo e' per costruzione.
- Il seriale e' il caso pool=null dello stesso codice: un solo percorso da mantenere, nessuna divergenza invisibile.
- Dopo OGNI modifica a un modulo puro eseguire il build (gate sul bundle), non solo le suite Node (E-2401).
- Riusabile per il lavoro distribuito su server (ciclo 025): un job remoto e' lo stesso (genoma, cfg, seed).
