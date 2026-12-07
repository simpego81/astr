---
type: errors
instance: astr
cycle: 004
date: 2026-11-19
title: "Sei difetti reali trovati dal Self-Test del ciclo 004 (sito)"
---

# Difetti del ciclo 004 — sito astr

Tutti intercettati **durante lo Step 7 (Self-Test)** e corretti prima della consegna. Registrati per il valore
didattico: cinque su sei sono **dell'implementazione**, uno è un **limite della specifica** scoperto dalla misura.

## E1 — Un valore `0` usato come flag di presenza (colori)
- occurred_at: Step 7, sessione 2026-11-19
- what was attempted: clustering dei pianeti concordi in `aspect-colors.js`
- what was observed: ogni pianeta risultava in un cluster a sé; i trigoni/sestili non univano nulla
- cycle: 004
- root cause: `if (!rootSeen[r]) { rootSeen[r] = clusters.length; ... }` — il **primo** cluster scrive il valore
  `0`, e `!0 === true`, quindi il test “già visto” falliva e ogni membro oltre il primo del cluster radice-0 creava
  un cluster nuovo.
- resolution: test `rootSeen[r] === undefined`.
- lesson: **un indice/contatore che può valere 0 non è un flag booleano.** Mai testare la *presenza* con la
  *verità* di un valore numerico.

## E2 — Specifica impossibile: separazione ≥ 60° per **tutte** le coppie di cluster
- what was attempted: garantire 60° di distanza cromatica fra cluster non concordi
- what was observed: con 9–10 cluster il riparatore greedy non converge (alcune coppie restano a ~20°)
- cycle: 004
- root cause: con ΔHue minimo 60° stanno al massimo **6** tinte distinte (360/60); una carta natale ha fino a 10 cluster.
  La richiesta, presa alla lettera, è **matematicamente impossibile**.
- resolution: AC-213 **raffinato con prova** — tesi ≥ 60° (il contrasto che significa), non collegati ≥ 25° (14 slot);
  il test lo verifica su carte sintetiche e reali.
- lesson: quando un criterio numerico non è soddisfacibile, la risposta corretta è **misurare e raffinare il criterio**,
  non nascondere il fallimento.

## E3 — Una correzione che cancella la riga utile
- what was attempted: far leggere il body a `readBody` senza resettare la connessione
- what was observed: ogni PUT arrivava con body vuoto
- cycle: 004
- root cause: la modifica aveva **rimosso `chunks.push(c)`**, lasciando il solo conteggio della dimensione.
- resolution: ripristinato il push.
- lesson: una patch di gestione errori può **eliminare la funzionalità primaria**; il test di integrazione la coglie
  solo perché *esegue* la richiesta (ragionare sul codice non l'avrebbe vista).

## E4 — Doppio `?` nell'URL di callback del provider demo
- what was attempted: redirect a `redirect_uri` che conteneva già una query (`?provider=demo`)
- what was observed: `.../auth/callback?provider=demo?code=...` → `provider` errato → state non trovato
- cycle: 004
- resolution: `withQuery(uri, qs)` che scegle `?` oppure `&`.
- lesson: non concatenare query string a URL che possono già averne.

## E5 — Un `display` d'autore vince su `[hidden]`
- what was attempted: nascondere gli overlay via attributo `hidden`
- what was observed: **tutti** gli overlay sempre visibili (schermata dimmata, form e dialogo sovrapposti)
- cycle: 004
- root cause: la regola d'autore `.overlay { display: grid }` sovrascrive la regola UA `[hidden] { display: none }`
  (gli stili d'autore battono sempre quelli UA, a parità di specificità).
- resolution: `.overlay[hidden], .panel[hidden] { display: none !important; }`
- lesson: `hidden` **non** è garanzia se una classe imposta `display`. Verificare sempre il rendering **osservato**
  (screenshot), non quello atteso.

## E6 — Rifiutare prima di leggere il body corrompe la connessione keep-alive
- what was attempted: rispondere 403 a una mutazione non autorizzata senza leggere il body
- what was observed: la **richiesta successiva** sulla stessa connessione riceveva il body di quella rifiutata
  (o un body vuoto) → `anno non valido`
- cycle: 004
- root cause: body non consumato + connessione riusata → i byte residui vengono interpretati come richiesta nuova.
- resolution: **drenare il body prima di ogni rifiuto** (limite 8 KB; in overflow si continua a drenare e si risponde 413).
- lesson: una risposta anticipata **non** esonera dal consumare la richiesta; nei server HTTP il “prima” e il “dopo”
  contano sulla stessa connessione.

## Nota
Il difetto E3 è nato dalla correzione di E3-E6 (stessa sessione): la lezione trasversale del ciclo è che il Self-Test
**eseguito** ha trovato 6 difetti che l'ispezione logica non aveva visto — coerente con la lezione del ciclo 003
(la conformità dichiarata non è la verifica).