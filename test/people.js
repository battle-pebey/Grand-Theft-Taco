// Checks the people in the city: sidewalks, crosswalks, jobs, moods, reactions, children, speeding cars.
// node test/people.js        add -v to list every check
const open = require('./browser');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.join(__dirname, '..');
const lineId = (t) => {
  let h = 2166136261;
  for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0).toString(36);
};

const checks = () => {
  const out = [],
    ok = (n, c, x = '') => out.push([!!c, n, String(x)]);
  const tick = (n, f) => {
    for (let i = 0; i < n; i++) {
      if (f && f(i) === false) return i;
      tickGame(1 / 30);
    }
    return n;
  };
  startGame();
  M.cleanup();
  DLG.clear();
  const realPopulate = populate;
  const quiet = () => (window.populate = () => {});
  const empty = () => {
    VEH.length = PED.length = BUL.length = PICKS.length = FIRES.length = 0;
    for (const k in KEY) KEY[k] = false;
    MOUSE.down = MOUSE.rdown = false;
    Object.assign(P, {
      veh: null,
      hp: 100,
      armor: 0,
      down: 0,
      inv: 0,
      vx: 0,
      vy: 0,
      kx: 0,
      ky: 0,
      fired: 0,
      wp: 'fists',
      dead: false,
      jz: 0,
    });
    HEAT.clear(true);
    SAVE.own = {};
    CROWD.bodies = [];
  };
  const at = (x, y) => Object.assign(P, { x, y, gy: undefined }) && Object.assign(CAM, { x, y, px: x, pz: y });
  /* a long straight city street with sidewalks, and the person walking along it */
  const e = E.find(
    (q) =>
      !q.dead &&
      q.t === 'street' &&
      q.len > 560 &&
      regionAt(N[q.a].x, N[q.a].y).id === 'sc' &&
      !isWater(N[q.a].x, N[q.a].y),
  );
  const A = N[e.a],
    B = N[e.b],
    ux = (B.x - A.x) / e.len,
    uy = (B.y - A.y) / e.len,
    pt = (k, w) => [A.x + ux * k - uy * w, A.y + uy * k + ux * w];
  const person = (temper, o = {}, k = 250, w = e.hw + 17) => {
    const me = Object.assign(persona('civ1', { job: 'teacher' }), { temper, pat: 5, late: false, busy: 0 }, o.me),
      [x, y] = pt(k, w),
      p = mkPed('civ1', x, y, { ...o, me, sp: me.sp, nextFid: 99, goal: { x: B.x, y: B.y }, goalT: G.t });
    walkTo(p, WALK.key.get(e.b + '_' + e.id + '_' + -1), 'along');
    return p;
  };

  // the network
  const L = walkNet();
  ok('sidewalks are connected', L.length > 500 && L.every((o) => o.l.length));

  // a minute of city life
  quiet();
  empty();
  at(...pt(280, 0));
  P.y += 200;
  const d0 = { ...CROWD.dash };
  let on = 0,
    jay = 0,
    all = 0,
    far = 0;
  for (let i = 0; i < 60; i++) realPopulate();
  const start = new Map(PED.map((p) => [p, [p.x, p.y]]));
  SET.god = true;
  tick(30 * 45, (i) => {
    if (i % 7 === 0) realPopulate();
    if (i % 10 === 0)
      for (const p of PED) {
        if (!p.me || p.dead || p.st !== 'walk' || p.dash || p.kid) continue;
        const r = roadInfo(p.x, p.y);
        if (!r || !r.e.side) continue;
        all++;
        if (r.d > -8 && r.d < r.e.side + 6) on++;
        else if (r.d <= -8 && p.xs !== 2) jay++;
      }
  });
  for (const [p, [x, y]] of start) if (dist(p.x, p.y, x, y) > 60) far++;
  ok('people stay on the sidewalk', on / all > 0.85 && jay / all < 0.03, `${on} of ${all}, ${jay} on the road`);
  ok('people get somewhere', far > start.size * 0.4, `${far} of ${start.size}`);
  ok('the street is not littered with accidents', PED.filter((p) => p.dead).length <= CROWD.dash.hit - d0.hit + 1);
  SET.god = false;

  // jobs are not tied to looks
  const seenLooks = {};
  for (let i = 0; i < 60000; i++) {
    const m = persona(null, { rg: 'sc' });
    if (CIV.includes(m.look)) (seenLooks[m.look] = seenLooks[m.look] || []).push(m.pay);
  }
  const avg = Object.values(seenLooks).map((l) => l.reduce((a, b) => a + b, 0) / l.length);
  ok(
    'pay does not depend on looks',
    Object.keys(seenLooks).length >= 14 && Math.max(...avg) - Math.min(...avg) < 0.2,
    avg.map((n) => n.toFixed(2)).join(' '),
  );
  const pats = Array.from({ length: 300 }, () => persona('civ0').pat);
  ok('patience is different for everybody', Math.min(...pats) < 5 && Math.max(...pats) > 18);

  // crossing at the crosswalk, and waiting for a car
  empty();
  {
    const p = person('calm'),
      o = WALK.key.get(e.b + '_' + e.id + '_' + -1),
      l = o.l.find((q) => q.k === 'cross');
    [p.x, p.y] = [o.x, o.y];
    Object.assign(p, { xs: 1, xl: l, xt: 1 });
    at(o.x + 300, o.y + 300);
    const car = mkVeh('sedan', l.x - ux * 420 - -uy * -28, l.y - uy * 420 - ux * 28, Math.atan2(uy, ux), { keep: 1 });
    let early = false;
    tick(40, () => {
      car.vx = ux * 300;
      car.vy = uy * 300;
      if (p.xs === 2) early = true;
    });
    ok('waits at the kerb while a car comes', !early);
    car.gone = 1;
    const n = tick(240, () => p.xs !== 0 || p.to === o.id);
    ok('crosses on the crosswalk when it is clear', n < 240 && p.to !== o.id, n);
  }

  // patience: stand in front of somebody
  const block = (temper, gun) => {
    empty();
    const p = person(temper);
    const st = new Set();
    tick(1);
    if (gun) P.wp = 'pistol';
    P.inv = 99;
    tick(30 * 14, () => {
      const a = p.ha === undefined ? p.a : p.ha;
      if (p.st === 'walk' || p.st === 'angry') at(p.x + Math.cos(a) * 14, p.y + Math.sin(a) * 14);
      P.vx = P.vy = 0;
      st.add(p.st);
      return !(p.st === 'fight' || p.st === 'flee' || p.st === 'call');
    });
    return [st, p];
  };
  let r = block('hot');
  ok('blocking a hothead: first shouting, then a fight', r[0].has('angry') && r[0].has('fight'), [...r[0]]);
  P.inv = 0;
  P.hp = 100;
  let acts = new Set();
  tick(30 * 12, () => {
    if (r[1].guardUp) acts.add('guard');
    if (r[1].mv) acts.add(r[1].mv.k);
    return P.hp > 30;
  });
  ok('they can land punches, in a fighting stance', P.hp < 100 && acts.has('guard') && acts.size > 2, [...acts]);
  r = block('timid');
  ok('blocking a timid person: they leave', r[0].has('flee') && !r[0].has('fight'), [...r[0]]);

  // guns
  const gun = (temper, d) => {
    empty();
    const p = person(temper);
    tick(2);
    P.wp = 'pistol';
    SAVE.own.pistol = 1;
    SAVE.ammo.pistol = 20;
    const st = new Set();
    tick(150, () => {
      if (p.st === 'walk' || p.st === 'hands') at(p.x + ux * d, p.y + uy * d);
      P.aim = Math.atan2(p.y - P.y, p.x - P.x);
      CAM.yaw = P.aim;
      MOUSE.rdown = true;
      st.add(p.st);
    });
    return [st, p];
  };
  r = gun('calm', 40);
  ok('a gun in the face: hands up', r[0].has('hands'), [...r[0]]);
  ok('held up long enough, they drop their wallet', r[1].robbed);
  MOUSE.rdown = false;
  P.wp = 'fists';
  tick(200);
  ok('they run once the gun is gone', dist(r[1].x, r[1].y, P.x, P.y) > 90);
  r = gun('brave', 40);
  ok('the brave ones fight', r[0].has('fight'), [...r[0]]);

  // being followed
  empty();
  {
    const p = person('timid', {}, 120);
    p.me.pat = 5;
    let warned = 0;
    const n = tick(30 * 25, () => {
      at(p.x - Math.cos(p.a) * 60, p.y - Math.sin(p.a) * 60);
      P.vx = Math.cos(p.a) * 30;
      P.vy = Math.sin(p.a) * 30;
      warned = Math.max(warned, p.folS || 0);
      return p.st === 'walk';
    });
    ok('following somebody gets noticed, then they react', warned >= 2 && p.st !== 'walk', `${warned} ${p.st} ${n}`);
  }

  // drivers
  const driver = (temper, m = 'sedan') => {
    empty();
    const [x, y] = pt(200, -e.hw * -0.46),
      v = mkVeh(m, x, y, Math.atan2(uy, ux), { d: { t: 'traffic', from: e.a, to: e.b }, vx: ux * 100, vy: uy * 100 });
    driverOf(v).me.temper = temper;
    v.drv.me.pat = 4;
    return v;
  };
  {
    let ram = 0,
      out_ = 0,
      other = 0;
    for (let i = 0; i < 12; i++) {
      const v = driver('hot');
      P.inv = 0;
      SET.god = true;
      tick(30 * 12, () => {
        if (v.d && !(v.d.ram > 0)) at(v.x + Math.cos(v.a) * 62, v.y + Math.sin(v.a) * 62);
        return v.d && !(v.d.ram > 0);
      });
      if (!v.d && PED.some((p) => p.car === v && p.st === 'fight')) out_++;
      else if (v.d && v.d.ram > 0) ram++;
      else other++;
    }
    ok(
      'blocking a car: some run you over, some get out and fight',
      ram > 0 && out_ > 0 && other < 3,
      `${ram} ram, ${out_} out, ${other} neither`,
    );
    SET.god = false;
  }
  {
    const v = driver('hot');
    v.vx = v.vy = 0;
    const p = driverOut(v);
    p.st = 'tocar';
    tick(120, () => !v.d);
    ok('a driver gets back in and drives on', v.d && v.d.t === 'traffic' && v.rider === p.look);
  }
  {
    const v = driver('hot'),
      mine = mkVeh('sedan', v.x - ux * 90, v.y - uy * 90, v.a, { keep: 1 });
    P.veh = mine;
    let most = 0;
    tick(30 * 9, () => {
      const c = Math.cos(v.a),
        s = Math.sin(v.a);
      Object.assign(mine, { x: v.x - c * 88, y: v.y - s * 88, a: v.a, vx: c * 90, vy: s * 90 });
      if (v.drv) most = Math.max(most, v.drv.ts || 0);
      return !!v.d;
    });
    ok('tailgating gets a reaction', most >= 2 || !v.d, most);
  }

  // children cannot be hurt by anything
  empty();
  {
    at(...pt(250, 260));
    const p = person('calm');
    mkKids(p, 2);
    const k = p.kids[0],
      [x, y] = pt(250, 20);
    p.still = 1;
    for (const q of p.kids) {
      [q.x, q.y] = [x, y];
      hurt(q, 1e6, 'p', 0, 1, 'head');
      explode(q.x, q.y, 130, 500, 'p', {});
      eloteBoom(q.x, q.y, 'p');
      fireAt(q.x, q.y, 'p');
      fireBullet(q.x - 40, q.y, 0, WPN.shotgun, 'p', { h: 15 });
    }
    tick(40);
    ok(
      'nothing hurts a child',
      p.kids.every((q) => !q.dead && !(q.down > 0) && !q.gone && q.hp === 40),
    );
    empty();
    const p2 = person('calm');
    mkKids(p2, 1);
    const c = p2.kids[0];
    let low = 1e9;
    for (let i = 0; i < 8; i++) {
      [c.x, c.y] = pt(250, 28);
      const v = mkVeh('suv', ...pt(120, 28 + i * 3 - 12), Math.atan2(uy, ux), {});
      tick(20, () => {
        v.vx = ux * 540;
        v.vy = uy * 540;
        low = Math.min(low, c.hp);
      });
      v.gone = 1;
    }
    ok('a fast car misses a child', low === 40 && !c.dead && !(c.down > 0));
  }

  // wounds
  const wound = (zone, dmg) => {
    empty();
    const p = person('timid');
    tick(1);
    hurt(p, dmg, 'e', 0, 0, zone);
    return p;
  };
  ok('a shot to the head is deadly', wound('head', 19).dead);
  {
    const p = wound('leg', 19);
    ok('a shot to the leg is not, but they limp', !p.dead && p.limp > 0);
    p.down = 0;
    tick(20);
    ok('limping is slow', p.spd < 60, p.spd);
  }

  // running across: half are hit
  empty();
  {
    at(...pt(250, 1500));
    let n = 0,
      hitN = 0,
      planned = 0,
      wrong = 0;
    const s0 = { ...CROWD.dash };
    for (let i = 0; i < 90 && n < 60; i++) {
      VEH.length = PED.length = 0;
      const p = person('calm', { me: { late: true } }, 230 + (i % 8) * 18);
      p.noDash = 1;
      tickGame(1 / 30);
      if (!startDash(p)) continue;
      n++;
      const doom = p.dash.doom;
      let h = false;
      tick(30 * 8, () => {
        if (p.dead || p.down > 0) h = true;
        return !h && !!p.dash;
      });
      if (h) hitN++;
      if (doom) planned++;
      if (!!doom !== h) wrong++;
    }
    ok('people can run across the street', n >= 50, n);
    ok(
      'the speeding car hits whoever it was sent for, and nobody else',
      wrong <= n * 0.08,
      `${wrong} of ${n} wrong, ${planned} sent, ${hitN} hit`,
    );
    ok('about half of them are hit', hitN / n > 0.28 && hitN / n < 0.72, `${hitN} of ${n}`);
  }
  {
    // the player: one in ten
    const R0 = { ...RISK },
      real = Math.random;
    let hits = 0,
      sent = 0;
    for (let i = 0; i < 120; i++) {
      empty();
      RISK.t = 0;
      const h0 = RISK.hit;
      at(...pt(250 + (i % 5) * 20, e.hw + 150));
      CAM.yaw = Math.atan2(-ux, uy);
      // every second run is forced to send the car, to see whether it arrives
      const force = i % 2;
      tick(70, () => {
        KEY.KeyW = KEY.ShiftLeft = true;
        if (force && RISK.hit === h0) window.Math.random = () => 0.05 + real() * 0.04;
        else Math.random = real;
        return P.hp > 99;
      });
      Math.random = real;
      if (force && RISK.hit > h0) {
        sent++;
        if (P.hp < 99) hits++;
      }
    }
    ok('a car sent for the player arrives', sent > 20 && hits / sent > 0.5, `${hits} of ${sent}`);
    let n = 0,
      h = 0;
    const plan = riskPlan,
      send = sendSpeeder;
    window.riskPlan = () => ({});
    window.sendSpeeder = () => VEH.push({ d: {}, gone: 1, m: 'sedan', x: 0, y: 0, vx: 0, vy: 0 });
    const n0 = RISK.n,
      hh = RISK.hit;
    for (let i = 0; i < 3000; i++) {
      RISK.t = 0;
      VEH.length = 0;
      at(...pt(250, e.hw + 100));
      Object.assign(P, { vx: uy * 200, vy: -ux * 200, inv: 0, veh: null, wet: false });
      crossRisk(0.03);
    }
    n = RISK.n - n0;
    h = RISK.hit - hh;
    window.riskPlan = plan;
    window.sendSpeeder = send;
    ok('one run in ten sends a car at the player', n > 2000 && h / n > 0.075 && h / n < 0.125, `${h} of ${n}`);
  }
  return out;
};

(async () => {
  const g = await open();
  // the people, children and moves that load in the background
  const late = await g.run(async () => {
    await NPCM.done;
    return {
      people: Object.values(RB.map).filter((f) => !RB.models[f]),
      clips: Object.keys(PACE).filter((n) => !npcClipOf('Male_Child_01', n) || !npcClipOf('Female_Adult_02', n)),
      names: Object.fromEntries(Object.entries(window.NPC_CLIPS || {}).map(([v, c]) => [v, Object.keys(c)])),
    };
  });
  const out = await g.run(checks);
  out.push([!late.people.length, 'every person in the list has a model', late.people.join()]);
  out.push([!late.clips.length, 'every walk and run exists for men, women and children', late.clips.join()]);
  const lines = JSON.parse(execFileSync('node', [path.join(ROOT, 'tools/npc-voices/lines.js')]));
  const mute = lines.filter(([v, t]) => {
    const id = lineId(t);
    return !(late.names[v] || []).includes(id) || !fs.existsSync(path.join(ROOT, `models/sounds/npc/${v}/${id}.ogg`));
  });
  out.push([!mute.length, 'every line is recorded', `${lines.length - mute.length} of ${lines.length}`]);
  if (g.errors.length) out.push([false, 'console errors', g.errors.slice(0, 4).join('\n')]);
  await g.close();
  for (const [ok, n, x] of out) if (!ok || process.argv.includes('-v')) console.log(ok ? 'ok  ' : 'FAIL', n, '|', x);
  const bad = out.filter((o) => !o[0]).length;
  console.log(`${out.length - bad} of ${out.length} passed`);
  process.exit(bad ? 1 : 0);
})();
