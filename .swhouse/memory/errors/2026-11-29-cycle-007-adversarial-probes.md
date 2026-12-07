---
type: error
instance: astr
cycle: 007
date: 2026-11-29
status: open (discovered at Step 6; no source code modified in this session)
---

# Ciclo 007 — prove avversarie: hash incompleto e fase adaptive immobile

occurred_at: 2026-11-29 (Step 6; ora locale non registrata)
what was attempted: alterare direttamente `bonds.rest[0]` e `bonds.age[0]` dopo aver
  registrato `PE.Engine.hash` su un motore con un legame; confrontare gli hash prima/dopo
what was observed: entrambi `dc07470` pur con `rest=1.5`, `age=3` dopo la modifica;
  `same=true`. Il codice definisce l'hash come "full-state", ma include solo le chiavi
  della rete, non gli stati dei legami (né gli eventuali futuri `bornAt`/budget).
cycle: 007
root cause: `lab/src/sim/engine.js` `Engine.hash()` calcola l'hash delle coppie ma non
  di `rest`, `age` e degli altri array SoA del pool.
resolution: pending — aggiornare e provare l'hash sullo stato fisicamente rilevante.

occurred_at: 2026-11-29 (Step 6; ora locale non registrata)
what was attempted: con Node caricare `PE.Params.validate` con `schedule.mode='adaptive'`
  e interrogare un `PE.Phase.Controller` a t=100 senza chiamare `adaptiveUpdate`
what was observed: config accettata (`adaptiveAccepted=true`) e `phaseAt100WithoutUpdate='fire'`.
  La ricerca dei call-site trova `adaptiveUpdate` solo nella sua dichiarazione: il motore
  non la chiama, quindi la modalità adaptive selezionabile non progredisce.
cycle: 007
root cause: `lab/src/sim/phase.js` espone `adaptiveUpdate`, ma `Engine.substep` non la invoca.
resolution: pending — implementare il progresso con test reali o disabilitare/avvisare
  esplicitamente su questa modalità finché non è supportata.

note: il preset `count=4000, fieldW=20, fieldH=12, rc=8, maxBonds=12` è stato accettato
  dal validator; la griglia ha 6 celle. Non si è eseguito un benchmark di questo caso
  estremo: l'eventuale blocco CPU è un rischio, non un risultato misurato.

## Comandi delle sonde (dalla root del repository)

```powershell
node --input-type=module -e "import {loadSim} from './lab/tests/loadcore.mjs'; const PE=loadSim(); const c=PE.Params.validate(PE.Params.defaults()).config; const e=new PE.Engine(c); e.reset(c.seed,c.count); e.bonds.add(0,1,c.r0); const h=PE.Engine.hash(e); e.bonds.rest[0]=c.r0*1.25; e.bonds.age[0]=3; console.log(JSON.stringify({hashBefore:h,hashAfter:PE.Engine.hash(e),same:h===PE.Engine.hash(e),rest:e.bonds.rest[0],age:e.bonds.age[0]}));"
node --input-type=module -e "import {loadSim} from './lab/tests/loadcore.mjs'; const PE=loadSim(); const a=PE.Params.defaults(); a.count=4000; a.fieldW=20; a.fieldH=12; a.rc=8; a.maxBonds=12; const b=PE.Params.validate(a); const g=new PE.Grid(20,12,8); const c=PE.Params.defaults(); c.schedule.mode='adaptive'; const v=PE.Params.validate(c); const ctl=new PE.Phase.Controller(v.config); console.log(JSON.stringify({worstPresetAccepted:b.ok,gridCells:g.nx*g.ny,pairsWithinOneCell:4000*3999/2,adaptiveAccepted:v.ok,phaseAt100WithoutUpdate:ctl.at(100).name}));"
```
