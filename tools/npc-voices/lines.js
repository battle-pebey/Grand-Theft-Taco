// Prints every line the passers-by can say as JSON: [[voice, words, mood], ...].   node tools/npc-voices/lines.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const out = [];
const c = vm.createContext({ out, RB: { map: {} }, LOOKS: {}, VOX: {} });
vm.runInContext(
  fs.readFileSync(path.join(__dirname, '../../src/game/lives.js'), 'utf8') +
    `
const LOUD = 'yell fight taunt quit gun beg rob scream body police hurt leg near late carYell ram getout rammed carGun mycar gotback thrown'.split(' ');
const CROSS = 'blocked warn walkaway sawgun bump honk tail tail2 protect won'.split(' ');
for (const g of ['w', 'm'])
  for (let i = 0; i < 7; i++) {
    const v = 'npc' + g + i;
    for (const j in JOBS) if (jobVoice(j, i)) for (const t of [...JOBS[j].say, ...JOBS[j].call]) out.push([v, t, 0]);
    for (const k in SAY)
      if (k !== 'kid')
        SAY[k].forEach((t, n) => knows(v, n) && out.push([v, t, LOUD.includes(k) ? 2 : CROSS.includes(k) ? 1 : 0]));
  }
for (const t of SAY.kid) out.push(['kidb', t, 1], ['kidg', t, 1]);
`,
  c,
);
const seen = new Set();
console.log(JSON.stringify(out.filter(([v, t]) => !seen.has(v + t) && seen.add(v + t))));
