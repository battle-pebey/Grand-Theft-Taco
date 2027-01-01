'use strict';
/* ---------- more people and more ways to move ----------
   The people needed for the title screen are built in (models/people.js). Everybody else, the children included, is
   loaded from models/people while the game is already running, so starting it takes no longer. Until somebody has
   arrived, the street simply does without them. */
const NPCM = { x: { m: {}, f: {}, a: {} }, phone: {}, done: null };
const glb = (f) => new Promise((ok, no) => new THREE.GLTFLoader().load(f, ok, undefined, no));
const isF = (file) => /(^|_)Female/.test(file);
/* hip height of the children; grown-up clips are scaled down to it */
const HIPS = { Male_Child: 0.707 / 0.895, Female_Child: 0.757 / 0.923 };
const UPPER = /Spine|Neck|Head|Clavicle|Arm|Hand|Finger|Forearm/i;
function tidyClip(c) {
  c.tracks = c.tracks.filter((t) => t.name.endsWith('.quaternion') || t.name === 'Bip01.position');
  return c;
}
function startNpcModels() {
  if (NPCM.done || !RB.ready) return NPCM.done || Promise.resolve();
  const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)),
    warn = (f) => (e) => console.warn('Could not load ' + f, (e && e.message) || '');
  return (NPCM.done = (async () => {
    for (const [k, f] of [
      ['m', 'male'],
      ['f', 'female'],
      ['a', 'actions'],
    ])
      await glb(`models/animations/${f}.glb`)
        .then((g) => {
          for (const c of g.animations) NPCM.x[k][c.name] = tidyClip(c);
        })
        .catch(warn(f));
    for (const [i, f] of ['phone_cheap', 'phone_expensive'].entries())
      await glb(`models/phones/${f}.glb`)
        .then((g) => {
          g.scene.scale.setScalar(U);
          NPCM.phone[i] = g.scene;
          HANDSET[i] = null;
        })
        .catch(warn(f));
    const files = [...new Set(Object.values(RB.map))].filter((f) => !RB.models[f]);
    files.sort((a, b) => /Child/.test(b) - /Child/.test(a));
    for (const f of files) {
      await glb(`models/people/${f}.glb`)
        .then((g) => {
          g.scene.traverse((o) => {
            if (!o.isMesh) return;
            o.castShadow = o.receiveShadow = true;
            o.frustumCulled = false;
            o.material.envMapIntensity = 0.5;
          });
          RB.models[f] = g.scene;
          // whoever was standing in with a simple figure gets the real body
          for (const L in RB.map) if (RB.map[L] === f) delete POOL3[L];
          for (const [p, o] of OB.ped)
            if (RB.map[o.L] === f && !(o instanceof RChar)) {
              SC.remove(o.g);
              OB.ped.delete(p);
            }
        })
        .catch(warn(f));
      await wait(30);
    }
  })());
}
/* all clips for a body: the built-in ones plus the collected ones, at the right height for children */
const CLIPS = new Map();
function npcClips(file) {
  let C = CLIPS.get(file);
  if (!C) CLIPS.set(file, (C = { k: HIPS[file.slice(0, -3)] || 1, g: isF(file) ? 'f' : 'm', o: {} }));
  return C;
}
/* 'walk_cool', or 'phone_call#up' for only the upper body. Returns null when there is no such clip (yet). */
function npcClipOf(file, name) {
  const C = npcClips(file);
  if (C.o[name]) return C.o[name];
  const n = name.split('#')[0],
    src = RB.clips[C.g][n] || NPCM.x[C.g][n] || NPCM.x.a[n];
  if (!src) return null;
  if (C.k === 1 && n === name) return (C.o[name] = src);
  const c = src.clone();
  c.name = name;
  if (n !== name) c.tracks = c.tracks.filter((t) => UPPER.test(t.name) && t.name.endsWith('.quaternion'));
  for (const t of c.tracks) if (t.name.endsWith('.position')) t.values = t.values.map((v) => v * C.k);
  return (C.o[name] = c);
}
const npcHas = (c, n) => !!npcClipOf(RB.map[c.L], n);

/* metres a second covered by each clip, measured from the feet, [men, women] */
const PACE = {
  walk_normal: [0.95, 1.14],
  walk_relaxed: [1.2, 1.06],
  walk_cool: [0.9, 0.91],
  walk_slow: [0.74, 0.77],
  walk_fast: [1.36, 1.42],
  walk_stroll: [0.66, 0.79],
  walk_hurt: [0.64, 1.15],
  run_normal: [2.84, 2.6],
  run_jog: [2.3, 1.9],
  run_fast: [5.3, 4.6],
  run_hurt: [2.5, 2.05],
};
/* gestures that have a recorded clip: [standing, walking] */
const ACTCLIP = {
  phone: ['phone_call', 'phone_call#up'],
  text: ['phone_text', 'phone_text#up'],
  rant: ['talk_angry', null],
  cower: ['crouch_idle', null],
  crossed: ['arms_folded', null],
  stretch: ['yawn', null],
  hi: ['wave', null],
  cheer: ['cheer', null],
  clap: ['clap', null],
};
/* Chooses the clips for this frame. Called by RChar.pose before the mixer runs, never for the main characters. */
function npcGait(c, s, v) {
  const p = s.npc,
    me = p.me,
    size = c.g.scale.x || 1,
    file = RB.map[c.L],
    k = HIPS[file.slice(0, -3)] || 1,
    wom = isF(file) ? 1 : 0,
    moving = s.st === 'walk' || s.st === 'panic',
    want = {};
  // the two built-in clips, when nothing better is there: feet that match the ground
  c.act.walk.timeScale = clamp(v / size / k / 1.03, 0.6, 2.3);
  c.act.run.timeScale = clamp(v / size / k / 3.4, 0.85, 1.7);
  c.clipAct = null;
  let base = null;
  if (moving) {
    const run = v > 3,
      n = run
        ? p.limp > 0
          ? 'run_hurt'
          : p.kid
            ? 'run_jog'
            : v > 5.2
              ? 'run_fast'
              : me && me.sway < 0.8
                ? 'run_jog'
                : 'run_normal'
        : p.limp > 0
          ? 'walk_hurt'
          : me && (me.late || p.hurryT > 0) && v > 1.3
            ? 'walk_fast'
            : p.st === 'fight' || !me || p.kid
              ? 'walk_normal'
              : me.gait;
    if (n && PACE[n] && npcHas(c, n)) {
      want[n] = 1;
      base = n;
    }
  } else if (s.st === 'idle' && me && !p.st0) {
    const n = s.talk || s.gest ? null : p.st === 'chat' ? 'listen' : me.stand;
    if (n && npcHas(c, n)) {
      want[n] = 1;
      base = n;
    }
  }
  const act = s.st === 'idle' || s.st === 'walk' ? p.act : null,
    A = act && ACTCLIP[act],
    a = A && A[moving ? 1 : 0];
  if (a && npcHas(c, a)) {
    if (moving) want[a] = 24;
    else {
      for (const n in want) delete want[n];
      want[a] = 1;
      base = a;
    }
    c.clipAct = act;
  }
  c.nx = c.nx || {};
  let sum = 0;
  for (const n in want)
    if (!c.nx[n]) {
      const q = c.mixer.clipAction(npcClipOf(file, n));
      q.play();
      q.time = Math.random() * q.getClip().duration;
      c.nx[n] = { a: q, w: 0 };
    }
  const ease = 1 - Math.exp(-(c.pdt || 0.016) * 9);
  for (const n in c.nx) {
    const q = c.nx[n],
      up = n.endsWith('#up');
    q.w = lerp(q.w, want[n] || 0, ease);
    if (!want[n] && q.w < 0.004) {
      q.a.stop();
      delete c.nx[n];
      continue;
    }
    q.a.setEffectiveWeight(q.w);
    if (!up) sum += q.w;
    if (PACE[n]) q.a.timeScale = clamp(v / size / k / PACE[n][wom], 0.55, 2.2);
  }
  // what the recorded clips cover is taken from the built-in ones
  const rest = Math.max(0, 1 - sum);
  for (const n in c.act) c.act[n].setEffectiveWeight(c.w[n] * rest);
  c.step = base && PACE[base] ? c.nx[base].a : c.act.walk;
  return base;
}
