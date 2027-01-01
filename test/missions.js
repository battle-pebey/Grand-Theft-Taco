// Plays every mission, ending and side quest from start to finish with a simple robot player.
// node test/missions.js            all of them, in four browsers at once
// node test/missions.js 12 A s1    only these
const open = require('./browser');

const play = (ids) => {
  const out = [];
  const all = [...MIS, ...Object.values(ENDS), ...SIDE];
  Object.assign(SET, { god: true });
  startGame();
  M.cleanup();
  for (const m of all) {
    if (!ids.includes(String(m.id))) continue;
    const r = { id: m.id, t: m.t, bad: [] };
    SAVE.own = {};
    for (const k in SAVE.ammo) SAVE.ammo[k] = 0;
    P.wp = 'fists';
    M.start(m, true);
    let step = -1,
      n = 0,
      total = 0;
    try {
      while (M.a && total++ < 9000) {
        const s = M.st;
        if (M.i !== step) {
          step = M.i;
          n = 0;
          if (needsGun(s) && !SAVE.own.pistol) r.bad.push(`step ${step} (${s.k}) needs a gun but none was given`);
        }
        n++;
        tickGame(1 / 30);
        for (const [k, v] of Object.entries({ CAMh: CAM.h, CAMx: CAM.px, CAMy: CAM.py, Px: P.x, Py: P.y, Pgy: P.gy }))
          if (!Number.isFinite(v)) throw new Error(`${k} is ${v} in step ${step} (${s.k})`);
        if (M.a && M.st !== s) continue;
        if (UI.failOpen) throw new Error(`failed in step ${step} (${s.k}): ${$('#modal').textContent.slice(0, 120)}`);
        if (DLG.cut) {
          if (n > 4) DLG.skip();
          continue;
        }
        if (MINI.on) {
          if (MINI.t > 0.3) MINI.finish(true);
          continue;
        }
        if (s.k === 'choice') {
          if (n < 45) continue;
          if (!document.querySelectorAll('[data-e]').length) throw new Error('the three endings were not offered');
          closeModal();
          M.cleanup();
          break;
        }
        if (G.modal) closeModal();
        const v = P.veh;
        if (v) v.hp = v.mhp;
        if (n < 45 || M.st !== s) continue; // let every step run by itself for a moment first
        const go = (x, y) => {
          if (v) Object.assign(v, { x, y, vx: 0, vy: 0 });
          else Object.assign(P, { x, y });
        };
        if (s.k === 'speed' && v) {
          const sp = (s.mph + 15) / 0.14;
          v.vx = Math.cos(v.a) * sp;
          v.vy = Math.sin(v.a) * sp;
          v.f = sp;
          s.pr += 0.3;
          s.b = 0;
          continue;
        }
        if (s.k === 'lose' || s.lose || HEAT.lv) HEAT.clear(true);
        if (s.k === 'chase' && s.v) hurtVeh(s.v, 1e9, 'p');
        if (s.k === 'tail') s.pr += 0.3;
        if (s.k === 'train') s.pr += 0.3;
        if (s.k === 'hold') s.left -= 0.2;
        if (s.tx !== undefined && dist(s.tx, s.ty, P.x, P.y) > 30) go(s.tx, s.ty + 8);
        for (const p of PED) if (p.mis && !p.dead && s.k !== 'sneak') hurt(p, 1e6, 'p');
        for (const o of VEH) if (o.mis && o !== v && !o.dead) hurtVeh(o, 1e9, 'p');
        for (const t of M.props)
          if (!t.dead) {
            if (t.brk) propHit(t, 1e6);
            else go(t.x, t.y);
            break;
          }
        if (s.k === 'air') for (const o of VEH) if (o.foe || o.tgt) hurtVeh(o, 1e9, 'p');
      }
      if (M.a) throw new Error(`stuck in step ${M.i} (${M.st.k})`);
    } catch (e) {
      r.bad.push(
        String(e.stack || e)
          .split('\n')
          .slice(0, 3)
          .join(' | '),
      );
      UI.failOpen = false;
      if (G.modal) closeModal();
      if (MINI.on) MINI.close();
      if (M.a) M.cleanup();
    }
    r.ticks = total;
    out.push(r);
  }
  return out;
};

(async () => {
  let ids = process.argv.slice(2);
  const first = await open();
  if (!ids.length) ids = await first.run(() => [...MIS, ...Object.values(ENDS), ...SIDE].map((m) => String(m.id)));
  const parts = [[], [], [], []];
  ids.forEach((id, i) => parts[i % 4].push(id));
  const res = (
    await Promise.all(
      parts.map(async (p, i) => {
        if (!p.length) return [];
        const g = i ? await open() : first;
        const r = await g.run(play, p);
        if (g.errors.length) r.push({ id: 'console', t: '', bad: g.errors.slice(0, 5) });
        await g.close();
        return r;
      }),
    )
  ).flat();
  const bad = res.filter((r) => r.bad.length);
  for (const r of bad) console.log(`FAIL ${r.id} ${r.t}\n   ${r.bad.join('\n   ')}`);
  console.log(`${res.length - bad.length} of ${res.length} passed`);
  process.exit(bad.length ? 1 : 0);
})();
