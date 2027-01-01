// Prints every line the game can speak as JSON: [[speaker, words, language], ...].   node tools/voices/lines.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const src = (f) => fs.readFileSync(path.join(__dirname, '..', '..', 'src', f), 'utf8');
const c = vm.createContext({ out: [], addEventListener() {}, window: {}, setInterval() {}, document: {} });
vm.runInContext(
  [src('lines.js'), src('story.js'), src('ui/talk.js'), src('radio.js')].join('\n') +
    `
const add = (l, lang = 'en') => {
  const i = l.indexOf('|');
  if (l[0] !== '!') out.push([l.slice(0, i), l.slice(i + 1), lang]);
};
for (const w in DJ)
  for (const t of DJ[w])
    for (const n of /\bN\b/.test(t) ? Object.values(DJNAME) : ['']) add(w + '|' + t.replace(/\bN\b/g, n));
for (const w in BARK) for (const ev in BARK[w]) for (const t of BARK[w][ev]) add(w + '|' + t);
for (const k in BANTER) for (const p of BANTER[k]) p.forEach((l) => add(l));
for (const w of ['brad', 'kyle', 'cletus']) {
  for (const t of SPL) add(w + '|' + t);
  for (const T of TALKS) for (const [, , ...a] of T.turns) for (const x of a) add(w + '|' + x[0], 'es');
}
for (const T of TALKS) for (const t of T.turns) for (const v of ['localm', 'localf']) add(v + '|' + t[0], 'es');
for (const m of [...MIS, ...Object.values(ENDS), ...SIDE])
  for (const s of m.s) for (const l of [...(s.l || []), ...(s.say || [])]) add(l);
`,
  c,
);
const seen = new Set();
const list = c.out.filter(([w, t]) => !seen.has(w + t) && seen.add(w + t));
console.log(JSON.stringify(list));
