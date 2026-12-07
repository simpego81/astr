# Particle Elements — dove siamo (30 novembre 2026)

## In una frase

**Quello che vedi nella pagina non è cambiato.** Abbiamo costruito gli strumenti per misurare e
cercare parametri migliori. L'algoritmo genetico è partito, ma **non ha trovato niente di meglio**
della configurazione attuale. Quindi la simulazione ha ancora gli stessi difetti visivi che hai
notato.

---

## 1. Cosa vedi oggi nella pagina

| Fase | Cosa dovrebbe vedersi | Cosa si vede davvero |
|---|---|---|
| **Fuoco** | particelle che si allontanano e si disperdono con energia | nuvola sparsa ma **ferma**, a grumi: **non si espande** |
| **Terra** | particelle che si avvicinano e formano gruppi | rete di legami **già completa**: non si vede il "formarsi" |
| **Aria** | gruppi che si cercano, si muovono, si uniscono e si separano | rete fissa **quasi uguale all'Acqua**: niente gruppi in movimento |
| **Acqua** | rete stabile ma viva, con piccole vibrazioni | rete fissa, **difficile da distinguere dall'Aria** |

Il problema più grave: **Aria e Acqua sembrano la stessa cosa.**

Le fasi, inoltre, cambiano ancora perché **un timer cambia i parametri** ("il Regista"): non
emergono ancora da sole dalla dinamica.

---

## 2. Cosa è stato fatto finora

| Ciclo | Cosa | Cambia quello che vedi? |
|---|---|---|
| 009 | Controlli di correttezza del motore (stato, determinismo, errori numerici) | No |
| 010 | Strumenti per **misurare** le fasi, **fotografarle** e **cercare parametri** con un algoritmo genetico | No |

In pratica abbiamo costruito il "laboratorio di prova", ma non abbiamo ancora un risultato
migliore da mostrarti.

---

## 3. L'algoritmo genetico: cosa ha fatto

Funziona così:

1. crea molte configurazioni di parametri a caso;
2. fa girare la simulazione per ognuna (in versione ridotta, per risparmiare tempo);
3. dà a ognuna un voto per fase (Fuoco, Terra, Aria, Acqua);
4. tiene le migliori, le mescola e le modifica un po';
5. ripete per alcune generazioni;
6. alla fine **riprova la migliore su casi nuovi**, mai visti prima, per vedere se è davvero buona.

**Risultato:** in due tentativi la configurazione "migliore" sembrava buona sui casi di prova, ma
sui **casi nuovi era peggiore** di quella attuale. Era solo fortunata. Quindi è stata scartata,
giustamente. Il controllo ha funzionato; la ricerca no.

---

## 4. Perché non ha funzionato (in parole semplici)

1. **Ricerca troppo piccola.** Circa 150 configurazioni provate in totale, su 31 parametri. È
   pochissimo: come cercare una strada in una città guardando dieci incroci.
2. **Il voto non guarda le immagini.** L'algoritmo giudica con dei **numeri** (velocità, numero di
   legami, distanza media…) che dovrebbero rappresentare "si vede Fuoco". Se quei numeri non
   corrispondono bene a ciò che vedi tu, l'algoritmo ottimizza la cosa sbagliata.
3. **Forse il modello non sa fare l'Aria.** Per avere "gruppi che si muovono insieme e si cercano"
   può mancare un meccanismo nella fisica (ad esempio: particelle con preferenze diverse, o legami
   che trasmettono il movimento). Se manca, **nessun parametro** lo farà comparire.
4. **Il timer comanda ancora le fasi.** Se i parametri di ogni fase sono imposti a tempo, la ricerca
   deve trovare **quattro configurazioni** che funzionino insieme: è più difficile.

---

## 5. Cosa propongo per arrivare a un risultato accettabile

In ordine:

1. **Una fase alla volta.** Prima far funzionare **Fuoco** da solo (deve espandersi), poi **Terra**,
   poi **Aria**, poi **Acqua**. L'algoritmo genetico cerca i parametri **di una sola fase** per
   volta: molti meno parametri, ricerca molto più efficace.
2. **Ricerca più grande e più lunga.** Migliaia di prove invece di centinaia, anche lasciandola
   girare per ore.
3. **Voto più vicino a ciò che vedi.** Per ogni fase, i 5 migliori candidati diventano **brevi
   video** che guardi tu (e che guardo anch'io). **Il tuo giudizio orienta la ricerca successiva.**
4. **Aggiungere all'Aria il meccanismo mancante**, se il punto 1 dimostra che i parametri da soli
   non bastano. Questo cambia la fisica: **lo faccio solo con la tua approvazione.**

Il controllo sui "casi nuovi" resta: nessuna configurazione viene adottata se è solo fortunata.

---

## 6. Cosa mi serve da te

- **Va bene procedere "una fase alla volta", iniziando dal Fuoco?**
- **Mi autorizzi ad aggiungere un meccanismo per l'Aria** se i parametri non bastano?
- **Quanto tempo di calcolo** posso usare per la ricerca (ad esempio qualche ora)?

### Nota a margine

C'è anche un problema tecnico separato (il bilancio dell'energia del motore non torna, punto V0.4).
**Non influisce su quello che vedi**: si può risolvere dopo.
