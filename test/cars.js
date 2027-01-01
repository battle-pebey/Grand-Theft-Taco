// Checks the car models, how cars drive, crash, burn, get stolen and get modified.  node test/cars.js
const open = require('./browser');
const checks = () => {
  const out = [];
  const ok = (n, c, x = '') => out.push([!!c, n, x]);
  const tick = (n, f) => {
    for (let i = 0; i < n; i++) {
      if (f && f(i)) return i;
      tickGame(1 / 30);
    }
    return n;
  };
  window.populate = () => {};
  startGame();
  M.cleanup();
  const clear = () => {
    for (const k in KEY) KEY[k] = false;
    MOUSE.down = MOUSE.rdown = false;
    VEH.length = PED.length = BUL.length = DEB.length = YEET.length = ANGRY.length = 0;
    TRAIN.cars = [];
    P.veh = P.ent = null;
    P.kx = P.ky = P.vx = P.vy = 0;
    P.down = P.cd = 0;
    P.hp = 100;
    SAVE.cash = 1e5;
    HEAT.clear(true);
  };
  // a long, straight, open road
  const r = E.filter((e) => e.len > 620 && !e.dead && !e.dk && !e.one && e.hw > 40)
    .map((e) => {
      const a = N[e.a],
        b = N[e.b];
      return { x: a.x, y: a.y, a: Math.atan2(b.y - a.y, b.x - a.x), len: e.len };
    })
    .find((q) => [0.1, 0.3, 0.5, 0.7, 0.9].every((u) => !solidAt(q.x + Math.cos(q.a) * q.len * u, q.y + Math.sin(q.a) * q.len * u, 40)));
  const put = (k, u = 60, o = {}) => mkVeh(k, r.x + Math.cos(r.a) * u, r.y + Math.sin(r.a) * u, r.a, o);
  const sit = (v) => {
    P.veh = v;
    v.taken = 1;
    P.x = v.x;
    P.y = v.y;
  };

  /* models */
  const lost = Object.keys(REAL).filter((k) => !realOf(k));
  ok('every real car model loads', !lost.length, lost.join());
  for (const k in REAL) {
    const b = new THREE.Box3().setFromObject(new RealCar({ m: k, col: VM[k].cols[0] }).g),
      L = b.max.x - b.min.x;
    if (Math.abs(L - VM[k].l) > VM[k].l * 0.12) ok(k + ' is drawn as long as its hitbox', 0, `${L.toFixed(0)} vs ${VM[k].l.toFixed(0)}`);
  }
  for (const k in VM) if (!HND[k] || !HND[k].snd) ok(k + ' has a handling set', 0);

  /* driving */
  const run = {};
  for (const k of ['sedan', 'muscle', 'exotico', 'bus', 'abuelo', 'deportiva']) {
    clear();
    const v = put(k);
    sit(v);
    KEY.KeyW = true;
    tick(60);
    const top = v.f;
    KEY.KeyW = false;
    KEY.KeyS = true;
    const n = tick(150, () => v.f < 8);
    run[k] = { top, stop: n };
    ok(k + ' stays on its wheels and its road', Number.isFinite(v.x) && !v.dead && Math.abs(angDiff(r.a, v.a)) < 0.1);
  }
  ok('fast cars are faster', run.exotico.top > run.muscle.top && run.muscle.top > run.sedan.top && run.sedan.top > run.abuelo.top, JSON.stringify(run));
  ok('a bus is slower than a motorcycle', run.bus.top < run.deportiva.top * 0.8);
  clear();
  let v = put('muscle', 120);
  sit(v);
  v.vx = Math.cos(r.a) * 420;
  v.vy = Math.sin(r.a) * 420;
  v.f = 420;
  KEY.KeyD = KEY.Space = true;
  let slip = 0;
  tick(14, () => void (slip = Math.max(slip, v.slip)));
  ok('the handbrake slides the car', slip > 90, slip.toFixed(0));
  ok('and the tyres scream', v.skid > 0.2, String(v.skid));

  /* crashes */
  clear();
  v = put('sedan', 60);
  const w = put('coupe', 300);
  v.vx = Math.cos(r.a) * 520;
  v.vy = Math.sin(r.a) * 520;
  v.f = 520;
  tick(30);
  ok('a crash dents both cars', v.dents && w.dents, `${v.dents && v.dents.length} ${w.dents && w.dents.length}`);
  ok('a crash pushes the other car', dist(w.x, w.y, r.x + Math.cos(r.a) * 300, r.y + Math.sin(r.a) * 300) > 15);
  ok('the cars do not overlap', !obbHit(v, w));
  clear();
  v = put('suv', 200);
  const kid = mkPed('civ1', v.x + 12, v.y + 40, { kid: 1, inv: 1, keepSafe: 1 }),
    hp = kid.hp;
  v.hp = 20;
  tick(20);
  ok('a badly damaged car smokes', PRT.length > 3, String(PRT.length));
  P.x = r.x - 600;
  wreck(v);
  ok('an explosion throws parts', DEB.length >= 6, String(DEB.length));
  tick(150);
  ok('the wreck comes back to earth', v.dead && Math.abs(v.gy - groundH(v.x, v.y, v.gy)) < 6, String(v.gy));
  ok('children are never hurt by it', kid.hp === hp && !kid.dead);

  /* rolling over, breaking things */
  const ram = (V) => {
    clear();
    P.x = r.x - 500;
    const q = put('suv', 300),
      w2 = mkVeh('sedan', q.x - Math.sin(r.a) * 90, q.y + Math.cos(r.a) * 90, r.a - PI / 2);
    w2.vx = Math.sin(r.a) * V;
    w2.vy = -Math.cos(r.a) * V;
    w2.f = V;
    let most = 0;
    tick(170, () => void (most = Math.max(most, Math.abs(q.ra || 0))));
    return [q, most];
  };
  ok('a nudge from the side does not tip a car', ram(250)[1] < 0.3);
  const [tip, most] = ram(900);
  ok('a violent hit from the side rolls it over', most > 1.2, most.toFixed(2));
  ok('it comes to rest on a flat face', !tip.rw && Math.abs(tip.ra / (PI / 2) - Math.round(tip.ra / (PI / 2))) < 0.02, String(tip.ra));
  clear();
  v = put('sedan', 300);
  sit(v);
  v.ra = PI;
  tick(420, () => !v.ra && !v.rw);
  ok('the player always gets back on the wheels', !v.ra && !v.rw, String(v.ra));
  clear();
  const lamp = DECOR.find((d) => d.t === 'lamp' && [-90, -60, -30, 30].every((u) => !solidAt(d.x + u, d.y, 14)));
  v = mkVeh('sedan', lamp.x - 90, lamp.y, 0);
  v.vx = v.f = 420;
  P.x = lamp.x - 300;
  P.y = lamp.y;
  tick(12);
  ok('a lamp post falls over when hit', lamp.gone === 1 && DEB.some((q) => q.tall));
  ok('and the car drives through it', v.x > lamp.x && v.dents);
  lamp.gone = 0;
  BROKEN.length = 0;

  /* parts that move */
  for (const k in REAL) {
    const o = new RealCar({ m: k, col: VM[k].cols[0] }),
      q = new THREE.Box3(),
      wide = (n) => {
        o.g.updateMatrixWorld(true);
        q.setFromObject(o.n[n]);
        return n.endsWith('l') ? -q.min.z : q.max.z;
      };
    for (const n of CAR_PARTS) {
      if (!n.startsWith('door') || !o.n[n]) continue;
      moveParts({ m: k, op: {} }, o);
      const shut = wide(n);
      moveParts({ m: k, op: { [n]: 0.7 } }, o);
      if (wide(n) < shut + 1) ok(`${k}: ${n} opens outwards`, 0, `${shut.toFixed(1)} to ${wide(n).toFixed(1)}`);
    }
    const sw = o.n.steering_wheel;
    if (!sw) continue;
    const A = swAxis(o),
      at = (x) => {
        // a point on the left of the rim, carried along by the wheel
        sw.updateMatrix();
        return x.clone().applyMatrix4(sw.matrix);
      };
    moveParts({ m: k, st: 0 }, o);
    sw.updateMatrix();
    const left = A.c.clone().add(new THREE.Vector3(A.r, 0, 0)).applyMatrix4(sw.matrix.clone().invert());
    for (let i = 0; i < 40; i++) moveParts({ m: k, st: 0.5 }, o);
    const p = at(left);
    if (!(p.y > A.c.y + A.r * 0.4)) ok(k + ': steering right turns the wheel clockwise', 0);
    if (Math.abs(p.distanceTo(A.c) - A.r) > 0.01 || Math.abs(p.clone().sub(A.c).dot(A.ax)) > 0.01) ok(k + ': the wheel turns on its own column', 0);
  }

  /* level with the road */
  clear();
  v = put('sedan', 200);
  const g0 = groundH;
  window.groundH = (x, y, h) => g0(x, y, h) + ((x - v.x) * -Math.sin(r.a) + (y - v.y) * Math.cos(r.a)) * 0.2; // higher on the right
  CAM.px = v.x;
  CAM.pz = v.y;
  const ob = newVeh3(v);
  for (let i = 0; i < 60; i++) placeVeh(v, ob, 10, 1 / 30);
  window.groundH = g0;
  ok('a car leans with a road that slopes sideways', v.rl < -0.1, String(v.rl));

  /* how people drive */
  clear();
  let wild = 0;
  for (let i = 0; i < 2000; i++) wild += styleOf({ m: 'sedan', x: r.x, y: r.y }).wild;
  ok('fewer than one driver in ten is a maniac', wild > 60 && wild < 200, String(wild));
  clear();
  P.x = r.x - 400;
  v = put('hatch', 60, { d: { t: 'traffic' }, wild: false });
  const still = put('bus', 400, { d: { t: 'wait' } });
  tick(190);
  ok('a normal driver stops behind a stopped bus', !v.dents && Math.hypot(v.vx, v.vy) < 30 && v.d, `${v.f} ${dist(v.x, v.y, still.x, still.y)}`);

  /* stealing */
  clear();
  v = put('hatch', 200, { parked: 1 });
  P.x = v.x - Math.sin(v.a) * -30;
  P.y = v.y + Math.cos(v.a) * -30;
  enterVeh(v);
  ok('a locked car is not entered at once', !P.veh && P.ent);
  tick(200, () => P.veh);
  ok('the window is broken', P.veh === v && v.out && (v.out.fl || v.out.fr), JSON.stringify(v.out));
  ok('the alarm goes off', v.alarm > 3);
  ok('it has to be hotwired first', v.hotw > 0);
  KEY.KeyW = true;
  tick(8);
  ok('and does not move until then', Math.hypot(v.vx, v.vy) < 5);
  tick(200, () => !(v.hotw > 0));
  tick(40, () => void (ANGRY.length = v.hold = 0)); // no owner this time
  ok('then it drives away', Math.hypot(v.vx, v.vy) > 60, JSON.stringify([v.f, v.hp, v.stall, v.hotw, v.thr, KEY.KeyW, dist(v.x, v.y, r.x, r.y), r.len, v.dents, P.down]));
  clear();
  v = put('sedan', 200, { d: { t: 'x' } });
  v.d = { t: 'traffic' };
  P.x = v.x + Math.sin(v.a) * 30;
  P.y = v.y - Math.cos(v.a) * 30;
  enterVeh(v);
  // one driver in four gets up and wants the car back; this one flies
  const rand = Math.random;
  Math.random = () => 0.9;
  tick(120, () => YEET.length);
  Math.random = rand;
  const y = YEET[0];
  ok('the driver is thrown out', y, '');
  if (y) {
    const x0 = y.x,
      y0 = y.y;
    tick(60);
    ok('very far away', dist(x0, y0, y.x, y.y) > 900 && y.h > 200, `${dist(x0, y0, y.x, y.y).toFixed(0)} ${y.h.toFixed(0)}`);
  }
  tick(60, () => P.veh);
  ok('and the car is ready to go', P.veh === v && !(v.hotw > 0) && !v.alarm);
  clear();
  v = put('sedan', 200);
  sit(v);
  callOwner(v);
  ok('an owner can come back for the car', ANGRY.length === 1);
  const got = tick(900, () => !P.veh);
  ok('and pull you out if you wait', got < 900, String(got));
  clear();
  v = put('sedan', 200, { taken: 1 });
  P.x = v.x - Math.cos(v.a) * (VM.sedan.l / 2 + 10);
  P.y = v.y - Math.sin(v.a) * (VM.sedan.l / 2 + 10);
  toggleTrunk();
  tick(30);
  ok('the trunk opens', v.op && v.op.trunk > 0.9, JSON.stringify(v.op));
  toggleTrunk();
  tick(30);
  ok('and closes', !(v.op && v.op.trunk > 0.1));

  /* garages */
  clear();
  SAVE.garage = [];
  const g = garages()[0];
  v = mkVeh('coupe', g.x, g.y, g.a);
  sit(v);
  const c = context();
  ok('a garage invites you in', c && /Drive into/.test(c.t), c && c.t);
  if (c) {
    c.f();
    const pickRow = (n) => {
      G.garage.i = garageRows().findIndex((q) => q[0] === n);
      garageGo();
    };
    const top = topOf(v),
      cash = SAVE.cash;
    pickRow('Engine');
    garagePick(3);
    garageBack();
    ok('looking at a part is free', SAVE.cash === cash && !v.mod.engine);
    pickRow('Engine');
    garagePick(3);
    garageGo();
    garageBack();
    ok('a bought engine is faster', topOf(v) > top && SAVE.cash < cash, `${top} ${topOf(v)}`);
    pickRow('Paint');
    garagePick(4);
    garageGo();
    garageBack();
    ok('paint changes the car', v.col === SWATCH[4][1]);
    pickRow('Make it yours');
    ok('the car can be bought', SAVE.garage.length === 1 && v.own);
    garageBack();
    ok('and driven out', !G.garage && !G.modal && P.veh === v);
    clear();
    P.x = g.x;
    P.y = g.y;
    const c2 = context();
    ok('an owned car waits at the garage', c2 && /Pick up/.test(c2.t), c2 && c2.t);
    if (c2) {
      c2.f();
      garageGo();
      ok('with its upgrades', P.veh && P.veh.m === 'coupe' && P.veh.mod.engine === 3 && P.veh.col === SWATCH[4][1]);
      closeGarage();
    }
  }
  for (const k of ['deportiva', 'bus', 'electric', 'tacotruck', 'limo', 'heli']) {
    clear();
    v = put(k, 200);
    sit(v);
    CAM.view = 2;
    tick(2);
    render();
    CAM.view = 0;
  }
  return out;
};
(async () => {
  const g = await open();
  const out = await g.run(checks);
  // the sounds only exist once the page has been touched
  await g.page.keyboard.press('Shift');
  await g.page.waitForTimeout(1500);
  const silent = await g.run(() => {
    const bad = [];
    const src = [...document.scripts].length;
    for (const k in SFX)
      try {
        SFX[k](k === 'crash' ? 1 : { m: 'sedan' }, 1); // car sounds take the car
      } catch {
        try {
          SFX[k](1, 1); // the others take a loudness
        } catch (e) {
          bad.push(k + ': ' + e.message);
        }
      }
    for (const k in HND) if (HND[k].snd[0]) engineBuf(k);
    P.veh = mkVeh('muscle', P.x, P.y, 0, { taken: 1 });
    for (let i = 0; i < 20; i++) tickGame(1 / 30);
    if (!AU.ok) bad.push('no audio');
    if (!CarSound.v.some((q) => q.car === P.veh && q.s)) bad.push('engine is silent');
    if (Object.keys(REC).length < RECS.length) bad.push('recordings missing: ' + RECS.filter((n) => !REC[n.split('/')[1]]));
    void src;
    return bad;
  });
  out.push([!silent.length, 'every sound plays', silent.join('\n')]);
  if (g.errors.length) out.push([false, 'console errors', g.errors.slice(0, 4).join('\n')]);
  await g.close();
  for (const [ok, n, x] of out) if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', n, x);
  const bad = out.filter((o) => !o[0]).length;
  console.log(`${out.length - bad} of ${out.length} passed`);
  process.exit(bad ? 1 : 0);
})();
