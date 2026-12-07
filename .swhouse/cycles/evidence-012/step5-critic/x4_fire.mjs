import { PE, FIRE, EARTH, AIR, WATER, constRun, summarize } from './common.mjs';
const out=[];
console.log('--- Fire tolerance: Fire keyframe with kAtt, bondForm replaced (seed 7, N=300, 8-16 s)');
for (const kAtt of [0, 0.12, 1.2, 3, 6, 12]) {
  let line = 'kAtt='+String(kAtt).padEnd(5);
  for (const bf of [0, 0.05, 0.5, 2, 5]) {
    const { rows, eng } = constRun({ ...FIRE, kAtt, bondForm: bf }, 7, 300, 16);
    const s = summarize(rows, 8); const fire = s.f.fire||0;
    line += ' bF='+bf+':fire'+fire.toFixed(2)+'/deg'+s.degN.toFixed(2)+'  ';
  }
  console.log(line);
}
