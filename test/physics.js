// Checks solid people and objects, hitboxes, swimming, the fists-only start and old saves.  node test/physics.js
const open = require('./browser');
const OLD = {
  v: 1,
  char: 'kyle',
  cash: 900,
  spanish: 2,
  xp: 5,
  done: {},
  side: {},
  props: {},
  time: 0.4,
  stats: { dodged: 3 },
  ammo: { chancla: 20, pistol: 90, elote: 3, molotov: 2 },
  own: { pistol: 1, chancla: 1 },
  pos: null,
};
const checks = () => {
  const out = [];
  const ok = (n, c, x = '') => out.push([!!c, n, x]);
  const tick = (n, f) => {
    for (let i = 0; i < n; i++) {
      f && f(i);
      tickGame(1 / 30);
    }
  };
  const clear = () => {
    for (const k in KEY) KEY[k] = false;
    MOUSE.down = false;
    VEH.length = PED.length = BUL.length = 0;
    TRAIN.cars = [];
    P.kx = P.ky = P.vx = P.vy = 0;
    P.down = P.cd = 0;
    P.hp = 100;
    HEAT.clear(true);
  };
  window.populate = () => {};
  ok(
    'fresh start owns no guns',
    !Object.keys(newSave().own).length && Object.values(newSave().ammo).every((n) => n === 0),
  );
  startGame();
  ok('starts with fists', P.wp === 'fists' && curList().join() === 'fists', curList().join());
  ok('mission 1 needs no gun', (DLG.skip(), tick(5), P.wp === 'fists' && !SAVE.own.pistol));
  M.cleanup();
  // open ground on dry land
  const spot = (() => {
    for (let i = 0; i < 20000; i++) {
      const x = rnd(3000, 12000),
        y = rnd(10560, 10860);
      // level as well: on the slope down to the water the ground itself stops the bullets
      const level = [20, 40, 60, 90].every((d) => Math.abs(groundH(x + d, y) - groundH(x, y)) < 4);
      if (level && !isWater(x, y) && !collide({ x, y }, 45) && !collide({ x: x + 80, y }, 45) && !roadAt(x, y, 20))
        return [x, y];
    }
  })();
  ok('found open ground', spot);
  const [X, Y] = spot;
  const put = () => {
    clear();
    P.veh = null;
    P.x = X;
    P.y = Y;
    P.gy = undefined;
    P.jz = 0;
    CAM.yaw = 0;
    P.a = 0;
    tick(1);
  };
  // walk into a person
  put();
  const man = mkPed('civ0', X + 40, Y, { keep: 1, still: 1, hp: 50 });
  let min = 1e9;
  tick(60, () => {
    KEY.KeyW = true;
    CAM.yaw = 0;
    min = Math.min(min, dist(P.x, P.y, man.x, man.y));
  });
  ok('cannot walk through a person', min > 9.5 && P.x < man.x, `closest ${min.toFixed(1)}`);
  // walk into every kind of furniture
  for (const t of [...new Set(DECO_ALL().map((d) => d.t))].filter((t) => (DCOL[t] || DBOX[t]) && t !== 'umbrella')) {
    const l = DECO_ALL().filter((d) => d.t === t);
    let bad = 0,
      n = 0;
    for (const d of l.slice(0, 60)) {
      const o = { x: d.x + 0.3, y: d.y + 0.2 };
      for (let i = 0; i < 4; i++) collide(o, 7);
      n++;
      if (dist(o.x, o.y, d.x, d.y) < 7) bad++;
    }
    ok('solid: ' + t, !bad, `${bad}/${n}`);
  }
  // buildings
  {
    let bad = 0;
    const l = BLD.filter((b) => !b.flat);
    for (const b of l) {
      put();
      const o = { x: b.x + b.w / 2, y: b.y - 30 };
      for (let i = 0; i < 40; i++) {
        o.y += 4;
        collide(o, 7);
      }
      if (o.x > b.x + 1 && o.x < b.x + b.w - 1 && o.y > b.y + 12 && o.y < b.y + b.d - 12) bad++;
    }
    ok('solid: buildings', !bad, `${bad}/${l.length}`);
  }
  // parked car
  put();
  const car = mkVeh('sedan', X + 50, Y, PI / 2, { keep: 1 });
  tick(60, () => {
    KEY.KeyW = true;
    CAM.yaw = 0;
  });
  ok(
    'cannot walk through a car',
    !vehPush(car, P.x, P.y, BODY_R - 1) && P.x < car.x,
    `${(car.x - P.x).toFixed(0)} away`,
  );
  // bullets
  const shoot = (side, h, target) => {
    const b0 = target.hp;
    fireBullet(X, Y + side, 0, { ...WPN.pistol, spr: 1e-9 }, 'p', { h });
    tick(12);
    return target.hp < b0;
  };
  const mk = () => {
    put();
    const p = mkFoe('thug', X + 90, Y, { keep: 1, wait: true, still: 1 });
    p.sp = 0;
    tick(1);
    p.x = X + 90;
    p.y = Y;
    P.x = X - 300;
    return p;
  };
  let p = mk();
  ok('bullet to the chest hits', shoot(0, p.gy + 17, p));
  p = mk();
  ok('bullet past the shoulder misses', !shoot(9, p.gy + 17, p));
  p = mk();
  ok('bullet over the head misses', !shoot(0, p.gy + 31, p));
  p = mk();
  ok('bullet at the head hits', shoot(0, p.gy + 24, p));
  put();
  {
    const v = mkVeh('sedan', X + 90, Y, PI / 2, { keep: 1 });
    P.x = X - 300;
    tick(1);
    ok('bullet hits a car door', shoot(0, v.gy + 9, v));
  }
  put();
  {
    const v = mkVeh('sedan', X + 90, Y, PI / 2, { keep: 1 });
    P.x = X - 300;
    tick(1);
    ok('bullet over a car misses', !shoot(0, v.gy + 34, v));
  }
  // fists
  const punch = (d) => {
    put();
    const q = mkFoe('investor', X + d, Y, { keep: 1, still: 1, wait: true });
    q.sp = 0;
    P.wp = 'fists';
    SET.aim = false;
    const h = q.hp;
    let fl = 0;
    tick(14, (i) => {
      CAM.yaw = 0;
      CAM.pitch = 0.1;
      q.x = X + d;
      q.y = Y;
      P.aim = 0;
      MOUSE.down = i < 4;
      fl = Math.max(fl, P.muz || 0);
    });
    return [q.hp < h, fl];
  };
  let r = punch(20);
  ok('a punch lands up close', r[0]);
  ok('no gun flash when punching', !(r[1] > 0));
  r = punch(60);
  ok('a punch does not reach across the street', !r[0]);
  // swimming
  put();
  {
    let w;
    for (let y = Y; y < H - 100; y += 20)
      if (swimAt(X, y)) {
        w = y;
        break;
      }
    ok('deep water exists', w);
    P.x = X;
    P.y = w + 60;
    P.gy = undefined;
    tick(20);
    ok('floats in deep water', P.wet && P.gy === SWIM_Y, `gy ${P.gy}`);
    const y0 = P.y;
    tick(40, () => {
      KEY.KeyW = true;
      CAM.yaw = -PI / 2;
    });
    ok('can swim', y0 - P.y > 30, (y0 - P.y).toFixed(0));
    tick(260, () => {
      KEY.KeyW = true;
      CAM.yaw = -PI / 2;
    });
    ok('can walk out of the sea', !P.wet && !isWater(P.x, P.y), `y ${P.y.toFixed(0)} shore ${w}`);
  }
  {
    const e = E.find((q) => q.t === 'pier' && N[q.b].e.length === 1),
      a = N[e.a],
      b = N[e.b],
      ux = (b.x - a.x) / e.len,
      uy = (b.y - a.y) / e.len,
      mx = b.x - ux * 120,
      my = b.y - uy * 120;
    ok('the pier holds you', floorH(mx - uy * 40, my + ux * 40) > 5 && floorH(b.x - ux * 3, b.y - uy * 3) > 5);
    ok(
      'no invisible edge beside or past the pier',
      floorH(mx - uy * 48, my + ux * 48) < 0 && floorH(b.x + ux * 6, b.y + uy * 6) < 0,
    );
  }
  // crowd
  put();
  for (let i = 0; i < 24; i++) mkPed('civ' + (i % 4), X + rnd(-30, 30), Y + rnd(-30, 30), {});
  tick(60);
  {
    let worst = 0;
    for (const a of PED)
      for (const b of PED)
        if (a !== b && solidPed(a) && solidPed(b)) worst = Math.max(worst, 2 * BODY_R - dist(a.x, a.y, b.x, b.y));
    ok('a crowd does not overlap', worst < 3, worst.toFixed(1));
  }
  ok(
    'no bushes on the beach',
    !DECO_ALL().some((d) => d.t === 'bush' && (fs(F.sand, d.x, d.y) > -1.5 || fs(F.water, d.x, d.y) > -2.2)),
  );
  // shop
  clear();
  SAVE.cash = 5000;
  UI.shop({ t: 'ferre', name: 'Test' });
  {
    const b = [...document.querySelectorAll('[data-b]')].find((q) => /Slipper/.test(q.textContent));
    ok('slipper is sold', b);
    b && b.click();
    ok('slipper is a melee weapon you now own', P.wp === 'chancla' && WPN.chancla.mel && curList().includes('chancla'));
    closeModal();
  }
  return out;
};
(async () => {
  const [a, b] = await Promise.all([
    open({
      init: 'window.DECO_ALL=()=>{const s=new Set();for(const l of dcells.values())for(const d of l)s.add(d);return [...s]}',
    }),
    open({ init: `localStorage.setItem('chancla-heat-save-v1', ${JSON.stringify(JSON.stringify(OLD))})` }),
  ]);
  const [out, s] = await Promise.all([
    a.run(checks),
    b.run(() => ({ v: SAVE.v, own: SAVE.own, ammo: SAVE.ammo, cash: SAVE.cash, char: SAVE.char })),
  ]);
  out.push([
    s.v === 2 && s.cash === 900 && s.char === 'kyle' && !s.own.pistol && !('chancla' in s.ammo),
    'old save is kept, without the free guns',
    JSON.stringify(s),
  ]);
  for (const g of [a, b]) {
    if (g.errors.length) out.push([false, 'console errors', g.errors.slice(0, 4).join('\n')]);
    await g.close();
  }
  for (const [ok, n, x] of out) if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', n, x);
  const bad = out.filter((o) => !o[0]).length;
  console.log(`${out.length - bad} of ${out.length} passed`);
  process.exit(bad ? 1 : 0);
})();
