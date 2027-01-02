/* Realistic people: Rocketbox avatars with walk/talk animation and mouth shapes.
   Same interface as Char3, which stays as the fallback and for the costumed characters. */
'use strict';
const RB = {
  ready: false,
  models: {},
  clips: {},
  map: {
    brad: 'Male_Adult_01',
    tourist: 'Male_Adult_01',
    kyle: 'Male_Adult_04',
    cletus: 'Male_Adult_16',
    chente: 'Business_Male_04',
    morales: 'Police_Male_03',
    abuela: 'Female_Adult_13',
    thug: 'Wood_Male_01',
    thug2: 'Male_Adult_07',
    heavy: 'Security_Male_01',
    cop1: 'Police_Male_01',
    cop2: 'Police_Male_02',
    cop3: 'Military_Male_02',
    mariachi: 'Business_Male_01',
    investor: 'Business_Male_06',
    tanner: 'Male_Adult_10',
    mayor: 'Business_Male_01',
    luthier: 'Male_Adult_14',
    hunter: 'Male_Adult_13',
    flor: 'Female_Adult_17',
    manager: 'Female_Adult_08',
    angry: 'Business_Male_06',
    civ0: 'Male_Adult_02',
    civ1: 'Female_Adult_01',
    civ2: 'Male_Adult_08',
    civ3: 'Female_Adult_08',
    civ4: 'Male_Adult_09',
    civ5: 'Female_Adult_17',
    civ6: 'Male_Adult_13',
    civ7: 'Female_Party_02',
    civ8: 'Male_Adult_14',
    civ9: 'Female_Adult_01',
    civ10: 'Male_Adult_07',
    civ11: 'Female_Adult_08',
    civ12: 'Male_Adult_02',
    civ13: 'Female_Adult_17',
  },
  files: {
    brad: 'Jose',
    abuela: 'Lupe',
    mayor: 'Male_Adult_03',
    luthier: 'Gardener_Male_01',
    hunter: 'Male_Adult_05',
    flor: 'Female_Adult_09',
    manager: 'Business_Female_01',
    angry: 'Business_Male_05',
  },
  has(L) {
    return this.ready && !!this.models[this.map[L]];
  },
  /* returns a promise that is done when the people can be used; a failure falls back to the simple figures */
  load(progress = () => {}) {
    if (!window.PEOPLE_GLB || !THREE.GLTFLoader) return Promise.resolve();
    const loader = new THREE.GLTFLoader(),
      names = Object.keys(PEOPLE_GLB);
    const one = (n) =>
      new Promise((ok, no) => {
        const s = atob(PEOPLE_GLB[n]),
          a = new Uint8Array(s.length);
        for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
        loader.parse(a.buffer, '', (g) => ok([n, g]), no);
      });
    // one at a time, so the loading screen stays smooth
    return (async () => {
      const list = [];
      for (const n of names) {
        list.push(await one(n));
        progress(list.length / names.length);
      }
      // José, Abuela Lupe and people with one big scene are separate files; map names the stand-in if one is missing
      await Promise.all(
        Object.entries(this.files).map(
          ([w, n]) =>
            new Promise((ok) =>
              loader.load(
                `models/people/${n}.glb`,
                (g) => {
                  this.map[w] = n;
                  ok(list.push([n, g]));
                },
                undefined,
                (e) => {
                  console.error(n + ' is missing, a stand-in takes their place', e);
                  ok();
                },
              ),
            ),
        ),
      );
      return list;
    })()
      .then((list) => {
        for (const [n, g] of list) {
          if (n.startsWith('anim_')) {
            const c = {};
            for (const clip of g.animations) {
              clip.tracks = clip.tracks.filter(
                (t) => t.name.endsWith('.quaternion') || /^Bip01(_Pelvis)?\.position$/.test(t.name),
              );
              c[clip.name] = clip;
            }
            this.clips[n.slice(5)] = c;
          } else {
            g.scene.traverse((o) => {
              if (o.isMesh) {
                o.castShadow = true;
                o.receiveShadow = true;
                o.frustumCulled = false;
                o.material.envMapIntensity = 0.5;
              }
            });
            this.models[n] = g.scene;
          }
        }
        window.PEOPLE_GLB = null;
        this.ready = true;
        for (const k in POOL3) delete POOL3[k];
      })
      .catch((e) => console.error('People models failed to load', e));
  },
};
const newChar = (L) => (RB.has(L) ? new RChar(L) : new Char3(L));

const _a = new THREE.Vector3(),
  _b = new THREE.Vector3(),
  _d = new THREE.Vector3(),
  _q = new THREE.Quaternion(),
  _w = new THREE.Quaternion(),
  _p = new THREE.Quaternion(),
  _X = new THREE.Vector3(1, 0, 0);
class RChar {
  constructor(L) {
    this.L = L;
    const file = RB.map[L],
      src = RB.models[file];
    this.g = new THREE.Group();
    this.m = new THREE.Group();
    this.inner = THREE.SkeletonUtils.clone(src);
    this.inner.scale.setScalar(U);
    this.m.add(this.inner);
    this.g.add(this.m);
    this.sc = 1;
    this.by = 0;
    this.wp = null;
    this.drop = 0;
    this.w = { idle: 1, talk: 0, walk: 0, run: 0 };
    this.clock = Math.random() * 9;
    this.face = [];
    this.bone = {};
    this.inner.traverse((o) => {
      if (o.isBone) this.bone[o.name.replace('Bip01_', '')] = o;
      if (o.isMesh && o.morphTargetDictionary) this.face.push(o);
    });
    this.rest = {};
    for (const n in this.bone) if (n.includes('Finger')) this.rest[n] = this.bone[n].quaternion.clone();
    this.g.updateMatrixWorld(true);
    this.home = this.g.worldToLocal(this.bone.Pelvis.getWorldPosition(new THREE.Vector3()));
    this.mixer = new THREE.AnimationMixer(this.inner);
    const C = (k) => this.mixer.clipAction(npcClipOf(file, k)); // npcmodels.js
    this.act = {};
    for (const k of ['idle', 'walk', 'run']) this.act[k] = C(k);
    this.act.talk = C((L.length + L.charCodeAt(0)) % 2 ? 'talk2' : 'talk');
    for (const k in this.act) {
      const a = this.act[k];
      a.play();
      a.setEffectiveWeight(this.w[k]);
      a.time = Math.random() * a.getClip().duration;
    }
  }
  weapon(w) {
    if (this.wp === w) return;
    this.wp = w;
    if (this.wm) {
      this.g.remove(this.wm);
      this.wm = null;
    }
    if (w && w !== 'fists') {
      this.wm = weaponMesh(w);
      this.g.add(this.wm);
      this.gp = null;
    }
  }
  /* turn a bone so that it points along (x,y,z) in the character's own space (+Z is forward, +X is its left) */
  point(name, child, x, y, z, k = 1) {
    const b = this.bone[name],
      c = this.bone[child];
    if (!b || !c || k <= 0) return;
    b.updateWorldMatrix(true, false);
    c.updateWorldMatrix(false, false);
    b.getWorldPosition(_a);
    c.getWorldPosition(_b);
    _b.sub(_a).normalize();
    this.g.getWorldQuaternion(_w);
    _d.set(x, y, z).normalize().applyQuaternion(_w);
    _q.setFromUnitVectors(_b, _d);
    b.getWorldQuaternion(_w);
    _q.multiply(_w);
    b.parent.getWorldQuaternion(_p).invert();
    _p.multiply(_q);
    b.quaternion.slerp(_p, k);
  }
  arm(s, u, f) {
    this.point(s + '_UpperArm', s + '_Forearm', u[0], u[1], u[2]);
    this.point(s + '_Forearm', s + '_Hand', f[0], f[1], f[2]);
  }
  leg(s, t, c) {
    this.point(s + '_Thigh', s + '_Calf', t[0], t[1], t[2]);
    this.point(s + '_Calf', s + '_Foot', c[0], c[1], c[2]);
  }
  pose(s, dt) {
    let st = s.st;
    const moving = st === 'walk' || st === 'panic',
      v = (s.sp || 0) / 1.12 / U; /* metres per second */
    this.clock += dt;
    const running = moving && v > 3,
      chat = (s.talk || s.gest) && !moving && !s.aim && (st === 'idle' || st === 'sit');
    const want = {
        idle: moving || chat ? 0 : 1,
        talk: chat ? 1 : 0,
        walk: moving && !running ? 1 : 0,
        run: running ? 1 : 0,
      },
      k = 1 - Math.exp(-dt * 10);
    for (const n in want) {
      this.w[n] = lerp(this.w[n], want[n], k);
      this.act[n].setEffectiveWeight(this.w[n]);
    }
    this.act.walk.timeScale = clamp(v / 1.4, 0.6, 2.2);
    this.act.run.timeScale = clamp(v / 4, 0.6, 1.8);
    // fights, falls, jumps and crouching are recorded moves (gfx/actions.js); they take over from the poses below
    if (actionPre(this, s, dt)) st = 'act';
    // The mixer only writes bones whose animated value changed, so first undo what the code below turned last frame.
    if (this.raw) this.raw.forEach((q, i) => this.bones[i].quaternion.copy(q));
    else {
      this.bones = Object.values(this.bone);
      this.raw = this.bones.map((b) => b.quaternion.clone());
    }
    this.pdt = dt;
    if (s.npc && s.npc.kind !== 'ally') npcGait(this, s, v); // the main characters keep their own funny walk
    this.mixer.update(dt);
    this.bones.forEach((b, i) => this.raw[i].copy(b.quaternion));
    /* stay on the spot: the game moves people itself */
    this.inner.position.x = 0;
    this.inner.position.z = 0;
    this.g.updateWorldMatrix(true, true);
    this.g.worldToLocal(this.bone.Pelvis.getWorldPosition(_a));
    this.inner.position.x = this.home.x - _a.x;
    this.inner.position.z = this.home.z - _a.z;
    let drop = 0;
    const t = s.t;
    if (st === 'sit') {
      drop = 0.47;
      for (const [q, x] of [
        ['L', 0.12],
        ['R', -0.12],
      ])
        this.leg(q, [x, -0.05, 1], [0, -1, 0.12]);
      this.arm('L', [0.15, -0.75, 0.45], [-0.05, -0.15, 1]);
      this.arm('R', [-0.15, -0.75, 0.45], [0.05, -0.15, 1]);
    }
    if (st === 'bike') {
      drop = 0.2;
      for (const [q, x] of [
        ['L', 0.28],
        ['R', -0.28],
      ])
        this.leg(q, [x, -0.35, 1], [0, -1, -0.05]);
      this.arm('L', [0.15, -0.55, 0.8], [-0.05, -0.15, 1]);
      this.arm('R', [-0.15, -0.55, 0.8], [0.05, -0.15, 1]);
    }
    if (st === 'panic') {
      const a = Math.sin(t * 14) * 0.25;
      this.arm('L', [0.5, 1, a], [0.1, 1, 0.1 - a]);
      this.arm('R', [-0.5, 1, -a], [-0.1, 1, 0.1 + a]);
    }
    if (st === 'dance') {
      const a = Math.sin(t * 6 + (s.ph || 0));
      drop = Math.abs(a) * 0.05;
      this.arm('L', [0.7, 0.2 + a * 0.5, 0.4], [0.1, 1, 0.3]);
      this.arm('R', [-0.7, 0.2 - a * 0.5, 0.4], [-0.1, 1, 0.3]);
    }
    if (st === 'air') {
      this.leg('L', [0.05, -0.6, 0.8], [0, -0.8, -0.6]);
      this.leg('R', [-0.05, -1, -0.1], [0, -0.8, -0.5]);
      this.arm('L', [0.8, -0.1, 0.5], [0.5, 0.2, 0.8]);
      this.arm('R', [-0.8, -0.1, 0.5], [-0.5, 0.2, 0.8]);
    }
    /* swimming: front crawl while moving, treading water when still. Directions are in the character's upright space. */
    const crawl = st === 'swim' && v > 1;
    this.prone = lerp(this.prone || 0, crawl ? 1 : 0, 1 - Math.exp(-dt * 5));
    if (st === 'swim') {
      this.stroke = (this.stroke || 0) + dt * (crawl ? clamp(2.6 + v * 0.55, 3, 6.5) : 2.6);
      const a = this.stroke,
        q = this.prone;
      for (const [n, x, ph] of [
        ['L', 1, 0],
        ['R', -1, PI],
      ]) {
        const up = Math.sin(a + ph),
          fw = Math.cos(a + ph),
          sc = Math.sin(a * 1.1 + ph * 0);
        // crawl: the arm circles forward over the water and pulls back under it; treading: both arms scull sideways
        this.arm(
          n,
          [x * lerp(0.9, 0.28, q), lerp(-0.45, up, q), lerp(0.45 + sc * 0.45, fw, q)],
          [
            x * lerp(0.75, up > 0 ? 0.35 : 0.05, q),
            lerp(-0.15, up > 0 ? up * 0.25 : up, q),
            lerp(0.7 - sc * 0.7, fw + (up > 0 ? 0.7 : 0.1), q),
          ],
        );
        const kick = Math.sin(a * 2.4 + ph);
        this.leg(
          n,
          [x * lerp(0.22, 0.06, q), lerp(-1, -0.12 + kick * 0.22, q), lerp(0.45 + kick * 0.25, -1, q)],
          [x * lerp(0.1, 0.03, q), lerp(-1, -0.05 + Math.min(0, kick) * 0.35, q), lerp(-0.35 + kick * 0.3, -1, q)],
        );
      }
      const h = this.bone.Head;
      if (h && q > 0.05) this.point('Neck', 'Head', 0, 0.45, 1, q * 0.8);
    }
    if (s.aim && !s.p) {
      const p = s.pitch || 0;
      this.arm('R', [-0.08, p - 0.06, 1], [0.05, p, 1]);
      if (s.aim !== 'one') this.arm('L', [-0.12, p - 0.4, 0.9], [-0.6, p + 0.15, 0.8]);
    }
    if (st === 'melee' || st === 'throw') {
      const q = s.k;
      this.arm(
        'R',
        [-0.4 + q * 0.7, lerp(0.9, -0.2, q), lerp(-0.2, 1, q)],
        [-0.2 + q * 0.5, lerp(1, -0.2, q), lerp(0.2, 1, q)],
      );
    }
    if (s.npc) drop = npcPose(this, s, dt, drop); // npcpose.js
    if (s.look !== undefined && this.bone.Head) {
      const h = this.bone.Head;
      h.updateWorldMatrix(true, false);
      h.parent.getWorldQuaternion(_p);
      _d.set(0, 1, 0).applyQuaternion(_p.invert());
      _q.setFromAxisAngle(_d, clamp(s.look, -0.9, 0.9));
      h.quaternion.premultiply(_q);
    }
    this.mouth(s.talk, dt);
    this.drop = lerp(this.drop, drop, 1 - Math.exp(-dt * 14));
    this.inner.position.y = -this.drop * U;
    this.by = lerp(this.by, st === 'down' ? 1 : 0, 1 - Math.exp(-dt * 7));
    // prone swimmers pivot so the body lies along the surface, 13 units above the feet
    this.m.rotation.x = (-this.by * PI) / 2 + this.prone * 1.38;
    this.m.position.y = this.by * 2.2 + this.prone * 9.5 - (st === 'swim' ? (1 - this.prone) * 3.5 : 0);
    this.m.position.z = this.by * 10 - this.prone * 13;
    if (s.p) actionPost(this, s, dt);
    else if (this.wm) {
      this.g.updateWorldMatrix(true, true);
      this.g.worldToLocal(this.bone.R_Hand.getWorldPosition(this.wm.position));
      this.wm.quaternion.setFromAxisAngle(_X, s.aim ? -(s.pitch || 0) : PI / 2);
    }
    this.steady(s, dt);
  }
  /* No joint may turn faster than a body can, so that changing from one movement to the next never looks like a twitch.
     A blow is allowed to be quicker than a walk. */
  steady(s, dt) {
    const q = s.p || {},
      max = dt * (q.mv ? 34 : q.fl ? 26 : 17);
    if (!this.was) this.was = this.bones.map((b) => b.quaternion.clone());
    else if (this.wasOf === s.p && dt > 0)
      for (let i = 0; i < this.bones.length; i++) {
        const b = this.bones[i].quaternion,
          a = this.was[i].angleTo(b);
        if (a > max) b.copy(_q.copy(this.was[i]).slerp(b, max / a));
      }
    this.wasOf = s.p;
    this.bones.forEach((b, i) => this.was[i].copy(b.quaternion));
  }
  mouth(talk, dt) {
    // a recorded line brings its own mouth shapes; otherwise make some up
    const now = talk && Voice.mouth();
    const c = this.clock,
      seq = ['aa', 'ee', 'pp', 'oh', 'aa', 'oh', 'ee', 'aa', 'pp'],
      i = Math.floor(c * 9),
      cur = seq[(i * 7 + (i >> 2)) % seq.length],
      k = 1 - Math.exp(-dt * 22),
      blink = c % 3.7 < 0.13 ? 1 : 0;
    for (const o of this.face) {
      const d = o.morphTargetDictionary,
        f = o.morphTargetInfluences;
      for (const n of ['aa', 'ee', 'oh', 'pp'])
        if (n in d) f[d[n]] = lerp(f[d[n]], now ? (n === now[0] ? now[1] : 0) : talk && n === cur ? 0.6 : 0, k);
      for (const n of ['blinkL', 'blinkR']) if (n in d) f[d[n]] = blink;
    }
  }
}
