'use strict';
/* =====================================================================
   04 AUDIO: Web Audio synth SFX, original generative radio, 3-tier voices
   ===================================================================== */
const AU = { ctx: null, ok: false };
function audioInit() {
  if (AU.ctx) {
    if (AU.ctx.state === 'suspended') AU.ctx.resume();
    return;
  }
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    const c = (AU.ctx = new C());
    AU.master = c.createGain();
    const cmp = c.createDynamicsCompressor();
    AU.master.connect(cmp);
    cmp.connect(c.destination);
    for (const k of ['music', 'sfx', 'voice']) {
      AU[k] = c.createGain();
      AU[k].connect(AU.master);
    }
    const n = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate),
      d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.noise = n;
    AU.ok = true;
    applyVolumes();
    Engine.init();
    Radio.start();
  } catch (e) {
    AU.ok = false;
  }
}
function applyVolumes() {
  if (!AU.ok) return;
  AU.master.gain.value = SET.master / 100;
  AU.music.gain.value = (SET.music / 100) * 0.55;
  AU.sfx.gain.value = (SET.sfx / 100) * 0.8;
  AU.voice.gain.value = (SET.voice / 100) * 0.7;
}
for (const ev of ['pointerdown', 'keydown']) addEventListener(ev, audioInit, { passive: true });
function tone(f, t0, dur, o = {}) {
  if (!AU.ok) return;
  const c = AU.ctx,
    t = c.currentTime + (t0 || 0),
    os = c.createOscillator(),
    g = c.createGain();
  os.type = o.type || 'sine';
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t + dur);
  const v = o.v === undefined ? 0.2 : o.v,
    at = o.at || 0.005;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(v, t + at);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  let n = os;
  if (o.lp) {
    const l = c.createBiquadFilter();
    l.type = 'lowpass';
    l.frequency.setValueAtTime(o.lp, t);
    if (o.lpTo) l.frequency.exponentialRampToValueAtTime(o.lpTo, t + dur);
    os.connect(l);
    n = l;
  }
  if (o.vib) {
    const lf = c.createOscillator(),
      lg = c.createGain();
    lf.frequency.value = 6;
    lg.gain.value = f * o.vib;
    lf.connect(lg);
    lg.connect(os.frequency);
    lf.start(t);
    lf.stop(t + dur);
  }
  n.connect(g);
  g.connect(o.out || AU.sfx);
  os.start(t);
  os.stop(t + dur + 0.02);
}
function noise(t0, dur, o = {}) {
  if (!AU.ok) return;
  const c = AU.ctx,
    t = c.currentTime + (t0 || 0),
    s = c.createBufferSource(),
    g = c.createGain(),
    f = c.createBiquadFilter();
  s.buffer = AU.noise;
  s.loop = true;
  f.type = o.ft || 'lowpass';
  f.frequency.setValueAtTime(o.f || 1200, t);
  if (o.fTo) f.frequency.exponentialRampToValueAtTime(o.fTo, t + dur);
  f.Q.value = o.q || 0.7;
  g.gain.setValueAtTime(o.v === undefined ? 0.3 : o.v, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f);
  f.connect(g);
  g.connect(o.out || AU.sfx);
  s.start(t, Math.random());
  s.stop(t + dur + 0.02);
}
const pluckBuf = {};
function pluck(midi, t0 = 0, v = 0.4, out) {
  if (!AU.ok) return;
  const c = AU.ctx,
    f = 440 * Math.pow(2, (midi - 69) / 12);
  let b = pluckBuf[midi];
  if (!b) {
    const sr = c.sampleRate,
      n = Math.floor(sr * 1.3),
      p = Math.max(2, Math.round(sr / f));
    b = c.createBuffer(1, n, sr);
    const d = b.getChannelData(0);
    for (let i = 0; i < p; i++) d[i] = Math.random() * 2 - 1;
    for (let i = p; i < n; i++) d[i] = 0.996 * 0.5 * (d[i - p] + d[i - p + 1 < i ? i - p + 1 : i - p]);
    pluckBuf[midi] = b;
  }
  const s = c.createBufferSource(),
    g = c.createGain(),
    t = c.currentTime + t0;
  s.buffer = b;
  g.gain.setValueAtTime(v, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
  s.connect(g);
  g.connect(out || AU.sfx);
  s.start(t);
}
function brass(midi, t0, dur, v = 0.12, out) {
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  for (const d of [1, 1.006])
    tone(f * d, t0, dur, { type: 'sawtooth', v: v * 0.6, at: 0.025, lp: f * 5, lpTo: f * 2, vib: 0.008, out });
}
const SFX = {
  pluck() {
    pluck(40 + rint(0, 5), 0, 0.5);
  },
  hover() {
    pluck(pick([45, 47, 50, 52]), 0, 0.28);
  },
  select() {
    pluck(45, 0, 0.4);
    pluck(52, 0.05, 0.4);
    pluck(57, 0.1, 0.4);
  },
  chord() {
    [40, 47, 52, 56, 59, 64].forEach((m, i) => pluck(m, i * 0.028, 0.34));
  },
  back() {
    pluck(52, 0, 0.3);
    pluck(45, 0.07, 0.3);
  },
  pistol() {
    noise(0, 0.14, { f: 3200, fTo: 300, v: 0.5 });
    tone(190, 0, 0.1, { type: 'square', to: 60, v: 0.22 });
  },
  smg() {
    noise(0, 0.07, { f: 4200, fTo: 600, v: 0.3 });
    tone(240, 0, 0.05, { type: 'square', to: 90, v: 0.12 });
  },
  shotgun() {
    noise(0, 0.3, { f: 2200, fTo: 120, v: 0.8 });
    tone(110, 0, 0.2, { type: 'square', to: 38, v: 0.35 });
  },
  rocket() {
    noise(0, 0.7, { ft: 'bandpass', f: 400, fTo: 2400, v: 0.5 });
    pluck(40, 0, 0.6);
    pluck(47, 0.03, 0.5);
  },
  boom() {
    noise(0, 1.1, { f: 900, fTo: 40, v: 1 });
    tone(95, 0, 0.8, { to: 26, v: 0.8 });
  },
  thud() {
    tone(120, 0, 0.12, { to: 50, v: 0.4 });
    noise(0, 0.06, { f: 900, v: 0.25 });
  },
  slap() {
    noise(0, 0.09, { ft: 'highpass', f: 1500, v: 0.7 });
    tone(700, 0, 0.07, { type: 'square', to: 180, v: 0.25 });
  },
  whoosh() {
    noise(0, 0.25, { ft: 'bandpass', f: 700, fTo: 2600, v: 0.22, q: 2 });
  },
  punch() {
    noise(0, 0.08, { f: 700, v: 0.5 });
    tone(150, 0, 0.09, { to: 60, v: 0.4 });
  },
  glass() {
    for (let i = 0; i < 5; i++) tone(rnd(2200, 5200), i * 0.02, 0.18, { type: 'triangle', v: 0.08 });
    noise(0, 0.15, { ft: 'highpass', f: 4000, v: 0.25 });
  },
  fire() {
    noise(0, 0.6, { f: 700, fTo: 200, v: 0.25 });
  },
  splash() {
    noise(0, 0.5, { ft: 'bandpass', f: 1200, fTo: 300, v: 0.4 });
  },
  crash(v = 1) {
    noise(0, 0.25, { f: 1800, fTo: 200, v: 0.5 * v });
    tone(80, 0, 0.15, { type: 'sawtooth', to: 40, v: 0.25 * v });
  },
  coin() {
    tone(988, 0, 0.09, { type: 'square', v: 0.08 });
    tone(1319, 0.08, 0.22, { type: 'square', v: 0.08 });
  },
  horn() {
    for (const f of [330, 415, 494]) tone(f, 0, 0.35, { type: 'sawtooth', v: 0.07, lp: 1800 });
  },
  taxi() {
    for (const [t, m] of [
      [0, 69],
      [0.14, 69],
      [0.28, 72],
      [0.42, 69],
      [0.6, 76],
    ])
      for (const o of [0, 0.05])
        tone(440 * Math.pow(2, (m - 69) / 12) * (1 + o * 0.1), t, 0.13, { type: 'square', v: 0.07, lp: 2400 });
  },
  heat() {
    brass(57, 0, 0.16, 0.16);
    brass(57, 0.18, 0.16, 0.16);
    brass(62, 0.36, 0.4, 0.2);
  },
  clear() {
    [62, 66, 69, 74].forEach((m, i) => pluck(m, i * 0.09, 0.4));
  },
  pass() {
    [
      [62, 0],
      [62, 0.14],
      [62, 0.28],
      [67, 0.42],
      [71, 0.6],
      [69, 0.78],
      [71, 0.92],
      [74, 1.06],
    ].forEach(([m, t]) => {
      brass(m, t, 0.2 + (m === 74 ? 0.7 : 0), 0.17);
      brass(m - 5, t, 0.2 + (m === 74 ? 0.7 : 0), 0.1);
    });
    [43, 50, 55, 59].forEach((m, i) => pluck(m, 1.06 + i * 0.03, 0.5));
  },
  fail() {
    brass(62, 0, 0.3, 0.16);
    brass(60, 0.32, 0.3, 0.16);
    brass(58, 0.64, 0.3, 0.16);
    tone(174, 0.96, 1.1, { type: 'sawtooth', to: 110, v: 0.14, lp: 900, vib: 0.02 });
  },
  blip() {
    tone(660, 0, 0.06, { type: 'triangle', v: 0.12 });
  },
  tick() {
    tone(1200, 0, 0.03, { type: 'square', v: 0.05 });
  },
  good() {
    tone(740, 0, 0.1, { type: 'triangle', v: 0.2 });
    tone(1108, 0.08, 0.16, { type: 'triangle', v: 0.2 });
  },
  bad() {
    tone(180, 0, 0.25, { type: 'square', v: 0.12, to: 120 });
  },
  tag() {
    noise(0, 0.1, { f: 1500, v: 0.4 });
    brass(64, 0.02, 0.12, 0.14);
    brass(69, 0.12, 0.25, 0.16);
  },
  special() {
    tone(220, 0, 0.5, { type: 'sawtooth', to: 880, v: 0.13, lp: 2600 });
    noise(0, 0.5, { ft: 'bandpass', f: 400, fTo: 3000, v: 0.18 });
  },
  hop() {
    tone(90, 0, 0.18, { to: 220, v: 0.3 });
    noise(0.02, 0.12, { ft: 'highpass', f: 3000, v: 0.12 });
  },
  hurt() {
    tone(300, 0, 0.12, { type: 'triangle', to: 160, v: 0.2 });
  },
  heal() {
    [69, 73, 76].forEach((m, i) =>
      tone(440 * Math.pow(2, (m - 69) / 12), i * 0.07, 0.2, { type: 'triangle', v: 0.14 }),
    );
  },
  jingle() {
    [76, 72, 74, 67, 67, 74, 76, 72].forEach((m, i) =>
      tone(440 * Math.pow(2, (m - 69) / 12), i * 0.13, 0.16, { type: 'triangle', v: 0.1 }),
    );
  },
  abuela() {
    tone(620, 0, 0.16, { type: 'triangle', to: 880, v: 0.18, vib: 0.03 });
    tone(700, 0.17, 0.25, { type: 'triangle', to: 480, v: 0.18, vib: 0.03 });
  },
};
const sfxAt = (n, x, y, ...a) => {
  if (!AU.ok) return;
  const d = dist(x, y, CAM.x, CAM.y);
  if (d < 1100) SFX[n](...a);
};
/* continuous engine + siren + heli loops */
const Engine = {
  init() {
    const c = AU.ctx,
      mkL = (type, f, lp) => {
        const o = c.createOscillator(),
          g = c.createGain(),
          l = c.createBiquadFilter();
        o.type = type;
        o.frequency.value = f;
        l.type = 'lowpass';
        l.frequency.value = lp;
        g.gain.value = 0;
        o.connect(l);
        l.connect(g);
        g.connect(AU.sfx);
        o.start();
        return { o, g, l };
      };
    this.a = mkL('sawtooth', 50, 420);
    this.b = mkL('square', 25, 240);
    this.s = mkL('triangle', 700, 3000);
    this.lf = c.createOscillator();
    this.lg = c.createGain();
    this.lf.frequency.value = 0.45;
    this.lg.gain.value = 260;
    this.lf.connect(this.lg);
    this.lg.connect(this.s.o.frequency);
    this.lf.start();
    const n = c.createBufferSource(),
      f = c.createBiquadFilter(),
      g = c.createGain();
    n.buffer = AU.noise;
    n.loop = true;
    f.type = 'bandpass';
    f.frequency.value = 900;
    f.Q.value = 3;
    g.gain.value = 0;
    n.connect(f);
    f.connect(g);
    g.connect(AU.sfx);
    n.start();
    this.sk = g;
    const h = c.createBufferSource(),
      hf = c.createBiquadFilter(),
      hg = c.createGain(),
      hl = c.createOscillator(),
      hlg = c.createGain();
    h.buffer = AU.noise;
    h.loop = true;
    hf.type = 'lowpass';
    hf.frequency.value = 300;
    hg.gain.value = 0;
    this.hv = c.createGain();
    this.hv.gain.value = 0;
    hl.type = 'square';
    hl.frequency.value = 11;
    hlg.gain.value = 0.5;
    hg.gain.value = 0.5;
    hl.connect(hlg);
    hlg.connect(hg.gain);
    h.connect(hf);
    hf.connect(hg);
    hg.connect(this.hv);
    this.hv.connect(AU.sfx);
    h.start();
    hl.start();
  },
  upd() {
    if (!AU.ok || !this.a) return;
    const t = AU.ctx.currentTime,
      play = G.state === 'play' && !G.paused,
      v = play && P.veh,
      S = (p, x) => p.setTargetAtTime(x, t, 0.06);
    let en = 0,
      f = 50,
      sk = 0,
      hv = 0;
    if (v) {
      const m = VM[v.m],
        sp = Math.hypot(v.vx, v.vy),
        r = sp / (m.mx || 500);
      f = m.bike ? 70 + r * 150 : m.heavy ? 34 + r * 70 : 46 + r * 110;
      f *= 1 + 0.12 * Math.sin(G.t * 9) * r * 0.2;
      en = m.jet || m.heli ? 0 : 0.05 + r * 0.07;
      if (m.heli) hv = 0.5;
      sk = v.slip > 90 && !m.boat && !m.fly ? 0.12 : m.jet ? 0.2 : 0;
    }
    S(this.a.g.gain, en);
    S(this.b.g.gain, en * 0.9);
    S(this.a.o.frequency, f);
    S(this.b.o.frequency, f / 2);
    S(this.a.l.frequency, 300 + f * 4);
    S(this.sk.gain, sk);
    let sd = 1e9;
    if (play) for (const q of VEH) if (q.siren) sd = Math.min(sd, dist(q.x, q.y, P.x, P.y));
    S(this.s.g.gain, sd < 1300 ? 0.05 * (1 - sd / 1300) : 0);
    if (play)
      for (const q of VEH)
        if (q.m === 'heli' && q !== v) hv = Math.max(hv, 0.5 * (1 - Math.min(1, dist(q.x, q.y, P.x, P.y) / 900)));
    S(this.hv.gain, hv);
  },
};

/* ---------- RADIO: three generative stations, all original patterns ---------- */
const STN = [
  { n: 'Radio Off', tag: 'Just you and the engine', c: '#8a8494' },
  {
    n: 'Coast Rock 104.5',
    tag: 'Loud guitars & complaints',
    c: '#00a8ff',
    bpm: 118,
    root: 45,
    prog: [0, 5, 7, 5],
    style: 'surf',
  },
  {
    n: 'La Raza FM',
    tag: 'Corridos about you, specifically',
    c: '#2ecc71',
    bpm: 132,
    root: 43,
    prog: [0, 0, 7, 7, 7, 7, 0, 0],
    style: 'corrido',
  },
  { n: 'Novela Beats', tag: 'Tears at 140 BPM', c: '#ff2a85', bpm: 138, root: 45, prog: [0, -4, 3, -2], style: 'euro' },
  {
    n: 'Trap del Mariachi',
    tag: 'Loading-screen bass',
    c: '#ffb800',
    bpm: 146,
    root: 38,
    prog: [0, 0, 1, -2],
    style: 'trap',
    hidden: 1,
  },
];
const Radio = {
  step: 0,
  next: 0,
  st: 0,
  hist: [],
  r: mulberry(7),
  mel: [],
  cr: [],
  lineT: 8,
  start() {
    this.next = AU.ctx.currentTime + 0.1;
    clearInterval(this.iv);
    this.iv = setInterval(() => this.tick(), 60);
  },
  cur() {
    if (G.state === 'loading' || G.state === 'boot') return 4;
    if (G.state === 'title' || G.state === 'menu') return 4;
    if (G.state !== 'play') return 0;
    if (!P.veh) return 0;
    return SET.station === undefined ? 1 : SET.station;
  },
  tick() {
    if (!AU.ok) return;
    const c = AU.ctx,
      s = this.cur();
    if (s !== this.st) {
      this.st = s;
      this.step = 0;
      this.next = c.currentTime + 0.08;
      this.newMel();
    }
    if (!s || (G.paused && G.state === 'play' && !UI.tune)) {
      this.next = c.currentTime + 0.08;
      return;
    }
    if (c.currentTime - this.next > 0.5) this.next = c.currentTime + 0.05;
    const S = STN[s],
      sp = 60 / S.bpm / 4;
    while (this.next < c.currentTime + 0.18) {
      this.play(S, this.step, this.next - c.currentTime, sp);
      this.next += sp;
      this.step++;
      if (this.step % 128 === 0) this.newMel();
    }
  },
  newMel() {
    const r = Math.random,
      sc = [0, 2, 3, 5, 7, 8, 10];
    this.mel = [];
    let d = 4;
    for (let i = 0; i < 32; i++) {
      d = clamp(d + Math.floor(r() * 5) - 2, 0, 11);
      this.mel.push(r() < 0.62 ? sc[d % 7] + 12 * Math.floor(d / 7) : null);
    }
  },
  play(S, i, t, sp) {
    const o = AU.music,
      b = i % 16,
      bar = Math.floor(i / 16),
      ch = S.prog[bar % S.prog.length],
      R = S.root + ch,
      kick = (v = 0.7) => tone(130, t, 0.22, { to: 38, v, out: o }),
      hat = (v = 0.07, d = 0.04) => noise(t, d, { ft: 'highpass', f: 7000, v, out: o }),
      sn = (v = 0.3) => {
        noise(t, 0.14, { ft: 'bandpass', f: 1900, v, out: o });
        tone(190, t, 0.08, { v: v * 0.5, out: o });
      },
      m = this.mel[i % 32];
    if (S.style === 'surf') {
      if (b % 8 === 0) kick(0.55);
      if (b % 8 === 4) sn(0.28);
      if (b % 2 === 0) hat(0.06);
      if (b % 2 === 0)
        tone(440 * Math.pow(2, (R - 12 + (b % 8 === 6 ? 7 : 0) - 69) / 12), t, sp * 1.7, {
          type: 'triangle',
          v: 0.28,
          out: o,
        });
      if (m !== null && b % 2 === 0) pluck(R + 24 + m, t, 0.32, o);
    } else if (S.style === 'corrido') {
      const q = i % 12;
      const B = Math.floor(i / 12),
        c2 = S.prog[B % 8],
        R2 = S.root + c2;
      if (q === 0) {
        tone(440 * Math.pow(2, (R2 - 12 - 69) / 12), t, sp * 3.4, { type: 'sawtooth', v: 0.26, lp: 420, out: o });
        tone(110, t, 0.12, { to: 60, v: 0.3, out: o });
      }
      if (q === 4 || q === 8) {
        for (const k of [0, 4, 7]) pluck(R2 + 12 + k, t, 0.2, o);
        hat(0.08);
      }
      const mm = [0, 4, 7, 9, 7, 4, 2, 0, 4, 5, 7, 12][(q + B * 5) % 12];
      if (q % 2 === 0 && B % 4 !== 3) for (const k of [0, 3]) brass(R2 + 24 + mm + (k ? 4 : 0), t, sp * 1.7, 0.05, o);
    } else if (S.style === 'euro') {
      if (b % 4 === 0) kick(0.75);
      if (b % 4 === 2) hat(0.12, 0.07);
      if (b % 8 === 4) sn(0.2);
      if (b % 4 !== 0)
        tone(440 * Math.pow(2, (R - 12 - 69) / 12), t, sp * 0.9, { type: 'sawtooth', v: 0.2, lp: 700, out: o });
      if (b % 8 === 0)
        for (const k of [0, 3, 7])
          tone(440 * Math.pow(2, (R + 12 + k - 69) / 12), t, sp * 8, {
            type: 'sawtooth',
            v: 0.045,
            at: 0.12,
            lp: 1800,
            out: o,
          });
      const a = [0, 3, 7, 12][i % 4];
      tone(440 * Math.pow(2, (R + 24 + a - 69) / 12), t, sp * 0.8, { type: 'square', v: 0.045, out: o });
    } else {
      if (b === 0 || b === 7 || b === 10) kick(0.8);
      if (b === 8) sn(0.34);
      if (b % 2 === 0 || (bar % 2 && b > 11)) hat(0.06, 0.03);
      if (b === 0 || b === 10)
        tone(440 * Math.pow(2, (R - 12 - 69) / 12), t, sp * 7, {
          type: 'sine',
          v: 0.6,
          to: 440 * Math.pow(2, (R - 13 - 69) / 12),
          out: o,
        });
      if (b % 4 === 0 || b === 6) pluck(R + 24 + [0, 3, 7, 8][((b / 2) | 0) % 4], t, 0.22, o);
      if (bar % 4 > 1 && m !== null && b % 2 === 0) brass(R + 24 + m, t, sp * 1.8, 0.055, o);
    }
  },
  crime(k, o = {}) {
    this.cr.push({ k, o, t: G.t });
    if (this.cr.length > 6) this.cr.shift();
  },
  line() {
    const s = SET.station;
    if (s === 1) return ['DJ Todd', pick(DJ1)];
    if (s === 2) {
      const n = SAVE_NAMES[P.who];
      const c = this.cr.length ? pick(this.cr) : null;
      const T = {
        steal: (v) => [
          `He saw the ${v}, he liked the ${v}, he did not own the ${v}. Ay, ${n}.`,
          `This next verse is about a stolen ${v}. You know who you are, ${n}.`,
        ],
        boom: () => [
          `The sky turned orange over the valley, and ${n} said it was like that when he got there.`,
          `Something exploded today. Our sources say: ${n}, again.`,
        ],
        kill: () => [
          `They sent hard men after ${n}. They should have sent a lawyer.`,
          `${n} walked into the shootout wearing sandals. Respect, and also concern.`,
        ],
        chancla: () => [
          `A sandal flew at noon, and ${n} ate it with his whole face.`,
          `They say the shoe still follows ${n} in his dreams.`,
        ],
        crash: () => [`${n} drives like the brakes are a rumor.`],
        burn: () => [`${n} fell, but the hospital has a loyalty card for him.`],
        mission: (v) => [`We dedicate this one to "${v}", a real event our lawyers call alleged.`],
      };
      return [
        'Corridista',
        c && T[c.k]
          ? pick(T[c.k](c.o))
          : pick([
              `Nothing today about ${n}. The accordion is nervous.`,
              `A quiet song tonight, for the pigeon in the plaza who pays no rent.`,
            ]),
      ];
    }
    if (s === 3) return ['Narradora', pick(DJ3)];
    return null;
  },
  upd(dt) {
    if (!P.veh || !SET.station) return;
    this.lineT -= dt;
    if (this.lineT < 0) {
      this.lineT = rnd(16, 26);
      const l = this.line();
      if (l) {
        ticker(STN[SET.station].n, l[1]);
        logLine(l[0] + ' (radio)', l[1], STN[SET.station].c);
      }
    }
  },
  tune(d) {
    SET.station = (SET.station + d + 4) % 4;
    saveSettings();
    ticker(STN[SET.station].n, STN[SET.station].tag);
    SFX.blip();
    this.lineT = 5;
  },
};
const SAVE_NAMES = { brad: 'José the Hat', kyle: 'Five-Star Kyle', cletus: 'Gator Cletus' };
const DJ1 = [
  "Good morning, Por-toe Dor-ah-doh! It's Todd, and the Wi-Fi is down. Again. I've filed a complaint with the ocean.",
  "Next up, ninety minutes of me reading my landlord's texts through a translation app.",
  "Reminder: the word for 'pregnant' is not the word for 'embarrassed'. I have apologized to the pharmacy.",
  "Traffic report: there's a horse. That's it. That's the report.",
  'I asked for no ice and they brought me a chair. Beautiful country. Beautiful chair.',
  "Today's expat tip: 'ahorita' is not a unit of time. I've been waiting for a plumber since Lent.",
  'Weather: hot. Skin: also hot. My dermatologist has blocked my number.',
];
const DJ3 = [
  'Previously: Esteban discovered that his twin is also his accountant.',
  'Guadalupe opens the letter. Inside, another, smaller letter. The bass drops.',
  'She slaps him. He slaps the wall. The wall was load-bearing.',
  'He is not dead, Rosalinda. He was in the bathroom. For six years.',
  'The mustache was fake. But the love, and the kick drum, were real.',
  "Tonight's finale: a wedding, a coma, and four on the floor.",
];

/* ---------- VOICES ---------- */
/* n: name on screen, c: subtitle colour, l: language, f: pitch of the blips used when there is no voice at all.
   p and r are pitch and speed for the computer's own voices, which only speak lines that have no recording.
   The recordings are made with tools/voices, where each character's real voice is set. */
const VOX = {
  brad: {
    n: 'José',
    c: '#00a8ff',
    p: 1.05,
    r: 1.1,
    l: 'es',
    f: 210,
    w: 'square',
    nv: 'em_alex',
    want: /jorge|raul|juan|male/i,
  },
  kyle: {
    n: 'Kyle',
    c: '#2ecc71',
    p: 1.25,
    r: 1.25,
    l: 'en',
    f: 290,
    w: 'triangle',
    nv: 'am_puck',
    want: /ryan|eric|fred|tom|male/i,
  },
  cletus: {
    n: 'Cletus',
    c: '#ff7f50',
    p: 0.75,
    r: 0.95,
    l: 'en',
    f: 120,
    w: 'sawtooth',
    nv: 'am_onyx',
    want: /christopher|roger|david|ralph|male/i,
  },
  chente: {
    n: 'Don Chente',
    c: '#ff5a6e',
    p: 0.8,
    r: 0.88,
    l: 'es',
    f: 140,
    w: 'sine',
    nv: 'em_santa',
    want: /jorge|raul|juan|diego|male/i,
  },
  morales: {
    n: 'Comandante Morales',
    c: '#9db4d8',
    p: 0.9,
    r: 1,
    l: 'es',
    f: 160,
    w: 'square',
    nv: 'em_santa',
    want: /pablo|raul|carlos|male/i,
  },
  beto: {
    n: 'Don Beto',
    c: '#ffd60a',
    p: 1,
    r: 1.1,
    l: 'es',
    f: 180,
    w: 'sawtooth',
    nv: 'em_alex',
    want: /alvaro|juan|jorge|male/i,
  },
  abuela: {
    n: 'Abuela Lupe',
    c: '#e39be0',
    p: 1.35,
    r: 1,
    l: 'es',
    f: 370,
    w: 'triangle',
    nv: 'ef_dora',
    want: /dalia|sabina|helena|paulina|female/i,
  },
  chad: { n: 'Chad', c: '#7fe0c0', p: 1.2, r: 1.2, l: 'en', f: 240, w: 'square', nv: 'am_echo', want: /male/i },
  tanner: { n: 'Tanner', c: '#ffc27a', p: 1.3, r: 1, l: 'en', f: 260, w: 'triangle', nv: 'am_puck', want: /male/i },
  mariachi: { n: 'Mariachi', c: '#ffd166', p: 1, r: 1, l: 'es', f: 200, w: 'sawtooth', nv: 'em_alex', want: /male/i },
  narr: { n: '', c: '#f7ecd8', p: 1, r: 1, l: 'en', f: 0, w: 'sine', nv: 'bm_george', want: /male/i },
  extra: { n: 'Stranger', c: '#d8cfe0', p: 1.05, r: 1.05, l: 'es', f: 230, w: 'triangle', nv: 'em_alex', want: /./ },
};
/* people with one scene, or one joke */
for (const [k, n, l, f, nv] of [
  ['angry', 'Investor', 'en', 190, 'am_adam'],
  ['gary', 'Gary', 'en', 220, 'am_eric'],
  ['guru', 'Yoga teacher', 'en', 340, 'af_nicole'],
  ['guard', 'Guard', 'es', 170, 'em_santa'],
  ['director', 'Director', 'es', 330, 'ef_dora'],
  ['guest', 'Tourist', 'en', 320, 'af_bella'],
  ['manager', 'Manager', 'en', 300, 'af_kore'],
  ['ghost', 'Ghost', 'en', 310, 'af_sky'],
  ['flor', 'Doña Flor', 'es', 300, 'ef_dora'],
  ['mayor', 'Mayor', 'es', 150, 'em_santa'],
  ['luthier', 'Guitar maker', 'es', 150, 'em_santa'],
  ['hunter', 'Chupacabra hunter', 'en', 240, 'am_fenrir'],
  ['star', 'Influencer', 'en', 350, 'af_jessica'],
  ['judge', 'Pepper judge', 'es', 160, 'em_alex'],
  ['localm', 'Local', 'es', 180, 'em_alex'],
  ['localf', 'Local', 'es', 320, 'ef_dora'],
])
  VOX[k] = {
    n,
    c: '#d8cfe0',
    p: f > 280 ? 1.2 : 1,
    r: 1,
    l,
    f,
    w: 'triangle',
    nv,
    want: f > 280 ? /female/i : /male/i,
  };
/* A recording's name: who says it, and a hash of the words. tools/voices/record.py does the same sum. */
function voiceId(w, t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return w + '_' + (h >>> 0).toString(36);
}
const MOUTH = {
  '.': ['', 0],
  p: ['pp', 0.8],
  a: ['aa', 0.35],
  A: ['aa', 0.8],
  e: ['ee', 0.35],
  E: ['ee', 0.75],
  o: ['oh', 0.35],
  O: ['oh', 0.8],
};
const Voice = {
  voices: [],
  fails: 0,
  cache: {},
  status: 'Checking system voices…',
  load() {
    try {
      if ('speechSynthesis' in window) {
        this.voices = speechSynthesis.getVoices() || [];
        this.status = this.voices.length
          ? this.voices.length + ' system voices found'
          : 'No system voices found — retro blips will be used';
      } else this.status = 'Speech is not available here — retro blips will be used';
    } catch (e) {
      this.voices = [];
    }
    this.cache = {};
  },
  pickV(w) {
    if (this.cache[w] !== undefined) return this.cache[w];
    const v = VOX[w];
    let c = this.voices.filter((q) => (v.l === 'es' ? /^es[-_]MX/i.test(q.lang) : /^en[-_]US/i.test(q.lang)));
    if (!c.length) c = this.voices.filter((q) => q.lang.toLowerCase().startsWith(v.l));
    if (!c.length) c = this.voices.filter((q) => /^en/i.test(q.lang));
    const same = c.filter(
      (q) =>
        v.want.test(q.name) &&
        !(v.want.source.includes('male') && !v.want.source.includes('female') && /female/i.test(q.name)),
    );
    return (this.cache[w] = same[0] || c[0] || this.voices[0] || null);
  },
  stop() {
    this.now = null;
    try {
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    } catch (e) {}
    if (this.el) {
      this.el.pause();
      this.el = null;
    }
    clearInterval(this.bl);
    this.id = (this.id || 0) + 1;
  },
  /* the recording of a line, if there is one: {f: file, d: seconds, m: mouth shapes, 20 a second} */
  clip(w, text) {
    const id = voiceId(w, text),
      q = (window.VOICE_CLIPS || {})[id];
    return q ? { f: `assets/voices/${w}/${id}.ogg`, d: q[0], m: q[1] } : null;
  },
  /* Seconds a line takes to say. */
  len(w, text) {
    const c = SET.voiceTier === 1 && this.clip(w, text);
    return c ? c.d : Math.max(1.4, text.length * 0.062 + 0.5);
  },
  /* What the speaker's mouth is doing now, as [shape, how open]. null when the line has no recording to follow. */
  mouth() {
    const c = this.now;
    if (!c) return null;
    const k = this.el && !this.el.ended ? c.m[Math.floor(this.el.currentTime * 20)] : '.';
    return MOUTH[k] || MOUTH['.'];
  },
  say(w, text, force) {
    this.stop();
    const v = VOX[w] || VOX.extra;
    if (!SET.voice || !SET.master) return;
    const tier = force || SET.voiceTier,
      id = this.id,
      c = tier === 1 && this.clip(w, text);
    if (c) {
      const a = new Audio(c.f);
      a.volume = clamp((SET.master * SET.voice) / 1e4, 0, 1);
      this.el = a;
      this.now = c;
      const p = a.play();
      if (p && p.catch)
        p.catch((e) => {
          if (e.name === 'AbortError' || id !== this.id) return;
          this.now = null;
          this.say(w, text, 4); // the file will not play: use the computer's voice
        });
      return;
    }
    if (w === 'narr') return;
    const clean = text.replace(/[*_~]/g, '').replace(/—/g, ', ');
    if (tier === 2)
      return this.neural(v, clean, id, () => {
        if (id === this.id) this.tts(w, v, clean, id);
      });
    if (tier === 3 || (this.fails >= 2 && !force)) return this.blips(v, text, id);
    this.tts(w, v, clean, id);
  },
  tts(w, v, text, id) {
    try {
      if (!('speechSynthesis' in window)) throw 0;
      if (!this.voices.length) this.load();
      if (!this.voices.length) throw 0;
      const u = new SpeechSynthesisUtterance(text),
        vo = this.pickV(w);
      if (vo) {
        u.voice = vo;
        u.lang = vo.lang;
      }
      u.pitch = v.p;
      u.rate = v.r;
      u.volume = clamp((SET.master * SET.voice) / 1e4, 0, 1);
      let ok = false;
      u.onstart = () => {
        ok = true;
        this.fails = 0;
      };
      u.onerror = (e) => {
        if (!ok && e.error !== 'interrupted' && e.error !== 'canceled' && id === this.id) {
          this.fails++;
          this.blips(v, text, id);
        }
      };
      speechSynthesis.speak(u);
      setTimeout(() => {
        if (!ok && id === this.id) {
          this.fails++;
          try {
            speechSynthesis.cancel();
          } catch (e) {}
          this.blips(v, text, id);
        }
      }, 1400);
    } catch (e) {
      this.blips(v, text, id);
    }
  },
  async neural(v, text, id, fb) {
    try {
      const ac = new AbortController(),
        to = setTimeout(() => ac.abort(), 6000);
      const op = SET.neuralKind === 'piper';
      const r = await fetch(SET.neuralUrl, {
        method: 'POST',
        signal: ac.signal,
        headers: { 'Content-Type': op ? 'text/plain' : 'application/json' },
        body: JSON.stringify(
          op ? { text } : { model: 'kokoro', input: text, voice: v.nv, response_format: 'mp3', speed: v.r },
        ),
      });
      clearTimeout(to);
      if (!r.ok) throw 0;
      const b = await r.blob();
      if (id !== this.id) return;
      const a = new Audio(URL.createObjectURL(b));
      a.volume = clamp((SET.master * SET.voice) / 1e4, 0, 1);
      this.el = a;
      a.onended = () => URL.revokeObjectURL(a.src);
      await a.play();
    } catch (e) {
      fb();
    }
  },
  blips(v, text, id) {
    if (!AU.ok || !v.f) return;
    let i = 0;
    const s = text.toLowerCase();
    clearInterval(this.bl);
    this.bl = setInterval(
      () => {
        if (id !== this.id || i >= s.length) {
          clearInterval(this.bl);
          return;
        }
        const c = s[i];
        i += 2;
        if (/[a-zà-ÿ0-9]/.test(c)) {
          const k = c.charCodeAt(0) % 12;
          tone(v.f * Math.pow(2, (k - 6) / 14), 0, 0.055, { type: v.w, v: 0.2, lp: 2600, out: AU.voice });
        }
      },
      1000 / (17 * v.r),
    );
  },
};
try {
  if ('speechSynthesis' in window) {
    speechSynthesis.onvoiceschanged = () => Voice.load();
  }
} catch (e) {}
