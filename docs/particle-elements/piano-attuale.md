# Particle Elements — il piano attuale in una pagina (2 dicembre 2026, dopo il ciclo 014)

## L'obiettivo

Far sì che le particelle passino da sole per **Fuoco → Terra → Aria → Acqua → Fuoco**, guidate da
**sette forze legate ai pianeti** sempre accese (Saturno, Giove, Marte, Sole, Venere, Mercurio, Luna).
Oggi a cambiare fase è ancora **un timer** ("il Regista"): la specifica lo vieta.

## Dove siamo

| Passo | Stato |
|---|---|
| Motore dei sette pianeti (`planets.js`) | **Fatto**, opt-in, 22 test verdi |
| Segno della forza tra particelle | **Corretto (ciclo 013)**: si respingono da vicino, si attraggono da lontano |
| Rete che non collassa | **Risolto (ciclo 014)**: nucleo di esclusione attivo + coesione ridotta; le 3 metriche di `sim` tornano sotto soglia con le **soglie invariate** (`sim 27/0`) |
| Prova che i quattro regimi esistono | **Non ancora**: Fuoco sì, Aria (con flusso) sì, **Terra 0/3 e Acqua 0/3**; l'ordine F→T→A→W non emerge (0/8) |
| Algoritmo genetico | **Fermo**: non si lancia finché il modello non è assestato |

## La notizia principale

**Il nucleo ridisegnato chiude il collasso, ma ha un costo.** Attivando il nucleo di esclusione e riducendo
del 75% la coesione, la rete non si schiaccia più: distanza minima, sovrapposizioni e "incollamento" rientrano
nelle soglie **senza toccare i test** (8 seed su 8, di cui 3 riservati). Però il nucleo è **rigido** e, a parità
di passo di tempo, **peggiora il conto dell'energia**: il caso a parametri fissi è passato da meno dell'1% al
**6–8%** (e l'errore **scende dimezzando il passo**: 12,4% → 6,2% → 3,4%). È un costo noto, non un errore di conto.

Abbiamo anche scoperto un **effetto collaterale sul rilevatore**: includeva il nucleo nel rapporto
attrazione/repulsione — inerte finché il nucleo era zero, attivo appena acceso. Ripristinata la versione
originale (tua decisione D-014-DET); il rilevatore resta **verde al 100%**.

## Cose buone misurate

- Le **8 suite** sono di nuovo tutte verdi, `sim 27/0` con le soglie **immutate**.
- Il rilevatore dei regimi resta **verde al 100%** (Fuoco/Aria 0% di confusione), con hash di configurazione invariato.
- La rete non è "mattona": raggiunge il 79–84% del raggio uniforme, velocità media 3,4–3,8, nessun blocco.
- Relazioni tra regimi **migliorate** (R6 torna a passare: nessun collasso); restano R1/R4.

## Cosa resta aperto

1. **Prova del candidato meno rigido**: il nucleo `6` con coesione ×0,1 potrebbe chiudere il collasso **senza**
   peggiorare l'energia. Primo esperimento del prossimo ciclo.
2. Il conto dell'energia con il timer (e col planetario) non chiude ancora (≈10–14%; caso fisso 6–8%).
3. Rimisurare Terra, Acqua e l'ordine dei regimi (non risolti dal nucleo).
4. I commenti dei sorgenti sono stati riallineati; il record di congelamento del rilevatore ha hash-sorgente
   stali (deviazione registrata).
5. Solo dopo: algoritmo genetico.

## Sospese (per tua decisione)

Le sessioni umane (pagine `transiti.html`/`site/`, giudizio estetico, ratifiche del ciclo 011): **non servono
per il GA**. Restano la condizione che impedisce di chiudere un ciclo come "accettato" pieno.
