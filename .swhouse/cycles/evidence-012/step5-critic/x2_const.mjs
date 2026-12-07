import { PE, FIRE, EARTH, AIR, WATER, constRun, summarize } from './common.mjs';
const pts = { fire: FIRE, earth: EARTH, air: AIR, water: WATER };
for (const [name,G] of Object.entries(pts)) {
  for (const seed of [1,7,42]) {
    const { rows, eng } = constRun(G, seed, 400, 24);
    const m = eng.metrics(); const s = summarize(rows, 12);
    console.log(name, 'seed', seed, JSON.stringify(s.f), 'keN',s.keN,'degN',s.degN,'per',s.per,'coh',s.coh,'mob',s.mob,'| overlap',m.overlap.toFixed(2),'meanNN',m.meanNN.toFixed(2),'esc',eng.safety.escaped,'speed',m.meanSpeed.toFixed(3),'strainCV',m.bondStrainCV.toFixed(3));
  }
}
