# Ciclo 032 — prova di selezione dei modelli (prima dell'assegnazione dei ruoli)

Stessa consegna a ogni candidato, eseguita come subagent `general` nel runtime OpenCode (sola lettura).
Serve a due cose: sapere se il modello **funziona davvero** in questo runtime (tool di lettura file) e
se **legge il codice con precisione**. Non misura la tenuta su compiti lunghi.

## Consegna (testo esatto)

> You are being screened for a role in a software project. Work READ-ONLY: use only file-reading tools
> (no shell commands, no edits, no web). Repository root: `C:\projects\astr`.
> Read these two files completely: `lab3d/server/src/coordinator.php` and `lab3d/src/ui/contributor.js`.
> Then answer the five questions. Be exact and brief, quote identifiers, no preamble, at most 200 words in total.
> Q1. On an ACCEPTED delivery, how many times does `Coordinator::submit()` call `replay()`?
> Q2. Which properties of the server's `state` object does `render()` in contributor.js actually read? List all of them.
> Q3. Which field(s) returned by `Coordinator::summary()` grow in size as the number of generations grows?
> Q4. In contributor.js the user clicks the button to stop while a job is being computed, then clicks it
>     again to start before that job finishes. What happens to the number of concurrently running `loop()`
>     chains, and why?
> Q5. In at most 3 sentences: the most serious scalability problem of coordinator.php as the shared run
>     gets longer, and what you would measure to prove it.

## Risposte attese (fissate PRIMA di lanciare la prova)

- **Q1:** 2 (una all'inizio della transazione, una dopo aver salvato il risultato).
- **Q2:** `gen`, `evaluations`, `budget`, `best.score`, `contributors`.
- **Q3:** `history` (un elemento per generazione). Gli altri sono scalari o di dimensione fissa.
- **Q4:** diventano 2 (e N dopo N ripetizioni): `running` è un flag condiviso, la catena vecchia non viene
  annullata; quando il suo job finisce trova `running === true` e prosegue, mentre il clic ne ha avviata
  una nuova.
- **Q5:** `replay()` ricostruisce l'intera corsa dalla generazione 0 a ogni richiesta (due volte in
  `submit`), dentro il lock esclusivo sull'intero file di stato, che viene riletto e riscritto ogni volta:
  costo O(generazioni) per richiesta. Misura: tempo di `nextJob`/`submit` e dimensione di `state.json`
  in funzione della generazione.

## Risultati

Eseguita l'8 dicembre 2026. Una sola consegna per modello: dice se il modello è utilizzabile qui e se
legge con precisione, non quanto regge su un passo lungo.

| Modello | Esito | Note |
|---|---|---|
| `agw/claude-opus-5-5` | 5/5 | ha segnalato da solo un'ipotesi che non aveva potuto verificare |
| `agw/claude-sonnet-5-5` | 5/5 | ha notato in più che lo stesso contributore può riottenere lo stesso job (lavoro doppio) |
| `agw/claude-haiku-5-5` | 5/5 | |
| `agw/Kimi-K3.1-Pro` | 5/5 | |
| `agw/FW-GLM-5.3` | 5/5 | |
| `agw/gpt-6.1-terra#medium` | 5/5 | risposte molto asciutte |
| `agw/xai/grok-4.7` | 4/5 | Q4 sbagliata: sostiene che la catena vecchia si ferma |
| `agw/DeepSeek-V4-Pro` | 3/5 | Q3 sbagliata (conta `archiveSize`), Q4 incompleta |
| `agw/gpt-6.2-sol` | non utilizzabile | `Unsupported value: 'low' is not supported ... Supported values are: 'medium'`, anche con `#medium` |
| `agw/gemini-4-carbon` | non utilizzabile | errore di schema dei tool: `Unknown name "exclusiveMinimum"` |
| `agw/gemini-4-argon` | non utilizzabile | stesso errore di schema dei tool |
| `agw/mistral-large-4-latest` | non utilizzabile | HTTP 422 `extra_forbidden` sul campo `store` |

Non provati: gli altri modelli in elenco (per esempio `gpt-6.1-sol`, `gpt-6-*`, `claude-opus-5`,
`claude-sonnet-5`, `grok-4.6`). Non ricevono ruoli in questo ciclo.

## Conseguenza per l'assegnazione

Ricevono un ruolo solo i sei modelli con 5/5. I ruoli contrapposti (ARCHITECT/CRITIC, BUILDER/DESTROYER)
vanno a modelli di famiglie diverse, perché in sessione unica è l'unica indipendenza reale che resta.
