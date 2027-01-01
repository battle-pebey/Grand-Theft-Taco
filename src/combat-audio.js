'use strict';
/* =====================================================================
   Gun and fight sounds. A shot is built in layers: the crack, the body, the thump, the action moving, and the
   street answering. Recordings in sounds/ replace them where the file exists (see SAMPLES).
   ===================================================================== */
/* SFX name -> files to pick from at random. Filled from sounds/weapons and sounds/fight. */
const SAMPLES = {};
const SMP = {};
function sample(name, v = 1, rate = 1) {
  const l = SAMPLES[name];
  if (!l || !AU.ok) return false;
  const f = pick(l),
    q = SMP[f];
  if (!q) {
    SMP[f] = { b: null };
    fetch(f)
      .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
      .then((b) => AU.ctx.decodeAudioData(b))
      .then((b) => (SMP[f].b = b))
      .catch(() => (SMP[f].bad = true));
    return false;
  }
  if (!q.b) return false;
  const s = AU.ctx.createBufferSource(),
    g = AU.ctx.createGain();
  s.buffer = q.b;
  s.playbackRate.value = rate * rnd(0.96, 1.04);
  g.gain.value = v;
  s.connect(g);
  g.connect(AU.sfx);
  s.start();
  return true;
}
/* f = brightness of the crack, lo = pitch of the thump, len = how long it rings, v = loudness */
const SHOT = {
  pistol: { f: 4200, lo: 170, len: 0.16, v: 0.5, tail: 0.35 },
  smg: { f: 4800, lo: 200, len: 0.1, v: 0.36, tail: 0.25 },
  shotgun: { f: 2600, lo: 92, len: 0.3, v: 0.85, tail: 0.7 },
  rifle: { f: 5200, lo: 135, len: 0.17, v: 0.55, tail: 0.5 },
  sniper: { f: 6000, lo: 80, len: 0.34, v: 0.95, tail: 1.2 },
  heavy: { f: 3800, lo: 105, len: 0.16, v: 0.6, tail: 0.5 },
};
function gunShot(w, k = 1, far = 0) {
  const W2 = WPN[w],
    s = SHOT[W2.cat] || SHOT.pistol;
  // heavier rounds are deeper and longer
  const size = clamp((W2.dmg || 20) / 30, 0.7, 2.2),
    p = W2.n2 ? 1 : Math.pow(size, -0.25),
    V2 = s.v * k * (W2.n2 ? 1 : Math.pow(size, 0.25));
  if (W2.quiet) {
    noise(0, 0.09, { ft: 'bandpass', f: 1500, fTo: 500, v: 0.3 * k, q: 1.2 });
    tone(240, 0, 0.05, { to: 110, v: 0.14 * k });
    noise(0.05, 0.03, { ft: 'highpass', f: 3500, v: 0.08 * k });
    return;
  }
  const muffle = 1 - far * 0.75;
  if (!far) noise(0, 0.018, { ft: 'highpass', f: 2500, v: V2 * 1.3 }); // crack
  noise(0, s.len * p, { f: s.f * p * muffle * rnd(0.9, 1.1), fTo: 260, v: V2 }); // body
  tone(s.lo * p * rnd(0.95, 1.05), 0, s.len * 0.9, { type: 'triangle', to: 36, v: V2 * 0.85 }); // thump
  if (!far && s.len < 0.25) noise(0.045, 0.025, { ft: 'bandpass', f: 3600, q: 4, v: 0.09 * k }); // the slide
  // off the buildings
  noise(0.05, s.tail, { ft: 'bandpass', f: 620 * p, fTo: 180, q: 0.6, v: V2 * 0.22 });
  noise(0.13 + rnd(0.04), s.tail * 0.8, { ft: 'lowpass', f: 520, fTo: 120, v: V2 * 0.14 });
}
const mag = (t, hi = 1) => {
  // a magazine or a shell clicking home
  noise(t, 0.03, { ft: 'bandpass', f: 2300 * hi, q: 3, v: 0.2 });
  tone(340 * hi, t, 0.04, { type: 'square', to: 160, v: 0.06 });
  noise(t + 0.035, 0.02, { ft: 'highpass', f: 4200, v: 0.1 });
};
Object.assign(SFX, {
  dry() {
    if (sample('dry')) return;
    noise(0, 0.02, { ft: 'highpass', f: 3800, v: 0.14 });
    tone(900, 0, 0.02, { type: 'square', v: 0.04 });
  },
  reload(cat = 'pistol', len = 1.5, v) {
    if (cat === 'shotgun' && len > 2.1) for (let t = 0.3; t < len - 0.4; t += 0.36) mag(t, 0.8);
    else {
      mag(len * 0.2, 1.1); // out
      mag(len * 0.68, 0.85); // in
    }
    SFX.rack(len * 0.9);
  },
  rack(t = 0) {
    if (!t && sample('rack', 0.8)) return;
    noise(t, 0.05, { ft: 'bandpass', f: 1500, q: 2, v: 0.24 });
    noise(t + 0.09, 0.05, { ft: 'bandpass', f: 2100, q: 2, v: 0.26 });
    tone(210, t + 0.09, 0.05, { type: 'square', to: 120, v: 0.06 });
  },
  shell(big) {
    if (sample('shell', 0.4)) return;
    const f = big === 2 ? 900 : big ? 2600 : 3600;
    for (let i = 0; i < 3; i++)
      tone(f * rnd(0.9, 1.15), i * rnd(0.05, 0.09), 0.05, {
        type: big === 2 ? 'square' : 'triangle',
        v: 0.035 / (i + 1),
      });
  },
  clang() {
    if (sample('clang', 0.6)) return;
    for (const k of [1, 1.53, 2.27]) tone(rnd(700, 1000) * k, 0, 0.13 / k, { type: 'triangle', v: 0.09 / k });
    noise(0, 0.05, { ft: 'highpass', f: 2600, v: 0.2 });
  },
  ricochet() {
    if (sample('ricochet', 0.4)) return;
    tone(rnd(2400, 3600), 0, 0.28, { type: 'sine', to: rnd(700, 1100), v: 0.045 });
    noise(0, 0.04, { ft: 'highpass', f: 3000, v: 0.12 });
  },
  flesh() {
    if (sample('flesh', 0.7)) return;
    noise(0, 0.07, { f: 900, fTo: 220, v: 0.42 });
    noise(0.015, 0.06, { ft: 'bandpass', f: 1700, q: 1.5, v: 0.13 });
  },
  headshot() {
    if (sample('headshot', 0.8)) return;
    SFX.flesh();
    tone(520, 0, 0.05, { type: 'square', to: 130, v: 0.14 });
    noise(0.02, 0.12, { ft: 'bandpass', f: 1100, fTo: 300, v: 0.25 });
  },
  punch() {
    if (sample('punch', 0.8)) return;
    noise(0, 0.05, { f: rnd(1000, 1500), fTo: 300, v: 0.55 });
    tone(rnd(120, 155), 0, 0.09, { to: 48, v: 0.5 });
    noise(0.008, 0.025, { ft: 'bandpass', f: rnd(1800, 2400), v: 0.18 }); // skin
  },
  punchHard() {
    if (sample('punchHard', 1)) return;
    SFX.punch();
    tone(82, 0, 0.16, { to: 34, v: 0.6 });
    noise(0.012, 0.03, { ft: 'bandpass', f: 1300, q: 5, v: 0.3 }); // bone
  },
  stab() {
    if (sample('stab', 0.8)) return;
    noise(0, 0.12, { ft: 'bandpass', f: 3200, fTo: 700, q: 1.4, v: 0.3 });
    noise(0.03, 0.1, { f: 700, fTo: 200, v: 0.35 });
  },
  step() {
    if (sample('step', 0.5)) return;
    noise(0, 0.06, { f: 480, fTo: 160, v: 0.2 });
  },
});
/* every gun in the table gets its own sound, unless it throws something (those already have one) */
for (const w of WORD) {
  if (WPN[w].mel || w === 'rocket') continue;
  if (w === 'rpg') SFX[w] = () => sample(w) || SFX.rocket();
  else if (w === 'glauncher')
    SFX[w] = () => {
      if (sample(w)) return;
      tone(150, 0, 0.16, { type: 'triangle', to: 46, v: 0.6 });
      noise(0, 0.12, { f: 900, fTo: 200, v: 0.35 });
    };
  else if (WPN[w].dmg) SFX[w] = (v = 1, far = 0) => sample(w, v) || sample(WPN[w].cat, v) || gunShot(w, v, far);
}
/* the same as sfxAt, but a gun down the street is quieter and duller than one beside you */
function gunAt(w, x, y) {
  if (!AU.ok || !SFX[w]) return;
  const d = dist(x, y, CAM.x, CAM.y);
  if (d < 1600) SFX[w](1 / (1 + d / 220), clamp(d / 900, 0, 1));
}
