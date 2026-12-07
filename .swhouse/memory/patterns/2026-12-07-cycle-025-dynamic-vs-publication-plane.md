---
type: pattern
id: P-025-PLANES
cycle: 025
date: 2026-12-07
title: "Piano dinamico sacrificabile + piano di pubblicazione durevole (e l'arbitro fuori dal piano fidato)"
---
- Quando la piattaforma di calcolo/coordinamento e' gratuita, senza SLA e puo' sospendere l'account, separa:
  - **piano dinamico** (host gratuito: coordina, e' veloce, e' sacrificabile);
  - **piano di pubblicazione** (git/GitHub: aperto, citabile, lento, e' la verita').
  Ogni generazione (non ogni "traguardo") va pubblicata sul piano durevole: cosi' una sospensione non distrugge il lavoro.
- **Se il piano dinamico non e' raggiungibile dagli strumenti di automazione** (controllo JavaScript anti-bot: niente curl,
  niente webhook, niente CORS), **inverti il verso**: e' il piano dinamico che manda un evento IN USCITA verso l'automazione.
- **Un arbitro non puo' stare sul piano non fidato** ed **e' inutile tra pari non fidati** (client anonimi che votano fra loro,
  Sybil a costo zero). L'arbitro va in un ambiente controllato (CI) e la sua attestazione va letta (in uscita) dal piano dinamico.
- Corollario di sicurezza: distingui le difese che **scoprono** (audit) da quelle che **decurano** (validazione) e da quelle che
  **premiano l'onesto** (tetti di risorse). Un audit casuale non ferma un attacco ad alto impatto: l'audit va **condizionato al
  rango** (cio' che verrebbe davvero usato).
- Verificato nel ciclo 025 (Lab3D distribuito): la registrazione per generazione ~28 KB per l'intera corsa d'oro.
- **Revisione (ciclo 026):** l'Owner ha chiesto che GitHub NON entri nel merito del GA: la parte "piano di pubblicazione su
  git/Pages/CI" **non si applica** a questo progetto. Resta valido il principio generale: il piano dinamico e' sacrificabile,
  quindi cio' che non si puo' perdere va **esportato/backuppato** fuori da esso (qui: export periodico scaricato dall'Owner),
  non necessariamente su git. Il resto del pattern (invertire il verso quando l'host non e' raggiungibile dall'automazione;
  l'arbitro non puo' essere un pari non fidato) resta valido.
