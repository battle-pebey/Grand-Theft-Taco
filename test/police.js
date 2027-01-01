// Wanted stars, search, vision, pursuit driving, roadblocks.  node test/police.js
const open = require('./browser');
const checks = () => {
  const out = [];
  const ok = (n, c, x = '') => out.push([!!c, n, String(x)]);
  const tick = (n, f) => {
    for (let i = 0; i < n; i++) {
      if (f && f(i) === false) return i;
      tickGame(1 / 30);
    }
    return n;
  };
  window.populate = () => {};
  startGame();
  DLG.skip();
  tick(5);
  M.cleanup();
  const wipe = () => {
    DLG.clear();
    VEH.length = PED.length = ROADBLOCKS.length = 0;
    TRAIN.cars = [];
    HEAT.clear(true);
    HEAT.ambT = 1e9;
    P.hp = 100;
    P.inv = P.down = 0;
    P.veh = null;
  };
  SET.god = true;
  // a long straight road
  const road = E.filter((e) => e.drive && !e.dead && ['ave', 'street'].includes(e.t)).sort((a, b) => b.len - a.len)[0],
    A = N[road.a],
    B = N[road.b],
    ra = Math.atan2(B.y - A.y, B.x - A.x);
  const put = (t = 0.3) => {
    wipe();
    P.who = 'brad';
    P.x = lerp(A.x, B.x, t);
    P.y = lerp(A.y, B.y, t);
    P.vx = P.vy = 0;
    P.wp = 'fists';
    CAM.x = P.x;
    CAM.y = P.y;
  };
  const cop = (d, a, o = {}) => mkFoe('cop1', P.x + Math.cos(ra) * d, P.y + Math.sin(ra) * d, { a, ...o });
  // levels
  put();
  ok('six stars', HEAT.max === 6 && HTH.length === 7 && HNAME.length === 7);
  mkPed('civ0', P.x + 60, P.y, { keep: 1, still: 1 });
  crime(13);
  ok(
    'a witness call gives one unnamed star',
    HEAT.lv === 1 && HEAT.phase === 'reported' && HEAT.stars === 1,
    HEAT.phase,
  );
  ok('search zone around the crime', HEAT.zone && dist(HEAT.zone.x, HEAT.zone.y, P.x, P.y) < 1);
  tick(200, () => !VEH.some((v) => v.cop));
  ok(
    'a patrol car is sent',
    VEH.some((v) => v.cop && v.d),
  );
  put();
  cop(200, ra + PI, { wait: true });
  crime(13);
  ok('a crime in front of an officer starts a chase at once', HEAT.phase === 'chase', HEAT.phase);
  ok('no vision cones during a chase', HEAT.cones().length === 0);
  // vision
  const spotted = (a, d, prep) => {
    put();
    HEAT.set(2);
    HEAT.known.who = P.who;
    HEAT.phase = 'search';
    HEAT.seen = 3;
    HEAT.zone = { x: P.x, y: P.y, r: 600 };
    HEAT.t = 1e9;
    const c = cop(d, a);
    prep && prep();
    tick(75, () => {
      c.a = a;
      c.x = P.x + Math.cos(ra) * d;
      c.y = P.y + Math.sin(ra) * d;
      c.lookT = 9;
      return HEAT.phase !== 'chase';
    });
    return HEAT.phase === 'chase';
  };
  ok('seen when inside the cone', spotted(ra + PI, 180));
  ok('not seen behind their back', !spotted(ra, 180));
  ok('felt when right behind them', spotted(ra, 50));
  ok(
    'cones are reported',
    (HEAT.set(0), put(), HEAT.set(2), (HEAT.phase = 'search'), cop(200, 0), HEAT.cones().length === 1),
  );
  // description
  put();
  {
    const v = (P.veh = mkVeh('sedan', P.x, P.y, ra, { keep: 1 }));
    HEAT.set(2);
    HEAT.note();
    HEAT.match();
    ok('they know the car', HEAT.tags.includes('car'), HEAT.tags);
    P.veh = mkVeh('taxi', P.x, P.y, ra, { keep: 1 });
    HEAT.match();
    ok('another car does not fit the description', !HEAT.tags.includes('car'));
    P.veh = v;
    v.col = '#123456';
    HEAT.match();
    ok('neither does a resprayed one', !HEAT.tags.includes('car'));
  }
  // escape
  put();
  HEAT.set(2);
  HEAT.t = 1e9;
  HEAT.note();
  let n = tick(900, () => HEAT.lv > 0);
  ok('hiding loses them', HEAT.lv === 0 && n / 30 > 8 && n / 30 < 20, (n / 30).toFixed(1) + ' s');
  tick(2);
  ok('the area stays hot', HEAT.phase === 'area' && HEAT.stars === 2 && HEAT.zone, HEAT.phase);
  cop(150, ra + PI, { wait: true, sp: 0 });
  tick(90, (i) => HEAT.phase === 'area');
  ok(
    'an officer there recognises you and the stars come back',
    HEAT.lv === 2 && HEAT.phase === 'chase',
    HEAT.phase + HEAT.lv,
  );
  put();
  HEAT.set(2);
  HEAT.t = 1e9;
  tick(900, () => HEAT.lv > 0);
  tick(2);
  P.who = P.who === 'kyle' ? 'brad' : 'kyle';
  tick(2);
  ok('switching character ends it', HEAT.phase === null && !HEAT.zone, HEAT.phase);
  put();
  HEAT.set(6);
  HEAT.t = 1e9;
  tick(1500);
  ok('six stars never time out', HEAT.lv === 6, HEAT.lv);
  // pursuit: drive a loop of the network at speed and see whether they keep up
  const drive = (lv, sec, sp) => {
    put(0.1);
    HEAT.set(lv);
    const v = (P.veh = mkVeh('sport', P.x, P.y, ra, { keep: 1, hp: 1e9 }));
    v.d = null;
    const s = { near: 0, hit: 0, chase: 0, blocks: 0, cars: 0, heli: 0, n: 0, nan: 0 };
    let from = road.a,
      to = road.b;
    tick(sec * 30, () => {
      v.hp = 1e9;
      v.flat = 0;
      const t = N[to];
      if (dist(v.x, v.y, t.x, t.y) < 110) {
        const q = pick(t.e.filter((k) => E[k].drive && !E[k].dead && E[k].a !== from && E[k].b !== from)) ?? t.e[0];
        from = to;
        to = E[q].a === to ? E[q].b : E[q].a;
      }
      const a = Math.atan2(N[to].y - v.y, N[to].x - v.x);
      v.a = a;
      v.vx = lerp(v.vx, Math.cos(a) * sp, 0.15);
      v.vy = lerp(v.vy, Math.sin(a) * sp, 0.15);
      P.x = v.x;
      P.y = v.y;
      if (HEAT.seen > 4) HEAT.engage(true);
      s.n++;
      const c = VEH.filter((q) => q.cop && q.d && !q.dead && !VM[q.m].fly);
      // cars, or officers on foot when the robot driver got itself stuck
      if ([...c, ...PED.filter((q) => q.cop && !q.dead)].some((q) => dist(q.x, q.y, v.x, v.y) < 300)) s.near++;
      if (HEAT.phase === 'chase') s.chase++;
      s.cars = Math.max(s.cars, c.length);
      s.blocks = Math.max(s.blocks, ROADBLOCKS.length);
      if (VEH.some((q) => q.cop && q.m === 'heli')) s.heli++;
      for (const q of VEH) if (!Number.isFinite(q.x + q.y + q.a + q.gy)) s.nan++;
    });
    for (const k of ['near', 'chase', 'heli']) s[k] = +(s[k] / s.n).toFixed(2);
    return s;
  };
  for (const lv of [1, 3, 5]) {
    const runs = [drive(lv, 40, 430), drive(lv, 40, 430)], // the route is random, and so is how easy it is to follow
      s = runs[0];
    for (const k in s) s[k] = k === 'nan' ? s[k] + runs[1][k] : k === 'near' ? (s[k] + runs[1][k]) / 2 : Math.max(s[k], runs[1][k]);
    ok(`${lv} stars: they stay on you at 60 mph`, s.near > 0.3 && !s.nan, JSON.stringify(s));
    if (lv === 1) ok('no helicopter or roadblock at one star', !s.heli && !s.blocks);
    if (lv >= 3) ok(`${lv} stars: roadblocks and a helicopter`, s.blocks && s.heli, JSON.stringify(s));
  }
  // spikes and barriers
  {
    put(0.02);
    const v = (P.veh = mkVeh('sport', P.x, P.y, ra, { keep: 1 }));
    let built = 0,
      cut = 0,
      thru = 0,
      flew = 0;
    const stuck = [];
    for (let i = 0; i < 400 && built < 15; i++) {
      const e = pick(E.filter((q) => q.drive && !q.dead)),
        a = N[e.a],
        c = N[e.b],
        q = Math.atan2(c.y - a.y, c.x - a.x);
      Object.assign(P, {
        x: lerp(a.x, c.x, 0.5),
        y: lerp(a.y, c.y, 0.5),
        vx: Math.cos(q) * 400,
        vy: Math.sin(q) * 400,
      });
      VEH.length = PED.length = ROADBLOCKS.length = 0;
      HEAT.lv = 4;
      HEAT.phase = 'chase';
      HEAT.t = 1e9;
      if (!makeBlock(4)) continue;
      const b = ROADBLOCKS[0];
      if (!b.spikes.length || !b.cars.length || b.items.length < 4) continue;
      built++;
      VEH.push(v);
      const go = (o) => {
        Object.assign(v, {
          x: o.x - Math.cos(b.a) * 90,
          y: o.y - Math.sin(b.a) * 90,
          a: b.a,
          vx: Math.cos(b.a) * 420,
          vy: Math.sin(b.a) * 420,
          flat: 0,
          hp: 1e6,
          stall: 0,
          av: 0,
          gy: b.gy, // on the bridge, not under it
        });
        P.gy = b.gy;
        restVeh(v);
        P.x = v.x;
        P.y = v.y;
        tick(14);
      };
      const s = b.spikes[0];
      go(s);
      cut += v.flat;
      const past = (v.x - s.x) * Math.cos(b.a) + (v.y - s.y) * Math.sin(b.a);
      if (past > 40) thru++;
      else stuck.push([Math.round(b.x), Math.round(b.y), Math.round(past), b.cars.length]);
      const bar = b.items.find((k) => k.k === 'bar');
      go(bar);
      flew += bar.down ? 1 : 0;
    }
    ok('roadblocks can be built', built === 15, built);
    ok('spikes cut the tires', cut === built, `${cut}/${built}`);
    ok('there is a way through', thru === built, `${thru}/${built} ${JSON.stringify(stuck)}`);
    ok('barriers fly when you hit them', flew === built, `${flew}/${built}`);
  }
  // crews
  put();
  {
    HEAT.set(2);
    HEAT.t = 1e9;
    const v = mkVeh('police', P.x + Math.cos(ra) * 190, P.y + Math.sin(ra) * 190, ra + PI, {
      cop: true,
      siren: true,
      crew: 2,
      d: { t: 'chase' },
    });
    tick(60);
    const c = PED.filter((p) => p.car === v);
    ok(
      'the crew gets out when you are on foot',
      c.length === 2 && !v.d,
      c.length + JSON.stringify([v.d, v.crew, v.out]),
    );
    const q = (P.veh = mkVeh('sport', P.x, P.y, ra + PI, { keep: 1, hp: 1e9 }));
    Object.assign(q, { x: q.x - Math.cos(ra) * 320, y: q.y - Math.sin(ra) * 320 });
    P.x = q.x;
    P.y = q.y;
    const k = tick(300, () => {
      q.vx = q.vy = 0;
      HEAT.engage(true);
      return !v.d;
    });
    ok('and back in when you drive off', v.d && v.crew > 0, (k / 30).toFixed(1) + ' s');
  }
  return out;
};
(async () => {
  const seed = +(process.argv.find((a) => /^\d+$/.test(a)) || 1); // the same cars and streets every time
  const g = await open({
    init: `{let s=${seed};Math.random=()=>{s=(s+0x6d2b79f5)|0;let t=Math.imul(s^(s>>>15),1|s);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}`,
  });
  const out = await g.run(checks);
  if (g.errors.length) out.push([false, 'console errors', g.errors.slice(0, 4).join('\n')]);
  await g.close();
  for (const [ok, n, x] of out) if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', n, x);
  const bad = out.filter((o) => !o[0]).length;
  console.log(`${out.length - bad} of ${out.length} passed`);
  process.exit(bad ? 1 : 0);
})();
