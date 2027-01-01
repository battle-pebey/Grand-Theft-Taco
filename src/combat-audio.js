'use strict';
/* =====================================================================
   Gun and fight sounds. A shot is built in layers: the crack, the body, the thump, the action moving, and the
   street answering. Recordings in models/sounds replace them as soon as they have loaded (see SAMPLES).
   ===================================================================== */
/* SFX name -> recordings to pick from at random: [folder, names, pitch]. Kinds of gun share recordings at different
   pitches, so no two sound quite the same. The first use of each loads it; warmSounds loads the common ones early. */
const SAMPLES = {
  pistol: ['weapons', 'pistol_1 pistol_2'],
  pocketpistol: ['weapons', 'pistol_light', 1.08],
  combatpistol: ['weapons', 'pistol_silenced'],
  snubrevolver: ['weapons', 'revolver_1 revolver_2', 1.15],
  cowboyrevolver: ['weapons', 'revolver_1 revolver_2'],
  revolver: ['weapons', 'revolver_1 revolver_2', 0.84],
  pistol50: ['weapons', 'pistol_heavy_1 pistol_heavy_2', 0.92],
  appistol: ['weapons', 'pistol_light', 1.15],
  smg: ['weapons', 'smg_1 smg_2'],
  microsmg: ['weapons', 'smg_1 smg_2', 1.12],
  drumsmg: ['weapons', 'smg_1 smg_2', 0.86],
  shotgun: ['weapons', 'shotgun_1 shotgun_2'],
  sawnoff: ['weapons', 'shotgun_1 shotgun_2', 1.1],
  doublebarrel: ['weapons', 'shotgun_1 shotgun_2', 0.9],
  rifle: ['weapons', 'rifle_ar_1 rifle_ar_2'],
  ar: ['weapons', 'rifle_1 rifle_2 rifle_3'],
  compactrifle: ['weapons', 'rifle_1 rifle_2 rifle_3', 1.1],
  battlerifle: ['weapons', 'rifle_1 rifle_2 rifle_3', 0.88],
  sniper: ['weapons', 'sniper_1'],
  marksman: ['weapons', 'sniper_1', 1.15],
  heavysniper: ['weapons', 'sniper_1', 0.78],
  heavy: ['weapons', 'rifle_1 rifle_2 rifle_3', 0.84],
  rpg: ['weapons', 'rocket_launch'],
  rocket: ['weapons', 'rocket_launch', 1.1],
  'pistol far': ['weapons', 'pistol_far'],
  'smg far': ['weapons', 'pistol_far', 1.15],
  'shotgun far': ['weapons', 'shotgun_far'],
  'rifle far': ['weapons', 'rifle_far'],
  'sniper far': ['weapons', 'sniper_far'],
  'heavy far': ['weapons', 'rifle_far', 0.85],
  dry: ['weapons', 'empty_click'],
  reload: ['weapons', 'reload_1 reload_2 reload_3 reload_4'],
  shell: ['weapons', 'shell_1 shell_2 shell_3'],
  clang: ['weapons', 'bullet_metal_1 bullet_metal_2'],
  ricochet: ['weapons', 'bullet_wall'],
  boom: ['weapons', 'explosion_1 explosion_2 explosion_3'],
  punch: ['fight', 'punch_1 punch_2 punch_3'],
  punchHard: ['fight', 'punch_hard_1 punch_hard_2 punch_hard_3'],
  kick: ['fight', 'kick_1 kick_2'],
  slap: ['fight', 'chancla_slap'],
  whoosh: ['fight', 'swing_light_1 swing_light_2'],
  stab: ['fight', 'stab'],
  flesh: ['fight', 'punch_1 punch_3', 0.8],
  headshot: ['fight', 'bone'],
  fall: ['fight', 'body_fall'],
  hurt: ['people', 'man1_hurt_1 man1_hurt_2 man1_hurt_3'],
  hurtM: ['people', 'man1_hurt_1 man1_hurt_2 man1_hurt_3 man2_hurt_1 man2_hurt_2 man2_hurt_3'],
  hurtF: ['people', 'woman1_hurt_1 woman1_hurt_2 woman2_hurt_1 woman2_hurt_2'],
  dieM: ['people', 'man1_death man2_death'],
  dieF: ['people', 'woman1_death woman2_death'],
};
for (const k in SAMPLES) {
  const [dir, names, rate = 1] = SAMPLES[k];
  SAMPLES[k] = { files: names.split(' ').map((n) => `models/sounds/${dir}/${n}.ogg`), rate };
}
const SMP = {};
function loadSound(f) {
  if (SMP[f]) return SMP[f];
  const q = (SMP[f] = { b: null });
  // XMLHttpRequest underneath: fetch() refuses the file: addresses of the desktop app
  new THREE.FileLoader().setResponseType('arraybuffer').load(
    f,
    (d) =>
      AU.ctx.decodeAudioData(
        d,
        (b) => (q.b = b),
        () => {},
      ),
    undefined,
    () => {},
  );
  return q;
}
const warmSounds = () => {
  if (AU.ok) for (const k in SAMPLES) SAMPLES[k].files.forEach(loadSound);
};
/* plays a recording; false if there is none yet, so that the caller can synthesize the sound instead */
function sample(name, v = 1, rate = 1) {
  const l = SAMPLES[name];
  if (!l || !AU.ok) return false;
  const q = loadSound(pick(l.files));
  if (!q.b) return false;
  const s = AU.ctx.createBufferSource(),
    g = AU.ctx.createGain();
  s.buffer = q.b;
  s.playbackRate.value = l.rate * rate * rnd(0.96, 1.04);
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
    if (!(cat === 'shotgun' && len > 2.1) && sample('reload', 0.8)) return;
    if (cat === 'shotgun' && len > 2.1) for (let t = 0.3; t < len - 0.4; t += 0.36) mag(t, 0.8);
    else {
      mag(len * 0.2, 1.1); // out
      mag(len * 0.68, 0.85); // in
    }
    SFX.rack(len * 0.9);
  },
  rack(t = 0) {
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
  else if (WPN[w].dmg)
    SFX[w] = (v = 1, far = 0) =>
      (far > 0.4 && !WPN[w].quiet && sample(WPN[w].cat + ' far', v)) ||
      sample(w, v) ||
      sample(WPN[w].cat, v) ||
      gunShot(w, v, far);
}
/* sounds from the old table that have recordings now */
for (const k of ['boom', 'slap', 'whoosh', 'hurt']) {
  const old = SFX[k];
  SFX[k] = (...a) => sample(k, k === 'whoosh' ? 0.5 : 0.9) || old(...a);
}
SFX.kick = () => sample('kick', 0.9) || SFX.punchHard();
SFX.fall = () => sample('fall', 0.7) || SFX.thud();
/* somebody cries out; quieter with distance, and not at every pellet */
function cry(p) {
  const d = dist(p.x, p.y, CAM.x, CAM.y);
  if (d > 900 || p.kid || p.cryT > G.t) return;
  p.cryT = G.t + 0.7;
  const f = /^Female/.test(RB.map[p.look] || '') ? 'F' : 'M';
  sample((p.dead || p.hp <= 0 ? 'die' : 'hurt') + f, 0.75 / (1 + d / 220), p.pv || (p.pv = rnd(0.92, 1.08)));
}
/* the same as sfxAt, but a gun down the street is quieter and duller than one beside you */
function gunAt(w, x, y) {
  if (!AU.ok || !SFX[w]) return;
  const d = dist(x, y, CAM.x, CAM.y);
  if (d < 1600) SFX[w](1 / (1 + d / 220), clamp(d / 900, 0, 1));
}
