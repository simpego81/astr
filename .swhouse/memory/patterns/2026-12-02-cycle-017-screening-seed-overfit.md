---
type: pattern
cycle: 017
date: 2026-12-02
title: "Un GA con un solo seed di screening ottimizza quel seed: separa i seed di selezione dai seed tenuti da parte e misura il divario"
---

# Sovradattamento al seed di screening

**Contesto.** Ciclo 010 (vecchio laboratorio): il GA "migliorava" sui seed di screening e **peggiorava** su quelli nuovi. Ciclo 017 (lab3d): lo stesso, misurato con numeri netti.

**Misura (primo giro, screening su un solo seed 11).** Il migliore del GA passa da 0,842 a **0,995** in 6 generazioni sulla fitness di screening, ma sui **seed tenuti da parte {909, 1111, 1313}** ottiene **0,471** contro **0,968** del preset scritto a mano: 1,3 cicli contro 3,0, pavimenti **non** passati. Cioè: il GA aveva imparato il seed 11, non il ciclo.

**Pratica.**
1. Fissa i seed tenuti da parte **prima** di cercare e non usarli mai per selezionare (qui: 909/1111/1313).
2. Il verdetto è **solo** il confronto sui tenuti da parte, con la **stessa** configurazione (N, t, seed) per il candidato e per la linea di base (qui il preset C15B, che sta anche nella popolazione iniziale: se il GA non lo batte, la risposta è "nessun miglioramento").
3. Screening a **più di un seed** (la correzione misurata in questo ciclo): con un solo seed il punteggio di screening non è una stima della robustezza, è una misura del seed.
4. Un esito negativo è un risultato: va registrato con i numeri, non nascosto dietro "il GA sta ancora convergendo".

**Complemento (difetto trovato qui).** Gli operatori di un GA a **livelli** (genoma che cresce) non devono scrivere il valore neutro nei geni fuori dal livello corrente: quei geni portano il valore del genitore, altrimenti un individuo valido genera figli morti e il segnale di selezione sparisce.

# Esito della conferma (ciclo 018) — il pattern regge

Il ciclo 018 ha applicato questo pattern al candidato del ciclo 017: **candidato congelato** (sha256
`23d09e9e6a7e`), **10 seed mai usati** (`10001…10010`), **criterio scritto prima** (P1…P5), stessa
configurazione per il candidato e per `C15B`.

**Risultato: CONFERMATO.** Punteggio medio **0,9810 contro 0,9703** (+0,0107); cicli al minuto **3,90 contro
3,10** (+0,80); dominio appaiato **8 vittorie, 0 pareggi, 2 sconfitte**; pavimenti passati su 10/10 da
entrambi. Sui **seed tenuti da parte del ciclo 017** (3 seed) il delta era +0,011 di punteggio e +1,33 cicli:
su 10 seed nuovi il delta di punteggio è **quasi identico** (+0,0107) e quello dei cicli **più piccolo**
(+0,80). Il risultato era quindi reale, ma i 3 seed del ciclo 017 lo **sovrastimavano** nei cicli.

**Cosa ha insegnato la conferma (da riusare):**
1. Un test del segno con 10 coppie **non basta da solo**: 8 vittorie su 10 danno p = 0,0547, appena sopra
   0,05. Se il criterio poggia **solo** sulla statistica, servono ~30 coppie. Il dominio appaiato (≥6 su 10
   con ≤2 sconfitte) è una regola più pratica e più leggibile.
2. Un campione nuovo può **divergere** dalle componenti del punteggio: il seed 10008 ha il GA con **meno**
   cicli e punteggio **più alto**. Riportare sempre le componenti **grezze** (cicli, pavimenti) accanto al
   punteggio composto — altrimenti si racconta una storia sola.
3. Un individuo "più rapido in media" può essere **più lento su un seed su dieci** (10007: 2 cicli contro 4):
   la varianza tra seed va dichiarata, non mediata via.
4. I **default che contengono il numero del ciclo** (es. la cartella di evidenza) sono una trappola: la prima
   esecuzione della conferma ha scritto l'evidenza del ciclo 018 nella cartella del ciclo 017. Vanno passati
   esplicitamente.

