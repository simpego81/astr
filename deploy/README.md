# deploy/ — pubblicazione sul sito (GitHub SOLO deploy)

Questo ciclo di vita pubblica sul sito **solo i file dell'applicazione**. Viene eseguito da GitHub Actions a ogni
`push` sul ramo `main` e a ogni `release`. **Nessun workflow tocca la ricerca (il GA)**: qui si costruisce, si controlla e
si copia, nient'altro (requisito dell'Owner, AC-2609).

## Cosa succede, passo per passo

1. `deploy/assemble.mjs` prende i file da `deploy/htdocs/`, li copia in `dist/` e scrive `dist/manifest.json` con lo
   SHA-256 di ogni file.
2. `deploy/publish.sh` carica via **FTPS** (con `curl`) i file di `dist/` e poi **li rilegge** dal sito confrontando gli
   hash con il manifest. Se un solo file non corrisponde, il deploy fallisce.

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

Il deploy **non tocca mai i dati** della ricerca: pubblica solo i file elencati in `deploy/htdocs/`.

## Note

- Se l'host rifiuta FTPS, impostare il segreto `FTP_INSECURE=1`: lo script usera' FTP semplice (sconsigliato: la
  password viaggia in chiaro).
- **Senza i segreti il deploy viene saltato con un avviso**, non fallisce: il workflow resta verde e nel log compare
  `FTP secrets are not set ... nothing was published`.
- Le azioni `actions/checkout` e `actions/setup-node` sono usate per versione maggiore; **prima di un uso continuativo
  vanno pinnate a uno SHA** (lezione di supply-chain) e il workflow ha `permissions: {}`.
- Se l'host non offre `curl` FTPS affidabile, l'alternativa documentata e' `lftp` (installabile sul runner).
