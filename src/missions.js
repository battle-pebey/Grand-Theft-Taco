'use strict';
/* =====================================================================
   MISSION ENGINE
   ===================================================================== */
const LOOKOF = {
  chad: 'investor',
  angry: 'investor',
  gary: 'civ4',
  guru: 'civ1',
  guard: 'cop1',
  director: 'civ5',
  guest: 'civ7',
  manager: 'civ3',
  ghost: 'catrina',
  flor: 'civ5',
  mayor: 'mariachi',
  luthier: 'civ8',
  hunter: 'civ6',
  star: 'civ7',
  judge: 'civ12',
};
const TRAIN = { s: 3000, sp: 235, cars: [] };
function trainUpd(dt) {
  if (!TRAIN.cars.length || !VEH.includes(TRAIN.cars[0])) {
    TRAIN.cars = [];
    for (let i = 0; i < 6; i++)
      TRAIN.cars.push(
        mkVeh(i ? 'boxcar' : 'loco', 0, 0, 0, {
          keep: 1,
          col: VM[i ? 'boxcar' : 'loco'].cols[i % VM[i ? 'boxcar' : 'loco'].cols.length],
        }),
      );
  }
  TRAIN.s += TRAIN.sp * dt;
  TRAIN.cars.forEach((v, i) => {
    const p = trackAt(TRAIN.s - i * 126);
    v.vx = Math.cos(p.a) * TRAIN.sp;
    v.vy = Math.sin(p.a) * TRAIN.sp;
    v.x = p.x;
    v.y = p.y;
    v.a = p.a;
  });
}
const pl = (k) =>
  k === 'w_e' ? { x: nodeKey.w_east.x, y: nodeKey.w_east.y, name: 'Tierra Roja Junction' } : PLACES[k];
const SEA = () =>
  [
    ['bay', 0, -60],
    ['deep', 0, 0],
    ['bay', 500, 150],
    ['reef', 0, 0],
    ['rivermouth', -300, 420],
  ].map(([k, a, b]) => [PLACES[k].x + a, PLACES[k].y + b]);
function waterSpot(x, y) {
  for (let r = 0; r < 2600; r += 60)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * TAU,
        X = x + Math.cos(a) * r,
        Y = y + Math.sin(a) * r;
      if (X > 80 && Y > 80 && X < W - 80 && Y < H - 80 && fs(F.water, X, Y) > 0.9 && !roadAt(X, Y, 60)) return [X, Y];
    }
  return [PLACES.bay.x, PLACES.bay.y];
}
/* you start with your fists: a step that puts you up against guns hands you one */
const gunFoe = (k) => !WPN[(FOE[k] || FOE.thug).w].mel;
const needsGun = (s) =>
  ['train', 'air', 'chase'].includes(s.k) ||
  (s.k === 'boss' && (s.w ? !WPN[s.w].mel : gunFoe(s.en))) ||
  (['kill', 'hold'].includes(s.k) && (gunFoe(s.en) || !!s.n2 || (!!s.mix && gunFoe(s.mix)) || !!s.heavy)) ||
  s.k === 'sneak' ||
  (!!s.foes && gunFoe(s.en));
function armPlayer() {
  const had = ['pistol', 'smg', 'shotgun'].some((w) => SAVE.own[w] && SAVE.ammo[w] > 0);
  SAVE.own.pistol = 1;
  SAVE.ammo.pistol = Math.max(SAVE.ammo.pistol, 60);
  if (had) return;
  P.wp = 'pistol';
  toast('You picked up a pistol. This one could get loud.');
}
/* ---------- which jobs are open ----------
   Each character works through their own jobs in order. A mission in GATE waits for everything before it, whoever
   it belongs to, and everything after it waits for that mission; a new act does the same. */
const GATE = new Set([1, 3, 5, 7, 10, 21, 27, 38, 39, 40, 41, 42, 56, 65]);
function isOpen(m) {
  if (m.side) return m.rep || !SAVE.side[m.id];
  if (SAVE.done[m.id]) return false;
  for (const q of MIS) {
    if (q === m) return true;
    if (!SAVE.done[q.id] && (q.who === m.who || q.act !== m.act || GATE.has(q.id) || GATE.has(m.id))) return false;
  }
  return false;
}
/* the jobs waiting for one character, story first. Work you can repeat only counts until you have done it once. */
const jobsFor = (w) => [
  ...MIS.filter((m) => m.who === w && isOpen(m)),
  ...SIDE.filter((m) => m.who === w && !SAVE.side[m.id]),
];
/* the letter on the map: who you are going to see. Strangers are a question mark. */
function letterOf(m) {
  if (m.side) return '?';
  const first = (m.s[0].l || []).map((l) => l.split('|')[0]).find((w) => w[0] !== '!' && w !== m.who && VOX[w]);
  const n = { chente: 'C', morales: 'M', beto: 'B', abuela: 'A', chad: 'X', tanner: 'T', brad: 'J', kyle: 'K' }[first];
  return n || CH[m.who].s[0];
}
/* where its yellow ring is */
function ringOf(m) {
  const p = pl(m.at);
  return m.side ? { x: p.x + 130, y: p.y + 14 } : { x: p.x, y: p.y };
}
const RING_C = '#ffd21f'; // every ring and every job route is GTA yellow
const M = {
  a: null,
  latch: {}, // rings you are still standing in after a mission, which must not start until you step out
  i: 0,
  st: null,
  props: [],
  route: null,
  col: '#ff2a85',
  chk: null,
  timer: null,
  fails: 0,
  dmg: 0,
  alerted: false,
  routeT: 0,
  next() {
    // the job to suggest: the current character's first, then anybody's
    const l = MIS.filter(isOpen);
    return l.find((m) => m.who === P.who) || l[0] || null;
  },
  start(m, tele) {
    if (this.a) this.cleanup();
    DLG.clear();
    HEAT.clear(true);
    this.a = m;
    this.i = -1;
    this.fails = 0;
    this.dmg = 0;
    this.t0 = G.rt;
    this.alerted = this.seen = false;
    m.noheat = 0;
    const p = pl(m.at);
    if (P.veh && tele) P.veh = null;
    if (P.who !== m.who) setWho(m.who);
    P.act = null;
    G.sw = null;
    if (tele) {
      P.dead = false;
      P.gy = undefined;
      P.jz = 0;
      P.x = p.x;
      P.y = p.y + 10;
      P.hp = 100;
      P.kx = P.ky = P.vx = P.vy = 0;
      CAM.x = P.x;
      CAM.y = P.y;
      VEH.forEach((v) => {
        if (dist(v.x, v.y, P.x, P.y) < 150 && !v.keep) v.gone = 1;
      });
    }
    P.hp = Math.max(P.hp, 70);
    if (m.night) SAVE.time = 0.93;
    else if (SAVE.time > 0.8 || SAVE.time < 0.25) SAVE.time = 0.36;
    this.crew();
    banner(m.t, '', CH[m.who].c, 4.2, m.side ? 'Strangers & Freaks' : '');
    jingle('mission_start');
    logLine('Mission', m.t + '. ' + m.b, '#ffb800');
    Radio.crime('mission', m.t);
    this.step(0);
    hudDirty = true;
  },
  crew() {
    PED.forEach((p) => {
      if (p.kind === 'ally') p.gone = 1;
    });
    for (const w of this.a.crew || []) {
      if (!LOOKS[w]) continue;
      const [x, y] = freeSpot(P.x, P.y, 80);
      mkPed(w === P.who ? this.a.who : w, x, y, { kind: 'ally', keep: 1, hp: 9e9, sp: 150 });
    }
  },
  step(i) {
    this.clearStep();
    this.i = i;
    const m = this.a;
    if (i >= m.s.length) {
      this.pass();
      return;
    }
    const s = (this.st = Object.assign({ t: 0, n0: 0 }, m.s[i]));
    this.chk = { x: P.x, y: P.y, i, veh: P.veh ? P.veh.m : null };
    this.timer = null;
    m.noheat = s.noheat || ['kill', 'boss', 'hold', 'boom', 'sneak', 'get', 'air', 'train', 'tail'].includes(s.k);
    if (['kill', 'boss', 'hold', 'mini', 'cut'].includes(s.k) && HEAT.lv) HEAT.clear(true);
    G.trip = s.trip ? 4 : 0;
    s.foes && s.k !== 'get' && s.k !== 'boom' && this.foes(P.x, P.y, s.foes, s.en || 'thug', 420, 1);
    if (needsGun(s)) armPlayer();
    if (s.give) {
      SAVE.own[s.give] = 1;
      SAVE.ammo[s.give] = Math.max(SAVE.ammo[s.give], 8);
      P.wp = s.give;
    }
    if ((s.k === 'chase' || s.k === 'tail') && !s.veh && !P.veh) s.veh = 'sport';
    if (s.veh) this.give(s.veh, s);
    if (s.time) 0;
    ST[s.k].start(s);
    if (s.time) this.timer = Math.min(s.time * 1.2, this.par(s)) * BAL.timer;
    if (s.say) DLG.say(s.say);
    this.routeT = 0;
    hudDirty = true;
  },
  give(model, s) {
    if (s.from) {
      const q = pl(s.from);
      P.veh = null;
      P.x = q.x;
      P.y = q.y;
    }
    if (P.veh && P.veh.m === model && !P.veh.dead) {
      this.veh = P.veh;
      return;
    }
    if (P.veh) exitVeh(true);
    let x = P.x,
      y = P.y,
      a = 0;
    const m = VM[model];
    if (m.boat && !(m.amph && !s.water)) {
      [x, y] = waterSpot(P.x, P.y);
      a = PI / 2;
    } else if (!m.fly) {
      const n = nearestNode(P.x, P.y, true),
        ri = roadInfo(P.x, P.y);
      if (!ri || ri.d > 0 || ri.e.t === 'pier') {
        x = n.x;
        y = n.y;
      }
      const e = roadInfo(x, y);
      if (e) {
        a = Math.atan2(N[e.e.b].y - N[e.e.a].y, N[e.e.b].x - N[e.e.a].x);
        const t = this.target(s);
        if (t && Math.abs(angDiff(a, Math.atan2(t.y - y, t.x - x))) > PI / 2) a += PI;
      }
    }
    for (const v of VEH) if (v !== P.veh && !VM[v.m].rail && dist(v.x, v.y, x, y) < 110) v.gone = 1;
    purge(VEH);
    const v = mkVeh(model, x, y, a, { keep: 1, mission: 1, own: 1 });
    if (m.fly) {
      v.z = 60;
    }
    CAM.yaw = v.a;
    CAM.idle = 9;
    P.veh = v;
    P.x = x;
    P.y = y;
    this.veh = v;
    CAM.x = x;
    CAM.y = y;
    v.nogun = s.nogun;
    v.hp = m.hp * 2 + 60;
    v.mhp = v.hp;
    SFX.thud();
    hudDirty = true;
  },
  par(s) {
    const ps = (s.ps || [s.p]).map(pl),
      m = VM[s.veh] || VM.sedan;
    let L = 0,
      x = P.x,
      y = P.y;
    for (const q of ps) {
      if (m.fly || m.boat) L += dist(x, y, q.x, q.y);
      else L += pathField(q.x, q.y)[nearestNode(x, y, true).id];
      x = q.x;
      y = q.y;
    }
    return 22 + ps.length * 5 + (L / (m.mx * 0.62)) * 2.15;
  },
  target(s) {
    const p = s.p && s.p !== '?' ? pl(s.p) : s.ps ? pl(s.ps[0]) : null;
    return p;
  },
  foes(x, y, n, ty, r = 260, near) {
    for (let i = 0; i < n; i++) {
      const [a, b] = freeSpot(x, y, r);
      mkFoe(FOE[ty] ? ty : 'thug', a, b, { keep: 1, mis: 1, wait: near ? 0 : true, hx: a, hy: b });
    }
  },
  clearStep() {
    for (const p of PED) if (p.mis || p.cast) p.gone = 1;
    for (const v of VEH) if (v.tgt) v.gone = v.dead ? 0 : 1;
    this.props.length = 0;
    this.alerted = false;
    G.trip = 0;
    this.st && this.st.fr !== undefined;
    if (this.a) this.a.fragile = 0;
  },
  cleanup() {
    this.clearStep();
    if (this.st && MINI.on) MINI.close();
    PED.forEach((p) => {
      if (p.kind === 'ally') p.gone = 1;
    });
    VEH.forEach((v) => {
      if (v.mission) {
        v.keep = 0;
        v.mission = 0;
      }
    });
    for (const b of blips(true)) if (b.m && near(b.x, b.y, 130)) this.latch[b.m.id] = 1;
    for (const w of this.a ? this.a.crew || [] : []) if (w !== P.who && WHO.includes(w)) Crew.leave(w); // they stay around where the job ended
    this.a = null;
    this.st = null;
    this.timer = null;
    this.route = null;
    this.veh = null;
    DLG.clear();
    hudDirty = true;
  },
  done() {
    SFX.good();
    this.step(this.i + 1);
  },
  fail(why) {
    if (!this.a || UI.failOpen) return;
    this.fails++;
    if (!P.dead) SFX.fail();
    UI.fail(this.a.t, why);
  },
  retry() {
    const m = this.a,
      c = this.chk;
    UI.failOpen = false;
    P.dead = false;
    P.hp = 100;
    P.armor = Math.max(P.armor, this.fails > 1 ? 60 : 0);
    P.down = 0;
    P.inv = 2;
    P.veh = null;
    P.vx = P.vy = P.kx = P.ky = 0;
    this.clearStep();
    VEH.forEach((v) => {
      if (v.mission) v.gone = 1;
    });
    HEAT.clear(true);
    purge(VEH);
    purge(PED);
    BUL.length = 0;
    FIRES.length = 0;
    P.x = c.x;
    P.y = c.y;
    if (isWater(P.x, P.y) && !c.veh) {
    }
    CAM.x = P.x;
    CAM.y = P.y;
    if (c.veh && !m.s[c.i].veh) this.give(c.veh, m.s[c.i]);
    this.crew();
    this.step(c.i);
  },
  abandon() {
    UI.failOpen = false;
    const d = P.dead;
    this.cleanup();
    HEAT.clear(true);
    if (d) respawn();
  },
  pass() {
    const m = this.a,
      t = G.rt - this.t0,
      md = this.dmg < 45 && !this.fails ? 3 : this.dmg < 150 && this.fails < 2 ? 2 : 1;
    const first = !(SAVE.done[m.id] || SAVE.side[m.id]);
    let rw = Math.round(m.rw * (first || m.rep ? 1 : 0.25) * [0, 0.8, 1, 1.25][md]);
    if (m.side) SAVE.side[m.id] = Math.max(SAVE.side[m.id] || 0, md);
    else if (ENDS[m.id]) {
      SAVE.ending = m.id;
      SAVE.done[65] = Math.max(SAVE.done[65] || 0, md);
    } else SAVE.done[m.id] = Math.max(SAVE.done[m.id] || 0, md);
    SAVE.cash += rw;
    SAVE.stats.pesos += rw * 18;
    addXP(first ? 60 : 20);
    const end = ENDS[m.id];
    const goals = [
      { t: 'Finish without failing', ok: !this.fails },
      { t: 'Take little damage', ok: this.dmg < 45 },
    ];
    if (m.s.some((s) => s.k === 'sneak')) goals.push({ t: 'Stay unseen', ok: !this.seen });
    this.cleanup();
    P.hp = Math.max(P.hp, 80);
    saveGame(true);
    SFX.pass();
    burst(P.x, P.y - 30, 60, { s: 320, up: 280, r: 4, c: CONF, l: 2, g: 220 });
    if (end) UI.ending(end);
    else UI.passed(m, md, rw, t, goals);
  },
  onKill(p) {
    if (p.mis && this.st) this.st.n0++;
  },
  onWreck(v, own) {
    if (!this.a) return;
    if (v === this.veh && this.st && (this.st.veh || (this.st.k === 'go' && this.chk.veh === v.m))) {
      this.fail('Your ride is now modern art.');
    }
    if (v.tgt && this.st) {
      if (this.st.k === 'tail') this.fail('You were supposed to follow it.');
      else this.st.down = (this.st.down || 0) + 1;
    }
  },
  onProp(t) {
    if (this.st) this.st.n0++;
  },
  upd(dt) {
    trainUpd(dt);
    if (!this.a) {
      this.idle(dt);
      return;
    }
    const s = this.st;
    if (!s || UI.failOpen || P.dead) return;
    s.t += dt;
    if (s.trip) G.trip = 4;
    if (this.timer !== null && !DLG.cut && !MINI.on) {
      const o = this.timer;
      this.timer -= G.rdt;
      if (o > 10 && this.timer <= 10) SFX.heat();
      if (this.timer < 10 && Math.floor(o) !== Math.floor(this.timer)) SFX.tick();
      if (this.timer <= 0) {
        this.fail('Too slow. The app has docked your rating.');
        return;
      }
    }
    if (s.confetti && rnd() < 0.25)
      part(P.x + rnd(-500, 500), P.y + rnd(-300, 300), {
        c: pick(CONF),
        r: 4,
        l: 2.4,
        z: 220,
        vz: -70,
        vx: rnd(-20, 20),
      });
    if (s.foam && rnd() < 0.5)
      part(P.x + rnd(-300, 300), P.y + rnd(-200, 200), { c: '#fff', r: rnd(6, 16), l: 2, a: 0.75, vz: 12 });
    const mk2 = ST[s.k].upd(s, dt);
    if (this.a && this.st === s) {
      const q = s.tx !== undefined ? { x: s.tx, y: s.ty } : null;
      G.marks = q && !s.nomark ? [{ x: q.x, y: q.y, c: RING_C, ic: s.ic2 || '★', r: s.mr || 44 }] : [];
      this.tgt = q;
      this.routeT -= dt;
      if (this.routeT < 0) {
        this.routeT = 0.8;
        this.mkRoute(q);
      }
    }
    if (mk2 && this.a) this.done();
  },
  mkRoute(q) {
    const v = P.veh && VM[P.veh.m];
    if (!q || (v && (v.fly || v.boat)) || dist(q.x, q.y, P.x, P.y) < 230) {
      this.route = q && v ? [{ x: q.x, y: q.y }] : null;
      return;
    }
    if (!this.pf || this.pfx !== Math.round(q.x / 120) || this.pfy !== Math.round(q.y / 120)) {
      this.pf = pathField(q.x, q.y);
      this.pfx = Math.round(q.x / 120);
      this.pfy = Math.round(q.y / 120);
    }
    const r = routeFrom(this.pf, P.x, P.y);
    if (r.length > 1 && dist(P.x, P.y, r[1].x, r[1].y) < dist(r[0].x, r[0].y, r[1].x, r[1].y)) r.shift();
    r.push({ x: q.x, y: q.y });
    this.route = r;
    this.col = this.a ? RING_C : G.way && G.way.c ? G.way.c : '#b06bff';
  },
  idle(dt) {
    const l = [];
    let wrong = null;
    for (const b of blips()) {
      if (b.pr) l.push({ x: b.x, y: b.y, c: b.c, ic: b.ic, r: 34 });
      if (!b.m) continue;
      const mine = b.m.who === P.who,
        d = dist(b.x, b.y, P.x, P.y);
      l.push({ x: b.x, y: b.y, c: mine ? RING_C : b.c, r: 34, start: 1, dim: !mine });
      if (d > 150) delete this.latch[b.m.id];
      if (d > (P.veh ? 80 : 34) || this.latch[b.m.id] || P.dead || G.sw || P.jz > 8) continue;
      if (!mine) {
        wrong = b.m;
        continue;
      }
      if (HEAT.lv) {
        this.nag('Lose the cops before you start a job.');
        continue;
      }
      if (P.veh && (VM[P.veh.m].fly ? P.veh.z > 30 : Math.hypot(P.vx, P.vy) > 260)) continue;
      if (P.veh) exitVeh(true);
      Crew.leave();
      this.start(b.m);
      return;
    }
    if (wrong) this.nag(`This job is for ${CH[wrong.who].s}. Hold Left Alt to switch.`);
    G.marks = l;
    this.tgt = G.way || (this.next() ? pl(this.next().at) : null);
    this.routeT -= dt;
    if (this.routeT < 0) {
      this.routeT = 1;
      this.mkRoute(G.way || null);
    }
    if (G.way && dist(P.x, P.y, G.way.x, G.way.y) < 120) {
      G.way = null;
      SFX.blip();
    }
    this.inc = (this.inc || 0) + dt;
    if (this.inc > 60) {
      this.inc = 0;
      let t = 0;
      for (const p of PROPS) if (SAVE.props[p.id]) t += p.inc;
      if (t) {
        SAVE.cash += t;
        SAVE.stats.pesos += t * 18;
        toast(`Your businesses made $${fmt(t)}.`);
        SFX.coin();
      }
    }
  },
  /* a hint that does not repeat every frame */
  nag(t) {
    if (this.nagT === t && G.rt < (this.nagU || 0)) return;
    this.nagT = t;
    this.nagU = G.rt + 12;
    toast(t);
    SFX.blip();
  },
  objective() {
    const s = this.st;
    if (!s) return '';
    return s.x ? s.x + (ST[s.k].tag ? ST[s.k].tag(s) : '') : '';
  },
};
function near(x, y, r) {
  return dist(P.x, P.y, x, y) < r;
}
function aim(s, p) {
  const q = pl(p);
  s.tx = q.x;
  s.ty = q.y;
  return q;
}
const ST = {
  cut: {
    start(s) {
      s.nomark = 1;
      const set = [...new Set(s.l.filter((l) => l[0] !== '!').map((l) => l.split('|')[0]))].filter(
        (w) => w !== P.who && w !== 'narr',
      );
      set.forEach((w, i) => {
        const L = LOOKS[w] ? w : LOOKOF[w] || 'civ5';
        const ex = PED.find((p) => p.kind === 'ally' && p.look === L && !p.gone);
        const a = -PI * 0.15 + i * PI * 0.32,
          x = P.x + Math.cos(a) * (P.veh ? 110 : 74),
          y = P.y + Math.sin(a) * (P.veh ? 80 : 46);
        if (ex && !P.veh) {
          ex.x = x;
          ex.y = y;
          ex.a = PI + a;
          return;
        }
        let pos = [x, y];
        if (solidAt(x, y, 12) || isWater(x, y)) pos = freeSpot(P.x, P.y, 90);
        const p = mkPed(L, pos[0], pos[1], {
          keep: 1,
          cast: w,
          still: 1,
          keepSafe: 1,
          inv: 1,
          a: Math.atan2(P.y - pos[1], P.x - pos[0]),
        });
      });
      G.castN = set;
      DLG.scene(s.l, () => {
        s.ok = 1;
      });
    },
    upd: (s) => s.ok,
  },
  go: {
    start(s) {
      aim(s, s.p);
      s.ic2 = '➜';
      if (s.lose) {
        HEAT.set(s.lose);
      }
      M.a.fragile = s.fragile || 0;
      M.a.frag = 0;
    },
    upd(s) {
      if (s.fragile && M.a.frag > s.fragile) {
        M.fail('The pozole is on the seat. You are walking home.');
        return;
      }
      const r = P.veh ? (VM[P.veh.m].boat ? 250 : VM[P.veh.m].fly ? 190 : 100) : 46;
      if (near(s.tx, s.ty, r)) {
        if (s.lose && HEAT.lv) {
          s.hot = 1;
          return false;
        }
        return true;
      }
    },
    tag: (s) =>
      s.fragile
        ? ` (spill ${Math.min(99, Math.round(((M.a.frag || 0) / s.fragile) * 100))}%)`
        : s.hot && HEAT.lv
          ? ' — lose the heat first'
          : '',
  },
  kill: {
    start(s) {
      const q = aim(s, s.p);
      s.ic2 = '⚔';
      s.N = s.n;
      M.foes(q.x, q.y, s.n, s.en, s.r || 260);
      if (s.n2) M.foes(q.x, q.y, 3, 'thug', 260);
      s.N = s.n + (s.n2 ? 3 : 0);
      if (s.prop)
        for (let i = 0; i < 3; i++) {
          const [x, y] = freeSpot(q.x, q.y, 240);
          M.props.push({ k: s.prop, x, y });
        }
    },
    upd(s) {
      const l = PED.filter((p) => p.mis && !p.dead);
      if (l.length && near(s.tx, s.ty, 500)) {
        const b = l.reduce((a, p) => (dist(p.x, p.y, P.x, P.y) < dist(a.x, a.y, P.x, P.y) ? p : a));
        s.nomark = 1;
      }
      return s.n0 >= s.N || !l.length;
    },
    tag: (s) => ` (${Math.min(s.n0, s.N)}/${s.N})`,
  },
  get: {
    start(s) {
      const q = aim(s, s.p);
      s.ic2 = s.ic || '🥑';
      for (let i = 0; i < s.n; i++) {
        const [x, y] = s.n === 1 ? freeSpot(q.x, q.y, 70) : freeSpot(q.x, q.y, 300);
        M.props.push({ k: 'card', ic: s.ic, c: CH[P.who].c, x, y });
      }
      if (s.foes) M.foes(q.x, q.y, s.foes, s.en || 'thug');
    },
    upd(s) {
      for (const t of M.props)
        if (!t.dead && near(t.x, t.y, P.veh ? 70 : 34)) {
          t.dead = 1;
          s.n0++;
          SFX.coin();
          burst(t.x, t.y - 30, 12, { s: 120, up: 120, r: 3, c: CONF, l: 0.7 });
        }
      if (near(s.tx, s.ty, 420)) s.nomark = 1;
      return s.n0 >= s.n;
    },
    tag: (s) => ` (${s.n0}/${s.n})`,
  },
  boom: {
    start(s) {
      const q = aim(s, s.p);
      s.ic2 = '💥';
      for (let i = 0; i < s.n; i++) {
        const [x, y] = freeSpot(q.x, q.y, s.r || 230);
        M.props.push({ k: s.prop || 'crate', x, y, brk: 1, hp: 75, mhp: 75, conf: s.conf });
      }
      if (s.foes) M.foes(q.x, q.y, s.foes, s.en || 'thug');
    },
    upd(s) {
      if (near(s.tx, s.ty, 420)) s.nomark = 1;
      return s.n0 >= s.n;
    },
    tag: (s) => ` (${s.n0}/${s.n})`,
  },
  chase: {
    start(s) {
      const q = pl(s.p);
      let v;
      s.ic2 = '◎';
      if (s.sea) {
        const [x, y] = waterSpot(P.x + 300, P.y + 500);
        v = mkVeh(s.m, x, y, 0, { d: { t: 'sea', pts: SEA(), i: 0, sp: s.sp || 400 } });
      } else {
        const n = (() => {
          let b = null,
            bd = 1e9;
          for (const k of SPAWNN) {
            const d = dist(k.x, k.y, P.x, P.y),
              o = Math.abs(d - 430) + (s.land ? dist(k.x, k.y, q.x, q.y) * 0.2 : 0);
            if (d > 240 && o < bd) {
              bd = o;
              b = k;
            }
          }
          return b;
        })();
        for (const o of VEH) if (!o.keep && o !== P.veh && dist(o.x, o.y, n.x, n.y) < 120) o.gone = 1;
        v = mkVeh(s.m, n.x, n.y, Math.atan2(n.y - P.y, n.x - P.x), { d: { t: 'flee', sp: s.sp || 320 } });
      }
      Object.assign(v, {
        keep: 1,
        tgt: 1,
        hp: s.hp || 200,
        mhp: s.hp || 200,
        foe: s.foe,
        rider: s.m === 'airboat' ? 'cletus' : s.m === 'cart' ? 'investor' : null,
      });
      s.v = v;
      s.g = 0;
      if (!P.veh && !s.veh) {
        const n = nearestNode(P.x, P.y, true);
        if (!VEH.some((o) => !o.d && !o.dead && !VM[o.m].rail && !VM[o.m].boat && dist(o.x, o.y, P.x, P.y) < 260)) {
          const [x, y] = freeSpot(P.x, P.y, 90);
          mkVeh('sport', x, y, 0, { keep: 1, mission: 1, own: 1 });
        }
      }
    },
    upd(s, dt) {
      const v = s.v;
      s.tx = v.x;
      s.ty = v.y;
      s.nomark = near(v.x, v.y, 500);
      if (v.dead || v.gone || s.down) return true;
      const d = dist(v.x, v.y, P.x, P.y);
      if (v.d && v.d.sp) {
        const b = s.sp || (s.sea ? 400 : 320);
        v.d.sp = d > 700 ? b * 0.62 : d < 220 ? b * 1.05 : b;
      }
      s.g = d > 2300 ? s.g + dt : 0;
      if (s.g > 9) M.fail('They got away.');
      if (d < 130 && P.veh) {
        v.press = (v.press || 0) + dt;
        if (v.press > 1) {
          v.press = 0;
          hurtVeh(v, v.mhp * 0.09, 'p');
          txtPop(v.x, v.y, 'PRESSURE!', '#ffb800');
        }
      }
    },
  },
  tail: {
    start(s) {
      ST.chase.start(Object.assign(s, { hp: 1e6, sp: s.sp || (s.sea ? 300 : 250) }));
      s.v.inv = 1;
      s.v.good = 1;
      s.mhp = 1;
      s.pr = 0;
    },
    upd(s, dt) {
      const v = s.v;
      s.tx = v.x;
      s.ty = v.y;
      s.nomark = near(v.x, v.y, 520);
      v.hp = v.mhp * (s.pr / s.sec);
      if (v.gone || v.dead) return true;
      const d = dist(v.x, v.y, P.x, P.y);
      v.d.sp = d > 950 ? (s.sp || 250) * 0.12 : d > 620 ? (s.sp || 250) * 0.5 : s.sp || 250;
      if (d < 540) s.pr += dt;
      s.g = d > 1700 ? (s.g || 0) + dt : 0;
      if (s.g > 9) M.fail('You lost them.');
      if (s.pr >= s.sec) {
        v.tgt = 0;
        v.keep = 0;
        v.inv = 0;
        return true;
      }
    },
    tag: (s) => ` (${Math.floor(((s.pr || 0) / s.sec) * 100)}%)`,
  },
  lose: {
    start(s) {
      HEAT.set(s.lv);
      s.nomark = 1;
      if (!P.veh) {
        const n = nearestNode(P.x, P.y, true);
        let x = P.x,
          y = P.y;
        const i = roadInfo(P.x, P.y);
        if (!i || i.d > -20 || i.e.t === 'pier') {
          for (let k = 0; k < 24; k++) {
            const a = (k / 24) * TAU,
              q = [P.x + Math.cos(a) * 120, P.y + Math.sin(a) * 120],
              j = roadInfo(q[0], q[1]);
            if (j && j.d < -20 && j.e.drive) {
              x = q[0];
              y = q[1];
              break;
            }
          }
          if (x === P.x) {
            x = n.x;
            y = n.y;
          }
        } else x += 60;
        s.car = mkVeh('sport', x, y, 0, { keep: 1, mission: 1, own: 1 });
      }
      if (s.foes) M.foes(P.x, P.y, s.foes, 'thug', 420, 1);
    },
    upd(s) {
      if (s.car && !P.veh && !s.car.dead) {
        s.tx = s.car.x;
        s.ty = s.car.y;
        s.nomark = 0;
        s.ic2 = '🚗';
      } else {
        s.tx = undefined;
        s.nomark = 1;
      }
      return HEAT.lv === 0;
    },
    tag: (s) =>
      s.car && !P.veh && !s.car.dead
        ? ' — take the getaway car'
        : HEAT.seen > 0.3
          ? ` — hidden ${Math.min(99, Math.round((HEAT.seen / (HEAT.need || 10)) * 100))}%`
          : ' — break line of sight',
  },
  hold: {
    start(s) {
      aim(s, s.p);
      s.ic2 = '🛡';
      s.left = s.sec;
      s.wv = 0;
      s.mr = 70;
    },
    upd(s, dt) {
      if (!near(s.tx, s.ty, 520)) {
        return;
      }
      s.nomark = 1;
      s.left -= dt;
      s.wv -= dt;
      const n = PED.filter((p) => p.mis && !p.dead).length;
      if (s.wv < 0 && s.left > 4) {
        s.wv = 7.5;
        for (let i = 0; i < 3 && n + i < 6; i++) {
          const a = rnd(TAU);
          const [x, y] = freeSpot(s.tx + Math.cos(a) * 480, s.ty + Math.sin(a) * 400, 60);
          mkFoe(s.mix && rnd() < 0.5 ? s.mix : s.heavy && rnd() < 0.15 ? 'heavy' : s.en, x, y, { keep: 1, mis: 1 });
        }
      }
      return s.left <= 0;
    },
    tag: (s) => (near(s.tx, s.ty, 520) ? ` (${Math.max(0, Math.ceil(s.left))}s)` : ' — get back there!'),
  },
  mini: {
    start(s) {
      s.nomark = 1;
      s.wait = 0.4;
    },
    upd(s, dt) {
      if (s.wait > 0) {
        s.wait -= dt;
        if (s.wait <= 0)
          MINI.open(
            s.g,
            s.x,
            (ok) => {
              if (ok) s.ok = 1;
              else {
                if (s.hot) {
                  G.trip = 6;
                  P.blind = 6;
                }
                M.fail(s.g === 'mash' ? 'Your mouth filed for divorce.' : 'That did not go to plan.');
              }
            },
            s,
          );
      }
      return s.ok;
    },
  },
  speed: {
    start(s) {
      s.nomark = 1;
      s.pr = 0;
      s.b = 0;
      s.gr = 6;
    },
    upd(s, dt) {
      const v = P.veh;
      if (!v) {
        M.fail('You left the bomb. The bomb noticed.');
        return;
      }
      const mph = Math.hypot(v.vx, v.vy) * 0.14;
      s.mphN = mph;
      if (s.gr > 0) {
        s.gr -= dt;
        return;
      }
      if (mph < s.mph) {
        s.b += dt / 6.5;
        if (Math.random() < dt * 6) SFX.tick();
      } else {
        s.b = Math.max(0, s.b - dt * 0.5);
        s.pr += dt;
      }
      if (s.b >= 1) {
        M.fail('You slowed down.');
        wreck(v, 'e');
        return;
      }
      return s.pr >= s.sec;
    },
    tag: (s) =>
      s.gr > 0
        ? ` — armed in ${Math.ceil(s.gr)}`
        : ` (${Math.floor(s.pr)}/${s.sec}s · fuse ${Math.round((1 - s.b) * 100)}%)`,
  },
  boss: {
    start(s) {
      const q = aim(s, s.p);
      s.ic2 = '☠';
      const [x, y] = freeSpot(q.x, q.y, 140);
      const b = mkFoe(s.en, x, y, { keep: 1, mis: 1, boss: s.name, wait: true });
      b.hp = b.mhp = s.hp * hpK() * 0.8;
      b.wp = s.w || b.wp;
      if (s.look) b.look = s.look;
      b.sp = s.w === 'fists' ? 150 : 118;
      s.bs = b;
      if (s.minions) M.foes(q.x, q.y, s.minions, s.en === 'cop2' ? 'cop2' : 'thug2');
    },
    upd(s) {
      s.nomark = near(s.tx, s.ty, 460);
      M.bossHud = near(s.bs.x, s.bs.y, 620) && !s.bs.dead ? s.bs : null;
      if (s.bs.dead) {
        M.bossHud = null;
        return true;
      }
    },
  },
  sneak: {
    start(s) {
      const q = aim(s, s.p);
      s.ic2 = '🤫';
      const [x, y] = freeSpot(q.x, q.y, 110);
      M.props.push({ k: 'card', ic: s.ic || '📁', c: '#ffb800', x, y });
      for (let i = 0; i < s.n; i++) {
        const a = (i / s.n) * TAU + rnd(0.4),
          r = rnd(150, 330);
        const [gx, gy] = freeSpot(q.x + Math.cos(a) * r, q.y + Math.sin(a) * r * 0.8, 50);
        mkFoe('guard', gx, gy, { keep: 1, mis: 1, guard: 1, hx: gx, hy: gy, a: rnd(TAU) });
      }
    },
    upd(s) {
      if (near(s.tx, s.ty, 480)) {
        const t = M.props[0];
        if (t && !t.dead) {
          s.tx = t.x;
          s.ty = t.y;
        }
        s.nomark = 1;
      }
      const t = M.props[0];
      if (near(t.x, t.y, P.veh ? 60 : 30)) {
        SFX.coin();
        txtPop(t.x, t.y, M.alerted ? 'Got it. Loudly.' : 'Not a sound.', '#7CFF6B');
        if (!M.alerted) SAVE.cash += 150;
        return true;
      }
    },
    tag: (s) => (M.alerted ? ' — so much for quiet' : ''),
  },
  deliver: {
    start(s) {
      if (s.ps[0] === '?') {
        const k = [
          'plaza',
          'bank',
          'arena',
          'pollo',
          'mercado',
          'tv',
          'cathedral',
          'gym',
          'police',
          'metro',
          'hotel',
        ].filter((q) => !near(PLACES[q].x, PLACES[q].y, 500));
        s.ps = k.sort(() => Math.random() - 0.5).slice(0, 3);
      }
      s.j = 0;
      aim(s, s.ps[0]);
      s.ic2 = '🌮';
    },
    upd(s) {
      const r = P.veh ? 100 : 46;
      if (near(s.tx, s.ty, r) && Math.hypot(P.vx, P.vy) < 260) {
        s.j++;
        SFX.coin();
        SFX.good();
        SAVE.stats.tacos++;
        txtPop(
          P.x,
          P.y,
          pick(['+5 stars', '"Where is my salsa?"', 'Thank you, young man!', '+1 rating', 'No tip.']),
          '#7CFF6B',
        );
        if (M.timer !== null) M.timer += 6;
        if (s.j >= s.ps.length) return true;
        aim(s, s.ps[s.j]);
        M.routeT = 0;
      }
    },
    tag: (s) => ` (${s.j}/${s.ps.length}: ${pl(s.ps[Math.min(s.j, s.ps.length - 1)]).name})`,
  },
  race: {
    start(s) {
      s.j = 0;
      aim(s, s.ps[0]);
      s.ic2 = '🏁';
      s.mr = 70;
    },
    upd(s) {
      if (s.nobrake && P.veh) P.veh.lockSpd = 1;
      const r = P.veh ? (VM[P.veh.m].fly || VM[P.veh.m].boat ? 190 : 130) : 60;
      if (near(s.tx, s.ty, r)) {
        s.j++;
        SFX.good();
        burst(P.x, P.y - 20, 20, { s: 200, up: 160, r: 4, c: CONF, l: 0.8 });
        if (s.j >= s.ps.length) {
          if (P.veh) P.veh.lockSpd = 0;
          return true;
        }
        aim(s, s.ps[s.j]);
        M.routeT = 0;
      }
    },
    tag: (s) => ` (${s.j}/${s.ps.length}: ${pl(s.ps[Math.min(s.j, s.ps.length - 1)]).name})`,
  },
  train: {
    start(s) {
      s.pr = 0;
      s.ic2 = '🚂';
      let b = 0,
        bd = 1e9;
      for (let q = 0; q < TRACK.len; q += 60) {
        const p = trackAt(q),
          d = dist(p.x, p.y, P.x, P.y);
        if (d < bd) {
          bd = d;
          b = q;
        }
      }
      TRAIN.s = b - 160;
      TRAIN.sp = 250;
    },
    upd(s, dt) {
      let c = null,
        bd = 1e9;
      for (const v of TRAIN.cars) {
        const d = dist(v.x, v.y, P.x, P.y);
        if (d < bd) {
          bd = d;
          c = v;
        }
      }
      s.tx = c.x;
      s.ty = c.y;
      s.nomark = bd < 400;
      TRAIN.sp = bd > 900 ? 120 : bd > 400 ? 190 : 250;
      if (bd < 165) {
        s.pr += dt;
        if (rnd() < 0.6) {
          const u = rnd();
          part(lerp(c.x, P.x, u), lerp(c.y, P.y, u), { c: '#ffc14d', r: 4, l: 0.4, z: 16 });
        }
      }
      s.sh = (s.sh || 1) - dt;
      if (s.sh < 0 && bd < 520) {
        s.sh = rnd(0.5, 1.1);
        const v = pick(TRAIN.cars.slice(1)),
          a = Math.atan2(P.y - v.y, P.x - v.x) + rnd(-0.22, 0.22);
        BUL.push({
          x: v.x + Math.cos(a) * 70,
          y: v.y + Math.sin(a) * 70,
          vx: Math.cos(a) * 620,
          vy: Math.sin(a) * 620,
          l: 0.8,
          dmg: 5,
          own: 'e',
          z: 0,
        });
        sfxAt('pistol', v.x, v.y);
      }
      if (s.pr >= s.sec) {
        TRAIN.sp = 235;
        return true;
      }
    },
    tag: (s) => ` (${Math.floor((s.pr / s.sec) * 100)}%)`,
  },
  air: {
    start(s) {
      s.N = s.n;
      s.nomark = 1;
      for (let i = 0; i < s.n; i++) {
        const a = (i / s.n) * TAU;
        mkVeh(s.m || 'heli', P.x + Math.cos(a) * 900, P.y + Math.sin(a) * 700, 0, {
          d: { t: 'air', sp: 330 },
          foe: 1,
          tgt: 1,
          keep: 1,
          z: 92,
          col: s.m === 'drone' ? '#e4002b' : '#c1121f',
          hp: 150,
          mhp: 150,
        });
      }
    },
    upd(s) {
      const l = VEH.filter((v) => v.tgt && !v.dead);
      if (l[0]) {
        s.tx = l[0].x;
        s.ty = l[0].y;
      }
      return (s.down || 0) >= s.N || !l.length;
    },
    tag: (s) => ` (${s.down || 0}/${s.N})`,
  },
  choice: {
    start(s) {
      s.nomark = 1;
      UI.choice((k) => {
        SAVE.done[65] = SAVE.done[65] || 1;
        const m = ENDS[k];
        M.cleanup();
        M.start(m, true);
      });
    },
    upd() {
      return false;
    },
  },
};
function blips(all) {
  const l = [];
  if (M.a && all !== true) {
    if (M.tgt) l.push({ x: M.tgt.x, y: M.tgt.y, ic: '★', c: RING_C, main: 1 });
    return l;
  }
  for (const m of [...MIS, ...SIDE])
    if (isOpen(m)) {
      const L = letterOf(m);
      l.push({ ...ringOf(m), ic: L, letter: L, who: m.who, c: CH[m.who].c, main: !m.side && m.who === P.who, m });
    }
  for (const p of PROPS)
    if (!SAVE.props[p.id]) {
      const q = pl(p.at);
      l.push({ x: q.x + p.off[0], y: q.y + p.off[1], ic: '🏠', c: '#1f9d6b', pr: p });
    }
  return l;
}
/* ---------- Spanish meter ---------- */
const XPN = [0, 60, 150, 270, 420, 600, 820, 1080, 1400, 1800];
const discount = () => Math.round(lerp(200, 65, (SAVE.spanish - 1) / 9)); // percent of list price
function addXP(n) {
  SAVE.xp += n;
  let l = 1;
  for (let i = 0; i < 10; i++) if (SAVE.xp >= XPN[i]) l = i + 1;
  if (l > SAVE.spanish) {
    SAVE.spanish = l;
    SFX.clear();
    toast(`Spanish level ${l}! New line unlocked. Shops now charge you ${discount()}% of list price.`);
  }
  hudDirty = true;
}
function intimidate() {
  if (G.intT > G.rt) return;
  G.intT = G.rt + 7;
  const l = SPL[rint(0, SAVE.spanish - 1)];
  DLG.say([P.who + '|' + l]);
  let n = 0;
  for (const p of PED) {
    if (p.dead || p.kind === 'ally' || p.boss) continue;
    if (dist(p.x, p.y, P.x, P.y) < 330 && rnd() < 0.12 + SAVE.spanish * 0.075) {
      n++;
      if (p.kind === 'foe') {
        p.blind = 2 + SAVE.spanish * 0.3;
        txtPop(p.x, p.y, '?!', '#ffe14d');
      } else if (!p.still) {
        p.st = 'flee';
        p.ft = 3;
        p.fa = Math.atan2(p.y - P.y, p.x - P.x);
      }
    }
  }
  if (!n)
    for (const p of PED)
      if (p.kind === 'ped' && dist(p.x, p.y, P.x, P.y) < 250) {
        txtPop(p.x, p.y, 'hahaha', '#fff');
      }
}
