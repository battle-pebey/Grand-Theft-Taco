// Checks guns, hits by body part, fists, drivers, riders, jumping, and that children cannot be hurt.  node test/combat.js
const open = require('./browser');
const checks = async () => {
  const out = [];
  const ok = (n, c, x = '') => out.push([!!c, n, x]);
  const tick = (n, f) => {
    for (let i = 0; i < n; i++) {
      f && f(i);
      tickGame(1 / 30);
    }
  };
  SET.auto = false;
  populate = () => {};
  parkUpd = () => {};
  startGame();
  DLG.skip();
  tick(1);
  M.cleanup();
  SAVE.time = 0.4;
  let X, Y;
  for (;;) {
    X = rnd(3000, 12000);
    Y = rnd(10560, 10860);
    if ([0, 40, 80, 120, 160].every((d) => !isWater(X + d, Y) && !collide({ x: X + d, y: Y }, 30)) && !roadAt(X, Y, 20))
      break;
  }
  const reset = (w = 'fists') => {
    for (const k in KEY) KEY[k] = false;
    MOUSE.down = MOUSE.rdown = false;
    VEH.length = PED.length = BUL.length = 0;
    Object.assign(P, { x: X, y: Y, vx: 0, vy: 0, kx: 0, ky: 0, veh: null, hp: 100, down: 0, mv: null, crouch: false });
    Object.assign(P, { rl: 0, cd: 0, jz: 0, a: 0, inv: 0, vest: 0, limp: 0, stag: 0, land: 0 });
    CAM.yaw = 0;
    CAM.pitch = 0;
    HEAT.clear(true);
    if (w !== 'fists') {
      SAVE.own[w] = 1;
      SAVE.ammo[w] = WPN[w].max;
    }
    P.wp = w;
    onWeaponChange(w);
  };
  const gun = { ...WPN.pistol, dmg: 10, spr: 1e-9 };
  const shoot = (h, o = {}) => {
    const p = mkPed('civ1', X + 60, Y, { still: 1, keep: 1, hp: 500, mhp: 500, ...o });
    fireBullet(X, Y, 0, gun, 'p', { h: floorH(X, Y) + h, to: { x: p.x, y: p.y, h: floorH(p.x, p.y) + h } });
    tick(4);
    return p;
  };
  {
    const lost = {};
    for (const [z, h] of [
      ['head', 0.93 * pedH({ look: 'civ1' })],
      ['chest', 17],
      ['leg', 6],
    ]) {
      reset();
      lost[z] = 500 - shoot(h).hp;
    }
    ok(
      'a head hit hurts most and a leg hit least',
      lost.head > lost.chest * 2 && lost.leg < lost.chest && lost.leg > 0,
      JSON.stringify(lost),
    );
  }
  reset();
  ok('a leg hit makes them limp', shoot(6).limp);
  reset();
  {
    const p = shoot(23.5, { kid: 1, hp: 40 });
    explode(p.x, p.y, 100, 90, 'p');
    gore(p, 'torso', 0, 50);
    tick(5);
    ok('bullets and blasts cannot hurt a child', p.hp === 40 && !p.dead && !p.wnd, `${p.hp} ${p.wnd}`);
    reset();
    const k = mkPed('civ1', X + 14, Y, { kid: 1, still: 1, keep: 1, hp: 40 });
    tick(40, (i) => (MOUSE.down = i % 8 < 2));
    ok('fists cannot hurt a child', k.hp === 40 && !(k.down > 0));
  }
  reset('pistol');
  {
    const before = SAVE.ammo.pistol;
    tick(8); // drawing it
    MOUSE.rdown = MOUSE.down = true;
    tick(1);
    MOUSE.down = false;
    tick(12);
    ok('one shot uses one round', SAVE.ammo.pistol === before - 1 && P.mag === WPN.pistol.mag - 1, `${P.mag}`);
    reloadWeapon();
    ok('reloading takes time', P.rl > 0);
    tick(Math.ceil(WPN.pistol.rl * 30) + 6);
    ok('and fills the magazine', P.mag === WPN.pistol.mag, `${P.mag}`);
  }
  reset();
  {
    const p = mkPed('civ1', X + 15, Y, { still: 1, keep: 1, hp: 60, mhp: 60 });
    tick(60, (i) => (MOUSE.down = i % 10 < 2));
    ok('punches land', p.hp < 50, p.hp);
  }
  reset();
  {
    const v = mkVeh('sedan', X + 60, Y, PI / 2, { d: { t: 'wait' } });
    tick(2);
    const D = driverAt(v);
    ok('a driver can be aimed at', D);
    if (D) {
      fireBullet(X, Y, Math.atan2(D.y - Y, D.x - X), { ...gun, dmg: 90 }, 'p', {
        h: 20,
        to: { x: D.x, y: D.y, h: D.h + 9 },
      });
      tick(5);
      ok('a driver can be shot', v.drvDead);
    }
  }
  reset();
  {
    const v = mkVeh('scooter', X + 20, Y, PI / 2, { d: { t: 'wait' } });
    tick(30, (i) => (MOUSE.down = i % 10 < 2));
    ok('a rider can be punched off', !v.d && PED.length === 1, `${!!v.d} ${PED.length}`);
  }
  reset();
  {
    let top = 0,
      air = 0;
    tick(60, (i) => {
      KEY.Space = i < 2;
      top = Math.max(top, P.jz || 0);
      if (P.jz > 0) air++;
    });
    ok('a standing jump is a human height', top / 14.4 > 0.4 && top / 14.4 < 1.1, (top / 14.4).toFixed(2) + ' m');
    ok('and comes back down', !P.jz && air < 32, air);
  }
  reset();
  {
    hurtP(30, X + 20, Y, 'torso');
    const a = P.hp;
    P.hp = 20;
    P.inv = 0;
    tick(900);
    ok('health recovers only half way', a < 100 && P.hp >= 45 && P.hp <= 51, `${a} ${P.hp}`);
  }
  reset();
  {
    const hitMe = () => {
      P.inv = 0;
      hurtP(12, X + 50, Y, 'torso', { x: P.x, y: P.y, h: (P.gy || 0) + 17, kind: 'shot' });
      hurtP(12, X + 50, Y, 'leg', { x: P.x, y: P.y, h: (P.gy || 0) + 7, kind: 'shot' });
    };
    tick(1);
    render();
    hitMe();
    for (let i = 0; i < 4; i++) render();
    const n = (PLC.wnds || []).filter((w) => w.parts.length > 1).length;
    ok('a bullet leaves a hole and blood on your own surface', n >= 2, n);
    P.hp = 1;
    hitMe();
    render();
    ok('enough of them kill you', P.dead);
    respawn();
    tick(2);
    render();
    ok(
      'you come back without wounds, limp or red screen',
      !(PLC.wnds || []).length && !P.limp && !P.fl && !(G.hurt > 0) && P.hp === 100 && PLC.g.visible,
    );
    reset();
    const p = mkPed('civ1', X + 60, Y, { still: 1, keep: 1, hp: 500, mhp: 500 });
    tick(1);
    render();
    bulletPed(p, 40, 0, 'torso', { x: p.x, y: p.y, hh: p.gy + 17 });
    render();
    const c = OB.ped.get(p);
    ok('a strong bullet goes in and comes out', c && (c.wnds || []).filter((w) => w.parts.length > 1).length === 2);
    const turn = [];
    p.act = 'wave';
    p.still = 0;
    for (let i = 0; i < 90; i++) {
      const was = c.bones.map((b) => b.quaternion.clone());
      if (i === 40) p.act = 'phone';
      tickGame(1 / 60);
      render();
      turn.push(Math.max(...c.bones.map((b, j) => b.quaternion.angleTo(was[j]))));
    }
    ok('no joint snaps when one movement follows another', Math.max(...turn) < 0.62, Math.max(...turn).toFixed(2));
  }
  {
    // every weapon draws, fires and has a model or a fallback
    const bad = [];
    for (const w of WORD) {
      reset(w);
      render();
      tick(8);
      MOUSE.rdown = MOUSE.down = true;
      tick(6);
      MOUSE.down = false;
      try {
        if (w !== 'fists' && !weaponMesh(w).children.length) bad.push(w);
      } catch (e) {
        bad.push(w + ' ' + e.message);
      }
      BUL.length = 0;
    }
    ok('every weapon can be held and used', !bad.length, bad.join());
    const miss = [];
    for (const f of [...new Set(Object.values(SAMPLES).flatMap((s) => s.files))]) {
      const r = await fetch(f, { method: 'HEAD' });
      if (!r.ok) miss.push(f);
    }
    ok('every recording is there', !miss.length, miss.join());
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
