---
type: error
cycle: 015
date: 2026-12-02
title: "Ciclo 015: metrica sbagliata proposta all'Owner (area con segno), misura della cascata sbagliata, append PowerShell fuori tabella"
---

## E-1501 — La fitness "area con segno nel piano velocità–legami" era sbagliata
- **Tentato:** proporre all'Owner (in chat, prima del ciclo) l'area con segno come fitness continua.
- **Osservato (ragionando nello Step 3, prima di scrivere codice):** F→T→A→W→F fa compiere alla velocità due periodi per ogni periodo dei legami. La traiettoria è una figura a otto, quindi l'area si annulla.
- **Risoluzione:** automa di sequenza sui quadranti (`observer.cycles`) e "catena migliore" come segnale continuo.
- **Lezione:** prima di proporre una metrica, tracciala sulla traiettoria ideale.

## E-1502 — La misura della cascata registrava l'evento sbagliato
- **Osservato:** cascata 0,00 con `mu = 0,8` (T4). Il motore registrava l'ultima scarica *propria* dei vicini, non il colpo *ricevuto*.
- **Risoluzione:** `lastDis[partner]` viene aggiornato quando la particella scarica su di esso. Solo osservazione, la dinamica è invariata. Dopo la correzione: 0,89–0,95.
- **Lezione:** ogni metrica va controllata con un caso noto (vale lo stesso per il NaN del ciclo 006).

## E-1503 — Ambiente
- `node -e` con `$1` dentro una stringa PowerShell: il `$` è stato interpretato, dando un errore di sintassi. Risolto con uno script in `%TEMP%\opencode`.
- Un `+=` PowerShell in coda al NRC ha aggiunto la riga dopo le cross-reference, fuori dalla tabella. Corretta con Node, con UTF-8 verificato (nessun mojibake).
- **Lezione:** per modificare file con caratteri non ASCII su PowerShell 5.1, usare gli strumenti di modifica o Node, non `Get-Content`/`Set-Content`.
