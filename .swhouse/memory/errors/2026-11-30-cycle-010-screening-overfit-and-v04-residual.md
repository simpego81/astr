---
type: error
instance: astr
cycle: 010
date: 2026-11-30
status: analyzed
---

# Ciclo 010 — Overfitting ai seed di screening (GA) e residuo energetico non d'integrazione

## E-1001 — Il GA ottimizza i seed di screening, non il comportamento

**Cosa è successo.** Due ricerche indipendenti. (A) popolazione 10, 6 generazioni, seed `[7,42]`:
fitness di screening 1.76 → 2.41; sui seed di validazione **mai usati** (`201–205`) il candidato è
**1.11** contro **2.55** del *default*. (B) popolazione 12, 8 generazioni, seed `[7,42,99]`, 92
candidati unici: screening **−0.18 → 2.557** con `floorsOk=true`; held-out il candidato crolla a
**−0.340** (`floorsOk=false`: Acqua 0.414; `R=0.000`) contro **2.548** del *default*. In entrambi i
casi il candidato è **peggiore**.

**Root cause.** Decine di candidati valutati su 2–3 seed → lo spazio dei genomi (31 geni) è ampio;
una configurazione può battere il default su poche traiettorie specifiche senza generalizzare. Il
`R=0.000` del run B mostra che il candidato non è nemmeno **stabile** tra i seed di validazione.

**Perché è prezioso.** L'anti-opportunismo §7 ha funzionato: la validazione su seed riservati (M4)
**respinge** il candidato e il best-known resta il default. Non promuovere mai un candidato se non
vince **e** rispetta il pavimento di fase sui seed riservati.

**Lezione.** Lo screening (livello 1, pochi seed) serve solo a scartare; la conferma (livello 2) usa
seed separati e più di uno. Riportare sempre `screeningTotal` **e** `validationTotal`. Vedi anche la
voce di processo: mai confrontare livelli diversi senza normalizzazione (§11).

## E-1002 — Il residuo energetico V0.4 NON è errore d'integrazione

**Cosa è successo.** Con l'opzione (c) dell'Owner (`dt = 1/240`) il residuo **non** è sceso sotto il
2%: timeline ≈ **10.5%**, constant ≈ **5.8%**. Dimezzando `dt` (1/240→1/480→1/960) il residuo scende
solo ~15% ogni volta (10.5→8.9→7.1%), con un **pavimento ~5%** — non il fattore ~2 atteso per un
errore d'integrazione del primo ordine. Nel regime timeline il residuo è quasi **uguale al conto
`regia`** (a `dt=1/120`: residuo −3227 vs `regia` −3170).

**Root cause (ipotesi forte).** C'è un **conto mancante o errato**, non un problema di passo. Il
candidato principale è il conto del Direttore (`regia`, ΔU per cambio di `kRep/kAtt/bondK` a metà
passo) oppure un termine conservativo non derivante esattamente dal potenziale (es. attrazione
dipendente da densità/clamp, o la forza di campo). Il pavimento nel regime `constant` (nessuna
`regia`) indica che almeno **un** conto è sbagliato anche senza Direttore.

**Stato.** V0.4 resta **PARTIAL**; l'opzione (c) **non** chiude il gate. Serve un ciclo di numerica
dedicato (diagnosi per conto, confronto con un integratore di riferimento). **Escalation all'Owner**
riportata.

## E-1003 — Il residuo era mascherato da un numero storico inaffidabile

Le misure del ciclo 009 (residuo 3.9% a `dt=1/120`) **non si riproducono** col codice attuale
(13.4% allo stesso `dt`). Lezione: una cifra aggregata in memoria non è evidenza; va rigenerata da
un comando eseguibile e registrata in un report append-only con l'hash dei sorgenti.