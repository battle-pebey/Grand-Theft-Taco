'use strict';
/* =====================================================================
   THE THREE LEADS: where each one is, switching between them, calling them
   over, and what they say while you play. Their lines are in src/lines.js.
   ===================================================================== */
/* Where they spend their time when you are not playing them. They move on a few times a day.
   act: what you catch them doing. say: the line when you switch to them there. */
const HANG = {
  brad: [
    { at: 'villa', act: 'idle', say: 0 },
    { at: 'plaza', act: 'talk', say: 1 },
    { at: 'beachclub', act: 'dance', say: 2 },
    { at: 'yachtclub', act: 'talk', say: 3 },
    { at: 'mercado', act: 'idle', say: 4 },
  ],
  kyle: [
    { at: 'abuela', act: 'idle', say: 0 },
    { at: 'eats', act: 'talk', say: 1 },
    { at: 'pollo', act: 'idle', say: 2 },
    { at: 'metro', act: 'idle', say: 3 },
    { at: 'gym', act: 'dance', say: 4 },
  ],
  cletus: [
    { at: 'compound', act: 'idle', say: 0 },
    { at: 'pierA', act: 'talk', say: 1 },
    { at: 'beach', act: 'dance', say: 2 },
    { at: 'airstrip', act: 'idle', say: 3 },
    { at: 'village', act: 'talk', say: 4 },
  ],
};
/* dry, open ground beside a place, the same answer every time */
const spotCache = {};
function openSpot(k) {
  if (spotCache[k]) return spotCache[k];
  const q = pl(k);
  for (let r = 40; r < 700; r += 22)
    for (let i = 0; i < 12; i++) {
      const a = PI / 2 + i * 2.4,
        x = q.x + Math.cos(a) * r,
        y = q.y + Math.sin(a) * r;
      if (x < 80 || y < 80 || x > W - 80 || y > H - 80) continue;
      if (!solidAt(x, y, 18) && !isWater(x, y) && !roadAt(x, y, 6)) return (spotCache[k] = { x, y });
    }
  return (spotCache[k] = { x: q.x, y: q.y + 20 });
}
const allyOf = (w) => PED.find((p) => p.kind === 'ally' && p.look === w && !p.gone);

/* change who you are, without moving anybody */
function setWho(w) {
  if (P.who === w) return;
  stowChar();
  const was = SAVE.chars[P.who];
  was.station = SET.station;
  P.who = w;
  SAVE.char = w;
  const c = SAVE.chars[w];
  P.hp = c.hp;
  P.wnd = P.fl = null;
  P.armor = c.armor;
  P.sp = c.sp;
  P.special = false;
  P.act = null;
  SET.station = c.station === undefined ? CH[w].station : c.station;
  if (!curList().includes(P.wp)) P.wp = 'fists';
  P.rl = P.limp = P.armT = P.land = 0;
  P.mv = P.fl = P.thr = null;
  P.crouch = false;
  P.inv = Math.max(P.inv, 0.8);
  hudDirty = true;
}
/* '' when you may switch to w, otherwise the reason you may not */
function canSwitch(w) {
  if (w === P.who) return `You are already ${CH[w].s}.`;
  if (G.state !== 'play' || P.dead || P.down > 0 || DLG.cut || MINI.on || G.sw || G.travel) return 'Not right now.';
  if (allyOf(w)) return '';
  if (M.a) return `${CH[w].s} is not on this job.`;
  if (HEAT.lv) return 'Lose the cops first.';
  if (P.veh && VM[P.veh.m].fly && P.veh.z > 30) return 'Land first.';
  return '';
}
function switchChar(w) {
  const no = canSwitch(w);
  if (no) {
    toast(no);
    SFX.bad();
    return false;
  }
  const a = allyOf(w),
    old = P.who;
  if (a) {
    // standing right here: trade places with them
    if (!P.veh && !a.hid) {
      const q = { x: P.x, y: P.y, a: P.a };
      Object.assign(P, { x: a.x, y: a.y, a: a.a, vx: 0, vy: 0, gy: undefined, jz: 0 });
      Object.assign(a, q);
    }
    setWho(w);
    a.look = old;
    SFX.tag();
    G.flash = 0.25;
    G.flashCol = CH[w].c;
    chat('tag', true);
    return true;
  }
  const s = charSpot(w);
  Crew.leave();
  G.sw = { w, t: 0, x0: P.x, y0: P.y, h0: CAM.h || 0, x1: s.x, y1: s.y, act: s.act, say: s.say, step: -1 };
  DLG.clear();
  DLG.lock = true;
  P.inv = Math.max(P.inv, 9);
  MOUSE.down = MOUSE.rdown = false;
  return true;
}
/* where a character is right now: {x, y} */
function charSpot(w) {
  if (w === P.who) return { x: P.x, y: P.y };
  const a = allyOf(w);
  if (a) return { x: a.x, y: a.y };
  const b = Crew.body[w];
  if (b && !b.gone && PED.includes(b)) return { x: b.x, y: b.y, act: b.act, say: b.say };
  const s = SAVE.spots[w];
  if (s && G.rt < (Crew.stay[w] || 0)) return { x: s[0], y: s[1] };
  const l = HANG[w],
    h = l[(Math.floor(SAVE.time * 4) + (SAVE.day || 0) + WHO.indexOf(w)) % l.length];
  return { ...openSpot(h.at), act: h.act, say: h.say };
}
/* The phone calls this. {ok, line}: whether they are coming, and what they say. */
function callChar(w) {
  const B = BARK[w];
  if (w === P.who) return { ok: false, line: 'You have reached yourself. Please hang up and make some friends.' };
  if (allyOf(w)) {
    if (M.a) return { ok: false, line: pick(B.busy) };
    Crew.send(w);
    return { ok: true, line: pick(B.bye) };
  }
  if (M.a || P.dead) return { ok: false, line: pick(B.busy) };
  if (HEAT.lv) return { ok: false, line: pick(B.hot) };
  if (Crew.coming[w]) return { ok: true, line: pick(B.soon) };
  Crew.come(w);
  return { ok: true, line: pick(B.coming) };
}

const Crew = {
  body: {}, // people standing at their spot while you play someone else
  stay: {}, // until when somebody stays where you left them
  coming: {}, // on their way to meet you
  t: 0,
  bt: 30,
  reset() {
    this.body = {};
    this.stay = {};
    this.coming = {};
    G.sw = null;
    for (const k in SAW) delete SAW[k];
  },
  /* remember where the current character is left standing */
  leave(w = P.who) {
    SAVE.spots[w] = [Math.round(P.x), Math.round(P.y)];
    this.stay[w] = G.rt + 240;
  },
  send(w) {
    const a = allyOf(w);
    if (!a) return;
    if (a.hid) Object.assign(a, { x: P.x, y: P.y, hid: false });
    SAVE.spots[w] = [Math.round(a.x), Math.round(a.y)];
    this.stay[w] = G.rt + 40;
    a.gone = 1;
  },
  join(w, x, y) {
    const b = this.body[w];
    if (b) b.gone = 1;
    delete this.body[w];
    delete this.coming[w];
    return mkPed(w, x, y, { kind: 'ally', friend: 1, keep: 1, hp: 9e9, sp: 150 });
  },
  /* they drive over in their own car, and walk the last bit */
  come(w) {
    const s = charSpot(w),
      b = this.body[w];
    if (b && dist(b.x, b.y, P.x, P.y) < 700) return void this.join(w, b.x, b.y);
    if (b) b.gone = 1;
    delete this.body[w];
    this.coming[w] = { t: 0, wait: clamp(dist(s.x, s.y, P.x, P.y) / 900, 3, 12), v: null, rt: 0 };
  },
  comeUpd(dt) {
    for (const w in this.coming) {
      const c = this.coming[w];
      if (M.a) {
        if (c.v) c.v.keep = 0;
        delete this.coming[w];
        continue;
      }
      c.t += dt;
      if (c.t < c.wait) continue;
      if (!c.v && c.t < c.wait + 20) {
        const n = spawnNode(700, 1300);
        if (n)
          c.v = mkVeh(CH[w].car, n.x, n.y, Math.atan2(P.y - n.y, P.x - n.x), {
            keep: 1,
            own: 1,
            rider: w,
            d: { t: 'wait' },
          });
      }
      const v = c.v,
        d = v ? dist(v.x, v.y, P.x, P.y) : 1e9;
      const lost = c.t > c.wait + 50 || (v && (v.dead || !VEH.includes(v)));
      if (lost || (v && d < 190)) {
        if (rawWater(P.x, P.y) && c.t < c.wait + 400) continue; // they wait until you are back on land
        const at = v && d < 600 && !v.dead ? v : P,
          [x, y] = freeSpot(at.x, at.y, at === P ? 260 : 50);
        if (v) Object.assign(v, { d: null, rider: null, keep: 0 });
        this.join(w, x, y);
        DLG.say([w + '|' + lineFor(w, 'arrive')]);
        continue;
      }
      if (!v) continue;
      c.rt -= dt;
      if (c.rt < 0) {
        c.rt = 3;
        const path = routeFrom(pathField(P.x, P.y), v.x, v.y);
        if (path.length > 1)
          v.d = { t: 'route', path, pi: 0, from: path[0].id, to: path[1].id, sp: VM[v.m].mx * 0.6, polite: 1 };
        else v.d = { t: 'chase' };
      }
    }
  },
  bodyUpd() {
    for (const w of WHO) {
      const b = this.body[w],
        here = w !== P.who && !M.a && !allyOf(w) && !this.coming[w];
      if (b) {
        const d = dist(b.x, b.y, P.x, P.y);
        if (!here || b.gone || !PED.includes(b) || d > 1500) {
          b.gone = 1;
          delete this.body[w];
        }
        continue;
      }
      if (!here) continue;
      const s = charSpot(w);
      if (dist(s.x, s.y, P.x, P.y) > 1100) continue;
      this.body[w] = mkPed(w, s.x, s.y, {
        friend: 1,
        keep: 1,
        keepSafe: 1,
        still: 1,
        inv: 1,
        act: s.act,
        say: s.say,
        dance: s.act === 'dance',
        a0: PI / 2,
      });
    }
  },
  /* their own car, parked at the nearest kerb */
  car(w, x, y) {
    if (VEH.some((v) => !v.d && !v.dead && !VM[v.m].rail && !VM[v.m].boat && dist(v.x, v.y, x, y) < 330)) return;
    for (let r = 50; r < 520; r += 30)
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * TAU,
          X = x + Math.cos(a) * r,
          Y = y + Math.sin(a) * r,
          q = roadInfo(X, Y);
        if (!q || !q.e.drive || q.e.t === 'pier' || q.d > -14 || q.d < -34 || solidAt(X, Y, 24)) continue;
        if (VEH.some((v) => dist(v.x, v.y, X, Y) < 90)) continue;
        const A = N[q.e.a],
          B = N[q.e.b];
        return mkVeh(CH[w].car, X, Y, Math.atan2(B.y - A.y, B.x - A.x), { own: 1 });
      }
  },
  /* the flight from one character to the next: three steps up, across, three steps down */
  flyUpd(dt) {
    const s = G.sw;
    if (!s) return;
    s.t += dt;
    const UP = 1.35,
      PAN = 0.9,
      end = UP * 2 + PAN,
      k = s.t < UP ? Math.floor(s.t / 0.45) : s.t < UP + PAN ? 3 : 4 + Math.floor((s.t - UP - PAN) / 0.45);
    if (k !== s.step) {
      s.step = k;
      if (k !== 3 && k < 7) SFX.whoosh();
      if (k === 4) this.arrive();
    }
    const H3 = [120, 420, 1300],
      lv = k < 3 ? k : k === 3 ? 2 : clamp(6 - k, 0, 2),
      f = k === 3 ? 0 : ((k < 3 ? s.t : s.t - UP - PAN) / 0.45) % 1,
      u = smooth(0, 1, (s.t - UP) / PAN),
      h = H3[lv] * (1 + (k < 3 ? 1 : -1) * f * 0.1);
    s.cx = lerp(s.x0, s.x1, u);
    s.cy = lerp(s.y0, s.y1, u);
    s.h = lerp(s.h0, s.h1 === undefined ? s.h0 : s.h1, u) + h;
    if (s.t >= end || REDUCE) {
      if (!s.there) this.arrive();
      G.sw = null;
      DLG.lock = false;
      P.inv = 1;
      CAM.yaw = P.a;
      CAM.pitch = 0.12;
      CAM.h = P.gy || 0;
      P.act = s.act && s.act !== 'idle' ? s.act : null;
      const l = BARK[s.w].found[s.say];
      if (l) DLG.say([s.w + '|' + l]);
      else chat('tag', true);
    }
  },
  arrive() {
    const s = G.sw;
    if (!s || s.there) return;
    s.there = 1;
    if (P.veh) exitVeh(true);
    setWho(s.w);
    for (const p of PED) if (p.kind === 'ally') this.send(p.look);
    const b = this.body[s.w];
    if (b) b.gone = 1;
    delete this.body[s.w];
    delete this.coming[s.w];
    Object.assign(P, { x: s.x1, y: s.y1, vx: 0, vy: 0, kx: 0, ky: 0, gy: undefined, jz: 0, jv: 0, a: PI / 2 });
    s.h1 = groundH(P.x, P.y);
    CAM.x = P.x;
    CAM.y = P.y;
    G.way = null;
    M.route = null;
    for (const v of VEH) if (!v.keep) v.gone = 1;
    for (const q of PED) if (!q.keep) q.gone = 1;
    purge(VEH);
    purge(PED);
    for (let i = 0; i < 24; i++) populate();
    this.car(s.w, P.x, P.y);
    saveGame(true);
  },
  upd(dt) {
    this.flyUpd(dt);
    if (G.sw) return;
    if (P.act && (P.moving || P.veh || P.fired > 0 || P.mel > 0 || M.a || P.wet || P.jz > 0)) P.act = null;
    this.comeUpd(dt);
    this.t -= dt;
    if (this.t < 0) {
      this.t = 0.5;
      this.bodyUpd();
    }
    chatUpd(dt);
    // small talk with whoever is along
    const a = PED.filter((p) => p.kind === 'ally' && WHO.includes(p.look));
    if (!a.length || HEAT.lv || M.a || DLG.cur || DLG.cut) {
      this.bt = Math.max(this.bt, 8);
      return;
    }
    this.bt -= dt;
    if (this.bt < 0) {
      this.bt = rnd(28, 50);
      const who = pick(a).look,
        key = WHO.filter((w) => w === who || w === P.who).join('_');
      const l = bag('banter_' + key, BANTER[key] || []);
      if (l) DLG.say(l);
    }
  },
};
/* ---------- what they say while you play ---------- */
/* hands out every entry of a list once before any of them comes round again */
const BAGS = {};
function bag(key, list) {
  if (!list.length) return null;
  let b = BAGS[key];
  if (!b || !b.left.length) {
    const last = b && b.last;
    b = BAGS[key] = { left: list.map((_, i) => i).sort(() => Math.random() - 0.5), last };
    if (b.left.length > 1 && b.left[b.left.length - 1] === last) b.left.unshift(b.left.pop());
  }
  b.last = b.left.pop();
  return list[b.last];
}
const lineFor = (w, ev) => bag(w + '_' + ev, BARK[w][ev] || []);
const CHAT = { quiet: 0, ev: {} };
/* the character you are playing reacts to something */
function chat(ev, now) {
  if (DLG.cut || (DLG.cur && !now)) return false;
  if (!now && (G.rt < CHAT.quiet || G.rt < (CHAT.ev[ev] || 0))) return false;
  const l = lineFor(P.who, ev);
  if (!l) return false;
  CHAT.quiet = G.rt + rnd(9, 15);
  CHAT.ev[ev] = G.rt + rnd(30, 50);
  DLG.say([P.who + '|' + l]);
  return true;
}
/* Watches the game for things worth a remark, so the systems that cause them need not know about it. */
const SAW = {};
function chatUpd(dt) {
  const s = SAVE.stats,
    v = P.veh,
    sp = Math.hypot(P.vx, P.vy),
    now = {
      stolen: s.stolen,
      boom: s.boom,
      kill: s.sicarios,
      burned: s.burned,
      lv: HEAT.lv,
      hp: P.hp,
      wet: !!P.wet,
      veh: v,
      sp,
      cash: SAVE.cash,
      fly: !!(v && VM[v.m].fly),
      rain: WX.a > 0.6,
      night: SAVE.time > 0.84 || SAVE.time < 0.2,
      dead: P.dead,
      guns: Object.keys(SAVE.own).length,
      who: P.who,
    },
    o = { ...SAW };
  Object.assign(SAW, now);
  if (o.who !== now.who || o.hp === undefined) return;
  // one remark at most, the most important first
  if (o.dead && !now.dead) return void chat('respawn');
  if (now.dead) return;
  if (now.lv > o.lv) return void chat(now.lv > 3 ? 'wanted4' : 'wanted');
  if (!now.lv && o.lv) return void chat('escaped');
  if (now.hp < 30 && o.hp >= 30) return void chat('low');
  if (now.hp < o.hp - 7) return void (rnd() < 0.5 && chat('hurt'));
  if (v && v === o.veh && o.sp - sp > 190 && dt < 0.1) return void chat('crash');
  if (now.stolen > o.stolen) return void chat('steal');
  if (now.boom > o.boom) return void (rnd() < 0.5 && chat('boom'));
  if (now.kill > o.kill) return void (rnd() < 0.4 && chat('kill'));
  if (now.guns > o.guns && !M.a) return void chat('newgun');
  if (now.cash < o.cash - 900) return void chat('spend');
  if (now.wet && !o.wet && !v) return void chat('swim');
  if (now.fly && !o.fly) return void chat('fly');
  if (now.rain && !o.rain) return void chat('rain');
  if (v && !now.fly && sp > 560 && rnd() < dt * 0.05) return void chat('fast');
  if (M.a || now.lv) return;
  if (!v && sp < 5) SAW.still = (o.still || 0) + dt;
  else SAW.still = 0;
  if (SAW.still > 22) {
    SAW.still = -rnd(20, 40);
    chat('idle');
  } else if (rnd() < dt * 0.008) chat(now.night ? 'night' : 'around');
}
