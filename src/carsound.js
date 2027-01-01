'use strict';
/* =====================================================================
   CAR SOUNDS: engines built firing by firing from each car's cylinder count, tyres, horns, alarms, doors, glass and metal.
   ===================================================================== */
const ENGBASE = 2000; // revs the engine recordings are made at
const engBuf = {};
/* one loop of engine: 16 four-stroke cycles, each cylinder a slightly different bang */
function engineBuf(k) {
  const [cyl, , red, growl] = HND[k].snd,
    key = cyl + '/' + growl + '/' + (red > 6400 ? 1 : 0);
  if (engBuf[key]) return engBuf[key];
  const c = AU.ctx,
    sr = c.sampleRate,
    cyc = Math.round((120 / ENGBASE) * sr),
    N = cyc * 16,
    b = c.createBuffer(1, N, sr),
    d = b.getChannelData(0),
    r = mulberry(cyl * 97 + Math.round(growl * 31)),
    amp = [],
    off = [];
  for (let i = 0; i < cyl; i++) {
    amp.push(1 - 0.35 * growl * r());
    // a V8 with a cross-plane crank fires unevenly on each side: that is the burble
    off.push(cyl === 8 ? (i % 4 === 1 ? 0.16 : i % 4 === 2 ? -0.1 : 0) * growl : cyl === 3 ? 0.03 * (i - 1) : 0);
  }
  const body = 62 + 260 / (cyl + 1) + (red > 6400 ? 45 : 0),
    len = Math.round(sr * 0.03);
  for (let q = 0; q < 16; q++)
    for (let i = 0; i < cyl; i++) {
      const at = Math.round((q + (i + off[i]) / cyl) * cyc),
        a = amp[i] * (0.86 + r() * 0.28),
        f1 = body * (0.97 + r() * 0.06),
        ns = 0.25 + growl * 0.3;
      let lp = 0;
      for (let j = 0; j < len; j++) {
        const t = j / sr,
          e = Math.exp(-t * (cyl < 3 ? 95 : 130 + cyl * 9));
        lp += ((r() * 2 - 1) * ns - lp) * 0.35;
        d[(at + j + N) % N] += a * e * (Math.sin(2 * PI * f1 * t) + 0.45 * Math.sin(2 * PI * f1 * 2.7 * t) * e + lp * 1.3);
      }
    }
  let m = 0,
    dc = 0;
  for (let i = 0; i < N; i++) dc += d[i];
  dc /= N;
  for (let i = 0; i < N; i++) m = Math.max(m, Math.abs((d[i] -= dc)));
  for (let i = 0; i < N; i++) d[i] *= 0.8 / m;
  return (engBuf[key] = b);
}
const HORN = {
  // [notes in Hz, harshness]
  scooter: [[520], 1900],
  moto: [[440], 2100],
  atv: [[470], 2000],
  cart: [[700], 1600],
  bus: [[185, 233, 277], 1500],
  flatbed: [[155, 196, 233], 1400],
  float: [[262, 330, 392], 1700],
  tacotruck: [[311, 392], 1900],
  compact: [[466], 2300],
  clasico: [[392], 1900],
  combi: [[370], 1900],
  golfito: [[440, 554], 2300],
  exotico: [[415, 523], 2800],
  super: [[415, 523], 2800],
  humvee: [[220, 277], 1600],
  tank: [[110, 139, 165], 1000],
};
function hornOf(v, dur = 0.38) {
  const kind = v && v.mod && v.mod.horn;
  if (kind === 2) {
    // the old folk tune
    const q = [
      [67, 0],
      [67, 1],
      [67, 2],
      [72, 3],
      [76, 5.4],
      [67, 7],
      [67, 8],
      [67, 9],
      [72, 10],
      [76, 12.4],
    ];
    for (const [m, t] of q) for (const o of [0, 4]) tone(440 * Math.pow(2, (m + o - 69) / 12), t * 0.105, 0.13, { type: 'sawtooth', v: 0.07, lp: 2400 });
    return;
  }
  if (kind === 3) {
    [
      [64, 0],
      [67, 0.14],
      [72, 0.28],
      [71, 0.56],
      [72, 0.7],
    ].forEach(([m, t], i, a) => {
      const d = i === a.length - 1 ? 0.6 : 0.15;
      brass(m, t, d, 0.16);
      brass(m - 4, t, d, 0.1);
    });
    return;
  }
  if (kind === 4) {
    for (const [f, t] of [
      [430, 0],
      [390, 0.4],
    ])
      for (let i = 0; i < 7; i++) tone(f * (1 + 0.06 * (i % 2)), t + i * 0.045, 0.06, { type: 'sawtooth', v: 0.16, lp: 1500 });
    return;
  }
  const [n, lp] = kind === 1 ? [[155, 196, 233], 1400] : (v && HORN[v.m]) || [[392, 494], 2200];
  for (const f of n)
    for (const d of [1, 1.004]) tone(f * d, 0, dur, { type: 'sawtooth', v: 0.1 / Math.sqrt(n.length), at: 0.02, lp });
}
/* recordings from models/sounds; anything still loading falls back to the made-up sound */
const REC = {};
const RECS = 'bump_1 bump_2 bump_3 crash_1 crash_2 door_close door_open engine_high_loop engine_idle_loop engine_idle_v8_loop engine_low_loop engine_start_1 engine_start_2 engine_start_fail engine_start_v8 garage_door_close garage_door_open gear_shift hotwire_spark_1 hotwire_spark_2 skid_1 skid_2 trunk_close trunk_open'
  .split(' ')
  .map((n) => 'cars/' + n)
  .concat(['glass/window_break', 'glass/crack_1', 'glass/crack_2', 'glass/crack_3', 'people/man_scream_fall', 'people/man_scream_2', 'world/chicken', 'weapons/explosion_1']);
function recLoad() {
  const l = new THREE.FileLoader();
  l.setResponseType('arraybuffer');
  for (const n of RECS)
    l.load(
      'models/sounds/' + n + '.ogg',
      (b) => AU.ctx.decodeAudioData(b.slice(0), (d) => (REC[n.split('/')[1]] = d), () => {}),
      undefined,
      () => {},
    );
}
/* play a recording: volume, speed, delay, seconds. Returns false if it is not there */
function rec(n, v = 1, rate = 1, t0 = 0, dur) {
  if (Array.isArray(n)) n = pick(n);
  const b = REC[n];
  if (!b || !AU.ok) return false;
  const s = AU.ctx.createBufferSource(),
    g = AU.ctx.createGain(),
    t = AU.ctx.currentTime + t0;
  s.buffer = b;
  s.playbackRate.value = rate * rnd(0.95, 1.05);
  g.gain.value = v;
  if (dur) {
    g.gain.setValueAtTime(v, t + dur * 0.7);
    g.gain.linearRampToValueAtTime(0, t + dur);
  }
  s.connect(g);
  g.connect(AU.sfx);
  s.start(t);
  if (dur) s.stop(t + dur);
  return true;
}
const ring = (f, t, d, v) => {
  for (const [k, a] of [
    [1, 1],
    [2.76, 0.6],
    [5.4, 0.35],
    [8.9, 0.18],
  ])
    if (f * k < 18000) tone(f * k, t, d / (0.6 + k * 0.4), { type: 'sine', v: v * a });
};
Object.assign(SFX, {
  horn() {
    hornOf(P.veh);
  },
  hornLong(v) {
    hornOf(v, 2.4);
  },
  crash(v = 1) {
    if (v > 0.4 ? rec(['crash_1', 'crash_2'], 0.5 + v * 0.7, 1.12 - v * 0.25) : rec(['bump_1', 'bump_2', 'bump_3'], 0.3 + v)) v *= 0.45; // recording on top, synth body below
    // low body thump, folding sheet metal, then bits hitting the road
    tone(95, 0, 0.28, { to: 34, v: 0.75 * v });
    noise(0, 0.12, { f: 5200, fTo: 500, v: 0.85 * v });
    for (let i = 0; i < 2 + v * 5; i++)
      noise(0.02 + i * rnd(0.02, 0.05), rnd(0.05, 0.14), { ft: 'bandpass', f: rnd(500, 2600), q: rnd(3, 9), v: 0.6 * v });
    ring(rnd(210, 320), 0.01, 0.35, 0.1 * v);
    if (v > 0.35)
      for (let i = 0; i < v * 9; i++) {
        const t = 0.18 + rnd(0, 0.9) ** 1.3;
        ring(rnd(700, 2600), t, 0.13, 0.035 * v);
      }
  },
  scrape() {
    noise(0, 0.16, { ft: 'bandpass', f: rnd(1900, 3600), q: 5, v: 0.28 });
    noise(0, 0.14, { ft: 'bandpass', f: rnd(600, 900), q: 3, v: 0.2 });
  },
  glass() {
    if (rec('window_break', 1)) return void rec(['crack_1', 'crack_2', 'crack_3'], 0.6);
    noise(0, 0.07, { ft: 'highpass', f: 2600, v: 0.6 });
    noise(0.01, 0.35, { ft: 'highpass', f: 5200, v: 0.3 });
    for (let i = 0; i < 22; i++) tone(rnd(2600, 8800), 0.02 + rnd(0, 0.75) ** 1.7, rnd(0.03, 0.12), { type: 'sine', v: rnd(0.02, 0.07) });
  },
  doorOpen() {
    if (rec('door_open', 0.9)) return;
    noise(0, 0.03, { ft: 'bandpass', f: 2600, q: 3, v: 0.4 });
    noise(0.05, 0.04, { ft: 'bandpass', f: 1300, q: 3, v: 0.35 });
    tone(150, 0.05, 0.08, { to: 90, v: 0.16 });
  },
  doorShut() {
    if (rec('door_close', 1)) return;
    tone(105, 0, 0.17, { to: 46, v: 0.6 });
    noise(0, 0.09, { f: 1100, fTo: 200, v: 0.5 });
    noise(0.015, 0.03, { ft: 'bandpass', f: 2900, q: 4, v: 0.3 });
  },
  starter(v) {
    const big = v && HND[v.m] && HND[v.m].snd[0] >= 8;
    if (rec(big ? 'engine_start_v8' : ['engine_start_1', 'engine_start_2'], 0.75, v && VM[v.m].bike ? 1.6 : 1, 0, 1.9)) return;
    const n = rint(4, 7);
    for (let i = 0; i < n; i++) {
      tone(95 + i * 3, i * 0.085, 0.075, { type: 'sawtooth', to: 72, v: 0.13, lp: 900 });
      noise(i * 0.085, 0.06, { ft: 'bandpass', f: 1500, q: 2, v: 0.12 });
    }
    noise(n * 0.085, 0.4, { f: 520, fTo: 130, v: 0.5 });
  },
  crank() {
    if (rec('engine_start_fail', 0.8, 1, 0, 0.9)) return;
    for (let i = 0; i < 4; i++) tone(88 - i * 4, i * 0.09, 0.08, { type: 'sawtooth', to: 60, v: 0.12, lp: 800 });
  },
  spark() {
    if (rec(['hotwire_spark_1', 'hotwire_spark_2'], 0.6, 1, 0, 0.5)) return;
    for (let i = 0; i < 5; i++) noise(i * rnd(0.012, 0.03), 0.014, { ft: 'highpass', f: 5200, v: 0.35 });
  },
  clank() {
    ring(rnd(280, 720), 0, 0.28, 0.1);
    noise(0, 0.04, { ft: 'bandpass', f: 2200, q: 2, v: 0.3 });
  },
  pop() {
    noise(0, 0.07, { f: 2600, fTo: 300, v: 0.8 });
    noise(0.05, 0.9, { ft: 'highpass', f: 2500, v: 0.14 });
  },
  nitro() {
    noise(0, 1.1, { ft: 'bandpass', f: 1300, fTo: 5200, q: 1.2, v: 0.4 });
    tone(70, 0, 0.5, { to: 150, v: 0.4 });
  },
  wrench() {
    // air wrench
    for (let i = 0; i < 16; i++) {
      noise(i * 0.027, 0.02, { ft: 'bandpass', f: 2600, q: 2, v: 0.28 });
      tone(160 + i * 6, i * 0.027, 0.02, { type: 'square', v: 0.07 });
    }
    ring(900, 0.47, 0.2, 0.06);
  },
  shutter() {
    if (rec(G.garage ? 'garage_door_close' : 'garage_door_open', 0.7, 1.9, 0, 3.5)) return;
    for (let i = 0; i < 18; i++) noise(i * 0.05, 0.05, { ft: 'bandpass', f: 800 + (i % 3) * 300, q: 2, v: 0.22 });
    tone(70, 0.9, 0.2, { to: 40, v: 0.5 });
  },
  trunkOpen() {
    if (!rec('trunk_open', 0.9)) SFX.doorOpen();
  },
  trunkShut() {
    if (!rec('trunk_close', 1)) SFX.doorShut();
  },
  ding() {
    for (let i = 0; i < 3; i++) ring(1050, i * 0.5, 0.45, 0.05);
  },
  yeet() {
    // a slide whistle, a long scream and a very distant landing
    tone(500, 0, 0.35, { type: 'sine', to: 1900, v: 0.13 });
    if (rec('man_scream_fall', 0.8, 1, 0.1)) return;
    tone(760, 0.18, 2.3, { type: 'sawtooth', to: 190, v: 0.11, lp: 2400, lpTo: 500, vib: 0.05 });
    tone(1140, 0.18, 2, { type: 'triangle', to: 285, v: 0.06, vib: 0.05 });
    tone(80, 3, 0.18, { to: 40, v: 0.12 });
  },
  shout() {
    const f = pick([170, 190, 215, 260]);
    for (const [t, d, k, a] of [
      [0, 0.14, 1.25, 900],
      [0.17, 0.3, 1.5, 1400],
    ]) {
      tone(f * k, t, d, { type: 'sawtooth', to: f, v: 0.16, lp: a, vib: 0.02 });
      noise(t, d * 0.5, { ft: 'bandpass', f: a * 1.6, q: 3, v: 0.07 });
    }
  },
  chicken() {
    if (rec('chicken', 1)) return;
    for (const [t, d, f] of [
      [0, 0.07, 900],
      [0.14, 0.07, 940],
      [0.28, 0.07, 900],
      [0.44, 0.4, 1250],
    ])
      tone(f, t, d, { type: 'sawtooth', to: f * 0.72, v: 0.15, lp: 3200, vib: 0.03 });
  },
});

/* loops that follow cars: three engine voices, one tyre voice, wind, whine, alarms */
const CarSound = {
  v: [],
  curve(a) {
    const n = 513,
      c = new Float32Array(n);
    for (let i = 0; i < n; i++) c[i] = Math.tanh(((i * 2) / (n - 1) - 1) * a);
    return c;
  },
  init() {
    const c = AU.ctx,
      loop = (type, f, q, out) => {
        const s = c.createBufferSource(),
          b = c.createBiquadFilter(),
          g = c.createGain();
        s.buffer = AU.noise;
        s.loop = true;
        b.type = type;
        b.frequency.value = f;
        b.Q.value = q;
        g.gain.value = 0;
        s.connect(b);
        b.connect(g);
        g.connect(out || AU.sfx);
        s.start(0, Math.random());
        return { b, g, s };
      },
      osc = (type, f) => {
        const o = c.createOscillator(),
          g = c.createGain();
        o.type = type;
        o.frequency.value = f;
        g.gain.value = 0;
        o.connect(g);
        g.connect(AU.sfx);
        o.start();
        return { o, g };
      };
    for (let i = 0; i < 4; i++) {
      const f = c.createBiquadFilter(),
        w = c.createWaveShaper(),
        g = c.createGain(),
        p = c.createStereoPanner();
      f.type = 'lowpass';
      w.curve = this.curve(2.2);
      g.gain.value = 0;
      f.connect(w);
      w.connect(g);
      g.connect(p);
      p.connect(AU.sfx);
      const lay = {};
      for (const n of ['lo', 'hi']) {
        lay[n] = c.createGain();
        lay[n].gain.value = 0;
        lay[n].connect(f);
      }
      this.v.push({ f, w, g, p, lay, src: [], car: null, s: null });
    }
    this.wind = loop('lowpass', 420, 0.5);
    this.road = loop('bandpass', 190, 0.8);
    this.sq1 = loop('bandpass', 1050, 14);
    this.sq2 = loop('bandpass', 1630, 18);
    this.whine = osc('sine', 300);
    this.whine2 = osc('triangle', 600);
    this.turbo = osc('sine', 3000);
    this.al = 0;
    this.ok = 1;
    recLoad();
  },
  attach(o, v) {
    const c = AU.ctx;
    if (o.s) {
      o.s.stop();
      o.s.disconnect();
      o.s = null;
    }
    for (const q of o.src) {
      q.stop();
      q.disconnect();
    }
    o.src = [];
    o.car = v;
    if (!v || !HND[v.m].snd[0]) return;
    o.s = c.createBufferSource();
    o.s.buffer = engineBuf(v.m);
    o.s.loop = true;
    o.s.connect(o.f);
    o.s.start(0, Math.random() * 0.4);
    for (const [n, k] of [
      ['lo', HND[v.m].snd[0] >= 8 ? 'engine_idle_v8_loop' : 'engine_low_loop'],
      ['hi', 'engine_high_loop'],
    ]) {
      if (!REC[k]) continue;
      const q = c.createBufferSource();
      q.buffer = REC[k];
      q.loop = true;
      q.connect(o.lay[n]);
      q.start(0, Math.random());
      o.src.push(q);
    }
  },
  upd() {
    if (!this.ok) this.init();
    const t = AU.ctx.currentTime,
      S = (p, x, k = 0.05) => p.setTargetAtTime(x, t, k),
      play = G.state === 'play' && !G.paused && !G.modal,
      me = play && P.veh && HND[P.veh.m] && !VM[P.veh.m].boat && !VM[P.veh.m].fly ? P.veh : null,
      near = [];
    if (me) near.push([me, 0]);
    if (play)
      for (const v of VEH) {
        if (v === me || v.dead || v.gone || !(v.rpm > 0.05) || !HND[v.m] || VM[v.m].boat || VM[v.m].fly) continue;
        const d = dist(v.x, v.y, CAM.x, CAM.y);
        if (d < 620) near.push([v, d]);
      }
    near.sort((a, b) => a[1] - b[1]);
    near.length = Math.min(near.length, 4);
    for (const o of this.v) if (o.car && !near.some((q) => q[0] === o.car)) (S(o.g.gain, 0, 0.03), (o.car = null));
    for (const [v, d] of near) {
      let o = this.v.find((q) => q.car === v);
      if (!o) {
        o = this.v.find((q) => !q.car);
        if (!o) continue;
        this.attach(o, v);
      }
      const [cyl, idle, red, growl] = HND[v.m].snd;
      if (!cyl) continue;
      const rpm = Math.max(idle * (0.97 + 0.03 * Math.sin(G.t * 7 + v.x)), red * (v.rpm || 0)),
        load = v === me ? clamp(Math.abs(v.thr || 0) * (v.shift > 0 ? 0.2 : 1), 0, 1) : 0.35,
        u = rpm / red,
        race = modOf(v, 'engine') * 0.08,
        ax = v.x - CAM.x,
        ay = v.y - CAM.y,
        // other cars rise in pitch coming at you and fall going away
        dop = v === me || d < 20 ? 1 : clamp(1 - (v.vx * ax + v.vy * ay) / d / 5200, 0.85, 1.18);
      if (o.s) S(o.s.playbackRate, clamp((rpm / ENGBASE) * dop, 0.15, 5.5), 0.03);
      const real = VM[v.m].bike ? 0 : 0.5;
      S(o.lay.lo.gain, real * (1 - u) * 0.9);
      S(o.lay.hi.gain, real * u * (0.4 + 0.6 * load));
      o.src.forEach((q, i) => S(q.playbackRate, (i ? 0.55 + u * 0.75 : 0.8 + u * 1.1) * dop * (red > 7500 ? 1.12 : 1), 0.03));
      S(o.f.frequency, 260 + 2300 * u * (0.35 + 0.65 * load) + growl * 500 + race * 2500);
      const fade = v === me ? (G.fp || CAM.fp ? 0.85 : 1) : Math.pow(1 - d / 620, 2) * 0.75;
      S(o.g.gain, (v.rpm > 0.05 ? 1 : 0) * fade * (0.1 + growl * 0.07 + race) * (0.45 + 0.4 * u + 0.4 * load));
      S(o.p.pan, v === me ? 0 : clamp((-Math.sin(CAM.yaw) * ax + Math.cos(CAM.yaw) * ay) / Math.max(60, d), -0.8, 0.8));
    }
    const sp = me ? Math.hypot(me.vx, me.vy) : 0,
      open = me && VM[me.m].bike ? 1.7 : 1;
    S(this.wind.g.gain, Math.min(0.3, (sp / 900) ** 2 * 0.3 * open));
    S(this.wind.b.frequency, 300 + sp * 0.9);
    S(this.road.g.gain, me && !me.air ? Math.min(0.14, (sp / 700) * 0.12) : 0);
    // tyres: yours, or the loudest close one
    let sk = me ? me.skid || 0 : 0;
    if (play && !sk) for (const v of VEH) if (v.skid > 0.2) sk = Math.max(sk, v.skid * (1 - dist(v.x, v.y, CAM.x, CAM.y) / 400) * 0.6);
    sk = Math.max(0, sk);
    S(this.sq1.g.gain, sk * 0.9, 0.03);
    S(this.sq2.g.gain, sk * sk * 0.55, 0.03);
    S(this.sq1.b.frequency, 820 + sk * 330 + Math.sin(G.t * 31) * 45);
    S(this.sq2.b.frequency, 1380 + sk * 420 + Math.sin(G.t * 23) * 70);
    const ev = me && !HND[me.m].snd[0] ? sp / topOf(me) : 0;
    S(this.whine.g.gain, ev ? 0.02 + ev * 0.035 : 0);
    S(this.whine.o.frequency, 160 + ev * 1500);
    S(this.whine2.g.gain, ev * 0.018);
    S(this.whine2.o.frequency, 420 + ev * 3100);
    const tb = me && modOf(me, 'turbo') ? clamp(me.thr || 0, 0, 1) * (me.rpm || 0) : 0;
    S(this.turbo.g.gain, tb * 0.012, 0.15);
    S(this.turbo.o.frequency, 2200 + tb * 5200, 0.2);
    if (me && this.tb > 0.45 && tb < 0.2) noise(0, 0.22, { ft: 'bandpass', f: 4200, fTo: 1300, q: 1.5, v: 0.24 }); // blow-off
    this.tb = tb;
    if (play && t > this.al) {
      // car alarms: each car has its own pattern
      const v = VEH.filter((q) => q.alarm > 0 && !q.dead).sort((a, b) => dist(a.x, a.y, CAM.x, CAM.y) - dist(b.x, b.y, CAM.x, CAM.y))[0];
      this.al = t + 0.42;
      if (v) sfxAt('alarm', v.x, v.y, v, Math.floor(t / 2.4) + (v.id || 0));
    }
  },
};
SFX.alarm = (v, n) => {
  const k = (n + v.m.length) % 4;
  if (k === 0) tone(620, 0, 0.4, { type: 'square', to: 1500, v: 0.11, lp: 3200 });
  else if (k === 1) {
    tone(1180, 0, 0.19, { type: 'square', v: 0.1, lp: 3200 });
    tone(880, 0.2, 0.19, { type: 'square', v: 0.1, lp: 3200 });
  } else if (k === 2) hornOf({ m: v.m }, 0.26);
  else for (let i = 0; i < 4; i++) tone(900 + i * 190, i * 0.1, 0.09, { type: 'square', v: 0.1, lp: 3400 });
};
