---
type: pattern
id: P-021-MUTATE
cycle: 021
date: 2026-12-03
title: "Un test verde al primo colpo va provato rompendo la guardia che dice di proteggere"
---
Due test del ciclo sono passati subito (guardia di epoch; identità fisica della vista). Per ciascuno si è tolta/alterata la guardia (epoch rimossa; limite di passi +1) e si è verificato che il test diventasse rosso (2 FAIL; 12/12 mismatch), poi ripristinata. Costo: due esecuzioni. Beneficio: la certezza che il controllo non sia vacuo. Applicare ai test di invarianti sottili (concorrenza, identità numerica).
