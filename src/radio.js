'use strict';
/* ---------- RADIO AND MUSIC ----------
   Real recorded tracks from models/sounds/music. Three things can play: the car radio, the score (title screen, police
   chases, tense mission moments) and short jingles. Everything fades, and everything steps back while people talk. */
const STN = [
  { n: 'Radio Off', tag: 'Just you and the engine', c: '#8a8494' },
  {
    n: 'Coast Rock 104.5',
    tag: 'Loud guitars and complaints, with DJ Todd',
    c: '#00a8ff',
    dj: 'djtodd',
    l: [
      'rock_electric_rock',
      'rock_unchained_destiny',
      'rock_clean_rock',
      'country_country',
      'rock_downtown_destruction',
    ],
  },
  {
    n: 'La Raza FM',
    tag: 'Corridos about you, specifically',
    c: '#2ecc71',
    dj: 'djraza',
    l: ['mexican_corrido_del_repartidor', 'mexican_la_cucaracha', 'mexican_corrido_de_la_chancla'],
  },
  {
    n: 'Novela Beats',
    tag: 'Tears you can dance to',
    c: '#ff2a85',
    dj: 'djnovela',
    l: ['dance_cant_resist_the_groove', 'dance_funky_house', 'dance_silent_dance_floor'],
  },
  {
    n: 'Bajo 99.1',
    tag: 'Hip-hop and funk for low cars',
    c: '#b07cff',
    dj: 'djflaca',
    l: [
      'hiphop_funky_jam',
      'funk_make_money',
      'hiphop_sims_type_beat',
      'funk_make_funk',
      'hiphop_lofi_loop',
      'funk_sleep',
    ],
  },
  {
    n: 'Hammock Radio',
    tag: 'Slow down. Slower.',
    c: '#ffb800',
    dj: 'djbreezy',
    l: ['reggae_reggae', 'reggaeton_calor_de_taco'],
  },
];
/* Every line here is recorded, so keep them free of names and numbers that change. N is the name of the driver. */
const DJ = {
  djtodd: [
    "Good morning, San Cristóbal! It's Todd, and the Wi-Fi is down. Again. I've filed a complaint with the ocean.",
    "Next up, ninety minutes of me reading my landlord's texts through a translation app.",
    "Reminder! The word for 'pregnant' is not the word for 'embarrassed'. I have apologized to the pharmacy.",
    "Traffic report: there's a horse. That's it. That's the report.",
    'I asked for no ice and they brought me a chair. Beautiful country. Beautiful chair.',
    "Today's expat tip: 'ahorita' is not a unit of time. I've been waiting for a plumber since Lent.",
    'Weather: hot. Skin: also hot. My dermatologist has blocked my number.',
    'I tried the green salsa. I can no longer feel my eyebrows. Here comes a guitar solo!',
    'A rooster has been living in my studio for a week. He has better ratings than me.',
  ],
  djraza: [
    'N walked into the shootout wearing sandals. Respect, and also concern.',
    'They sent hard men after N. They should have sent a lawyer!',
    'Something exploded today. Our sources say: N. Again.',
    'N drives like the brakes are a rumor.',
    'This next verse is about a stolen car. You know who you are, N!',
    'A sandal flew at noon, and N caught it with his whole face.',
    'N fell, but the hospital has a loyalty card for him.',
    'Nothing today about N. The accordion is nervous.',
    'We dedicate this one to a real event that our lawyers call alleged.',
    'A quiet song now, for the pigeon in the plaza who pays no rent.',
    'My wife says this song is about her. It is about a truck. Both are beautiful.',
  ],
  djnovela: [
    'Previously: Esteban discovered that his twin is also his accountant!',
    'Guadalupe opens the letter. Inside, another, smaller letter. The bass drops.',
    'She slaps him. He slaps the wall. The wall was holding up the house.',
    'He is not dead, Rosalinda. He was in the bathroom. For six years.',
    'The mustache was fake. But the love, and the kick drum, were real!',
    "Tonight's finale: a wedding, a coma, and a very good DJ.",
    'I am your father, Ricardo. I am also your mother. It was a busy year.',
  ],
  djflaca: [
    'This is La Flaca on Bajo ninety-nine point one. If your car does not bounce, please walk.',
    'To the man who parked on my foot this morning: nice rims.',
    'My grandmother says this music is too loud. She is in the front row.',
    'Free advice: never race a taco truck downhill. The man has beans and no fear.',
    'Somebody left a goat in the back of a lowrider. It is fine. He is hitting the switches.',
    'Turn it up! If the police can not hear it, how will they know we have taste?',
  ],
  djbreezy: [
    'Hammock Radio. I was going to read the news, but then I lay down.',
    'The time is... later than it was. Here is some music.',
    'A caller asked me to hurry up. I will get back to him in spring.',
    'I have been hosting this show for eleven years. I have never stood up.',
    'If you are driving faster than this song, you are missing the beach.',
  ],
};
const DJNAME = { brad: 'José the Hat', kyle: 'Five-Star Kyle', cletus: 'Gator Cletus' };
const songName = (f) =>
  f
    .split('_')
    .slice(1)
    .map((w, i) => (i && /^(de|del|la|the)$/.test(w) ? w : w[0].toUpperCase() + w.slice(1)))
    .join(' ');

/* One playing file with a fade. Songs on a station go on while nobody listens, like a real one. */
class Track {
  constructor(f, loop) {
    this.a = new Audio(`models/sounds/${f}.ogg`);
    this.a.loop = !!loop;
    this.v = 0;
    this.to = 0;
  }
  upd(dt, gain) {
    this.v += clamp(this.to - this.v, -dt * 1.1, dt * 1.6);
    const on = this.v > 0.004;
    this.a.volume = clamp(this.v * gain, 0, 1);
    if (on && this.a.paused && !this.a.ended && !this.w) {
      // wait for the browser to allow sound; it refuses until the first key or click
      this.w = 1;
      const p = this.a.play();
      if (p)
        p.then(
          () => (this.w = 0),
          () => setTimeout(() => (this.w = 0), 700),
        );
      else this.w = 0;
    } else if (!on && !this.a.paused && !this.w) this.a.pause();
    return on;
  }
}
let jing = null;
function jingle(f) {
  if (!SET.master || !SET.music) return;
  if (jing) jing.pause();
  jing = new Audio(`models/sounds/ui/${f}.ogg`);
  jing.volume = clamp((SET.master * SET.music) / 1e4, 0, 1);
  const p = jing.play();
  if (p) p.catch(() => {});
}
const Radio = {
  on: 0, // station playing now
  song: null,
  at: [0, 0, 0, 0, 0, 0].map(() => Math.floor(Math.random() * 9)), // place in each station's list
  score: {},
  lineT: 8,
  heat: 0,
  /* what the score should be right now: [file, volume] */
  mood(dt) {
    const s = G.state;
    if (s !== 'play') return ['title_theme', 0.8];
    // a chase keeps its music for a few seconds after the last star, so that it doesn't stutter
    this.heat = HEAT.lv >= 2 && !P.dead ? 6 : Math.max(0, this.heat - dt);
    if (P.dead) return null;
    if (this.heat > 0) return [this.chase || (this.chase = pick(['chase_in_the_night', 'chase_chase'])), 0.75];
    this.chase = null;
    if (M.a && !DLG.cut) {
      if (M.a !== this.mis) {
        this.mis = M.a;
        this.tense = pick(['mission_heavy_heist', 'mission_tense_drive', 'mission_tension']);
      }
      const fight = PED.some(
        (p) => p.kind === 'foe' && !p.dead && (p.alert || !p.guard) && dist(p.x, p.y, P.x, P.y) < 600,
      );
      return [this.tense, fight ? 0.8 : 0.3];
    }
    return null;
  },
  /* real seconds, every frame, in menus too */
  upd(dt) {
    const quiet = G.paused && G.state === 'play' && !UI.tune,
      st = G.state === 'play' && (P.veh || UI.tune) && !P.dead ? SET.station || 0 : 0,
      said = Voice.el && !Voice.el.paused && !Voice.el.ended,
      duck = said || DLG.cut ? 0.35 : 1,
      gain = (SET.master * SET.music) / 1e4;
    // car radio
    if (st !== this.on) {
      this.on = st;
      if (this.song) this.song.to = 0;
      this.old = this.song;
      this.song = null;
      if (this.dj && Voice.id === this.dj) Voice.stop(); // the DJ stays in the car
      if (st) this.play(st);
    }
    if (this.song) {
      if (this.song.a.ended) {
        this.at[st]++;
        this.play(st);
      }
      this.song.to = quiet ? 0 : 0.75 * duck;
      this.song.upd(dt, gain);
    }
    if (this.old && !this.old.upd(dt, gain)) this.old = null;
    // score, only when no radio is on
    const m = quiet || st ? null : this.mood(dt);
    if (m && !this.score[m[0]]) this.score[m[0]] = new Track('music/' + m[0], true);
    for (const k in this.score) {
      const t = this.score[k];
      t.to = m && m[0] === k ? m[1] * duck : 0;
      if (!t.upd(dt, gain) && t.to === 0 && !t.a.paused) t.a.pause();
    }
    if (st && !quiet && !said && !DLG.cur && !DLG.cut) this.talk(dt, st);
  },
  play(s) {
    const S = STN[s],
      f = S.l[this.at[s] % S.l.length];
    this.song = new Track('music/' + f);
    this.now = songName(f);
    // drop in somewhere in the middle the first time
    if (!this.seen) this.seen = {};
    if (!this.seen[s]) {
      this.seen[s] = 1;
      const a = this.song.a;
      a.addEventListener('loadedmetadata', () => (a.currentTime = Math.random() * a.duration * 0.6), { once: true });
    } else if (G.state === 'play' && !UI.tune) ticker(S.n, this.now);
  },
  crime() {
    // something happened that the corrido singer wants to sing about
    if (SET.station === 2) this.lineT = Math.min(this.lineT, 9);
  },
  line() {
    const S = STN[SET.station];
    if (!S || !S.dj) return null;
    let l;
    do l = pick(DJ[S.dj]);
    while (l === this.last);
    this.last = l;
    return [S.dj, l.replace(/\bN\b/g, DJNAME[P.who])];
  },
  talk(dt, s) {
    if (!P.veh || UI.tune) return;
    this.lineT -= dt;
    if (this.lineT > 0) return;
    this.lineT = rnd(32, 55);
    const l = this.line();
    if (!l) return;
    Voice.say(l[0], l[1]);
    this.dj = Voice.id;
    ticker(STN[s].n, l[1]);
    logLine(VOX[l[0]].n + ' (radio)', l[1], STN[s].c);
  },
  tune(d) {
    SET.station = ((SET.station || 0) + d + STN.length) % STN.length;
    saveSettings();
    jingleTune();
    ticker(STN[SET.station].n, STN[SET.station].tag);
    this.lineT = 14;
  },
};
function jingleTune() {
  const a = new Audio('models/sounds/ui/radio_tune.ogg');
  a.volume = clamp((SET.master * SET.music) / 2e4, 0, 1);
  const p = a.play();
  if (p) p.catch(() => {});
}
