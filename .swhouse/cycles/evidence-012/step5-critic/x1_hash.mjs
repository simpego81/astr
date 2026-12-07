import { PE } from './common.mjs';
function run(extra){ const raw=PE.Params.defaults(); raw.count=150; raw.seed=7; raw.population={mode:'legacy'};
 const v=PE.Params.validate(raw); const eng=new PE.Engine(v.config); eng.reset(7,150);
 if(extra){ eng.planetS=new Float64Array(7*150); }
 for(let k=0;k<2400;k++) eng.substep(eng.t); return PE.Engine.hash(eng); }
const h0=run(false);
PE.Registry.engineState.push('planetS');
const h1=run(true);
console.log('legacy hash without new registered array:',h0,' with an all-zero registered array (mode OFF):',h1,' identical?',h0===h1);
