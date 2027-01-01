'use strict';
/* ---------- shooting ---------- */
function fireBullet(x, y, a, w, own, o = {}) {
  const n = w.n2 || 1;
  for (let i = 0; i < n; i++) {
    const s = (w.spr || 0.03) * (o.sprK || 1),
      b = a + rnd(-s, s);
    BUL.push({
      x: x + Math.cos(b) * 18,
      y: y + Math.sin(b) * 18,
      vx: Math.cos(b) * (w.sp || 1100),
      vy: Math.sin(b) * (w.sp || 1100),
      l: w.life || 0.62,
      dmg: o.dmg || w.dmg,
      own,
      z: o.z || 0,
    });
  }
  part(x + Math.cos(a) * 24, y + Math.sin(a) * 24 - 20, { c: '#fff3b0', r: 8, l: 0.06, glow: 1 });
  if (Q().skid && own !== 'x')
    part(x, y - 22, { c: '#e8b84a', r: 2, l: 0.8, g: 420, vz: 90, vx: rnd(-60, 60), vy: rnd(-30, 30), keep: 1 });
}
function lob(k, x, y, a, own, o = {}) {
  const t = k === 'chancla' ? 1.5 : k === 'rocket' ? 2.2 : 0.85;
  const sp =
    k === 'chancla'
      ? 430
      : k === 'rocket'
        ? 620
        : o.sp || clamp(dist(x, y, o.tx || x + Math.cos(a) * 300, o.ty || y + Math.sin(a) * 300) / t, 80, 620);
  BUL.push({
    k,
    x: x + Math.cos(a) * 16,
    y: y + Math.sin(a) * 16,
    vx: Math.cos(a) * sp,
    vy: Math.sin(a) * sp,
    l: t,
    l0: t,
    own,
    a,
    dmg: o.dmg || WPN[k].dmg || 80,
    z: o.z || 0,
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
  if (!down) {
    P.held = false;
    return;
  }
  if (P.cd > 0 || P.down > 0) return;
  if (m && (m.mg || m.cannon) && !v.nogun) {
    const z = v.z;
    if (m.cannon) {
      P.cd = 1.3;
      lob('rocket', v.x, v.y, a, 'p', { dmg: 140 });
      SFX.boom();
      shake(6);
    } else {
      P.cd = 0.085;
      fireBullet(v.x, v.y - z * 0, a, { dmg: 15, sp: 1250, spr: 0.045, life: 0.6 }, 'p', { z });
      SFX.smg();
    }
    P.fired = 0.3;
    if (!m.fly || rnd() < 0.05) crime(0.6);
    return;
  }
  let w = P.wp,
    W2 = WPN[w];
  if (v && (W2.mel || !hasAmmo(w))) {
    w = hasAmmo('smg') && SAVE.own.smg ? 'smg' : 'pistol';
    W2 = WPN[w];
    if (!hasAmmo(w)) return;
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
    const n = ['rifle', 'shotgun', 'smg', 'pistol'].find((k) => WPN[k] && SAVE.own[k] && hasAmmo(k));
    P.wp = n || 'fists';
    P.cd = 0.25;
    toast(n ? 'Empty. Switched to ' + WPN[n].n + '.' : 'Out of ammo. A ferretería can help.');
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
    const rage = P.special && P.who === 'cletus';
    const dm = W2.dmg * (rage ? 3.4 : 1);
    let h = false;
    for (const p of PED)
      if (!p.dead && p.kind !== 'ally' && !p.keepSafe) {
        const d = dist(P.x, P.y, p.x, p.y);
        if (d < W2.rng + 14 && (d < 20 || Math.abs(angDiff(a, Math.atan2(p.y - P.y, p.x - P.x))) < 1)) {
          hurt(p, dm, 'p', a, p.boss ? 0 : rage ? 1 : rnd() < 0.4 ? 0.7 : 0);
          h = true;
        }
      }
    for (const q of VEH)
      if (!q.dead && q !== v && dist(P.x + Math.cos(a) * 30, P.y + Math.sin(a) * 30, q.x, q.y) < VM[q.m].w) {
        hurtVeh(q, dm * 0.4, 'p');
        h = true;
      }
    for (const t of M.props)
      if (!t.dead && t.brk && dist(P.x, P.y, t.x, t.y) < W2.rng + 30) {
        propHit(t, dm);
        h = true;
      }
    if (h) {
      SFX.punch();
      shake(2);
      if (w === 'machete') SFX.slap();
    }
    return;
  }
  useAmmo(w);
  if (W2.thr) {
    const mw = mouseWorld();
    SFX.whoosh();
    lob(W2.thr, P.x, P.y, a, 'p', { tx: mw.x, ty: mw.y });
    if (w === 'rocket') (SFX.rocket(), crime(8));
    return;
  }
  fireBullet(P.x, P.y, a, W2, 'p', { sprK: P.special && P.who === 'brad' ? 0.2 : 1 });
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
    if (b.k === 'chancla' || b.k === 'rocket') {
      let t = null;
      if (b.own === 'p')
        t =
          targetFor(b.x, b.y, Math.atan2(b.vy, b.vx), 1.6, b.k === 'rocket' ? 700 : 480, b.k === 'rocket') ||
          (b.k === 'chancla' && nearPed(b));
      else t = P;
      if (t) {
        const s = Math.hypot(b.vx, b.vy),
          c = Math.atan2(b.vy, b.vx),
          tr = (b.k === 'rocket' ? 3.4 : b.own === 'p' ? 7 : SET.difficulty === 'hard' ? 3.4 : 2.5) * dt,
          n = c + clamp(angDiff(c, Math.atan2(t.y - b.y, t.x - b.x)), -tr, tr);
        b.vx = Math.cos(n) * s;
        b.vy = Math.sin(n) * s;
      }
      if (b.k === 'rocket' && rnd() < 0.8)
        part(b.x, b.y - 18, { c: pick(['#ffb800', '#aaa', '#fff']), r: 6, l: 0.4, gr: 8, a: 0.7 });
    }
    const st = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / 16));
    for (let k = 0; k < st && !kill; k++) {
      b.x += (b.vx * dt) / st;
      b.y += (b.vy * dt) / st;
      if (b.k === 'elote' || b.k === 'molotov') {
        if (solidAt(b.x, b.y, 2)) {
          b.vx = b.vy = 0;
        }
        continue;
      }
      if (b.z < 40 && solidAt(b.x, b.y)) {
        kill = true;
        if (!b.k) part(b.x, b.y - 16, { c: '#e8dcc8', r: 5, l: 0.25, gr: 12 });
        break;
      }
      if (b.own === 'p') {
        for (const p of PED)
          if (
            !p.dead &&
            p.kind !== 'ally' &&
            !p.keepSafe &&
            (!p.down || p.boss) &&
            Math.abs(p.x - b.x) < 17 &&
            Math.abs(p.y - b.y) < 20
          ) {
            if (b.k === 'rocket') {
              kill = true;
              break;
            }
            hurt(p, b.dmg, 'p', Math.atan2(b.vy, b.vx), b.k === 'chancla' ? (p.boss ? 0.25 : 1.3) : 0);
            if (b.k === 'chancla') {
              SFX.slap();
              txtPop(p.x, p.y, '¡CHANCLAZO!', '#ff2a85');
            }
            kill = true;
            break;
          }
      } else {
        if (!P.veh && !P.dead && Math.abs(P.x - b.x) < 15 && Math.abs(P.y - b.y) < 18) {
          if (b.k === 'rocket') {
            kill = true;
            break;
          }
          if (b.k === 'chancla') {
            b.hitP = 1;
            SFX.slap();
            shake(5);
            txtPop(P.x, P.y, '¡ZAS!', '#ff2a85');
            Radio.crime('chancla');
            hurtP(7);
            const kk = D().chancla;
            P.down = 0.5 * kk + 0.2;
            const a = Math.atan2(b.vy, b.vx);
            P.kx = Math.cos(a) * 230 * kk;
            P.ky = Math.sin(a) * 230 * kk;
          } else hurtP(b.dmg);
          kill = true;
          break;
        }
        for (const p of PED)
          if (p.kind === 'ally' && !p.dead && Math.abs(p.x - b.x) < 14 && Math.abs(p.y - b.y) < 18) {
            p.shot = 0.1;
            kill = true;
          }
      }
      if (!kill)
        for (const v of VEH) {
          if (
            v.dead ||
            (b.own === 'p' ? v === P.veh : v.cop || v.foe) ||
            ((VM[v.m].fly && v.z > 30) !== b.z > 30 &&
              !(b.own === 'p' && VM[v.m].fly) &&
              !(b.own !== 'p' && v === P.veh))
          )
            continue;
          const m = VM[v.m];
          if (Math.abs(b.x - v.x) > m.l || Math.abs(b.y - v.y) > m.l) continue;
          const dx = b.x - v.x,
            dy = b.y - v.y,
            c = Math.cos(v.a),
            s = Math.sin(v.a);
          if (Math.abs(dx * c + dy * s) < m.l / 2 + 3 && Math.abs(-dx * s + dy * c) < m.w / 2 + 4) {
            kill = true;
            if (b.k !== 'rocket') {
              hurtVeh(v, b.dmg * (b.k ? 0.2 : 0.8), b.own);
              if (v === P.veh && !b.k && (m.open || m.bike || m.fly)) hurtP(b.dmg * 0.4);
              part(b.x, b.y - 14 - v.z, { c: '#ffd166', r: 3, l: 0.15, glow: 1 });
              if (b.k === 'chancla') SFX.slap();
            }
            break;
          }
        }
      if (!kill && b.own === 'p')
        for (const t of M.props)
          if (!t.dead && t.brk && Math.abs(t.x - b.x) < 30 && Math.abs(t.y - b.y) < 30) {
            kill = true;
            if (b.k !== 'rocket') propHit(t, b.dmg);
            break;
          }
    }
    if (kill) {
      if (b.k === 'rocket') explode(b.x, b.y, 130, b.dmg || 120, b.own, {});
      else if (b.k === 'elote') eloteBoom(b.x, b.y, b.own);
      else if (b.k === 'molotov') fireAt(b.x, b.y, b.own);
      else if (b.k === 'chancla' && b.own !== 'p' && !b.hitP && dist(b.x, b.y, P.x, P.y) < 400) {
        SAVE.stats.dodged++;
      }
      BUL.splice(i, 1);
    }
  }
}
function nearPed(b) {
  let t = null,
    d = 300;
  for (const p of PED)
    if (!p.dead && p.kind === 'ped' && !p.keepSafe) {
      const q = dist(b.x, b.y, p.x, p.y);
      if (q < d && Math.abs(angDiff(Math.atan2(b.vy, b.vx), Math.atan2(p.y - b.y, p.x - b.x))) < 0.7) {
        d = q;
        t = p;
      }
    }
  return t;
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
