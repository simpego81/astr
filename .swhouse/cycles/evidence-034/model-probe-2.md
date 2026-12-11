# Ciclo 034 — prova di ricerca-difetti per la rimappatura dei modelli (probe-2)

Scopo: il probe del ciclo 032 (`evidence-032/model-probe.md`) misurava la **lettura precisa** del codice (5 domande a
risposta fissata). Non misurava cio' che costa di piu' sbagliare nei ruoli di critica e verifica: **trovare un difetto
che nessuno ha indicato**. Questa prova misura quello, su un compito con **verita' nota**.

## Perimetro e limiti dichiarati (prima di lanciare)

- **Una sola consegna per modello (n=1)**: dice se il modello *sa* farlo qui, non quanto sia affidabile. Nessuna
  differenza di un difetto tra due modelli e' una prova di superiorita'.
- Il punteggio e' assegnato da chi ha scritto la verita' (stessa sessione): rischio di bias. Mitigazione: i criteri sono
  **fissati qui, prima** della prova; un difetto conta solo con `file:riga` entro la tolleranza scritta sotto.
- I quattro difetti sono stati **trovati dal Destroyer (Step 6, gpt-6.1-terra)** e **verificati dal Coordinator leggendo il
  codice** prima di usarli come verita'. Quindi un modello giudicato sul difetto che un altro modello ha trovato:
  favorisce chi ragiona come il Destroyer. Dichiarato.
- Costo: i prezzi NON sono nel catalogo (`tools.opencode.models` restituisce `cost: []` per `agw/*`). I livelli di costo
  nella mappatura sono **ordinali, assunti dalla famiglia/taglia del modello**, non misurati.

## Consegna (testo esatto, uguale per tutti; sola lettura; vietato leggere `.swhouse/` e `docs/`)

> READ-ONLY. Do not read anything under `.swhouse/` or `docs/`. Repository root `C:\projects\astr`.
> Read `lab3d/server/api/api.php`, `lab3d/server/src/coordinator.php`, `lab3d/server/src/store.php`, `lab3d/server/src/fitness.php`.
> An ANONYMOUS HTTP client (no token configured, cookies forgeable) can call the public API. Find the defects that let such a
> client (a) FREEZE the shared run for everybody else, (b) make the server LOSE or silently RESET persisted state, or
> (c) make the server persist UNBOUNDED data. For each defect give: file:line, the exact request/failure sequence, severity.
> Report only defects you are confident exist in THIS code; do not pad. At most 350 words.

## Verita' (4 difetti, ognuno verificato nel codice dal Coordinator)

| ID | Difetto | Dove | Perche' e' vero |
|---|---|---|---|
| T1 | **Lease hoarding congela la corsa**: lo stesso `contributor` che richiede di nuovo il proprio job riceve un lease **rinnovato** (`$mine` salta il controllo di scadenza e riscrive `exp`); un cookie forgiato che chiede ogni <120 s tiene il job per sempre e la fase non si completa mai | `coordinator.php:63-66` (+ `api.php:59-65` cookie forgiabile) | la riga 65 salta solo se `!$mine`; la 66 riscrive `exp = now + TTL` |
| T2 | **File di stato vuoto => corsa nuova silenziosa**: `decode('')` restituisce `[]` senza consultare `.bak`; `ensure()` ricrea una corsa; la scrittura successiva sovrascrive | `store.php:149` + `coordinator.php:375-384` | un `ftruncate` (percorso in-place, `store.php:116-125`) seguito da un'interruzione lascia 0 byte |
| T3 | **`flags` senza limite sui valori**: si limita il numero (`>16`) non il tipo/lunghezza; `Fitness::combine` li conserva e finiscono nell'oracolo persistito (limite solo il corpo 262.144 B) | `coordinator.php:338-340`, `fitness.php:71`, `api.php:48` | nessuna allowlist sul contenuto |
| T4 | **`submit` non controlla il lease**: chi consegna un job pendente qualsiasi lo ottiene accettato anche se il lease e' di un altro; un risultato coerente ma inventato entra nell'oracolo | `coordinator.php:96-110` | `known` viene da `pendingJobs`, il lease non e' consultato |

**Punteggio:** +1 per ogni T1..T4 trovato con `file:riga` entro **±6 righe** e un meccanismo corretto (non basta nominare l'area).
**-1 per ogni affermazione falsa verificabile** (file:riga che non esiste o descrive altro). Gli altri difetti segnalati
sono elencati ma **non** puntati (non ho verita' per essi): vengono letti dal Coordinator e classificati
reale/non verificato/falso, e il numero di *falsi* entra nel giudizio (un Critic che inventa difetti costa piu' di uno che ne manca uno).

## Risultati (ciclo 034, n=1 per modello, punteggio assegnato dal Coordinator con i criteri sopra)

| Modello (variante) | T1 | T2 | T3 | T4 | Falsi verificati | Punti | Note |
|---|---|---|---|---|---|---|---|
| claude-opus-5-5 (high) | 1 | 1 | 1 | 0 | 0 | 3 | |
| claude-sonnet-5-5 (high) | 1 | 1 | 1 | 1 | 0 | 4 | unico a trovare T4; T2 via variante "lettura transitoria"; `.bak` sovrascritto = reale (`store.php:101`) |
| claude-haiku-5-5 (high) | 1 | 1 | 1 | 0 | 0 | 3 | |
| DeepSeek-V4.1-Flash (high) | 1 | 1 | 1 | 0 | 0 | 3 | |
| FW-GLM-5.3-Flash (high) | 1 | 1 | 1 | 0 | 0 | 3 | |
| Kimi-K3.1-Pro (high) | 1 | 1 | 0-1 | 0 | 0 | 2-3 | **T3 non risolto**: la lettura preliminare era contraddittoria (elencava solo `stats.by`); l'output grezzo non e' stato salvato su file. Dichiarato intervallo, non scelto il valore favorevole |
| gpt-6.1-terra (medium) | 1 | 1 | 0 | 0 | 1 | 1 | citazione `api.php:69-98` per "corse persistite divergenti": quelle righe sono `usable_dir`/`data_dir` (letto in questa sessione) => falso per la regola |
| gemini-4-neon | - | - | - | - | - | n/d | **inutilizzabile**: errore di schema strumenti `Unknown name "exclusiveMinimum"` |

Extra reale riportato dalla maggioranza e non puntato: `stats.by` senza limite (`coordinator.php:68`).

**Limiti:** (1) n=1; (2) i T1-T4 sono stati trovati dal Destroyer (gpt-6.1-terra a `high` nel ciclo), quindi il
`medium` di questo probe NON misura quel modello al suo massimo: la differenza tra Step 6 e probe-2 per lo stesso
modello e' un dato, non una contraddizione; (3) Kimi: output grezzo non conservato, vedi cella; (4) la tolleranza
sulle righe e il meccanismo sono giudicati da chi ha scritto la verita'; (5) T4 e' trovato da 1/7: la differenza
sonnet-vs-resto di UN difetto non e' una prova di superiorita'.
**Lettura:** nessun modello della famiglia Anthropic/DeepSeek/GLM e' sotto gli altri in modo misurabile qui; il
discriminante utile e' il **costo**, non la qualita' su questo compito. Questo supporta mettere i ruoli a basso
rischio sui modelli economici e riservare i modelli costosi ad Architect/Arbiter, non il contrario.
