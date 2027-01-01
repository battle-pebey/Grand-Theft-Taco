'use strict';
/* ---------- shooting ---------- */
/* The player used to be a 2-metre-wide target. Now that bullets have to touch the body, enemies aim tighter to stay as dangerous. */
const ON_FOOT_SPREAD = 0.5;
const bodyTarget = (t) => ({ x: t.x, y: t.y, h: (t.gy || 0) + (t.m ? VM[t.m].top * 0.5 : 17) });
const playerTarget = () => (P.veh ? bodyTarget(P.veh) : { x: P.x, y: P.y, h: (P.gy || 0) + (P.jz || 0) + 17 });
/* climb rate that takes something from height h at (x,y) to target t at speed sp */
const climb = (x, y, h, t, sp) => ((t.h - h) / Math.max(30, dist(x, y, t.x, t.y))) * sp;
const gunH = (x, y) => groundH(clamp(x, 1, W - 1), clamp(y, 1, H - 1)) + 19;
/* o.h = height of the muzzle, o.to = {x,y,h} the shot is meant for */
function fireBullet(x, y, a, w, own, o = {}) {
  const n = w.n2 || 1,
    sp = w.sp || 1100,
    h = o.h === undefined ? gunH(x, y) : o.h,
    up = o.to ? climb(x, y, h, o.to, sp) : 0;
  for (let i = 0; i < n; i++) {
    const s = (w.spr || 0.03) * (o.sprK || 1),
      b = a + rnd(-s, s);
    BUL.push({
      x: x + Math.cos(b) * 3,
      y: y + Math.sin(b) * 3,
      vx: Math.cos(b) * sp,
      vy: Math.sin(b) * sp,
      hh: h,
      vh: up + rnd(-s, s) * sp * (n > 1 ? 0.5 : 0.25),
      l: w.life || 0.62,
      dmg: o.dmg || w.dmg,
      own,
    });
  }
  part(x + Math.cos(a) * 24, y + Math.sin(a) * 24, { abs: h, c: '#fff3b0', r: 8, l: 0.06, glow: 1 });
  if (Q().skid && own !== 'x')
    part(x, y, { c: '#e8b84a', r: 2, l: 0.8, g: 420, z: 30, vz: 90, vx: rnd(-60, 60), vy: rnd(-30, 30), keep: 1 });
}
function lob(k, x, y, a, own, o = {}) {
  const t = k === 'rocket' ? 2.2 : 0.85;
  const sp =
    k === 'rocket'
      ? 620
      : o.sp || clamp(dist(x, y, o.tx || x + Math.cos(a) * 300, o.ty || y + Math.sin(a) * 300) / t, 80, 620);
  const h = o.h === undefined ? gunH(x, y) : o.h;
  BUL.push({
    k,
    x: x + Math.cos(a) * 16,
    y: y + Math.sin(a) * 16,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    hh: h,
    vh: o.to ? climb(x, y, h, o.to, sp) : 0,
    l: t,
    l0: t,
    own,
    a,
    dmg: o.dmg || WPN[k].dmg || 80,
    by: o.by,
  });
}
function targetFor(x, y, a, cone, range, veh) {
  let b = null,
    bs = 1e9;
  for (const p of PED)
    if (p.kind === 'foe' && !p.dead && !p.leave) {
      const d = dist(x, y, p.x, p.y);
      if (d > range) continue;
      const q = Math.abs(angDiff(a, Math.atan2(p.y - y, p.x - x)));
      if (q < cone && d * (1 + q * 3) < bs && losClear(x, y, p.x, p.y)) {
        bs = d * (1 + q * 3);
        b = p;
      }
    }
  if (veh)
    for (const v of VEH)
      if (v !== P.veh && !v.dead && (v.cop || v.tgt || v.foe)) {
        const d = dist(x, y, v.x, v.y);
        if (d > range) continue;
        const q = Math.abs(angDiff(a, Math.atan2(v.y - y, v.x - x)));
        if (q < cone && d * (1 + q * 3) < bs) {
          bs = d * (1 + q * 3);
          b = v;
        }
      }
  return b;
}
/* fists, blades and the shop-bought slipper: only what the swing reaches gets hit */
function meleeUpd() {
  const h0 = P.pend;
  if (!h0 || P.mel > 0.12) return;
  P.pend = null;
  if (P.down > 0 || P.veh) return;
  const { w, a } = h0,
    W2 = WPN[w],
    rage = P.special && P.who === 'cletus',
    dm = W2.dmg * (rage ? 3.4 : 1);
  let h = false;
  for (const p of [...PED])
    if (!p.dead && p.kind !== 'ally' && !p.keepSafe) {
      const d = dist(P.x, P.y, p.x, p.y);
      if (d > W2.rng + BODY_R || Math.abs(angDiff(a, Math.atan2(p.y - P.y, p.x - P.x))) > 0.8) continue;
      if (Math.abs((p.gy || 0) - (P.gy || 0) - (P.jz || 0)) > 20) continue;
      hurt(p, dm, 'p', a, p.boss ? 0 : rage ? 1 : rnd() < 0.4 ? 0.7 : 0);
      h = true;
    }
  const fx = P.x + Math.cos(a) * W2.rng,
    fy = P.y + Math.sin(a) * W2.rng;
  for (const q of VEH)
    if (!q.dead && !vehHigh(q) && vehPush(q, fx, fy, 5)) {
      hurtVeh(q, dm * 0.4, 'p');
      h = true;
    }
  for (const t of M.props)
    if (!t.dead && t.brk && dist(fx, fy, t.x, t.y) < 18) {
      propHit(t, dm);
      h = true;
    }
  if (h) {
    w === 'chancla' ? SFX.slap() : SFX.punch();
    shake(2);
  }
}
function playerFire(dt) {
  P.cd -= dt;
  const v = P.veh,
    m = v && VM[v.m],
    down = MOUSE.down || KEY.ControlLeft || TOUCH.fire;
  let a = P.aim;
  const auto = SET.aim || TOUCH.on;
  if (auto) {
    const t = targetFor(P.x, P.y, a, TOUCH.on && !MOUSE.used ? PI : 0.3, 560, true);
    P.lock = t;
    if (t) {
      const la = dist(P.x, P.y, t.x, t.y) / 1150;
      a = Math.atan2(t.y + (t.vy || 0) * la - P.y, t.x + (t.vx || 0) * la - P.x);
    }
  } else P.lock = null;
  P.fa = a;
  meleeUpd();
  if (P.muz > 0) P.muz -= dt;
  if (!down) {
    P.held = false;
    return;
  }
  if (P.cd > 0 || P.down > 0 || (!v && P.wet)) return;
  const to = P.lock ? bodyTarget(P.lock) : { x: AIM.x, y: AIM.y, h: AIM.h };
  if (m && (m.mg || m.cannon) && !v.nogun) {
    if (m.cannon) {
      P.cd = 1.3;
      lob('rocket', v.x, v.y, a, 'p', { dmg: 140, h: (v.gy || 0) + m.top * 0.8, to });
      SFX.boom();
      shake(6);
    } else {
      P.cd = 0.085;
      fireBullet(v.x, v.y, a, { dmg: 15, sp: 1250, spr: 0.045, life: 0.6 }, 'p', {
        h: (v.gy || 0) + (m.fly ? 4 : m.top * 0.7),
        to,
      });
      SFX.smg();
    }
    P.fired = 0.3;
    P.muz = 0.07;
    if (!m.fly || rnd() < 0.05) crime(0.6);
    return;
  }
  let w = P.wp,
    W2 = WPN[w];
  if (v && (W2.mel || !hasAmmo(w))) {
    w = ['smg', 'pistol'].find((k) => SAVE.own[k] && hasAmmo(k));
    if (!w) return;
    W2 = WPN[w];
  }
  if (v && W2.thr === 'rocket') return;
  if (!hasAmmo(w)) {
    SFX.tick();
    hudDirty = true;
    if (M.st && M.st.give === w) {
      SAVE.ammo[w] = 6;
      P.cd = 1.2;
      toast('Beto tosses you more ammo.');
      return;
    }
    const n = ['shotgun', 'smg', 'pistol'].find((k) => SAVE.own[k] && hasAmmo(k));
    P.wp = n || 'fists';
    P.cd = 0.25;
    toast(n ? 'Empty. Switched to ' + WPN[n].n + '.' : 'Out of ammo. A gun store can help.');
    return;
  }
  if (!W2.auto && !W2.mel && P.held && W2.cd > 0.15 && !TOUCH.fire && W2.thr) return;
  P.held = true;
  P.cd = W2.cd * (P.special && P.who === 'brad' ? 0.6 : 1);
  P.fired = 0.35;
  P.a = a;
  if (W2.mel) {
    P.mel = 0.22;
    SFX.whoosh();
    // the blow lands halfway through the swing; step in if the target is just out of reach
    const near = PED.filter((p) => !p.dead && p.kind !== 'ally' && !p.keepSafe)
      .map((p) => [dist(P.x, P.y, p.x, p.y), p])
      .filter(([d, p]) => d < 46 && Math.abs(angDiff(a, Math.atan2(p.y - P.y, p.x - P.x))) < 0.9)
      .sort((p, q) => p[0] - q[0])[0];
    if (near) {
      P.a = a = Math.atan2(near[1].y - P.y, near[1].x - P.x);
      const gap = near[0] - W2.rng * 0.75;
      if (gap > 0) {
        P.kx = Math.cos(a) * gap * 9;
        P.ky = Math.sin(a) * gap * 9;
      }
    }
    P.pend = { w, a };
    return;
  }
  useAmmo(w);
  if (W2.thr) {
    const mw = mouseWorld();
    SFX.whoosh();
    const h = v ? (v.gy || 0) + m.top * 0.7 : (P.gy || 0) + (P.jz || 0) + 20;
    lob(W2.thr, P.x, P.y, a, 'p', { tx: mw.x, ty: mw.y, h, to });
    if (w === 'rocket') (SFX.rocket(), crime(8));
    return;
  }
  P.muz = 0.07;
  fireBullet(P.x, P.y, a, W2, 'p', {
    sprK: P.special && P.who === 'brad' ? 0.2 : 1,
    h: v ? (v.gy || 0) + (m.fly ? 4 : Math.min(m.top * 0.7, 18)) : (P.gy || 0) + (P.jz || 0) + 20,
    to,
  });
  SFX[w]();
  shake(w === 'shotgun' ? 4 : 1);
  crime(1);
  panic(P.x, P.y, 420);
}
function bulUpd(dt) {
  for (let i = BUL.length - 1; i >= 0; i--) {
    const b = BUL[i];
    b.l -= dt;
    let kill = b.l <= 0;
    const rocket = b.k === 'rocket',
      thrown = b.k && !rocket;
    if (b.hh === undefined) {
      b.hh = gunH(b.x, b.y);
      b.vh = b.own === 'p' ? 0 : climb(b.x, b.y, b.hh, playerTarget(), Math.hypot(b.vx, b.vy));
    }
    if (rocket) {
      const t = b.own === 'p' ? targetFor(b.x, b.y, Math.atan2(b.vy, b.vx), 1.6, 700, true) : P;
      if (t) {
        const s = Math.hypot(b.vx, b.vy),
          c = Math.atan2(b.vy, b.vx),
          tr = 3.4 * dt,
          n = c + clamp(angDiff(c, Math.atan2(t.y - b.y, t.x - b.x)), -tr, tr);
        b.vx = Math.cos(n) * s;
        b.vy = Math.sin(n) * s;
        b.vh = clamp(climb(b.x, b.y, b.hh, t === P ? playerTarget() : bodyTarget(t), s), -s, s);
      }
      if (rnd() < 0.8) part(b.x, b.y, { abs: b.hh, c: pick(['#ffb800', '#aaa', '#fff']), r: 6, l: 0.4, gr: 8, a: 0.7 });
    }
    // small steps, and every test looks at the whole step, so nothing slips through
    const st = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 8)),
      fat = rocket ? 5 : 0;
    for (let k = 0; k < st && !kill; k++) {
      const ox = b.x,
        oy = b.y;
      b.x += (b.vx * dt) / st;
      b.y += (b.vy * dt) / st;
      if (thrown) {
        if (solidAt(b.x, b.y, 2)) {
          b.x = ox;
          b.y = oy;
          b.vx = b.vy = 0;
        }
        continue;
      }
      b.hh += (b.vh * dt) / st;
      const hitPerson = (p) => {
        const g = (p.gy || 0) + (p.jz || 0);
        return (
          b.hh > g - fat &&
          b.hh < g + pedH(p) + fat &&
          dSeg(p.x, p.y, ox, oy, b.x, b.y) < BODY_R * (p.boss ? 1.22 : 1) + fat
        );
      };
      const w = solidAt(b.x, b.y);
      if (
        (w && b.hh < (w.gy || 0) + (w.H || 60)) ||
        b.hh < Math.max(WATER_Y, groundH(clamp(b.x, 1, W - 1), clamp(b.y, 1, H - 1)))
      ) {
        kill = true;
        if (!b.k) part(ox, oy, { abs: b.hh, c: '#e8dcc8', r: 5, l: 0.25, gr: 12 });
        break;
      }
      if (b.own === 'p') {
        for (const p of PED)
          if (!p.dead && !p.hid && p.kind !== 'ally' && !p.keepSafe && (!(p.down > 0) || p.boss) && hitPerson(p)) {
            if (!rocket) hurt(p, b.dmg, 'p', Math.atan2(b.vy, b.vx), 0);
            kill = true;
            break;
          }
      } else {
        if (!P.veh && !P.dead && hitPerson(P)) {
          if (!rocket) hurtP(b.dmg);
          kill = true;
          break;
        }
        for (const p of PED)
          if (p.kind === 'ally' && !p.dead && !p.hid && hitPerson(p)) {
            kill = true;
            break;
          }
      }
      if (!kill)
        for (const v of VEH) {
          if (v.dead || (b.own === 'p' ? v === P.veh : v.cop || v.foe) || !vehHitAt(v, b.x, b.y, b.hh, 1 + fat))
            continue;
          kill = true;
          if (!rocket) {
            hurtVeh(v, b.dmg * 0.8, b.own);
            const m = VM[v.m];
            if (v === P.veh && (m.open || m.bike || m.fly)) hurtP(b.dmg * 0.4);
            part(b.x, b.y, { abs: b.hh, c: '#ffd166', r: 3, l: 0.15, glow: 1 });
          }
          break;
        }
      if (!kill && b.own === 'p')
        for (const t of M.props)
          if (!t.dead && t.brk && b.hh < (t.gy || 0) + 42 && dSeg(t.x, t.y, ox, oy, b.x, b.y) < 13) {
            kill = true;
            if (!rocket) propHit(t, b.dmg);
            break;
          }
    }
    if (kill) {
      if (rocket) explode(b.x, b.y, 130, b.dmg || 120, b.own, {});
      else if (b.k === 'elote') eloteBoom(b.x, b.y, b.own);
      else if (b.k === 'molotov') fireAt(b.x, b.y, b.own);
      BUL.splice(i, 1);
    }
  }
}
function eloteBoom(x, y, own) {
  sfxAt('boom', x, y);
  SFX.splash();
  shake(8);
  RING.push({ x, y, t: 0, r: 140, c: '#fff3b0' });
  burst(x, y, 40, { s: 260, up: 220, r: 6, c: ['#ffd93d', '#fff8e7', '#ffef9f', '#e4572e'], l: 1, g: 300 });
  for (const p of PED) {
    const d = dist(x, y, p.x, p.y);
    if (d < 150 && !p.dead && p.kind !== 'ally') {
      hurt(p, 34, own, Math.atan2(p.y - y, p.x - x), 0.8);
      p.blind = 6;
    }
  }
  for (const v of VEH)
    if (v !== P.veh && dist(x, y, v.x, v.y) < 150) {
      hurtVeh(v, 30, own);
      v.blind = 4;
    }
  for (const t of M.props) if (t.brk && !t.dead && dist(x, y, t.x, t.y) < 130) propHit(t, 60);
  if (own === 'p') crime(8);
}
function fireAt(x, y, own) {
  SFX.glass();
  sfxAt('fire', x, y);
  FIRES.push({ x, y, t: 5.5, own, r: 74 });
  burst(x, y, 14, { s: 140, up: 90, r: 7, c: ['#00c2ff', '#5bc0be', '#ffb800'], l: 0.6, glow: 1 });
  if (own === 'p') crime(8);
}
function propHit(t, d) {
  t.hp -= d;
  t.shot = 0.1;
  burst(t.x, t.y - 14, 3, { s: 90, up: 70, r: 3, c: ['#ffd166', '#fff'], l: 0.3 });
  if (t.hp <= 0 && !t.dead) {
    t.dead = true;
    explode(t.x, t.y, 110, 60, 'p', { safe: 1, conf: t.conf });
    M.onProp(t);
  }
}
