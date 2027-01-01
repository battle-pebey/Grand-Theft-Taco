'use strict';
/* =====================================================================
   POLICE: wanted level, what the police know about you, pursuit driving, search, roadblocks

   HEAT.phase says where things stand, modelled on GTA VI:
     null        nobody is looking for you
     'reported'  somebody called in a crime, the police do not know it was you
     'chase'     they can see you
     'search'    they lost you, and look for what they remember about you (HEAT.tags)
     'area'      you got away (HEAT.lv is 0), but officers in the red zone would still recognise you
   HEAT.stars is the number of stars to draw, HEAT.zone the search area, HEAT.cones() what each unit can see.
   ===================================================================== */
const HTH = [0, 12, 48, 105, 180, 275, 430],
  HNAME = ['', 'Local patrol', 'City police', 'State police', 'SWAT', 'SWAT and air units', 'The army'];
/* Who chases you at each star, after GTA VI. Cars arrive in this order, and the list fills up the longer the chase
   lasts. Rockstar has never published numbers: one to three cars at one star is what reviewers counted, which units
   come at which star is from guides, and the amounts from two stars up are our estimate. */
const COP_FLEET = [
  [],
  ['police', 'police', 'police'],
  ['police', 'police', 'police', 'police', 'police'],
  ['police', 'federal', 'police', 'police', 'federal', 'police'],
  ['swat', 'police', 'federal', 'police', 'swat', 'federal', 'police'],
  ['swat', 'federal', 'police', 'swat', 'federal', 'swat', 'police', 'federal'],
  ['humvee', 'swat', 'humvee', 'federal', 'humvee', 'swat', 'police', 'humvee', 'federal', 'humvee'],
];
const COP_FIRST = [0, 1, 3, 4, 5, 6, 8]; // how many of them come right away
const COP_GROW = 45; // seconds of chase until all of them are there
const COP_FOOT = [0, 8, 12, 16, 20, 22, 26]; // no new cars while this many officers are on foot
const COP_HELI = [0, 0, 0, 1, 1, 2, 3];
const COP_BLOCK = [[], [], [], ['police', 'federal'], ['federal', 'swat'], ['swat', 'federal'], ['humvee']];
const ROADBLOCKS = []; // roadblocks: {x, y, a (direction of travel), hw, cars, items, spikes, done}
const cruiser = (v) => v.cop && !v.dead && !v.gone;
const copType = (v) => (v.m === 'police' ? 'cop1' : v.m === 'federal' || v.m === 'swat' ? 'cop2' : 'cop3');

const HEAT = {
  max: 6,
  cap: 480, // the most G.crime can hold
  lv: 0,
  seen: 0, // seconds since they last saw you
  need: 0, // seconds of hiding it takes
  t: 0,
  cost: 0,
  phase: null,
  stars: 0,
  zone: null,
  tags: [],
  known: { car: null, col: null, who: null, gun: false }, // what they remember
  lx: 0, // where they last saw you, and where you were heading
  ly: 0,
  lvx: 0,
  lvy: 0,
  red: null, // the zone that stays hot after you got away: {x, y, r, lv, t}
  sus: 0, // how close an officer is to recognising you, 0 to 1
  long: 0, // how long this chase has gone on at level longL
  longL: 0,
  blockT: 0,
  heliT: 0,
  ambT: 20,
  /* --- level --- */
  set(n) {
    this.lv = n;
    G.crime = n ? HTH[n] + 1 : 0;
    this.seen = 0;
    hudDirty = true;
    if (n) {
      this.red = null;
      this.t = 0.5;
      this.blockT = rnd(4, 9);
      this.heliT = rnd(5, 10);
      this.engage(true);
      SFX.heat();
    } else this.drop();
  },
  recalc() {
    // a new crime inside the red zone brings the old level straight back
    const r = this.red;
    if (!this.lv && r && !M.a && dist(P.x, P.y, r.x, r.y) < r.r) G.crime = Math.max(G.crime || 0, HTH[r.lv] + 1);
    let l = 0;
    for (let i = 1; i <= this.max; i++) if ((G.crime || 0) >= HTH[i]) l = i;
    const ls = M.a && M.st && (M.st.lv || M.st.lose);
    if (ls && l > ls) l = Math.max(this.lv, ls);
    else if (M.a && !ls && l > 2) l = Math.max(this.lv, 2);
    if (l > this.lv) {
      const first = !this.lv;
      this.lv = l;
      this.red = null;
      SFX.heat();
      toast(`Wanted: ${l} star${l > 1 ? 's' : ''}. ${HNAME[l]} on the way.`);
      if (l === 6) banner('MANHUNT', 'Everybody, everywhere. You cannot hide from this one.', '#e4002b', 4);
      hudDirty = true;
      if (first) {
        this.t = 2.5; // dispatch needs a moment
        this.blockT = rnd(4, 9);
        this.heliT = rnd(5, 10);
        if (this.witness()) this.engage();
        else {
          this.phase = 'reported';
          this.mark();
          Dispatch.say('reported');
        }
      } else Dispatch.say('up', 1);
    }
    if (!this.lv) return;
    this.seen = 0;
    if (this.phase !== 'chase') {
      if (this.witness()) this.engage();
      else this.mark(); // a witness phones in the new position
    }
    this.stars = this.lv;
  },
  /* quiet: wipe everything (missions, respawn). Otherwise you slipped away, and the area stays hot for a while. */
  clear(q) {
    const lv = this.lv;
    if (lv && !q) {
      SFX.clear();
      toast('You lost them. Stay away from the red zone until things cool down.');
      Dispatch.say('clear', 1);
    }
    this.red = null;
    if (lv && !q && !M.a) {
      this.red = { x: this.lx, y: this.ly, r: clamp(this.zone ? this.zone.r : 700, 500, 1300), lv, t: 40 + lv * 20 };
      this.ambT = 3;
    }
    this.drop();
  },
  drop() {
    this.lv = this.longL = this.long = 0;
    this.stars = 0;
    G.crime = 0;
    this.phase = null;
    this.zone = null;
    this.sus = 0;
    this.seen = 0;
    this.tags = [];
    if (!this.red) this.known = { car: null, col: null, who: null, gun: false };
    for (const p of PED) if (p.cop && !p.keep) p.leave = true;
    for (const v of VEH) {
      if (!v.cop || v.keep || v.dead) continue;
      v.siren = false;
      if (VM[v.m].fly) v.d = { t: 'air', away: 1 };
      else if (v.d) {
        v.d = { t: 'traffic' };
        v.boost = 0;
        v.cop = false;
        v.tmp = 1;
      }
    }
    for (const b of ROADBLOCKS) b.done = true;
    hudDirty = true;
  },
  /* --- what they know --- */
  engage(quiet) {
    const was = this.phase;
    this.phase = 'chase';
    this.stars = this.lv;
    this.sus = 0;
    this.seen = 0;
    this.zone = null;
    this.note();
    hudDirty = true;
    if (was === 'chase' || quiet) return;
    SFX.spotted();
    Dispatch.say('spotted', 1);
  },
  mark() {
    this.lx = P.x;
    this.ly = P.y;
    this.lvx = P.vx;
    this.lvy = P.vy;
    this.zone = { x: P.x, y: P.y, r: this.lv > 5 ? 2 * W : 380 + this.lv * 90 };
  },
  note() {
    const k = this.known;
    this.lx = P.x;
    this.ly = P.y;
    this.lvx = P.vx;
    this.lvy = P.vy;
    if (P.veh) {
      k.car = P.veh;
      k.col = P.veh.col;
    } else {
      k.who = P.who;
      k.gun = !WPN[P.wp].mel;
    }
  },
  /* how well you match the description, 0 to about 1.3. Also fills HEAT.tags. */
  match() {
    const k = this.known,
      t = [];
    let m = 0;
    if (P.veh && P.veh === k.car && P.veh.col === k.col) {
      t.push('car');
      m += 0.9;
    }
    if (k.who === P.who) {
      t.push('face');
      m += P.veh && !VM[P.veh.m].bike ? 0.15 : 0.6;
    }
    if (k.gun && !P.veh && !WPN[P.wp].mel) {
      t.push('gun');
      m += 0.5;
    }
    this.tags = t;
    return m;
  },
  /* everything that can see: [unit, range, half angle, x, y, heading] */
  units() {
    const c = this.phase === 'chase',
      out = [];
    for (const p of PED)
      if (p.cop && !p.dead && !p.leave && !(p.blind > 0) && !(p.down > 0))
        out.push([p, c ? 520 : 400, 0.62, p.x, p.y, p.a]);
    for (const v of VEH)
      if (cruiser(v) && (v.d || v.block)) {
        if (!VM[v.m].fly) out.push([v, c ? 760 : 520, 0.5, v.x, v.y, v.a]);
        else if (!v.d.away) {
          if (c) out.push([v, 950, PI, v.x, v.y, 0]);
          else if (v.sl) out.push([v, 150, PI, v.sl.x, v.sl.y, 0]);
        }
      }
    return out;
  },
  cones() {
    if (!this.phase || this.phase === 'chase') return [];
    return this.units().map(([, r, w, x, y, a]) => ({ x, y, a, r, w }));
  },
  /* a crime right in front of an officer needs no phone call */
  witness() {
    for (const [u, r, , x, y] of this.units()) if (dist(x, y, P.x, P.y) < r * 0.8 && copLos(u, P.x, P.y)) return true;
    return false;
  },
  /* does anybody see you right now? Outside a chase they also have to recognise you, which takes a moment. */
  look(dt) {
    const c = this.phase === 'chase',
      m = this.match(),
      high = P.veh && VM[P.veh.m].fly;
    let best = 0;
    for (const [u, r, w, x, y, a] of this.units()) {
      const d = dist(x, y, P.x, P.y);
      if (d > r || (high && !u.m && this.lv < 4)) continue;
      if (!c && d > 80 && w < PI && Math.abs(angDiff(a, Math.atan2(P.y - y, P.x - x))) > w) continue;
      if (!copLos(u, P.x, P.y)) continue;
      if (c) return true;
      best = Math.max(best, 2.6 - (1.9 * d) / r);
    }
    if (c) return false;
    let k = m;
    if (this.phase === 'reported') k = 0.3 + (P.veh ? (Math.hypot(P.vx, P.vy) > 480 ? 0.5 : 0) : WPN[P.wp].mel ? 0 : 1);
    else if (this.phase === 'search') k += 0.12;
    this.sus = clamp(this.sus + (best ? best * k : -0.5) * dt, 0, 1);
    return this.sus >= 1;
  },
  /* --- every frame --- */
  upd(dt) {
    if (SET.heat5 && this.lv < 5 && G.state === 'play') this.set(5);
    blocksUpd(dt);
    spikeUpd(dt);
    if (G.state !== 'play' || P.dead) return;
    if (!this.lv) {
      this.calm(dt);
      return;
    }
    const L = this.lv,
      need = (this.need = L > 5 ? Infinity : 6 + L * 2.5);
    this.stars = L;
    if (this.look(dt)) {
      if (this.phase !== 'chase') this.engage();
      this.seen = 0;
      this.note();
    } else {
      const z = this.zone,
        out = z && dist(P.x, P.y, z.x, z.y) > z.r;
      this.seen += dt * (out ? 1.8 : 1);
      if (this.phase === 'chase') {
        if (this.seen < 1.2)
          this.note(); // they guess for a moment where you went
        else {
          this.phase = 'search';
          this.zone = { x: this.lx, y: this.ly, r: L > 5 ? 2 * W : 380 + L * 90 };
          hudDirty = true;
          Dispatch.say('lost', 1);
        }
      } else if (z && L < 6) z.r = Math.min(z.r + dt * 12, 700 + L * 130);
    }
    if (this.seen > need && !SET.heat5) {
      this.clear();
      return;
    }
    Dispatch.upd(dt);
    this.t -= dt;
    if (this.t > 0) return;
    this.t = this.t0 = L > 4 ? 0.5 : 0.7;
    this.respond(L);
  },
  /* nobody is chasing you: a patrol car now and then, and the red zone you left behind */
  calm(dt) {
    const r = this.red;
    this.phase = null;
    this.stars = 0;
    this.zone = null;
    this.tags = [];
    if (r) {
      r.t -= dt;
      const m = this.match();
      if (r.t < 0 || M.a || !m) {
        if (r.t > 0 && !M.a && !m) toast('You no longer fit the description.');
        this.red = null;
        this.tags = [];
        this.known = { car: null, col: null, who: null, gun: false };
        hudDirty = true;
      } else {
        this.zone = r;
        if (dist(P.x, P.y, r.x, r.y) < r.r) {
          this.phase = 'area';
          this.stars = r.lv;
          if (this.look(dt)) {
            const lv = r.lv;
            this.lv = lv;
            G.crime = HTH[lv] + 1;
            this.red = null;
            this.t = 2;
            this.engage();
            SFX.heat();
            toast('An officer recognised you.');
            return;
          }
        }
      }
    }
    if (M.a) return;
    this.ambT -= dt;
    if (this.ambT > 0) return;
    this.ambT = this.red ? 5 : rnd(20, 40);
    const have = VEH.filter((v) => cruiser(v) && v.watch).length;
    if (have >= (this.red ? 2 : 1)) return;
    const n = spawnNode(750, 1300);
    if (!n) return;
    const e = n.e.map((q) => E[q]).find((q) => q.drive && !q.dead);
    if (!e) return;
    const o = N[e.a === n.id ? e.b : e.a],
      a = Math.atan2(o.y - n.y, o.x - n.x);
    mkVeh('police', n.x - Math.sin(a) * e.hw * 0.46, n.y + Math.cos(a) * e.hw * 0.46, a, {
      cop: true,
      watch: 1,
      crew: 2,
      gy: n.dk ? n.z : groundH(n.x, n.y, fs(F.h, n.x, n.y) + 4),
      d: { t: 'traffic', from: n.id, to: o.id },
    });
  },
  /* --- who gets sent --- */
  respond(L) {
    let cars = 0,
      foot = 0,
      tank = 0;
    const heli = [],
      have = {},
      hotNow = this.phase === 'chase';
    for (const v of VEH)
      if (cruiser(v) && v.d) {
        if (v.watch) {
          // the patrol that was already around joins in
          v.watch = 0;
          v.siren = true;
          v.d = { t: 'chase' };
        }
        if (v.m === 'heli') heli.push(v);
        else if (v.m === 'tank') tank++;
        else {
          // one that fell far behind or got stuck gives up its place to a fresh car nearer to you
          const d = dist(v.x, v.y, P.x, P.y);
          v.lag = hotNow && (d > 950 || (d > 420 && Math.hypot(v.vx, v.vy) < 40)) ? (v.lag || 0) + this.t0 : 0;
          if (v.lag > 5 && !inSight(v)) v.gone = 1;
          else {
            cars++;
            have[v.m] = (have[v.m] || 0) + 1;
          }
        }
      }
    const parked = new Set(); // cars whose crew is out on foot nearby still count
    for (const p of PED)
      if (p.cop && !p.dead && !p.keep) {
        foot++;
        const v = p.car;
        if (v && !v.d && !v.block && !v.dead && dist(v.x, v.y, P.x, P.y) < 950) parked.add(v);
      }
    for (const v of parked) {
      cars++;
      have[v.m] = (have[v.m] || 0) + 1;
    }
    const hot = this.phase === 'chase',
      onW = P.veh && VM[P.veh.m].boat && rawWater(P.x, P.y),
      air = P.veh && VM[P.veh.m].fly;
    // the longer it goes on at one level, the more of them there are
    if (this.longL !== L) {
      this.longL = L;
      this.long = 0;
    }
    if (hot) this.long += this.t0;
    const fleet = COP_FLEET[L],
      full = Math.round(lerp(COP_FIRST[L], fleet.length, clamp(this.long / COP_GROW, 0, 1))),
      want = onW ? Math.min(full, 5) : hot ? full : Math.min(full, L > 5 ? 6 : 3);
    if (cars < want && foot < COP_FOOT[L] && (hot || this.seen < (this.need || 1) * 0.6) && !air) {
      if (onW) {
        const [x, y] = freeSpot(P.x, P.y, 900, 1);
        if (rawWater(x, y) && dist(x, y, P.x, P.y) > 500)
          mkVeh('speedboat', x, y, 0, { cop: true, siren: true, d: { t: 'chase' }, col: '#1d3557', crew: 2 });
      } else {
        const n = this.spawnAt(L);
        // the first kind on the list that is still missing
        const need = {},
          m = fleet.slice(0, want).find((k) => (need[k] = (need[k] || 0) + 1) > (have[k] || 0)) || fleet[cars];
        if (n)
          mkVeh(m, n.x, n.y, this.facing(n), {
            cop: true,
            siren: true,
            d: { t: 'chase' },
            crew: m === 'police' ? 2 : 4,
            gy: n.z,
          });
      }
    }
    if (L >= 6 && tank < (this.long > COP_GROW ? 2 : 1) && hot && !onW && !air && rnd() < 0.4) {
      const n = spawnNode(800, 1300);
      if (n) mkVeh('tank', n.x, n.y, this.facing(n), { cop: true, d: { t: 'chase' }, gy: n.z });
    }
    // helicopters run on fuel: each one goes home after a while, which is your chance
    this.heliT -= this.t;
    for (const v of heli) {
      v.fuel = (v.fuel === undefined ? 70 + L * 10 : v.fuel) - this.t;
      if (v.fuel < 0 && !v.d.away && L < 6) {
        v.d = { t: 'air', away: 1 };
        this.heliT = Math.max(12, 50 - L * 7);
        Dispatch.say('fuel', 1);
      }
    }
    const army = L > 5 && heli.length > 0; // the police helicopter first, then the army's
    if (L >= 3 && this.heliT <= 0 && heli.filter((v) => !v.d.away).length < COP_HELI[L]) {
      const a = rnd(TAU);
      const h = mkVeh(
        'heli',
        clamp(P.x + Math.cos(a) * 1100, 80, W - 80),
        clamp(P.y + Math.sin(a) * 900, 80, H - 80),
        0,
        {
          cop: true,
          d: { t: 'air' },
          z: 92,
          col: army ? '#5f6137' : '#1d3557',
          army,
        },
      );
      h.gy += 92; // arrives in the air, not from the ground
      this.heliT = 8;
      Dispatch.say('heli', 1);
    }
    this.blockT -= this.t;
    if (L >= 3 && hot && this.blockT <= 0 && P.veh && !onW && !air && Math.hypot(P.vx, P.vy) > 140) {
      const open = ROADBLOCKS.filter((b) => !b.done).length;
      if (open < [0, 0, 0, 1, 1, 2, 3][L]) this.blockT = makeBlock(L) ? [0, 0, 0, 16, 12, 8, 6][L] : 1.5;
    }
  },
  /* cars come from where you are going, not only from behind */
  spawnAt(L) {
    const sp = Math.hypot(P.vx, P.vy);
    let b = null,
      bs = -1e9;
    for (let i = 0; i < (sp > 150 ? 2 + L : 1); i++) {
      const n = spawnNode(700, 1300);
      if (!n) continue;
      const s = ((n.x - P.x) * P.vx + (n.y - P.y) * P.vy) / (sp * dist(n.x, n.y, P.x, P.y) || 1);
      if (s > bs) {
        bs = s;
        b = n;
      }
    }
    if (b) return b;
    // thinly connected country: take whatever junction there is
    for (const n of SPAWNN) {
      const d = dist(n.x, n.y, P.x, P.y);
      if (
        d > 520 &&
        d < 1600 &&
        (!b || d < dist(b.x, b.y, P.x, P.y)) &&
        !VEH.some((v) => dist(v.x, v.y, n.x, n.y) < 130)
      )
        b = n;
    }
    return b;
  },
  /* point along the street that leads to you */
  facing(n) {
    let b = null;
    for (const q of n.e) {
      const e = E[q];
      if (!e.drive || e.dead) continue;
      const o = N[e.a === n.id ? e.b : e.a];
      if (!b || (CHF && CHF[o.id] < CHF[b.id])) b = o;
    }
    return b ? Math.atan2(b.y - n.y, b.x - n.x) : 0;
  },
  /* may this unit open fire? One star is not worth a gunfight, and the first helicopter only watches. */
  armed(v) {
    if (this.phase !== 'chase') return false;
    if (v.m !== 'heli') return true;
    return !(v.d && v.d.away) && (this.lv > 3 || !!(P.veh && (VM[P.veh.m].fly || VM[P.veh.m].boat)));
  },
};
/* could you be looking at it? */
const inSight = (v) => {
  const d = dist(v.x, v.y, CAM.x, CAM.y);
  return d < 500 || (d < 1500 && Math.abs(angDiff(CAM.yaw, Math.atan2(v.y - CAM.y, v.x - CAM.x))) < 0.9);
};
/* aircraft look down over the roofs, everybody else needs a clear line */
function copLos(u, x, y) {
  return (u.m && VM[u.m].fly) || dist(u.x, u.y, x, y) < 60 || losClear(u.x, u.y, x, y);
}

/* ---------- pursuit driving ---------- */
/* Called by aiDrive for every police unit. Returns [target x, target y, speed]. */
function copDrive(v, dt, sp) {
  const m = VM[v.m],
    hot = HEAT.phase === 'chase';
  if (m.fly) return copFly(v, dt);
  const gx = hot ? P.x : HEAT.lx,
    gy = hot ? P.y : HEAT.ly;
  const d = dist(v.x, v.y, gx, gy);
  v.quiet = !hot && !!HEAT.zone && dist(v.x, v.y, HEAT.zone.x, HEAT.zone.y) < HEAT.zone.r;
  // units that fell behind drive harder, so you have to lose them instead of just outrunning them
  const mx = m.mx * (v.boost = hot && m.k !== 'tank' ? 1 + 0.02 * HEAT.lv + clamp((d - 350) / 1300, 0, 0.4) : 1);
  if (m.boat) return [gx + (hot ? P.vx * 0.4 : 0), gy + (hot ? P.vy * 0.4 : 0), d < 90 ? 60 : mx];
  if (!hot) return copSearch(v, dt, sp, mx);
  v.goal = null;
  if (d > 420 || apart(v, P) || !losClear(v.x, v.y, gx, gy)) return copRoad(v, CHF, sp, mx);
  v.d.to = undefined; // off the road network from here, so find it again later
  if (!P.veh) return [gx, gy, d > 420 ? mx : d > 150 ? 240 : 0];
  return copTactic(v, dt, d, mx);
}
/* drive along the streets towards the low end of a path field */
function copRoad(v, field, sp, mx) {
  const d = v.d;
  if (!field) return [v.x, v.y, 0];
  const next = (from, n) => {
    let b = null;
    for (const q of n.e) {
      const e = E[q];
      if (!e.drive || e.dead || (e.one && e.b === n.id)) continue;
      const o = e.a === n.id ? e.b : e.a;
      if (o !== from && (b === null || field[o] < field[b])) b = o;
    }
    return b === null ? from : b;
  };
  if (d.to === undefined) {
    const ri = roadAt(v.x, v.y, 20, v.gy);
    if (ri && ri.drive) {
      const b = field[ri.a] < field[ri.b] ? ri.a : ri.b;
      d.to = b;
      d.from = b === ri.a ? ri.b : ri.a;
    } else {
      const n = nearestNode(v.x, v.y, true, v.gy);
      d.to = n.id;
      d.from = next(-1, n);
    }
  }
  const A = N[d.from],
    B = N[d.to],
    len = dist(A.x, A.y, B.x, B.y) || 1,
    ux = (B.x - A.x) / len,
    uy = (B.y - A.y) / len,
    pr = (v.x - A.x) * ux + (v.y - A.y) * uy,
    off = Math.abs(-(v.x - A.x) * uy + (v.y - A.y) * ux);
  const n = next(d.from, B),
    C = N[n],
    turn = Math.abs(angDiff(Math.atan2(uy, ux), Math.atan2(C.y - B.y, C.x - B.x)));
  const left = len - pr;
  if (left < 40 + sp * 0.14) {
    d.from = d.to;
    d.to = n;
  }
  if (off > 220) return [A.x + ux * clamp(pr + 90, 0, len), A.y + uy * clamp(pr + 90, 0, len), 320];
  const e = E[A.e.find((q) => E[q].a === B.id || E[q].b === B.id)],
    lane = (e ? e.hw : 60) * 0.25,
    la = clamp(pr + 60 + sp * 0.24, 0, len + 20);
  // brake for the corner, no earlier than needed
  const vc = clamp(900 - turn * 400, 270, 1e9),
    want = Math.min(mx, Math.sqrt(vc * vc + 2 * 900 * Math.max(0, left - 50)));
  return copAvoid(v, A.x + ux * la - uy * lane, A.y + uy * la + ux * lane, want, sp);
}
/* close enough to get physical. Every car takes a place around you, and the places rotate. */
function copTactic(v, dt, d, mx) {
  const q = P.veh,
    L = HEAT.lv,
    ps = Math.hypot(q.vx, q.vy),
    h = ps > 60 ? Math.atan2(q.vy, q.vx) : q.a,
    c = Math.cos(h),
    s = Math.sin(h),
    rank = VEH.filter((o) => cruiser(o) && o.d && o.d.t === 'chase' && dist(o.x, o.y, P.x, P.y) < d).length,
    // along and across your direction of travel
    f = (v.x - q.x) * c + (v.y - q.y) * s,
    l = -(v.x - q.x) * s + (v.y - q.y) * c,
    side = (v.side = v.side || (rnd() < 0.5 ? -1 : 1));
  v.pit = (v.pit || rnd(1, 4)) - dt;
  const gap = (VM[q.m].l + VM[v.m].l) / 2,
    wide = (VM[q.m].w + VM[v.m].w) / 2;
  let of, ol, want;
  if (ps < 90 && L < 5) {
    // you stopped: box you in, the crew gets out (see copsOut)
    const a = (rank / 4) * TAU + PI;
    of = Math.cos(a) * (gap + 30);
    ol = Math.sin(a) * (gap + 20);
    return copAvoid(v, q.x + c * of - s * ol, q.y + s * of + c * ol, d < gap + 60 ? 0 : 260, 0);
  }
  if (L >= 4 && rank === 0 && v.pit < 0) {
    // PIT: pull up beside the rear wheel, then turn in
    if (v.pit < -3.5) v.pit = rnd(3, 6);
    const near = f < -4 && f > -gap && Math.abs(l) < wide + 16;
    of = -VM[q.m].l * 0.3;
    ol = near ? -Math.sign(l) * 30 : Math.sign(l || 1) * (wide + 8);
    want = ps + (near ? 90 : 220);
    if (near && Math.abs(l) < wide + 5 && ps > 160 && !q.mission) {
      q.a += Math.sign(l) * 1.5 * dt; // the tail steps out
      v.pitted = 1;
    }
  } else if (L >= 3 && rank === 0) {
    // ram from behind
    of = 20;
    ol = 0;
    want = ps + 190;
  } else if (L >= 3 && rank <= 2) {
    // one on each side, trying to get in front and close the door
    of = gap + 50;
    ol = f > gap * 0.7 ? 0 : side * (wide + 16);
    want = f > gap ? Math.max(120, ps * 0.72) : ps + 210;
  } else {
    // stay on your tail, staggered
    of = -(gap + 26 + rank * 46);
    ol = (rank % 2 ? 1 : -1) * 20;
    want = ps + clamp((of - f) * 1.3, -220, 320);
  }
  const lead = clamp(d / 900, 0.05, 0.45);
  const tx = q.x + q.vx * lead + c * of - s * ol,
    ty = q.y + q.vy * lead + s * of + c * ol;
  return copAvoid(v, tx, ty, clamp(want, 0, mx), ps);
}
/* steer around walls and around the other police cars */
function copAvoid(v, tx, ty, want, sp) {
  const a = Math.atan2(ty - v.y, tx - v.x),
    look = Math.min(40 + Math.max(sp, 100) * 0.28, dist(v.x, v.y, tx, ty)),
    free = (q) => {
      for (const k of [0.45, 1])
        if (solidAt(v.x + Math.cos(q) * look * k, v.y + Math.sin(q) * look * k, VM[v.m].w * 0.5)) return false;
      return true;
    };
  let b = a;
  if (!free(a))
    for (const k of [0.35, -0.35, 0.7, -0.7, 1.1, -1.1])
      if (free(a + k)) {
        b = a + k;
        want = Math.min(want, 420);
        break;
      }
  for (const o of VEH) {
    if (o === v || o === P.veh || !o.cop || Math.abs(o.x - v.x) > 90 || Math.abs(o.y - v.y) > 90) continue;
    const q = angDiff(b, Math.atan2(o.y - v.y, o.x - v.x));
    if (Math.abs(q) < 0.6) {
      b -= Math.sign(q || 1) * 0.3;
      break;
    }
  }
  if (b === a) return [tx, ty, want];
  return [v.x + Math.cos(b) * Math.max(look, 60), v.y + Math.sin(b) * Math.max(look, 60), want];
}
/* they lost you: first to where they last saw you, then comb the streets around it */
function copSearch(v, dt, sp, mx) {
  const z = HEAT.zone || { x: HEAT.lx, y: HEAT.ly, r: 600 };
  let g = v.goal;
  if (!g || g.t < 0 || dist(v.x, v.y, g.x, g.y) < 110) {
    const first = !g,
      R = Math.min(z.r, 1000);
    // the first one drives to the spot, the others guess by the direction you were going
    const cx = HEAT.lx + (first ? HEAT.lvx * rnd(0, 2.2) : 0),
      cy = HEAT.ly + (first ? HEAT.lvy * rnd(0, 2.2) : 0);
    let n = null;
    for (let i = 0; i < 12; i++) {
      const a = rnd(TAU),
        r = first ? rnd(160) : rnd(0.25, 1) * R,
        k = nearestNode(clamp(cx + Math.cos(a) * r, 0, W), clamp(cy + Math.sin(a) * r, 0, H), true);
      if (k && (!g || k.id !== g.id)) {
        n = k;
        break;
      }
    }
    n = n || nearestNode(z.x, z.y, true);
    g = v.goal = { x: n.x, y: n.y, id: n.id, t: 22, f: pathField(n.x, n.y) };
    v.d.to = undefined;
    // some of them go on by foot
    if (!first && v.crew > 1 && rnd() < 0.45 && dist(v.x, v.y, P.x, P.y) < 1200) copsOut(v, 0, true);
    if (!v.d) return [v.x, v.y, 0];
  }
  g.t -= dt;
  const inside = dist(v.x, v.y, z.x, z.y) < z.r;
  return copRoad(v, g.f, sp, inside && dist(v.x, v.y, HEAT.lx, HEAT.ly) < z.r * 0.8 ? 260 : mx * 0.9);
}
/* helicopter: circles you, or sweeps its searchlight over the zone */
function copFly(v, dt) {
  const d = v.d,
    hot = HEAT.phase === 'chase',
    m = VM[v.m];
  if (d.away || !HEAT.lv) {
    const a = Math.atan2(v.y - P.y, v.x - P.x);
    v.sl = null;
    if (dist(v.x, v.y, P.x, P.y) > 1600) v.gone = 1;
    return [v.x + Math.cos(a) * 400, v.y + Math.sin(a) * 400, m.mx * 0.9];
  }
  const s = (v.sl = v.sl || { x: v.x, y: v.y });
  if (hot) {
    s.gx = P.x + P.vx * 0.15;
    s.gy = P.y + P.vy * 0.15;
  } else if (s.gx === undefined || dist(s.x, s.y, s.gx, s.gy) < 20 || (s.t -= dt) < 0) {
    const a = rnd(TAU),
      r = Math.sqrt(rnd()) * Math.min(HEAT.zone ? HEAT.zone.r : 500, 900);
    s.gx = HEAT.lx + Math.cos(a) * r;
    s.gy = HEAT.ly + Math.sin(a) * r;
    s.t = 5;
  }
  const g = dist(s.x, s.y, s.gx, s.gy),
    k = hot ? 1 - Math.exp(-dt * 3.2) : Math.min(1, (dt * 190) / (g || 1));
  s.x += (s.gx - s.x) * k;
  s.y += (s.gy - s.y) * k;
  d.o = (d.o || rnd(TAU)) + dt * 0.45;
  const ps = hot ? Math.hypot(P.vx, P.vy) : 0;
  return [
    s.x + Math.cos(d.o) * 250 + (hot ? P.vx * 0.5 : 0),
    s.y + Math.sin(d.o) * 210 + (hot ? P.vy * 0.5 : 0),
    clamp(ps + 160, m.mx * 0.5, m.mx * 0.98),
  ];
}

/* ---------- officers on foot ---------- */
/* The crew gets out when you are on foot or stuck. They keep their car and get back in when you drive off. */
function copsOut(v, d, search) {
  if (!(v.crew > 0) || !v.cop || VM[v.m].boat || VM[v.m].fly || v.watch) return;
  if (!search) {
    if (HEAT.phase !== 'chase' || d > 230) return;
    if (P.veh) {
      v.boxT = Math.hypot(P.veh.vx, P.veh.vy) < 50 ? (v.boxT || 0) + 1 / 60 : 0;
      if (v.boxT < 1 || VM[P.veh.m].fly) return;
    }
    if (Math.hypot(v.vx, v.vy) > 130) return;
  }
  const n = search ? 1 : Math.min(v.m === 'swat' ? 4 : 2, v.crew);
  for (let i = 0; i < n; i++) {
    const [x, y] = freeSpot(v.x, v.y, 50);
    // from three stars the second one out of a patrol car has the long gun
    const ty = copType(v);
    mkFoe(ty === 'cop1' && HEAT.lv > 2 && i ? 'cop2' : ty, x, y, { car: v });
  }
  v.crew -= n;
  if (search && v.crew > 0) return; // the driver carries on
  v.crew = 0;
  v.d = null;
  v.siren = true;
}
/* what an officer does apart from shooting at you. Returns [dx, dy, speed], or null for the normal fight. */
function copFoot(p, dt) {
  const c = p.car;
  if (c && (c.dead || c.gone || !c.cop || c === P.veh)) p.car = null;
  else if (c && P.veh && !c.block && dist(P.x, P.y, p.x, p.y) > 250 && dist(c.x, c.y, p.x, p.y) < 420) {
    if (vehPush(c, p.x, p.y, BODY_R + 8)) {
      p.gone = 1;
      c.crew = (c.crew || 0) + 1;
      c.boxT = 0;
      if (!c.d) c.d = { t: 'chase' };
      return [0, 0, 0];
    }
    return copWalk(p, c.x, c.y, 185, dt);
  }
  if (!HEAT.lv || HEAT.phase === 'chase') return null;
  // search: walk from spot to spot and look around at each one
  const z = HEAT.zone || { x: HEAT.lx, y: HEAT.ly, r: 500 };
  if (p.lookT > 0) {
    p.lookT -= dt;
    p.a += Math.sin(G.t * 1.3 + p.x) * dt * 1.4;
    return [0, 0, 0];
  }
  let g = p.goal;
  if (!g || (g.t -= dt) < 0 || dist(p.x, p.y, g.x, g.y) < 16) {
    if (g) p.lookT = rnd(1, 2.6);
    const first = !g && dist(p.x, p.y, HEAT.lx, HEAT.ly) < 500,
      [x, y] = first ? freeSpot(HEAT.lx, HEAT.ly, 60) : freeSpot(p.x, p.y, Math.min(z.r, 320));
    p.goal = { x, y, t: 9 };
    return [0, 0, 0];
  }
  return copWalk(p, g.x, g.y, 92, dt);
}
function copWalk(p, x, y, sp, dt) {
  let a = Math.atan2(y - p.y, x - p.x);
  if (solidAt(p.x + Math.cos(a) * 22, p.y + Math.sin(a) * 22, 8)) {
    p.av = (p.av || 0) - dt;
    if (p.av <= 0) {
      p.av = rnd(0.8, 1.6);
      p.str = -p.str || 1;
    }
    a += p.str * 1.3;
  }
  p.a += angDiff(p.a, a) * Math.min(1, dt * 7);
  return [Math.cos(a), Math.sin(a), sp];
}

/* ---------- roadblocks ---------- */
/* the road you are about to take, `min` to `max` units from here */
const roadLevel = (a, b, t) => (a.z === undefined ? undefined : lerp(a.z, b.z === undefined ? a.z : b.z, t)); // bridges and elevated roads
function roadAhead(min, max) {
  const e0 = roadAt(P.x, P.y, 30);
  if (!e0 || !e0.drive) return null;
  let dx = P.vx,
    dy = P.vy;
  const A = N[e0.a],
    B = N[e0.b],
    fwd = (B.x - A.x) * dx + (B.y - A.y) * dy > 0;
  let from = fwd ? A : B,
    to = fwd ? B : A,
    got = dist(P.x, P.y, to.x, to.y);
  for (let i = 0; i < 30 && got < max; i++) {
    dx = to.x - from.x;
    dy = to.y - from.y;
    const l = Math.hypot(dx, dy) || 1;
    let b = null,
      be = null,
      bs = 0.2;
    for (const q of to.e) {
      const e = E[q],
        o = N[e.a === to.id ? e.b : e.a];
      if (!e.drive || e.dead || o === from || (e.one && e.b === to.id)) continue;
      const s = ((o.x - to.x) * dx + (o.y - to.y) * dy) / (l * e.len);
      if (s > bs) {
        bs = s;
        b = o;
        be = e;
      }
    }
    if (!b) return null;
    const at = Math.max(110, min - got);
    if (be.t !== 'ramp' && be.len - at > 110 && got + at < max) {
      const ux = (b.x - to.x) / be.len,
        uy = (b.y - to.y) / be.len;
      return {
        x: to.x + ux * at,
        y: to.y + uy * at,
        a: Math.atan2(uy, ux),
        hw: be.hw,
        gy: roadLevel(to, b, at / be.len),
      };
    }
    got += be.len;
    from = to;
    to = b;
  }
  return null;
}
function makeBlock(L) {
  const sp = Math.hypot(P.vx, P.vy),
    r = roadAhead(760 + sp * 0.5, 1900);
  if (!r || dist(r.x, r.y, P.x, P.y) < 650) return false;
  if (ROADBLOCKS.some((b) => dist(b.x, b.y, r.x, r.y) < 500)) return false;
  for (const v of VEH) if (dist(v.x, v.y, r.x, r.y) < 170 && v.d && v.d.t === 'traffic' && !v.keep) v.gone = 1;
  if (VEH.some((v) => !v.gone && dist(v.x, v.y, r.x, r.y) < 130)) return false;
  const c = Math.cos(r.a),
    s = Math.sin(r.a),
    at = (f, l) => [r.x + c * f - s * l, r.y + s * f + c * l],
    fits = COP_BLOCK[L].filter((k) => VM[k].l + 4 + 52 - r.hw * 2 <= 24), // long ones do not fit a narrow street
    m = fits.length ? pick(fits) : 'police',
    len = VM[m].l + 4,
    gapW = 52, // there is always one way through, and from four stars on it has spikes in it
    n = clamp(Math.floor((r.hw * 2 - gapW) / len), 1, 5),
    side = rnd() < 0.5 ? -1 : 1,
    over = Math.max(0, gapW + len * n - r.hw * 2), // on a narrow road the last car stands on the sidewalk
    b = { ...r, cars: [], items: [], spikes: [], done: false, t: 0 };
  if (over > 30) return false;
  const hw = r.hw + over;
  const gw = r.hw + hw - len * n,
    gl = side * (gw / 2 - r.hw); // middle of the gap
  // nothing may stand in the gap, such as a freeway pillar
  for (let f = -130; f <= 50; f += 20) {
    const [x, y] = at(f, gl);
    if (collide({ x, y, gy: r.gy }, 13, 1)) return false;
  }
  for (let i = 0; i < n; i++) {
    const [x, y] = at(rnd(-6, 6), side * (hw - len * (i + 0.5)));
    if (solidAt(x, y, 10)) continue;
    b.cars.push(mkVeh(m, x, y, r.a + PI / 2 + rnd(-0.16, 0.16), { cop: true, siren: true, block: 1, gy: r.gy }));
  }
  if (!b.cars.length) return false;
  if (L >= 4) {
    const [x, y] = at(-34, gl);
    b.spikes.push({ x, y, a: r.a + PI / 2, w: gw });
  }
  // barriers and cones in front, where a real crew would put them
  const nb = Math.max(2, Math.floor((len * n) / 34));
  for (let i = 0; i < nb; i++) {
    const [x, y] = at(-62, side * (hw - ((i + 0.5) * len * n) / nb));
    b.items.push({ k: 'bar', x, y, a: r.a + PI / 2, z: 0, vx: 0, vy: 0, vz: 0, r: 0, rv: 0 });
  }
  for (const k of [-1, 1]) {
    const [x, y] = at(-96, gl + k * gw * 0.45);
    b.items.push({ k: 'cone', x, y, a: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, rv: 0 });
  }
  for (let i = 0; i < Math.min(5, 1 + n + (L > 4 ? 1 : 0)); i++) {
    const [x, y] = at(rnd(34, 52), side * (r.hw - 20 - i * 30));
    const ty = L < 4 ? (i % 2 ? 'cop2' : 'cop1') : L < 6 ? 'cop2' : 'cop3';
    if (!solidAt(x, y, 10)) mkFoe(ty, x, y, { wait: 560, car: b.cars[i % b.cars.length], a: r.a + PI });
  }
  ROADBLOCKS.push(b);
  Dispatch.say('block');
  return true;
}
function blocksUpd(dt) {
  for (let i = ROADBLOCKS.length - 1; i >= 0; i--) {
    const b = ROADBLOCKS[i],
      d = dist(b.x, b.y, P.x, P.y),
      past = (P.x - b.x) * Math.cos(b.a) + (P.y - b.y) * Math.sin(b.a);
    b.t += dt;
    for (const q of b.items) {
      const fly = q.z > 0 || q.vz || Math.abs(q.vx) + Math.abs(q.vy) > 4;
      if (fly) {
        q.x += q.vx * dt;
        q.y += q.vy * dt;
        q.vz -= 380 * dt;
        q.z += q.vz * dt;
        q.r += q.rv * dt;
        if (q.z <= 0) {
          q.z = 0;
          q.vz = q.vz < -60 ? -q.vz * 0.35 : 0;
          q.vx *= 0.7;
          q.vy *= 0.7;
          q.rv *= 0.6;
          if (!q.vz) {
            q.r = PI / 2; // lies flat
            q.down = 1;
            q.vx *= 0.5;
            q.vy *= 0.5;
          }
        }
      }
      if (q.down) continue;
      for (const v of VEH) {
        const sp = Math.hypot(v.vx, v.vy);
        if (sp < 40 || v.block || (VM[v.m].fly && v.z > 30) || !vehPush(v, q.x, q.y, 9)) continue;
        q.vx = v.vx * rnd(0.6, 1.1);
        q.vy = v.vy * rnd(0.6, 1.1);
        q.vz = clamp(sp * 0.35, 50, 190);
        q.rv = rnd(6, 14);
        q.down = 1;
        v.vx *= 0.97;
        v.vy *= 0.97;
        sfxAt('crash', q.x, q.y, 0.3);
        burst(q.x, q.y, 4, { s: 120, up: 90, r: 3, c: ['#ff7a1a', '#fff'], l: 0.4 });
        break;
      }
      // nobody walks through a barrier
      const R = q.k === 'bar' ? 13 : 9;
      if (!P.veh && !q.down) blockPush(q, P, R);
      if (!q.down)
        for (const p of PED) if (!p.dead && Math.abs(p.x - q.x) < 20 && Math.abs(p.y - q.y) < 20) blockPush(q, p, R);
    }
    for (const s of b.spikes) {
      const v = P.veh;
      if (!v || v.flat || VM[v.m].fly || VM[v.m].boat || VM[v.m].k === 'tank') continue;
      const c = Math.cos(s.a),
        n = Math.sin(s.a),
        l = (v.x - s.x) * c + (v.y - s.y) * n,
        f = -(v.x - s.x) * n + (v.y - s.y) * c;
      if (Math.abs(l) > s.w / 2 + 6 || Math.abs(f) > VM[v.m].l * 0.5 || Math.hypot(v.vx, v.vy) < 30) continue;
      v.flat = 1;
      sfxAt('tyre', v.x, v.y);
      shake(7);
      toast('Spike strip! Your tires are gone. Find another car.');
      Dispatch.say('spikes', 1);
    }
    // once you are through, the crews get in and follow
    if (!b.done && (past > 140 || (b.t > 45 && d > 900))) {
      b.done = true;
      for (const v of b.cars)
        if (cruiser(v) && v !== P.veh) {
          v.block = 0;
          if (HEAT.lv && past > 140) {
            v.crew = 2;
            v.d = { t: 'chase' };
          }
        }
      for (const p of PED) if (p.cop && b.cars.includes(p.car)) p.wait = 0;
    }
    if (b.done && d > 1000) {
      for (const v of b.cars) if (!v.d && v !== P.veh) v.gone = 1;
      ROADBLOCKS.splice(i, 1);
    } else if (d > 2600) {
      for (const v of b.cars) if (v !== P.veh) v.gone = 1;
      ROADBLOCKS.splice(i, 1);
    }
  }
}
function blockPush(q, o, R) {
  const dx = o.x - q.x,
    dy = o.y - q.y,
    d = Math.hypot(dx, dy);
  if (d > R || d < 0.01) return;
  o.x = q.x + (dx / d) * R;
  o.y = q.y + (dy / d) * R;
}
/* shredded tires: slow, loose and throwing sparks. A garage can fix it by setting veh.flat = 0. */
function spikeUpd(dt) {
  const v = P.veh;
  if (!v || !v.flat || v.dead) return;
  const sp = Math.hypot(v.vx, v.vy),
    mx = VM[v.m].mx * 0.5;
  if (sp > mx) {
    const k = Math.exp(-dt * 1.6);
    v.vx *= k;
    v.vy *= k;
  }
  if (sp > 90) {
    v.a += Math.sin(G.t * 7.3) * 0.28 * dt * clamp(sp / 300, 0, 1);
    if (rnd() < 0.5) {
      const k = rnd() < 0.5 ? -1 : 1,
        c = Math.cos(v.a),
        s = Math.sin(v.a),
        m = VM[v.m];
      part(v.x - c * m.l * 0.32 - s * k * m.w * 0.4, v.y - s * m.l * 0.32 + c * k * m.w * 0.4, {
        c: pick(['#ffd166', '#ff7a1a', '#fff3b0']),
        r: 2.5,
        l: 0.35,
        g: 260,
        vx: -v.vx * 0.25 + rnd(-50, 50),
        vy: -v.vy * 0.25 + rnd(-50, 50),
        vz: rnd(30, 90),
        glow: 1,
      });
    }
  }
}

/* ---------- police radio ---------- */
const Dispatch = {
  cd: 0,
  next: 14,
  where: () => regionAt(HEAT.lx, HEAT.ly).name,
  dir() {
    const a = Math.atan2(HEAT.lvy, HEAT.lvx);
    return ['east', 'south', 'west', 'north'][((Math.round(a / (PI / 2)) % 4) + 4) % 4];
  },
  ride() {
    const k = HEAT.known.car;
    return k && P.veh === k ? `driving a ${VM[k.m].n}` : 'on foot';
  },
  LINES: {
    reported: (D) => [
      `Caller reports a disturbance, ${D.where()}. No description yet.`,
      `Any unit near ${D.where()}, we have a 911 call. Suspect unknown.`,
      `Possible crime in progress, ${D.where()}. Go take a look.`,
    ],
    spotted: (D) => [
      `I have eyes on the suspect, ${D.ride()}, heading ${D.dir()}!`,
      `That's him! ${D.where()}, ${D.ride()}. Requesting backup!`,
      `Suspect located, ${D.ride()}. All units, move in!`,
    ],
    lost: (D) => [
      `Lost visual. Last seen heading ${D.dir()} in ${D.where()}.`,
      `Where did he go? Set up a perimeter around ${D.where()}.`,
      `No visual. Suspect was last seen ${D.ride()}. Spread out.`,
    ],
    up: () => [
      `Suspect is escalating. ${HNAME[HEAT.lv]} now responding.`,
      `We need more units. Upgrading to level ${HEAT.lv}.`,
    ],
    chase: (D) => [
      `Still in pursuit, heading ${D.dir()}. He drives like my cousin.`,
      `Suspect refuses to stop. Also, he waved.`,
      `Stay on him! Do not let him reach the highway!`,
      `Keep the pressure on. Box him in!`,
    ],
    search: (D) => [
      `Check the alleys. Check the taco stands. Check them twice.`,
      `Still searching ${D.where()}. Keep your eyes open.`,
      `Nothing here. Somebody ask the dog.`,
    ],
    heli: () => ['Air support is overhead.', 'Helicopter coming in. Light him up!'],
    fuel: () => ['Air unit is low on fuel, returning to base.'],
    block: (D) => [`Roadblock is up, ${D.dir()} side. Bring him to us.`, 'Road is closed. Hold the line!'],
    spikes: () => ['He hit the spikes! Tires are gone!'],
    clear: (D) => [`We lost him. Keep a patrol around ${D.where()}.`, 'Call it off. Everybody back to lunch.'],
  },
  say(k, now) {
    if (this.cd > 0 && !now) return;
    this.cd = 5;
    this.next = rnd(11, 18);
    const t = pick(this.LINES[k](this));
    ticker('Police radio', t);
    SFX.radio();
    // never talk over the story
    if (!DLG.cur && !DLG.cut && !G.speaker) Voice.say('dispatch', t);
  },
  upd(dt) {
    this.cd -= dt;
    this.next -= dt;
    if (this.next < 0) this.say(HEAT.phase === 'chase' ? 'chase' : 'search');
  },
};
