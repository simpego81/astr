---
occurred_at: 2026-12-03, ciclo 021, Step 7
what was attempted: verificare il Worker vero in tempo reale pilotando Edge via DevTools (--remote-debugging-port) da uno script Node
what was observed: la porta di debug non risponde (3 indirizzi, --headless=new e old, --remote-allow-origins); con --headless=old --dump-dom la pagina carica ma il Worker non progredisce sotto il budget di tempo
cycle: 021
root cause: non determinata (probabile restrizione dell'ambiente sul listener locale di Edge); NON è stata provata una causa
resolution: script rimosso (non lasciato rotto); copertura sostitutiva con il vero worker.js dietro il vero ga-panel.js in Node; il trasporto del browser resta item umano H-012
lesson: dichiarare il limite invece di mascherarlo; un test e2e con le parti vere e il solo trasporto finto è il miglior sostituto disponibile, ma non lo equivale.
---
