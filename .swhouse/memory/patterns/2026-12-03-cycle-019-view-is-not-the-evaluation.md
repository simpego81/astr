---
type: pattern
id: P-019-VIEW
cycle: 019
date: 2026-12-03
title: "La vista non è la valutazione: etichetta la divergenza di fedeltà e congela i payload che attraversano confini asincroni"
---

# Pattern

**Contesto.** Qualunque strumento che *mostra* un artefatto mentre un processo lo *valuta* (qui: la
scena 3D mostra il migliore del GA mentre la fitness lo punteggia altrove) ha due verità distinte:
i parametri della vista (N, seed, durata, tempo reale) e i parametri della valutazione (fedeltà di
screening, seed di selezione, simulazione finita). L'utente non può vederla, la differenza: crederà
di guardare "quello che ha fatto il punteggio".

**Antipattern.**
1. Riusare il canale di messaggistica transitorio dell'app (`panel.message`, slot singolo
   last-write-wins) come etichetta persistente: il prossimo messaggio cancella la dichiarazione di
   onestà **e** gli errori.
2. Conservare per riferimento un payload ricevuto da un percorso **sincrono** (dove niente clona):
   nel GA, `promote()` muta i geni in place — un defer che si applica dopo mostra geni diversi da
   quelli che hanno prodotto il punteggio, in silenzio. Verificato con esecuzione (probe c019):
   la summary espone un **riferimento vivo**.

**Soluzione.**
1. **Etichetta dedicata e persistente** nel punto in cui l'utente guarda, con gli elementi minimi:
   cosa è mostrato (gen/punteggio/livello), a quale fedeltà, e la dicitura esplicita
   "riproduzione indicativa" quando vista e valutazione divergono. I dati dell'etichetta derivano da
   una sola fonte per campo (SPOTU applicato all'etichetta).
2. **Deep copy alla ricezione** di qualunque payload conservato oltre l'istante (costo nullo, 17 geni;
   il difetto è silenzioso altrimenti).
3. Quando un valore può "peggiorare" per un motivo legittimo (es. il migliore di generazione sotto
   il bestEver dopo una promozione di livello), mostrare **il motivo accanto al numero** (il livello),
   altrimenti l'utente legge "regressione" dove c'è un cambio di regime.

**Segnale d'allarme.** Se il piano di una funzione visuale discute *dove* scrivere l'onestà ma non
*cosa* succede ai payload tra ricezione e uso — i due difetti sopra sono già dentro.

# Applicazioni nel progetto

- lab3d vista live del GA (ciclo 019, DEC-3/DEC-7); riusabile per le future viste popolazione/replay
  e per qualunque dashboard che mostri risultati di ottimizzazione.
