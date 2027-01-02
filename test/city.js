// Checks the freeway, the bridge, Vista City, traffic lights and garages.  node test/city.js
const open = require('./browser');
const checks = () => {
  const out = [];
  const ok = (n, c, x = '') => out.push([!!c, n, x]);
  const pop = populate;
  window.populate = () => {};
  startGame();
  DLG.skip();
  M.cleanup();
  const clear = () => {
    VEH.length = PED.length = BUL.length = 0;
    TRAIN.cars = [];
    P.veh = null;
    P.hp = 100;
    P.down = P.kx = P.ky = P.vx = P.vy = P.jz = 0;
    for (const k in KEY) KEY[k] = false;
    HEAT.clear(true);
  };
  const live = E.filter((e) => !e.dead),
    dk = live.filter((e) => e.dk);
  // the road network joins up, also with one-way roads
  const reach = (from, back) => {
    const seen = new Set([from]),
      st = [from];
    while (st.length) {
      const k = st.pop();
      for (const q of N[k].e) {
        const e = E[q];
        if (!e.drive || (e.one && (back ? e.b : e.a) !== k)) continue;
        const o = e.a === k ? e.b : e.a;
        if (!seen.has(o)) (seen.add(o), st.push(o));
      }
    }
    return seen;
  };
  const a = reach(nodeKey.c4_4.id),
    b = reach(nodeKey.c4_4.id, true),
    drv = N.filter((n) => n.drv);
  ok('every road can be driven to', drv.every((n) => a.has(n.id)), drv.filter((n) => !a.has(n.id)).length);
  ok('every road can be driven back from', drv.every((n) => b.has(n.id)), drv.filter((n) => !b.has(n.id)).length);
  const steep = Math.max(...dk.map((e) => Math.abs(e.zb - e.za) / e.len));
  ok('no slope is too steep', steep < 0.2, steep.toFixed(2));
  // streets that pass below have headroom
  let low = 1e9;
  for (const e of dk)
    for (let u = 0; u <= 1; u += 0.1) {
      const x = lerp(N[e.a].x, N[e.b].x, u),
        y = lerp(N[e.a].y, N[e.b].y, u),
        z = lerp(e.za, e.zb, u);
      for (const f of roadCells.get(Math.floor(y / RCELL) * 1000 + Math.floor(x / RCELL)) || []) {
        if (f === e || f.ch === e.ch || [f.a, f.b].some((k) => k === e.a || k === e.b)) continue;
        if (dSeg(x, y, N[f.a].x, N[f.a].y, N[f.b].x, N[f.b].y) > f.hw * 0.8) continue;
        const g = f.dk ? deckH(f, x, y) : fs(F.h, x, y);
        if (z - g > 20) low = Math.min(low, z - g);
      }
    }
  ok('roads under the freeway have headroom', low > 62, low.toFixed(0));
  // no building stands in a road
  const inRoad = BLD.filter((q) => !q.flat && q.kind !== 'hedge').filter((q) =>
    live.some((e) => {
      const A = N[e.a],
        B = N[e.b];
      for (let u = 0; u <= 1; u += 0.05) {
        const x = lerp(A.x, B.x, u),
          y = lerp(A.y, B.y, u);
        if (x > q.x - e.hw && x < q.x + q.w + e.hw && y > q.y - e.hw && y < q.y + q.d + e.hw) {
          const ex = Math.max(q.x - x, 0, x - q.x - q.w),
            ey = Math.max(q.y - y, 0, y - q.y - q.d);
          if (Math.hypot(ex, ey) < e.hw - 2) return true;
        }
      }
    }),
  );
  ok('no building stands in a road', !inRoad.length, inRoad.map((q) => q.kind + '@' + [q.x | 0, q.y | 0]).join(' '));
  // drive there along the GPS line, by the game's own driver
  const trip = (from, to, max) => {
    clear();
    const f = pathField(to.x, to.y),
      path = routeFrom(f, from.x, from.y),
      v = mkVeh('sedan', path[0].x, path[0].y, Math.atan2(path[1].y - path[0].y, path[1].x - path[0].x), {
        keep: 1,
        inv: 1,
        d: { t: 'route', path, pi: 0, from: path[0].id, to: path[1].id, sp: 420 },
      });
    P.veh = v;
    let t = 0,
      fell = 0,
      dks = 0,
      at = '';
    for (; t < max && !v.d.arr && !v.gone && !v.dead; t += 1 / 30) {
      aiDrive(v, 1 / 30);
      vehPhys(v, 1 / 30);
      vehAlt(v, 1 / 30);
      P.x = v.x;
      P.y = v.y;
      P.gy = v.gy;
      const A = N[v.d.from],
        B = N[v.d.to];
      if (A.dk && B.dk) {
        dks++;
        if (v.gy < Math.min(A.z, B.z) - 15) ((fell++), (at = [v.x | 0, v.y | 0, v.gy | 0, A.z | 0, B.z | 0].join()));
      }
      G.t += 1 / 30;
    }
    return { arr: v.d.arr, t: t | 0, fell, at, dks, x: v.x | 0, y: v.y | 0, z: v.gy | 0, n: path.length };
  };
  for (const [n, p, q, streets] of [
    ['San Cristóbal to Vista City', 'plaza', 'vistahall'],
    ['Vista City to the hacienda', 'vhotel', 'hacienda'],
    ['the beach to the border', 'malecon', 'border', 1],
    ['the border to Puerto Dorado', 'border', 'resort'],
    ['the border to Vista City', 'border', 'stadium'],
  ]) {
    const r = trip(PLACES[p], PLACES[q], 260);
    ok('drive from ' + n, r.arr && (streets || r.dks > 50) && !r.fell, JSON.stringify(r));
  }
  // barriers hold, the street underneath is its own level
  {
    const e = dk.find((q) => q.t === 'fwy' && q.a !== undefined && N[q.a].x > 6700 && N[q.a].x < 7100 && q.ux > 0.9),
      x = (N[e.a].x + N[e.b].x) / 2,
      y = (N[e.a].y + N[e.b].y) / 2;
    clear();
    const v = mkVeh('sedan', x, y, PI / 2, { gy: e.za, keep: 1, inv: 1, vy: 500 });
    for (let i = 0; i < 60; i++) {
      v.thr = 1;
      vehPhys(v, 1 / 30);
      vehAlt(v, 1 / 30);
    }
    ok('the barrier stops a car at speed', v.gy > e.za - 10 && Math.abs(v.y - y) < e.hw, `${(v.y - y).toFixed(0)} ${v.gy.toFixed(0)}`);
    const u = mkVeh('sedan', x, y - 300, PI / 2, { gy: 5, keep: 1, inv: 1 });
    for (let i = 0; i < 150; i++) {
      u.thr = 1;
      vehPhys(u, 1 / 30);
      vehAlt(u, 1 / 30);
    }
    ok('a car can pass underneath', u.y > y + 200 && u.gy < 40, `${u.y - y} ${u.gy}`);
    clear();
    P.x = x;
    P.y = y;
    P.gy = e.za;
    for (let i = 0; i < 10; i++) tickGame(1 / 30);
    ok('you can stand on the freeway', P.gy > e.za - 5, P.gy);
    const p = mkPed('civ0', x, y, { keep: 1, still: 1, gy: 5 });
    for (let i = 0; i < 5; i++) bodies();
    ok('somebody below stays below', p.gy < 40, p.gy);
  }
  {
    // on the bridge you are dry, under it you swim
    const e = dk.find((q) => q.t === 'fwy' && N[q.a].x > 15900 && N[q.a].x < 16400),
      x = (N[e.a].x + N[e.b].x) / 2,
      y = (N[e.a].y + N[e.b].y) / 2;
    ok('the bridge carries you', floorH(x, y, e.za) > 100 && !swimAt(x, y, e.za));
    ok('the sea is under the bridge', swimAt(x, y, -10) && floorH(x, y, -10) === SWIM_Y);
  }
  // garages: a car fits through the door, and the walls are solid
  for (const g of GARAGES) {
    clear();
    const v = mkVeh('suv', g.x, g.y, g.a, { keep: 1, inv: 1 });
    let hit = 0;
    for (let i = 0; i < 90 && dist(v.x, v.y, g.bay.x, g.bay.y) > 12; i++) {
      v.thr = Math.hypot(v.vx, v.vy) < 90 ? 0.6 : 0;
      const h0 = v.hp;
      vehPhys(v, 1 / 30);
      vehAlt(v, 1 / 30);
      hit += v.hp < h0;
    }
    ok('garage takes a car: ' + g.x, dist(v.x, v.y, g.bay.x, g.bay.y) <= 14 && !hit, `${v.x - g.bay.x} ${v.y - g.bay.y}`);
    ok('the garage door is reachable', !solidAt(g.x, g.y, 20) && roadInfo(g.x, g.y + (g.a > 0 ? -50 : 0)));
  }
  // shops: you can stand at the counter
  for (const s of SHOPLIST) {
    const o = { x: s.x, y: s.y + 20, gy: 0 };
    for (let i = 0; i < 4; i++) collide(o, 7);
    ok('can reach ' + s.name + ' ' + (s.x | 0), dist(o.x, o.y, s.x, s.y + 10) < 50, dist(o.x, o.y, s.x, s.y + 10));
  }
  for (const k in PLACES) {
    const p = PLACES[k];
    if (!p.sea) ok('place is open ground: ' + k, !solidAt(p.x, p.y, 6) && !isWater(p.x, p.y, undefined), [p.x, p.y].join());
  }
  // traffic lights
  {
    clear();
    const n = nodeKey.c6_2;
    ok('crossing streets are never both green', [...Array(300)].every((_, i) => ((G.t = i / 7), sigState(n, 0) === 'r' || sigState(n, 1) === 'r')));
    ok(
      'people only walk while cars are stopped',
      [...Array(300)].every((_, i) => ((G.t = i / 7), XWALK.filter((c) => c.n === n.id).every((c) => !sigWalk(c) || sigGo(E[c.e], n.id) === 'r'))),
    );
    window.populate = pop;
    P.x = CAM.x = n.x + 150;
    P.y = CAM.y = n.y + 120;
    P.gy = undefined;
    let ran = 0,
      through = 0,
      most = 0;
    const was = new Map();
    for (let i = 0; i < 30 * 80; i++) {
      P.hp = 100;
      P.x = n.x + 150;
      P.y = n.y + 120;
      tickGame(1 / 30);
      most = Math.max(most, VEH.length);
      for (const v of VEH) {
        if (!v.d || v.d.t !== 'traffic') continue;
        for (const s of SIGS) {
          if (Math.abs(v.x - s.x) > 200 || Math.abs(v.y - s.y) > 200) continue;
          const inside = Math.abs(v.x - s.x) < 80 && Math.abs(v.y - s.y) < 80,
            k = was.get(v);
          if (inside && k !== s.id) {
            was.set(v, s.id);
            const ax = Math.abs(Math.cos(v.a)) > 0.7 ? 0 : 1;
            if (v.wild) continue; // maniacs run red lights on purpose, see test/cars.js
            through++;
            if (sigState(s, ax) === 'r') ran++;
          } else if (!inside && k === s.id) was.delete(v);
        }
      }
    }
    ok('traffic gets through', through > 12, through);
    ok('traffic stops at red', ran <= through * 0.12, `${ran} of ${through} ran a red, ${most} cars`);
  }
  return out;
};
(async () => {
  const g = await open();
  const out = await g.run(checks);
  if (g.errors.length) out.push([false, 'console errors', g.errors.slice(0, 4).join('\n')]);
  await g.close();
  for (const [ok, n, x] of out) if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', n, x);
  const bad = out.filter((o) => !o[0]).length;
  console.log(`${out.length - bad} of ${out.length} passed`);
  process.exit(bad ? 1 : 0);
})();
