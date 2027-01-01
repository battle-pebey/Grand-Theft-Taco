'use strict';
/* ---------- hearing people ----------
   Recorded lines are in models/sounds/npc (made with tools/npc-voices); cries are in models/sounds/people.
   Several people can be heard at once, each from where they stand. */
const NVOX = { buf: new Map(), on: [], t: 0, pri: 0 };
function npcId(t) {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}
/* the recording of a line in a voice: {f: file, d: seconds}, or null */
function npcClip(v, t) {
  const c = (window.NPC_CLIPS || {})[v],
    id = c && npcId(t);
  return c && c[id] ? { f: `models/sounds/npc/${v}/${id}.ogg`, d: c[id] } : null;
}
function soundFile(f) {
  let q = NVOX.buf.get(f);
  if (q) {
    NVOX.buf.delete(f); // the most recently used ones stay at the end
    NVOX.buf.set(f, q);
    return q;
  }
  q = fetch(f)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status + ' ' + f))))
    .then((b) => AU.ctx.decodeAudioData(b));
  NVOX.buf.set(f, q);
  if (NVOX.buf.size > 60) NVOX.buf.delete(NVOX.buf.keys().next().value);
  return q;
}
/* play a file from where o stands. bus: 'voice' or 'sfx'. Gives up quietly when it cannot be played. */
function playAt(f, o, { bus = 'voice', v = 1, rate = 1, reach = 400, late = 0, who = o } = {}) {
  if (!AU.ok) return null;
  const s = { o: who, end: G.t + late + 4, stop() {} };
  soundFile(f)
    .then((b) => {
      if (s.cut) return;
      const c = AU.ctx,
        src = c.createBufferSource(),
        g = c.createGain(),
        pan = c.createStereoPanner(),
        dx = o.x - CAM.px,
        dy = o.y - CAM.pz,
        d = Math.hypot(dx, dy) || 1;
      src.buffer = b;
      src.playbackRate.value = rate;
      g.gain.value = v * clamp(1.15 - dist(o.x, o.y, P.x, P.y) / reach, 0.05, 1);
      pan.pan.value = clamp((-dx * Math.sin(CAM.yaw) + dy * Math.cos(CAM.yaw)) / d, -1, 1) * 0.7 * Math.min(1, d / 80);
      src.connect(g);
      g.connect(pan);
      pan.connect(AU[bus]);
      src.start(c.currentTime + late);
      s.stop = () => {
        g.gain.linearRampToValueAtTime(0, c.currentTime + 0.08);
        src.stop(c.currentTime + 0.1);
      };
    })
    .catch(() => {});
  return s;
}
/* near: 0 right here, 1 as far as the words can be read */
function npcVoice(p, me, t, mood, clip, near, len) {
  if (!SET.voice || !SET.master) return;
  if (DLG.cur && mood < 2) return; // the story is talking
  const on = (NVOX.on = NVOX.on.filter((s) => s.end > G.t));
  if (clip) {
    const mine = on.find((s) => s.o === p);
    if (mine) {
      mine.cut = 1;
      mine.stop();
      on.splice(on.indexOf(mine), 1);
    }
    // three people at a time; somebody shouting takes the place of somebody chatting
    if (on.length > 2) {
      const q = on.find((s) => s.mood < mood);
      if (!q) return;
      q.cut = 1;
      q.stop();
      on.splice(on.indexOf(q), 1);
    }
    const late = p.cryT > G.t ? p.cryT - G.t : 0,
      s = playAt(clip.f, p, {
        rate: me.vp,
        v: [0.7, 0.9, 1.1][mood] * (DLG.cur ? 0.35 : 1),
        reach: [260, 360, 560][mood],
        late,
      });
    if (s) {
      s.mood = mood;
      s.end = G.t + late + len;
      on.push(s);
    }
    return;
  }
  // no recording: the computer's own voice, one person at a time
  const v = VOX[me.v];
  if (!v || DLG.cur || near > 0.75 || (G.t < NVOX.t && mood <= NVOX.pri)) return;
  v.p = v.p0 * me.vp * [1, 1.06, 1.16][mood];
  v.r = v.r0 * [1, 1.08, 1.22][mood];
  Voice.say(me.v, mood === 2 ? t.replace(/\.$/, '!') : t, SET.voiceTier === 1 ? 4 : undefined);
  NVOX.t = G.t + len;
  NVOX.pri = mood;
}
/* sounds without words. The same person always cries out in the same voice. */
const CRY = {
  hurt: {
    m: ['man1_hurt_1', 'man1_hurt_2', 'man1_hurt_3'],
    m2: ['man2_hurt_1', 'man2_hurt_2', 'man2_hurt_3'],
    w: ['woman1_hurt_1', 'woman1_hurt_2'],
    w2: ['woman2_hurt_1', 'woman2_hurt_2'],
  },
  death: { m: ['man1_death'], m2: ['man2_death'], w: ['woman1_death'], w2: ['woman2_death'] },
  scream: {
    m: ['man_scream_1', 'man_scream_2', 'man_scream_3'],
    w: ['woman_scream_1', 'woman_scream_2', 'woman_scream_3'],
  },
  effort: { m: ['man1_effort'], m2: ['man2_effort'], w: ['woman1_effort'] },
  laugh: { m: ['man1_laugh'], m2: ['man2_laugh'], w: ['woman1_laugh'], w2: ['woman2_laugh'] },
  gasp: { m: ['gasp_1', 'gasp_2'], w: ['gasp_1', 'gasp_2'] },
};
function npcCry(p, k, v = 1) {
  if (p.cryT > G.t || p.kid || dist(p.x, p.y, P.x, P.y) > 620) return;
  if (p.two === undefined) p.two = rnd() < 0.5 ? '2' : '';
  const g = isWoman(p.look) ? 'w' : 'm',
    l = CRY[k][g + p.two] || CRY[k][g],
    n = pick(l.filter((f) => f !== CRY.last || l.length < 2));
  CRY.last = n;
  p.cryT = G.t + (k === 'death' || k === 'scream' ? 1.1 : 0.45);
  playAt(`models/sounds/people/${n}.ogg`, p, {
    bus: 'sfx',
    v,
    rate: ((p.me && p.me.vp) || 1) * rnd(0.97, 1.03),
    reach: 620,
  });
}
