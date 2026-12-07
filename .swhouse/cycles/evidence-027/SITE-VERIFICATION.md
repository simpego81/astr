# Verifica del deploy sul sito (ciclo 027) - L3-9 / NRC-H-014

Data: 2026-12-07. Macchina: Windows x64 (stessa sessione).

## 1. Deploy (automazione GitHub)

- Workflow: `.github/workflows/deploy.yml`, run **47891181705** (`workflow_dispatch`), conclusione **success**.
- URL del run: https://github.com/simpego81/astr/actions/runs/47891181705
- Passi tutti verdi: checkout, Node 26, build della pagina, **suite di progetto** (controllo di qualita' del deploy),
  assemble (manifest SHA-256), **upload FTPS + rilettura con confronto di hash**.
- Segreti usati: `FTP_SERVER=ftpupload.net`, `FTP_USER=if0_43638490`, `FTP_PATH=htdocs`, `FTP_PASS` (impostato dall'Owner).
  La credenziale **non** e' nel repository.

## 2. Verifica della pagina servita (motore browser, Playwright Firefox)

Comando: `node checksite.mjs https://astropeg.page.gd/` (Playwright 1.5x, **Firefox 159** headless, motore SpiderMonkey).
Output completo in `site-check.out.txt`:

```
requested : https://astropeg.page.gd/
final url : https://astropeg.page.gd/?i=1
status    : 200
title     : "astr — ricerca sull'emergenza Fuoco-Terra-Aria-Acqua"
h1        : "astr"
body head : "astr Ricerca evolutiva: da un sistema di particelle emerge da solo il ciclo Fuoco -> Terra -> Aria -> Acqua. ..."
VERDICT   : PAGE SERVED TO A BROWSER
```

## 3. Correzione di un'ipotesi del ciclo 025 (importante)

Nel ciclo 025 (e nel 026) avevo scritto che il sito **non e' raggiungibile da automazione** (controllo JavaScript anti-bot).
Questo e' vero per **strumenti che non eseguono JavaScript** (`curl`, script, CI che usa solo HTTP). **Ma un'automazione che
usa un vero motore browser passa il controllo**: Playwright con Firefox ha caricato la pagina (dopo il redirect `?i=1` che
imposta il cookie) e ne ha letto titolo e testo. Quindi:

- **verifica automatica del sito: POSSIBILE**, con Playwright (Firefox/WebKit; Chromium e' bloccato su questa macchina da una
  policy di sistema che vieta il remote debugging, non dal sito);
- **`curl`/script: ancora bloccati**;
- conseguenza per il progetto: la verifica del deploy puo' entrare in una pipeline automatica **senza** trasformare GitHub in
  un attore del GA: e' un controllo di qualita' del rilascio, come i test.

## 4. Esito

- **L3-9 / NRC-H-014: VERIFIED** (automazione con motore browser, 2026-12-07). Il deploy pubblica e la pagina e' servita a un
  browser; il controllo di rilettura del workflow conferma che i file pubblicati corrispondono al build.
- Nota: la verifica e' **automatica**, non una valutazione umana. Un giudizio umano sull'aspetto della pagina resta possibile
  ma non era la condizione: l'accettazione era "il sito pubblica e la pagina e' servita".
