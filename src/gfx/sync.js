'use strict';
/* ---------- props ---------- */
const PRG = {};
const cardTx = {};
function cardMat(ic, col) {
  const k = ic + col;
  if (cardTx[k]) return cardTx[k];
  const c = mk(192, 288),
    g = c.getContext('2d');
  g.fillStyle = '#fbf1d8';
  g.fillRect(0, 0, 192, 288);
  g.strokeStyle = '#241726';
  g.lineWidth = 8;
  g.strokeRect(6, 6, 180, 276);
  g.strokeStyle = col;
  g.lineWidth = 10;
  g.strokeRect(18, 18, 156, 252);
  g.font = '104px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#241726';
  g.fillText(ic, 96, 148);
  return (cardTx[k] = new THREE.MeshStandardMaterial({
    map: ctex(c),
    emissiveMap: ctex(c),
    emissive: new THREE.Color(0.45, 0.45, 0.45),
    roughness: 0.4,
    side: THREE.DoubleSide,
  }));
}
function propGeo(k) {
  if (PRG[k]) return PRG[k];
  const b = new GB(),
    r = mulberry(4);
  (
    ({
      crate() {
        for (const y of [7, 20]) {
          b.color(lin('#8a6238')).box(y > 10 ? 2 : 0, y, 0, 24, 13, 18);
          b.color(lin('#5d3f22'));
          for (const x of [-11.6, 11.6]) b.box((y > 10 ? 2 : 0) + x, y, 9.2, 1.6, 13.4, 0.8);
        }
        for (let i = 0; i < 14; i++)
          b.color(lin(i % 3 ? '#2f4a22' : '#3f5f2c')).sph(
            -8 + (i % 7) * 3,
            28,
            -5 + ((i / 7) | 0) * 8,
            2,
            2.4,
            2,
            6,
            5,
          );
      },
      rig() {
        b.color(lin('#1c1e22')).box(0, 20, 0, 18, 40, 20);
        for (let i = 0; i < 7; i++) {
          b.color(lin('#34383e')).box(0, 6 + i * 5, 10.2, 15, 3.6, 0.6);
          b.color(i % 2 ? [0.1, 2.4, 2.6] : [2.6, 0.2, 1.2]).box(-5 + (i % 3) * 2, 6 + i * 5, 10.7, 1.2, 1.2, 0.4);
          b.box(4, 6 + i * 5, 10.7, 3, 0.6, 0.4);
        }
      },
      speaker() {
        b.color(lin('#18181b')).box(0, 18, 0, 20, 36, 18);
        for (const y of [10, 27]) {
          b.color(lin('#3a3a40'));
          b.with(M4.mul(M4.t(0, y, 9.2), M4.rx(PI / 2)), () => {
            b.lathe(
              [
                [0, -1],
                [3, -0.6],
                [7, 1],
                [7.8, 0.4],
              ],
              20,
            );
          });
          b.color([0.2, 1.6, 1.8]).sph(0, y, 9, 2, 2, 1, 10, 6);
        }
      },
      pinata() {
        const cs = ['#d81f6a', '#25b3bd', '#e0a020', '#6fae3a'];
        const fr = (x, y, z, w, h, d) => {
          const n = Math.round(h / 2);
          for (let i = 0; i < n; i++)
            b.color(lin(cs[(i + (x | 0) + 40) % 4])).box(
              x,
              y - h / 2 + ((i + 0.5) * h) / n,
              z,
              w + (i % 2) * 0.8,
              h / n,
              d + (i % 2) * 0.8,
            );
        };
        fr(0, 20, 0, 22, 12, 10);
        for (const x of [-8, 8]) for (const z of [-3, 3]) fr(x, 8, z, 4, 12, 4);
        fr(13, 31, 0, 7, 16, 7);
        fr(17, 36, 0, 11, 7, 7);
        for (const z of [-2, 2]) fr(11, 42, z, 2, 7, 2);
      },
    })[k] || (() => {})
  )();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
  return (PRG[k] = { g: b.geo(), m });
}
const pickG = {};
function pickGeo(k) {
  if (pickG[k]) return pickG[k];
  const b = new GB();
  if (k === 'cash') {
    b.color(lin('#4f8a55'));
    for (let i = 0; i < 3; i++) b.box((i % 2) * 0.8, 2 + i * 1.8, 0, 9, 1.6, 4.6);
    b.color(lin('#efe9d6')).box(0.4, 4, 0, 2, 5.8, 4.8);
  } else if (k === 'ammo') {
    b.color(lin('#5b6238')).box(0, 4, 0, 11, 7, 6);
    b.color(lin('#d9b23a')).box(0, 5, 3.1, 7, 1.6, 0.2);
  } else if (k === 'hp') {
    const p = [...Array(11)].map((_, j) => {
      const a = (j / 10) * PI;
      return [Math.cos(a) * 7, 3 + Math.sin(a) * 6];
    });
    b.color(lin('#dca750'));
    for (const z of [1.6, -1.6]) {
      const rows = [p.map(([x, y]) => [x, y, z]), p.map(([x]) => [x * 0.05, 3, z * 1.6])];
      b.grid(rows);
      b.grid(rows, { flip: 1 });
    }
    for (let i = 0; i < 9; i++)
      b.color(lin(['#5b8a3a', '#b3322a', '#7a3a22'][i % 3])).sph(
        Math.cos((i / 8) * PI) * 5.6,
        3.5 + Math.sin((i / 8) * PI) * 5,
        0,
        1.3,
        1.3,
        1.5,
        6,
        4,
      );
  } else {
    b.color(lin('#e8c040')).loft(
      [
        { c: [0, 1, 0], rx: 1.6, rz: 1.6 },
        { c: [0, 3, 0], rx: 2.4, rz: 2.4 },
        { c: [0, 10, 0], rx: 2.2, rz: 2.2 },
        { c: [0, 13, 0], rx: 0.8, rz: 0.8 },
      ],
      10,
      { cap: 1 },
    );
  }
  return (pickG[k] = b.geo());
}
/* ---------- entity sync ---------- */
const OB = { veh: new Map(), ped: new Map(), prop: new Map(), pick: new Map(), mark: new Map(), bul: new Map() };
const POOL3 = {};
let PLC = null;
function getChar(L) {
  const p = POOL3[L];
  const c = p && p.length ? p.pop() : newChar(LOOKS[L] ? L : 'civ0');
  c.g.visible = true;
  c.by = 0;
  c.m.rotation.set(0, 0, 0);
  SC.add(c.g);
  return c;
}
function putChar(c) {
  SC.remove(c.g);
  if (c.g.parent) c.g.parent.remove(c.g);
  c.weapon(null);
  (POOL3[c.L] = POOL3[c.L] || []).push(c);
}
function sweep(map, live, free) {
  for (const [k, o] of map)
    if (!live.has(k)) {
      free(o);
      map.delete(k);
    }
}
const inView = (x, y, r) => {
  const dx = x - CAM.px,
    dz = y - CAM.pz,
    c = Math.cos(CAM.yaw),
    s = Math.sin(CAM.yaw),
    f = dx * c + dz * s,
    l = Math.abs(-dx * s + dz * c);
  return f > -r && l < f * 1.5 + r * 1.6;
};
function charState(p, o) {
  const sp = o.sp;
  return sp;
}
function syncVeh(dt, night) {
  const live = new Set();
  for (const v of VEH) {
    const d = dist(v.x, v.y, CAM.px, CAM.pz);
    if (d > (VM[v.m].rail ? 4500 : 2600)) continue;
    live.add(v);
    let o = OB.veh.get(v);
    if (!o || o.k !== v.m || (o.col !== v.col && !v.dead)) {
      if (o) SC.remove(o.g);
      o = new Veh3(v);
      OB.veh.set(v, o);
      SC.add(o.g);
    }
    if (v.dead) o.kill();
    const m = VM[v.m],
      g = o.g;
    g.position.set(v.x, (v.gy || 0) + (v.hz || 0) + (m.fly ? 0 : 0), v.y);
    const c = Math.cos(v.a),
      s = Math.sin(v.a);
    if (!m.fly && !m.boat && !(v.air > 0.05) && d < 1500) {
      const L = m.l * 0.36,
        Wd = m.w * 0.4;
      const f = groundH(v.x + c * L, v.y + s * L),
        b = groundH(v.x - c * L, v.y - s * L),
        r = groundH(v.x - s * Wd, v.y + c * Wd),
        l = groundH(v.x + s * Wd, v.y - c * Wd);
      const mx = m.k === 'tank' ? 0.9 : 0.7;
      v.pt = lerp(v.pt || 0, clamp(Math.atan2(f - b, L * 2), -mx, mx), 1 - Math.exp(-dt * 13));
      v.rl = lerp(v.rl || 0, clamp(Math.atan2(r - l, Wd * 2), -0.5, 0.5), 1 - Math.exp(-dt * 13));
      if (Math.abs(f - b) < 30) g.position.y = Math.max(g.position.y, (f + b) / 2);
    } else if (v.air > 0.05) v.pt = lerp(v.pt || 0, clamp((v.vh || 0) / 260, -0.45, 0.4), 1 - Math.exp(-dt * 3));
    else if (m.boat) {
      v.pt = lerp(v.pt || 0, clamp((v.f || 0) / 2600, 0, 0.16) + Math.sin(G.t * 1.6 + v.x) * 0.018, 0.1);
      v.rl = lerp(
        v.rl || 0,
        (v.st || 0) * 0.12 * clamp((v.f || 0) / 300, -1, 1) + Math.sin(G.t * 1.3 + v.y) * 0.02,
        0.1,
      );
    } else if (m.fly) {
      v.pt = lerp(
        v.pt || 0,
        m.heli
          ? -clamp(Math.hypot(v.vx, v.vy) / m.mx, 0, 1) * 0.22
          : clamp((v.gy - (v.pg || v.gy)) / Math.max(dt, 0.001) / 500, -0.35, 0.35),
        0.06,
      );
      v.pg = v.gy;
      v.rl = lerp(v.rl || 0, m.heli ? clamp((-v.vx * s + v.vy * c) / 900, -0.35, 0.35) : (v.st || 0) * 0.75, 0.07);
    }
    g.rotation.order = 'YZX';
    g.rotation.set(v.rl || 0, -v.a, v.pt || 0);
    const vf = v.f || (m.rail ? Math.hypot(v.vx, v.vy) : 0),
      acc = (vf - (o.pf || 0)) / Math.max(dt, 0.004);
    o.pf = vf;
    if (!m.bike && !m.boat && !m.fly && !m.rail && !v.dead) {
      o.sq = lerp(o.sq || 0, clamp(acc / 9000, -0.045, 0.045), 0.12);
      o.ln = lerp(o.ln || 0, clamp((-(v.st || 0) * vf) / 7000, -0.07, 0.07), 0.12);
      o.b.rotation.set(o.ln, 0, o.sq);
      o.b.position.y = Math.sin(G.t * 22 + v.x) * clamp(Math.abs(vf) / 9000, 0, 0.06);
    }
    if (m.bike) g.rotation.x = (v.st || 0) * 0.5 * clamp(vf / 300, -1, 1) + (v.rl || 0) * 0.3;
    for (const w of o.w) {
      o.sp2 = (vf / w.r) * dt;
      w.rotation.y = w.f ? -(v.st || 0) * 0.5 : 0;
      w.rotation.z -= (vf / w.r) * dt;
    }
    if (o.r) {
      const on = (v === P.veh || v.d) && !v.dead;
      o.rs = lerp(o.rs || 0, on ? 1 : 0, 0.05);
      for (const q of o.r) {
        if (o.G.rot.ax === 'y') q.rotation.y += o.rs * dt * 34;
        else q.rotation.x += o.rs * dt * 38;
      }
      for (const q of o.ds) q.visible = o.rs > 0.4;
    }
    const M = vmats(),
      on = night > 0.25 && !v.dead && !(v.parked && !v.d);
    if (o.p.lampR) {
      const br = (v === P.veh ? v.hb || (v.thr < 0 && vf > 20) : v.d && v.thr < -0.2) && !v.dead;
      if (!v.dead) o.p.lampR.material = br ? M.lampB : M.lampR;
    }
    if (on && d < 1700) {
      const L = m.l * 0.5;
      for (const q of m.bike ? [0] : [-0.36, 0.36]) {
        const x = v.x + c * L - s * m.w * q,
          y = v.y + s * L + c * m.w * q,
          h = g.position.y + m.top * 0.38;
        const f = clamp(((CAM.px - x) * c + (CAM.pz - y) * s) / Math.max(1, dist(CAM.px, CAM.pz, x, y)), 0, 1);
        if (!m.rail) pxAdd(FXP.a, x, h, y, 9 + f * 34, 1, 0.92, 0.72, (0.2 + f * 0.75) * night);
        const x2 = v.x - c * L - s * m.w * q,
          y2 = v.y - s * L + c * m.w * q;
        pxAdd(FXP.a, x2, h, y2, 9, 1, 0.05, 0.03, 0.7 * night);
      }
      if (!m.boat && !m.fly)
        poolAt(v.x + c * (L + 76), v.y + s * (L + 76), v.gy + 0.9, 230, 130, -v.a, 1, 0.9, 0.68, 0.75 * night);
    }
    if (v.siren && !v.dead) {
      const k = Math.floor(G.t * 7) % 2;
      pxAdd(
        FXP.a,
        v.x - s * (k ? -6 : 6),
        g.position.y + m.top + 5,
        v.y + c * (k ? -6 : 6),
        64,
        k ? 1 : 0.1,
        0.08,
        k ? 0.08 : 1,
        0.95,
      );
      poolAt(v.x, v.y, v.gy + 1, 240, 240, 0, k ? 1 : 0.05, 0.03, k ? 0.03 : 1, 0.3);
    }
    // driver
    const want = !v.dead && (v === P.veh || (v.d && d < (Q().drv || 0)) || (m.bike && v.d)) && o.G.seat && !m.rail;
    if (want) {
      const L =
        v === P.veh
          ? P.who
          : v.rider ||
            (v.cop
              ? v.m === 'police'
                ? 'cop1'
                : v.m === 'federal'
                  ? 'cop2'
                  : 'cop3'
              : v.foe
                ? 'thug2'
                : 'civ' + (Math.abs(Math.round(v.sd || (v.sd = rint(1, 900)))) % 14));
      if (o.dr && o.dr.L !== L) {
        o.b.remove(o.dr.g);
        (POOL3[o.dr.L] = POOL3[o.dr.L] || []).push(o.dr);
        o.dr = null;
      }
      if (!o.dr) {
        const p = POOL3[L];
        o.dr = p && p.length ? p.pop() : newChar(L);
        o.dr.g.position.set(0, 0, 0);
        o.b.add(o.dr.g);
        o.dr.g.rotation.set(0, PI / 2, 0);
      }
      const S = o.G.seat,
        st = o.G.stand ? 'air' : m.bike ? 'bike' : 'sit';
      o.dr.g.position.set(S[0] * U, (S[1] - (st === 'sit' ? 0.44 : st === 'bike' ? 0.72 : 0)) * U, S[2] * U);
      o.dr.pose(
        {
          st,
          t: G.t,
          sp: 0,
          talk: (v === P.veh && DLG.cur && DLG.cur.w === P.who) || (v === P.veh && G.speaker === P.who),
        },
        dt,
      );
      o.dr.g.visible = !(v === P.veh && CAM.view === 2 && !DLG.cut);
    } else if (o.dr) {
      o.b.remove(o.dr.g);
      (POOL3[o.dr.L] = POOL3[o.dr.L] || []).push(o.dr);
      o.dr = null;
    }
    if (o.G.stand && v === P.veh && rnd() < 0.8)
      for (const q of [-1, 1])
        part(v.x - c * 4 - s * q * 2.4, v.y - s * 4 + c * q * 2.4, {
          abs: v.gy + 10,
          c: pick(['#ffb800', '#7fd8ff', '#fff']),
          r: 3,
          l: 0.25,
          vz: -120,
          glow: 1,
        });
    g.visible = !(v === P.veh && CAM.view === 2 && !m.bike && !m.open && !DLG.cut && o.hood);
  }
  sweep(OB.veh, live, (o) => {
    SC.remove(o.g);
    if (o.dr) {
      o.b.remove(o.dr.g);
      (POOL3[o.dr.L] = POOL3[o.dr.L] || []).push(o.dr);
    }
  });
}
function syncPed(dt) {
  const live = new Set(),
    R = Q().drv ? 1500 : 900;
  for (const p of PED) {
    if (p.hid) continue;
    const d = dist(p.x, p.y, CAM.px, CAM.pz);
    p.gy = p.jz || groundH(p.x, p.y);
    if (d > R || (d > 200 && !inView(p.x, p.y, 90))) continue;
    live.add(p);
    let o = OB.ped.get(p);
    if (!o || o.L !== p.look) {
      if (o) putChar(o);
      o = getChar(LOOKS[p.look] ? p.look : 'civ0');
      o.g.scale.setScalar(p.boss ? 1.22 : 1);
      OB.ped.set(p, o);
    }
    const g = o.g;
    const dy = p.gy;
    g.position.set(p.x, o.gyy === undefined || Math.abs(o.gyy - dy) > 40 ? dy : lerp(o.gyy, dy, 0.4), p.y);
    o.gyy = g.position.y;
    const cur = PI / 2 - g.rotation.y;
    g.rotation.y -= angDiff(cur, p.a) * (1 - Math.exp(-dt * 11));
    const aimP =
      (p.pose === 'a' ||
        p.fired > 0 ||
        (p.kind === 'foe' && !p.guard && !p.wait && !p.leave && p.wp !== 'fists' && p.wp !== 'chancla')) &&
      !p.dead;
    const sp = p.moving ? (p.st === 'flee' ? 165 : p.sp || 60) : 0;
    let st =
      p.dead || p.down > 0
        ? 'down'
        : p.mel > 0
          ? p.wp === 'chancla'
            ? 'throw'
            : 'melee'
          : p.pose === 'u'
            ? 'panic'
            : p.dance
              ? 'dance'
              : p.moving
                ? 'walk'
                : 'idle';
    const near = d < 700;
    const w = p.kind === 'foe' && !p.dead ? p.wp : p.kind === 'ally' ? 'pistol' : null;
    if (near) o.weapon(w === 'fists' ? null : w);
    const talk = p.cast
      ? G.speaker === p.cast
      : p.st === 'talk' || (p.kind === 'ally' && DLG.cur && DLG.cur.w === p.look);
    if (near || (G.fr + o.g.id) % 3 === 0)
      o.pose(
        {
          st,
          wk: p.wk * 0.72,
          sp: sp * 1.1,
          aim: aimP && st !== 'down' ? (w === 'pistol' ? 'one' : 'two') : 0,
          k: 1 - clamp(p.mel / 0.24, 0, 1),
          t: G.t,
          ph: (p.x + p.sp) % 6,
          talk,
          gest: p.cast && talk,
        },
        near ? dt : dt * 3,
      );
    if (p.dead) g.visible = p.dt < 8.4 || Math.floor(p.dt * 10) % 2 === 0;
    if (p.shot > 0) pxAdd(FXP.a, p.x, p.gy + 18, p.y, 26, 1, 0.8, 0.6, 0.6);
    if (p.guard && !p.alert && d < 900) {
      poolAt(
        p.x + Math.cos(p.a) * 85,
        p.y + Math.sin(p.a) * 85,
        p.gy + 1.2,
        200,
        130,
        -p.a,
        1,
        p.sus > 0.15 ? 0.15 : 0.75,
        p.sus > 0.15 ? 0.1 : 0.2,
        0.5,
      );
    }
  }
  sweep(OB.ped, live, putChar);
  // player on foot
  if (G.state === 'play' && !P.veh && !G.hideP) {
    if (!PLC || PLC.L !== P.who) {
      if (PLC) putChar(PLC);
      PLC = getChar(P.who);
    }
    const g = PLC.g,
      cut2 = DLG.cut;
    g.visible =
      !(CAM.view === 2 && !cut2) &&
      !(P.inv > 0 && !cut2 && !P.dead && P.inv < 2.9 && Math.floor(G.t * 12) % 2 === 0 && P.inv > 1.6);
    const wet = P.wet;
    g.position.set(P.x, (wet ? -17 : P.gy) + (P.jz || 0), P.y);
    const face = CAM.ads && !cut2 ? P.aim : P.a;
    g.rotation.y -= angDiff(PI / 2 - g.rotation.y, face) * (1 - Math.exp(-dt * 16));
    const aim = !wet && !P.dead && (P.fired > 0 || MOUSE.rdown) && !WPN[P.wp].mel && !cut2;
    PLC.weapon(cut2 || P.wp === 'fists' || wet ? null : P.wp);
    PLC.pose(
      {
        st:
          P.dead || P.down > 0
            ? 'down'
            : wet
              ? 'swim'
              : (P.jz || 0) > 1.5
                ? 'air'
                : P.mel > 0
                  ? 'melee'
                  : P.moving && !cut2
                    ? 'walk'
                    : 'idle',
        k: 1 - clamp(P.mel / 0.22, 0, 1),
        wk: P.wk * 0.72,
        sp: Math.hypot(P.vx, P.vy) * 1.15,
        aim: aim && P.mel <= 0 ? (P.wp === 'pistol' || (WPN[P.wp].thr && P.wp !== 'rocket') ? 'one' : 'two') : 0,
        pitch: clamp(-CAM.pitch * 0.8, -0.7, 0.7),
        t: G.t,
        talk: (DLG.cur && DLG.cur.w === P.who) || (cut2 && G.speaker === P.who),
        gest: cut2 && G.speaker === P.who,
      },
      dt,
    );
    if (P.shot > 0) pxAdd(FXP.a, P.x, P.gy + 18, P.y, 26, 1, 0.2, 0.25, 0.6);
  } else if (PLC) {
    putChar(PLC);
    PLC = null;
  }
}
function poolAt(x, y, h, sx, sz, ry, r, g, b, a) {
  const p = FXP.pool;
  if (p.count >= 259) return;
  const i = p.count++,
    k = i * 16,
    m = p.instanceMatrix.array,
    c = Math.cos(ry),
    s = Math.sin(ry);
  m[k] = c * sx;
  m[k + 1] = 0;
  m[k + 2] = -s * sx;
  m[k + 3] = 0;
  m[k + 4] = 0;
  m[k + 5] = 1;
  m[k + 6] = 0;
  m[k + 7] = 0;
  m[k + 8] = s * sz;
  m[k + 9] = 0;
  m[k + 10] = c * sz;
  m[k + 11] = 0;
  m[k + 12] = x;
  m[k + 13] = h;
  m[k + 14] = y;
  m[k + 15] = 1;
  poolC.setRGB(r * a, g * a, b * a);
  p.setColorAt(i, poolC);
}
let poolC = null;
function syncThings(dt, night) {
  const lp = new Set();
  for (const t of M.props) {
    if (t.dead || dist(t.x, t.y, CAM.px, CAM.pz) > 1800) continue;
    lp.add(t);
    let o = OB.prop.get(t);
    if (!o) {
      if (t.k === 'card') {
        o = new THREE.Mesh(W3.cg || (W3.cg = new THREE.PlaneGeometry(12, 18)), cardMat(t.ic || '🥑', t.c || '#ff2a85'));
      } else {
        const G2 = propGeo(t.k);
        o = new THREE.Mesh(G2.g, G2.m);
        o.castShadow = true;
        o.receiveShadow = true;
      }
      SC.add(o);
      OB.prop.set(t, o);
      t.gy = groundH(t.x, t.y);
    }
    const card = t.k === 'card';
    o.position.set(
      t.x,
      t.gy + (card ? 20 + Math.sin(G.t * 2.6 + t.x) * 2 : t.k === 'pinata' ? 10 + Math.sin(G.t * 2 + t.x) * 3 : 0),
      t.y,
    );
    if (card) {
      o.rotation.y = G.t * 1.9;
      pxAdd(FXP.a, t.x, t.gy + 20, t.y, 52, 1, 0.72, 0.2, 0.35);
      poolAt(t.x, t.y, t.gy + 1, 60, 60, 0, 1, 0.7, 0.2, 0.4);
    } else o.rotation.y = (t.x * 0.1) % 0.6;
    if (t.shot > 0) {
      t.shot -= dt;
      pxAdd(FXP.a, t.x, t.gy + 20, t.y, 60, 1, 0.9, 0.7, 0.5);
    }
    if (t.k === 'speaker') o.scale.setScalar(1 + Math.sin(G.t * 18) * 0.02);
  }
  sweep(OB.prop, lp, (o) => SC.remove(o));
  const lk = new Set();
  for (const k of PICKS) {
    lk.add(k);
    let o = OB.pick.get(k);
    if (!o) {
      o = new THREE.Mesh(pickGeo(k.k), W3.pm);
      o.castShadow = true;
      SC.add(o);
      OB.pick.set(k, o);
      k.gy = groundH(k.x, k.y);
    }
    o.position.set(k.x, k.gy + 5 + Math.sin(G.t * 3 + k.x) * 1.4, k.y);
    o.rotation.y = G.t * 2;
    pxAdd(FXP.a, k.x, k.gy + 9, k.y, 24, 1, 0.9, 0.5, 0.3);
  }
  sweep(OB.pick, lk, (o) => SC.remove(o));
  const lm = new Set();
  if (G.state === 'play' && !DLG.cut)
    for (const m of G.marks || []) {
      const key = Math.round(m.x) + '_' + Math.round(m.y) + m.ic;
      lm.add(key);
      let o = OB.mark.get(key);
      if (!o) {
        o = new THREE.Group();
        const card = new THREE.Mesh(W3.cg || (W3.cg = new THREE.PlaneGeometry(12, 18)), cardMat(m.ic || '★', m.c));
        card.scale.setScalar(1.5);
        const col = new THREE.Color(...lin(m.c));
        const cy = new THREE.CylinderGeometry(1, 1, 1, 36, 1, true);
        const beam = new THREE.Mesh(
          cy,
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.22,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          }),
        );
        const tall = new THREE.Mesh(
          cy,
          new THREE.MeshBasicMaterial({
            color: col,
            transparent: true,
            opacity: 0.1,
            side: THREE.DoubleSide,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
            fog: false,
          }),
        );
        o.add(card);
        o.add(beam);
        o.add(tall);
        o.q = [card, beam, tall];
        SC.add(o);
        OB.mark.set(key, o);
      }
      const wet = rawWater(m.x, m.y) && !roadAt(m.x, m.y, 4),
        h = wet ? -4 : groundH(clamp(m.x, 1, W - 1), clamp(m.y, 1, H - 1));
      const v = P.veh && VM[P.veh.m].fly ? P.veh.gy - 20 : h;
      o.position.set(m.x, h, m.y);
      const [c, b, t] = o.q;
      const far = clamp(dist(m.x, m.y, CAM.px, CAM.pz) / 260, 1, 7);
      c.position.y = Math.max(46, v - h + 46) + Math.sin(G.t * 2) * 3;
      c.rotation.y = G.t * 1.4;
      c.scale.setScalar(1.5 * far);
      b.scale.set(m.r * 0.8, 14, m.r * 0.8);
      b.position.y = 7;
      t.scale.set(5 * Math.sqrt(far), 700, 5 * Math.sqrt(far));
      t.position.y = 350;
      poolAt(m.x, m.y, h + 1, m.r * 3, m.r * 3, 0, ...lin(m.c), 0.55);
    }
  sweep(OB.mark, lm, (o) => {
    SC.remove(o);
    o.q[1].geometry.dispose();
  });
  // bullets
  const lb = new Set(),
    tr = FXP.tr.geometry.attributes.position.array;
  let ti = 0;
  for (const b of BUL) {
    if (b.hh === undefined) {
      const src =
        b.own === 'p'
          ? P.veh
            ? P.veh.gy + (VM[P.veh.m].fly ? 4 : 14)
            : (P.gy || 0) + (P.jz || 0) + 20
          : b.z > 30
            ? 0
            : groundH(clamp(b.x, 1, W - 1), clamp(b.y, 1, H - 1)) + 19;
      b.hh = src;
      const tg =
          b.own === 'p'
            ? P.lock
              ? (P.lock.gy || 0) + (P.lock.m ? 12 : 17)
              : AIM.h
            : P.veh
              ? P.veh.gy + 10
              : (P.gy || 0) + 17,
        D2 =
          b.own === 'p' && !P.lock
            ? Math.max(60, AIM.d)
            : Math.max(
                60,
                dist(b.x, b.y, P.lock && b.own === 'p' ? P.lock.x : P.x, P.lock && b.own === 'p' ? P.lock.y : P.y),
              );
      b.vh2 = ((tg - src) / D2) * Math.hypot(b.vx, b.vy);
    }
    b.hh += b.vh2 * G.dt;
    const s = Math.hypot(b.vx, b.vy) || 1;
    if (!b.k) {
      if (ti < 200) {
        tr[ti * 6] = b.x;
        tr[ti * 6 + 1] = b.hh;
        tr[ti * 6 + 2] = b.y;
        tr[ti * 6 + 3] = b.x - (b.vx / s) * 20;
        tr[ti * 6 + 4] = b.hh - (b.vh2 / s) * 20;
        tr[ti * 6 + 5] = b.y - (b.vy / s) * 20;
        ti++;
      }
      pxAdd(FXP.a, b.x, b.hh, b.y, 5, 1, 0.85, 0.5, 0.9);
      continue;
    }
    lb.add(b);
    let o = OB.bul.get(b);
    if (!o) {
      o = new THREE.Group();
      const m = weaponMesh(b.k === 'rocket' ? 'pistol' : b.k);
      if (b.k === 'rocket') {
        const q = new GB();
        q.color(lin('#c62f2f')).loft(
          [
            { c: [-7, 0, 0], rx: 1.6, rz: 1.6 },
            { c: [4, 0, 0], rx: 2, rz: 2 },
            { c: [9, 0, 0], rx: 0.2, rz: 0.2 },
          ],
          10,
          { ax: 'x', cap: 1 },
        );
        for (let i = 0; i < 4; i++) q.with(M4.rx((i * PI) / 2), () => q.box(-6, 2.4, 0, 4, 3, 0.4));
        m.geometry = q.geo();
      } else {
        m.position.set(0, b.k === 'chancla' ? 0 : 1, 0);
        m.scale.setScalar(b.k === 'chancla' ? 1.6 : 1.3);
      }
      o.add(m);
      SC.add(o);
      OB.bul.set(b, o);
    }
    const arc = b.k === 'elote' || b.k === 'molotov' ? Math.sin(clamp(1 - b.l / b.l0, 0, 1) * PI) * 42 : 0;
    const gh = groundH(clamp(b.x, 1, W - 1), clamp(b.y, 1, H - 1));
    b.sh =
      b.k === 'elote' || b.k === 'molotov' ? lerp(gh + 2, b.hh, clamp(b.l / b.l0, 0, 1)) + arc : Math.max(gh + 4, b.hh);
    o.position.set(b.x, b.sh, b.y);
    if (b.k === 'rocket') o.rotation.set(0, -Math.atan2(b.vy, b.vx), 0);
    else o.rotation.set(G.t * 4, G.t * (b.k === 'chancla' ? 21 : 9), G.t * 3);
    if (b.k === 'chancla' && rnd() < 0.5) part(b.x, b.y, { abs: b.sh, c: '#ff8fc0', r: 2, l: 0.25, a: 0.5 });
  }
  FXP.tr.geometry.setDrawRange(0, ti * 2);
  FXP.tr.geometry.attributes.position.needsUpdate = true;
  sweep(OB.bul, lb, (o) => SC.remove(o));
}
function syncFx(dt, night) {
  for (const p of PRT) {
    if (p.gh === undefined)
      p.gh = p.abs !== undefined ? p.abs : Math.max(-4, groundH(clamp(p.x, 1, W - 1), clamp(p.y, 1, H - 1))) + 1;
    if (p.txt) continue;
    const u = 1 - p.t / p.l,
      c = hx(p.c),
      s = p.r * (p.glow ? 3.4 : 2.1) * (p.r > 5 ? 1.15 : 0.8);
    if (p.glow)
      pxAdd(FXP.a, p.x, p.gh + p.z * 0.62, p.y, s, Math.min(1, c[0] + 0.1), c[1], c[2], Math.min(1, u * 1.3) * p.a);
    else
      pxAdd(
        FXP.n,
        p.x,
        p.gh + p.z * 0.62 + (p.r > 5 ? 3 : 0),
        p.y,
        s,
        c[0],
        c[1],
        c[2],
        u * p.a * (p.r > 6 ? 0.62 : 1),
      );
  }
  for (const f of FIRES) {
    const h = f.gh === undefined ? (f.gh = groundH(f.x, f.y)) : f.gh;
    for (let i = 0; i < 7; i++) {
      const a = h2(i, f.x | 0) * TAU,
        q = h2(i, f.y | 0) * f.r * 0.7,
        ph = (G.t * 1.7 + i * 0.37) % 1;
      pxAdd(
        FXP.a,
        f.x + Math.cos(a) * q,
        h + ph * 30 + 2,
        f.y + Math.sin(a) * q,
        30 * (1 - ph) + 8,
        1,
        0.42 * (1 - ph) + 0.12,
        0.06,
        0.75 * (1 - ph),
      );
      if (i < 3)
        pxAdd(
          FXP.n,
          f.x + Math.cos(a) * q * 0.6,
          h + 30 + ph * 46,
          f.y + Math.sin(a) * q * 0.6,
          26 + ph * 34,
          0.02,
          0.018,
          0.018,
          0.34 * (1 - ph),
        );
    }
    poolAt(f.x, f.y, h + 1, f.r * 4, f.r * 4, 0, 1, 0.45, 0.12, 0.6);
  }
  FXP.ring.forEach((m, i) => {
    const r = RING[i];
    m.visible = !!r;
    if (r) {
      if (r.gh === undefined) r.gh = groundH(clamp(r.x, 1, W - 1), clamp(r.y, 1, H - 1));
      m.position.set(r.x, r.gh + 3, r.y);
      const s = r.r * smooth(0, 1, r.t) + 1;
      m.scale.set(s, 1, s);
      m.material.opacity = (1 - r.t) * 0.8;
    }
  });
  const n = Math.min(520, SKID.length);
  FXP.skid.count = n;
  const a = FXP.skid.instanceMatrix.array;
  for (let i = 0; i < n; i++) {
    const s = SKID[i];
    if (s.gh === undefined) s.gh = groundH(clamp(s.x, 1, W - 1), clamp(s.y, 1, H - 1)) + 0.55;
    setInst2(a, i, s.x, s.gh, s.y, -s.a, 11, 3);
  }
  FXP.skid.instanceMatrix.needsUpdate = true;
  // lamps
  if (night > 0.12) {
    const L = [];
    const cx = CAM.px,
      cz = CAM.pz;
    for (const l of LAMPS) {
      const d = dist(l.x, l.y, cx, cz);
      if (d > 1500) continue;
      if (l.gy === undefined) {
        l.gy = groundH(l.x, l.y);
        const i = roadInfo(l.x, l.y);
        const a2 = i ? N[i.e.a] : l,
          b = i ? N[i.e.b] : l,
          u = i ? clamp(((l.x - a2.x) * (b.x - a2.x) + (l.y - a2.y) * (b.y - a2.y)) / i.e.len ** 2, 0, 1) : 0;
        const ang = Math.atan2(lerp(a2.y, b.y, u) - l.y, lerp(a2.x, b.x, u) - l.x);
        l.hx = l.x + Math.cos(ang) * 12;
        l.hy = l.y + Math.sin(ang) * 12;
      }
      L.push([d, l]);
      pxAdd(FXP.a, l.hx, l.gy + 63, l.hy, 44, 1, 0.72, 0.36, 0.62 * night);
      if (d < 1100) poolAt(l.hx, l.hy, l.gy + 0.7, 210, 210, 0, 1, 0.66, 0.32, 0.5 * night);
    }
    L.sort((a2, b) => a2[0] - b[0]);
    W3.lp.forEach((p, i) => {
      const q = i < Q().lamps && L[i];
      p.intensity = q ? 2.6 * night * (1 - smooth(500, 800, q[0])) : 0;
      if (q) p.position.set(q[1].hx, q[1].gy + 58, q[1].hy);
    });
    for (const s of SHOPLIST)
      if (dist(s.x, s.y, cx, cz) < 900)
        poolAt(s.x, s.y + 14, groundH(s.x, s.y + 14) + 0.8, 130, 110, 0, 1, 0.45, 0.6, 0.5 * night);
  } else W3.lp.forEach((p) => (p.intensity = 0));
  if (W3.light && night > 0.1) {
    const a2 = G.rt * 0.7,
      l = W3.light;
    pxAdd(FXP.a, l[0], l[1], l[2], 200, 1, 0.9, 0.6, 0.8 * night);
    for (let i = 1; i < 9; i++)
      pxAdd(
        FXP.a,
        l[0] + Math.cos(a2) * i * 70,
        l[1] - i * 4,
        l[2] + Math.sin(a2) * i * 70,
        60 + i * 18,
        1,
        0.9,
        0.6,
        0.1 * night,
      );
  }
  if (Q().flies) {
    const jg = fs(F.jungle, clamp(CAM.x, 1, W - 1), clamp(CAM.y, 1, H - 1)) > 0;
    if (jg)
      for (let i = 0; i < 70; i++) {
        const x = CAM.x + Math.sin(i * 7.1 + G.rt * 0.2) * 260,
          y = CAM.y + Math.cos(i * 5.3 + G.rt * 0.17) * 260;
        pxAdd(
          FXP.a,
          x,
          groundH(clamp(x, 1, W - 1), clamp(y, 1, H - 1)) + 12 + Math.sin(G.rt + i) * 8 + (i % 7) * 4,
          y,
          night > 0.3 ? 5 : 3,
          0.8,
          1,
          night > 0.3 ? 0.3 : 0.7,
          (0.4 + 0.5 * Math.sin(G.rt * 3 + i * 2)) * (night > 0.3 ? 1 : 0.4),
        );
      }
  }
  // muzzle/explosion light
  let k = 0,
    lx = 0,
    ly = 0,
    lh = 0;
  for (const r of RING)
    if (1 - r.t > k) {
      k = 1 - r.t;
      lx = r.x;
      ly = r.y;
      lh = (r.gh || 0) + 40;
    }
  if (k === 0 && FIRES.length) {
    const f = FIRES[0];
    k = 0.4 + Math.sin(G.rt * 20) * 0.06;
    lx = f.x;
    ly = f.y;
    lh = (f.gh || 0) + 26;
  }
  if (k === 0 && P.fired > 0.24) {
    k = 0.32;
    lx = P.x + Math.cos(P.fa) * 20;
    ly = P.y + Math.sin(P.fa) * 20;
    lh = (P.gy || 0) + 22;
  }
  W3.fl.intensity = k * 7;
  W3.fl.position.set(lx, lh, ly);
  const v = P.veh,
    hl = W3.hl;
  if (v && night > 0.12 && !VM[v.m].boat && G.state === 'play') {
    hl.intensity = 11 * night;
    const c = Math.cos(v.a),
      s = Math.sin(v.a),
      L = VM[v.m].l * 0.5;
    hl.position.set(v.x + c * L, v.gy + 12, v.y + s * L);
    hl.target.position.set(v.x + c * (L + 200), v.gy - 6, v.y + s * (L + 200));
  } else hl.intensity = 0;
  const snow = CAM.y < 1700 && Q().weather && G.state === 'play',
    rn = FXP.rain,
    cnt = snow ? Math.round(620 * Math.min(1, Q().part)) : Math.round(860 * WX.a * Math.min(1, Q().part));
  rn.visible = cnt > 0;
  if (cnt) {
    const a3 = rn.geometry.attributes.position.array;
    const sp = snow ? 26 : 420,
      ln = snow ? 0.7 : 9;
    for (let i = 0; i < cnt; i++) {
      const R = 230,
        x =
          CAM.px +
          ((((h2(i, 1) * R * 2 + (snow ? Math.sin(G.rt + i) * 8 : -G.rt * 20) - CAM.px) % (R * 2)) + R * 2) % (R * 2)) -
          R,
        z = CAM.pz + ((((h2(i, 2) * R * 2 - CAM.pz) % (R * 2)) + R * 2) % (R * 2)) - R,
        y = CAM.py + 120 - ((h2(i, 3) * 240 + G.rt * sp * (0.8 + h2(i, 4) * 0.4)) % 240);
      a3[i * 6] = x;
      a3[i * 6 + 1] = y;
      a3[i * 6 + 2] = z;
      a3[i * 6 + 3] = x + (snow ? 0.7 : 1);
      a3[i * 6 + 4] = y + ln;
      a3[i * 6 + 5] = z;
    }
    rn.material.opacity = snow ? 0.9 : 0.34;
    rn.geometry.setDrawRange(0, cnt * 2);
    rn.geometry.attributes.position.needsUpdate = true;
  }
}
function setInst2(a, i, x, y, z, ry, sx, sz) {
  const k = i * 16,
    c = Math.cos(ry),
    s = Math.sin(ry);
  a[k] = c * sx;
  a[k + 1] = 0;
  a[k + 2] = -s * sx;
  a[k + 3] = 0;
  a[k + 4] = 0;
  a[k + 5] = 1;
  a[k + 6] = 0;
  a[k + 7] = 0;
  a[k + 8] = s * sz;
  a[k + 9] = 0;
  a[k + 10] = c * sz;
  a[k + 11] = 0;
  a[k + 12] = x;
  a[k + 13] = y;
  a[k + 14] = z;
  a[k + 15] = 1;
}
