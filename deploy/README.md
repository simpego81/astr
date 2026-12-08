# deploy/ — pubblicazione sul sito (GitHub SOLO deploy)

Questo ciclo di vita pubblica sul sito **solo i file dell'applicazione**. Viene eseguito da GitHub Actions a ogni
`push` sul ramo `main` e a ogni `release`. **Nessun workflow tocca la ricerca (il GA)**: qui si costruisce, si controlla e
si copia, nient'altro (requisito dell'Owner, AC-2609).

## Cosa succede, passo per passo

1. `deploy/assemble.mjs` prende la **landing page** da `deploy/htdocs/` **e il client di simulazione già costruito**
   `lab3d/lab3d.html` (prodotto da `lab3d/tools/build.mjs`, che il workflow esegue **prima**), li copia in `dist/` e
   scrive `dist/manifest.json` con lo SHA-256 di ogni file. Se il client non è stato costruito, l'assemble **fallisce**.
2. `deploy/check.mjs` è il **gate sull'artefatto da pubblicare**: verifica che in `dist/` ci siano la landing e il client,
   che la landing **linki** `lab3d.html`, che il client contenga il marcatore del motore atteso (`lab3d-engine/2`) e che
   ogni file corrisponda al manifest. Un client dimenticato o vecchio rende il deploy **rosso**, mai silenzioso.
3. `deploy/publish.sh` carica via **FTPS** (con `curl`) i file di `dist/` e poi **li rilegge** dal sito confrontando gli
   hash con il manifest. Se un solo file non corrisponde, il deploy fallisce.

Percorso pubblico: la landing è `https://astropeg.page.gd/`, il client è **`https://astropeg.page.gd/lab3d.html`**.

I test del progetto girano **prima** del deploy come controllo di qualita' del codice: non sono un arbitro dei risultati
della ricerca.

## Segreti (GitHub → Settings → Secrets and variables → Actions)

| Segreto | Cosa contiene | Esempio |
|---|---|---|
| `FTP_SERVER` | host FTP del sito | `ftpupload.net` (verifica nella dashboard dell'hosting) |
| `FTP_USER` | utente FTP | `if0_...` |
| `FTP_PASS` | password FTP | (la password dell'hosting: **solo qui**, mai nel repository) |
| `FTP_PATH` | cartella remota da pubblicare | `htdocs` |

I valori sono passati allo script solo tramite variabili d'ambiente (`env:`), mai interpolati nella riga di comando.

## Cosa NON viene mai pubblicato

- `data/` (database, sessioni), `config.php`, `.env`, `*.secret`
- qualunque file elencato in `.gitignore`

Il deploy **non tocca mai i dati** della ricerca: pubblica solo la landing (`deploy/htdocs/`) e il client di simulazione
già costruito (`lab3d/lab3d.html`), con il manifest generato dall'assemble.

## Note

- Se l'host rifiuta FTPS, impostare il segreto `FTP_INSECURE=1`: lo script usera' FTP semplice (sconsigliato: la
  password viaggia in chiaro).
- **Senza i segreti il deploy viene saltato con un avviso**, non fallisce: il workflow resta verde e nel log compare
  `FTP secrets are not set ... nothing was published`.
- Le azioni `actions/checkout` e `actions/setup-node` sono **pinnate a SHA** (ciclo 028) e il workflow ha `permissions: {}`.
  La CI segnala che girano forzate da Node 20 (deprecato) su Node 24: aggiornare le due azioni alla prossima modifica del workflow.
- Se l'host non offre `curl` FTPS affidabile, l'alternativa documentata e' `lftp` (installabile sul runner).
