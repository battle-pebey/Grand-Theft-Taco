'use strict';
/* ---------- who people are: a job first, then everything else ----------
   The job decides pay, pace, phone, wallet and what someone talks about. Looks are drawn separately, and only
   clothes follow the job (a suit, overalls), never anything else about a person. Patience and temper are random
   for everybody and are not shown anywhere. */
const CIV = [...Array(14)].map((_, i) => 'civ' + i);
/* n: job, pay: 0-3, sp: walking pace in units a second, hurry: chance of being late, wear: outfits that fit the job,
   say: small talk, call: one side of a phone call */
const JOBS = {
  baker: {
    n: 'baker',
    pay: 1,
    sp: [15, 19],
    hurry: 0.15,
    say: ["Up since three. The bread doesn't bake itself.", "You smell that? That's my whole morning."],
    call: [
      'No, the sourdough isn\'t "sad". It\'s resting.',
      'Forty rolls. Four, zero. Not four hundred.',
      'Then who ordered four hundred?',
    ],
  },
  nurse: {
    n: 'nurse',
    pay: 1,
    sp: [17, 21],
    hurry: 0.4,
    wear: ['medic0', 'medic1'],
    say: ['Twelve hours on my feet. Please be normal.', 'Drink some water. You look like a raisin.'],
    call: [
      'Is he awake? Good. Is he still singing?',
      "No, you can't keep the cast as a hat.",
      "I'm two blocks away, hold the elevator.",
    ],
  },
  builder: {
    n: 'construction worker',
    pay: 1,
    sp: [15, 19],
    hurry: 0.15,
    wear: ['builder0', 'builder1'],
    say: ['That wall? Built it. That crack? Not me.', 'Lunch is the best part of the building.'],
    call: [
      "It's supposed to lean. A little. Don't touch it.",
      'How many bags of cement? And where did you put it?',
      "On the boss's car. Okay. Nobody move.",
    ],
  },
  lawyer: {
    n: 'lawyer',
    pay: 3,
    sp: [18, 22],
    hurry: 0.45,
    wear: ['biz0', 'biz1', 'biz2'],
    say: ['This conversation is being billed.', "I'd advise you not to finish that sentence."],
    call: ['Tell him to say nothing. Nothing at all.', 'He said WHAT to the judge?', 'Fine. We plead creative.'],
  },
  teacher: {
    n: 'teacher',
    pay: 1,
    sp: [16, 20],
    hurry: 0.25,
    say: ["Walk, don't run. Sorry. Habit.", 'Thirty-one kids and one working marker.'],
    call: [
      'He ate the whole glue stick? Which flavor?',
      "No, dragons aren't a history topic.",
      "I'll call his mother. Again.",
    ],
  },
  fisher: {
    n: 'fisherman',
    pay: 0,
    sp: [14, 17],
    hurry: 0.05,
    say: ["It was this big. Bigger. Ask anyone who wasn't there.", 'The sea is in a mood today.'],
    call: ['If the boat is sinking, why are you calling me?', 'Use the bucket. The other bucket.', "Fine, I'm coming."],
  },
  student: {
    n: 'student',
    pay: 0,
    sp: [16, 21],
    hurry: 0.35,
    wear: ['sport2'],
    say: ["I have an exam in ten minutes. On what, I don't know.", 'Is there free food near here?'],
    call: [
      'Did you study? No? Great, we fail together.',
      'Just write your name big. It fills space.',
      'Bro. BRO. It was today?',
    ],
  },
  cook: {
    n: 'taco cook',
    pay: 0,
    sp: [15, 19],
    hurry: 0.3,
    wear: ['chef0'],
    say: ['Everybody wants extra salsa. Nobody respects the salsa.', 'I dream in tortillas.'],
    call: [
      "We're out of cilantro? We're out of TIME, Hector.",
      "Don't serve that. Don't even look at it.",
      'Ten minutes. Hide the health inspector.',
    ],
  },
  office: {
    n: 'office worker',
    pay: 2,
    sp: [17, 21],
    hurry: 0.45,
    wear: ['biz0', 'biz2', 'biz3'],
    say: ['That meeting was an email. The email was a mistake.', 'If anyone asks, I was at the dentist.'],
    call: [
      'Yes, I see the spreadsheet. I see it when I sleep.',
      'Can you hear me? I can hear you. Can you hear me?',
      "You're on mute, Ricardo.",
    ],
  },
  banker: {
    n: 'banker',
    pay: 3,
    sp: [17, 21],
    hurry: 0.35,
    wear: ['biz0', 'biz1', 'biz3'],
    say: ['Your money is safe. Mine is safer.', 'Interest rates are a feeling, really.'],
    call: [
      'How much? In which currency? Since when?',
      'Don\'t say "gone". Say "moved".',
      'Sell. No, the other one. Oh no.',
    ],
  },
  courier: {
    n: 'courier',
    pay: 0,
    sp: [19, 23],
    hurry: 0.7,
    wear: ['courier0'],
    say: ["Can't stop. The app is watching me.", 'This soup was hot when I got it.'],
    call: [
      "I'm outside. No, the other outside.",
      'It says "blue door". They are ALL blue doors.',
      'Five stars, please. I have a cat.',
    ],
  },
  janitor: {
    n: 'janitor',
    pay: 0,
    sp: [14, 18],
    hurry: 0.1,
    say: ["You wouldn't believe what people flush.", 'I just mopped there. Spiritually.'],
    call: ['A goat? In which bathroom?', "Don't chase it. It can tell.", "I'm bringing the big mop."],
  },
  waiter: {
    n: 'waiter',
    pay: 0,
    sp: [16, 20],
    hurry: 0.3,
    say: ['They tipped me in advice again.', 'The soup of the day is yesterday.'],
    call: [
      'Table six wants to marry table nine. Let them.',
      'Tell him the fish is fresh. It is. To us.',
      "I'm five minutes away, cover for me.",
    ],
  },
  mechanic: {
    n: 'mechanic',
    pay: 1,
    sp: [15, 19],
    hurry: 0.15,
    wear: ['builder0'],
    say: ['I can hear your alternator crying from here.', 'Duct tape is a philosophy.'],
    call: [
      "If it's smoking, stop driving it. Yes, now.",
      'You put WHAT in the radiator?',
      "Horchata. Okay. That's a new one.",
    ],
  },
  realtor: {
    n: 'real estate agent',
    pay: 2,
    sp: [16, 20],
    hurry: 0.3,
    wear: ['biz2', 'biz3'],
    say: ['Cozy means small. Charming means haunted.', 'I could get you a great deal on a sinkhole.'],
    call: [
      'Ocean view, yes. On a clear day. From the roof.',
      "It isn't a crack, it's a feature wall.",
      "Cash? I'm running. Don't move.",
    ],
  },
  coder: {
    n: 'programmer',
    pay: 2,
    sp: [15, 20],
    hurry: 0.2,
    say: ['It works on my machine.', "I haven't seen the sun in a week. It's loud."],
    call: ['Did you turn it off and on? Off, AND on?', 'Who deployed on a Friday?', 'It was me. Hang up.'],
  },
  doctor: {
    n: 'doctor',
    pay: 3,
    sp: [17, 21],
    hurry: 0.4,
    wear: ['medic0', 'medic1'],
    say: ['That cough? Ten more minutes of it and call me.', "I'm off duty. Bleed quietly."],
    call: [
      'Count the sponges again. Count them slowly.',
      "No, WebMD isn't a second opinion.",
      "Prep the room, I'm parking.",
    ],
  },
  trainer: {
    n: 'surf instructor',
    pay: 0,
    sp: [16, 21],
    hurry: 0.05,
    wear: ['sport0', 'sport1', 'sport2'],
    say: ["You've got to feel the wave, man.", "I have sand in places sand shouldn't be."],
    call: ['Dude. Dude. Is the board okay?', 'And Kevin? Is Kevin okay?', 'But the board is okay.'],
  },
  musician: {
    n: 'musician',
    pay: 0,
    sp: [14, 19],
    hurry: 0.1,
    wear: ['mariachi'],
    say: ['Three weddings, one funeral, same playlist.', 'I know four chords and a lot of heartbreak.'],
    call: [
      'They want the sad one? At a birthday?',
      'Fine, but the trumpet costs extra.',
      "He's the birthday boy AND the divorce. Got it.",
    ],
  },
  retired: {
    n: 'retired',
    pay: 1,
    sp: [10, 13],
    hurry: 0,
    wear: ['abuela', 'elder0', 'elder1'],
    say: ['In my day this was all avocado trees.', 'Stand up straight. You look like a question mark.'],
    call: [
      'Who is this? No, who is THIS?',
      "I'm holding it to my ear. Which ear?",
      "Did you eat? You sound like you didn't eat.",
    ],
  },
  tourist: {
    n: 'tourist',
    pay: 2,
    sp: [12, 17],
    hurry: 0.02,
    wear: ['tourist', 'sport2'],
    say: ['Is this the authentic part?', "Excuse me, where is the beach? Oh. That's the beach."],
    call: [
      'Honey, they have pyramids AND wifi.',
      "I'm not sunburned, I'm glowing.",
      "It's very safe here! Hold on. Someone is shouting.",
    ],
  },
};
/* which jobs are common where */
const JOBMIX = {
  pd: 'tourist tourist tourist waiter cook trainer fisher realtor student nurse courier musician retired baker janitor builder teacher office',
  sc: 'office office banker lawyer coder courier student student teacher nurse doctor baker builder mechanic janitor waiter cook realtor musician retired tourist',
  '': 'builder mechanic baker teacher retired student cook courier fisher nurse musician janitor',
};
for (const k in JOBMIX) JOBMIX[k] = JOBMIX[k].split(' ');

/* Outfits that arrive with the collected models. Anything without a model falls back to ordinary clothes. */
Object.assign(RB.map, {
  biz0: 'Business_Male_01',
  biz1: 'Business_Male_06',
  biz2: 'Business_Female_01',
  biz3: 'Business_Male_05',
  medic0: 'Medical_Female_01',
  medic1: 'Medical_Male_01',
  builder0: 'Construction_Male_01',
  builder1: 'Construction_Male_03',
  courier0: 'Delivery_Male_01',
  chef0: 'Chef_Female_01',
  sport0: 'Sports_Female_01',
  sport1: 'Sports_Male_01',
  sport2: 'Sports_Male_03',
  elder0: 'Male_Adult_05',
  elder1: 'Gardener_Male_01',
  kid0: 'Male_Child_01',
  kid1: 'Female_Child_01',
  kid2: 'Male_Child_02',
  kid3: 'Female_Child_02',
});
/* more ordinary people: these join the crowd as soon as their models exist */
const CIV2 = (
  'Male_Adult_06 Male_Adult_11 Male_Adult_12 Male_Adult_17 Male_Adult_18 Male_Adult_20 Female_Adult_02 Female_Adult_03 ' +
  'Female_Adult_05 Female_Adult_07 Female_Adult_09 Female_Adult_11 Female_Adult_12 Female_Adult_14'
).split(' ');
CIV2.forEach((m, i) => {
  RB.map['cit' + i] = m;
  CIV2[i] = 'cit' + i;
});
for (const k in RB.map)
  if (!LOOKS[k])
    LOOKS[k] = {
      ...LOOKS[/^Female/.test(RB.map[k]) ? 'civ3' : 'civ2'],
      ...(/^biz/.test(k) ? { shirt: '#fff', vest: '#3d4657', pants: '#3d4657', hat: null } : {}),
      ...(/^kid/.test(k)
        ? {
            shirt: ['#e4572e', '#ffd93d', '#3a86ff', '#9b5de5'][k.slice(3)],
            dress: null,
            hat: null,
            stache: null,
            shorts: 1,
          }
        : {}),
    };
const isWoman = (L) => /^Female|^[A-Za-z]+_Female/.test(RB.map[L] || '');
/* before the 3D people are loaded everything counts as available */
const worn = (L) => !RB.ready || RB.has(L);

const NAMES = {
  w: 'Maya Rosa Claire Elena Denise Lucia Hannah Pilar Joan Carmen Tess Ines Grace Paloma Nora Sofia Ruth Camila'.split(
    ' ',
  ),
  m: 'Mateo Frank Hector Leo Oscar Dave Ramon Marcus Luis Pete Diego Andre Tomas Glenn Rafael Victor Sam Emilio'.split(
    ' ',
  ),
};
/* Each person speaks with one of these, a little higher or lower. Number 6 is for older people. The recordings are
   made with tools/npc-voices; the numbers here are only for the computer's own voice, when a recording is missing. */
const NPCV = {
  w: [
    [1.05, 1.02],
    [1.18, 1.12],
    [0.94, 0.94],
    [1.12, 0.98],
    [1, 1.14],
    [0.9, 1.05],
    [0.8, 0.9],
  ],
  m: [
    [0.92, 1],
    [1.06, 1.12],
    [0.78, 0.92],
    [0.98, 0.95],
    [0.86, 1.1],
    [1.1, 1.04],
    [0.7, 0.88],
  ],
};
for (const g in NPCV)
  NPCV[g].forEach(([p, r], i) => {
    VOX['npc' + g + i] = {
      n: 'Passerby',
      c: '#e8e2d6',
      p,
      r,
      p0: p,
      r0: r,
      l: 'en',
      f: (g === 'w' ? 250 : 150) * p,
      w: 'triangle',
      nv: g === 'w' ? 'af_bella' : 'am_adam',
      want:
        g === 'w' ? /female|zira|jenny|aria|samantha|susan|hazel|karen/i : /david|mark|guy|ryan|eric|daniel|alex|male/i,
    };
  });
VOX.kidb = { ...VOX.npcw1, p0: 1.6 };
VOX.kidg = { ...VOX.npcw1, p0: 1.8 };
/* Not every voice says every line, so a crowd sounds like different people with their own way of putting things. */
const jobVoice = (job, i) => (job === 'retired' ? i === 6 : i < 6 && i % 2 === Object.keys(JOBS).indexOf(job) % 2);
const knows = (v, i) => /^kid/.test(v) || (i + +v[4]) % 3 > 0;

function persona(look, o = {}) {
  const rg = o.rg || '',
    job =
      o.job ||
      (look === 'tourist'
        ? 'tourist'
        : look === 'mariachi'
          ? 'musician'
          : look === 'abuela'
            ? 'retired'
            : pick(JOBMIX[rg] || JOBMIX[''])),
    J = JOBS[job],
    // four temperaments, equally likely in every job
    temper = pick(['calm', 'calm', 'hot', 'hot', 'timid', 'timid', 'brave']);
  if (!look) {
    const w = (J.wear || []).filter(worn);
    look =
      w.length && rnd() < (job === 'retired' ? 0.8 : Math.min(0.6, 0.16 + w.length * 0.2))
        ? pick(w)
        : pick([...CIV, ...CIV2.filter(worn)]);
  }
  const g = isWoman(look) ? 'w' : 'm';
  return {
    look,
    job,
    J,
    temper,
    g,
    n: pick(NAMES[g]),
    pay: J.pay,
    pat: temper === 'hot' ? rnd(3, 9) : temper === 'calm' ? rnd(10, 24) : rnd(5, 18), // seconds of nonsense they put up with
    late: rnd() < J.hurry,
    sp: rnd(...J.sp) * (temper === 'timid' ? 0.95 : 1),
    newPhone: rnd() < [0.15, 0.35, 0.75, 0.95][J.pay],
    cash: Math.round([12, 30, 75, 160][J.pay] * rnd(0.5, 1.6)),
    v: 'npc' + g + pick([0, 1, 2, 3, 4, 5, 6].filter((i) => jobVoice(job, i))),
    vp: rnd(0.95, 1.06),
    ht: rnd(0.95, 1.05),
    gait:
      temper === 'timid'
        ? pick(['walk_normal', 'walk_slow'])
        : job === 'retired'
          ? pick(['walk_slow', 'walk_stroll'])
          : job === 'tourist'
            ? 'walk_stroll'
            : pick(['walk_normal', 'walk_relaxed', 'walk_cool', 'walk_stroll']),
    stand: pick(['breathe', 'look_around', 'idle', 'idle']),
    lean: rnd(-0.03, 0.07),
    sway: rnd(0.4, 1.3),
    busy: rnd(), // how likely they are to be on the phone
  };
}

/* ---------- what people say ---------- */
const SAY = {
  excuse: ['Excuse me.', 'Sorry, can I get by?', 'Pardon me.', 'Coming through.', 'Mind if I squeeze past?'],
  blocked: [
    "Hey. You're in my way.",
    'Seriously? Move.',
    'The sidewalk is THIS wide. Pick a side.',
    'Are you a statue? Move!',
    'Do you need help walking?',
  ],
  yell: [
    "MOVE! What's wrong with you?",
    'Get OUT of my way!',
    'I swear, one more second of this!',
    'Back UP! Right now!',
    'You want a problem? Because this is how you get one!',
  ],
  fight: [
    "That's it. Come here!",
    'Okay! You asked for it!',
    "Hold my phone. No, actually, I'll hold it.",
    'I did ONE karate class and I remember all of it!',
    'You picked the wrong Tuesday!',
  ],
  taunt: ['Come on!', 'Is that all?', 'Stay still!', 'My grandmother hits harder!', 'Not the face!'],
  won: ['Yeah, lie there and think about it.', 'And STAY down.', 'Somebody had to do it.'],
  quit: ['Okay, okay, you win!', "I'm done! I'm done!", 'Not worth it!'],
  walkaway: ['You know what? Not worth it.', "I don't have time for this.", 'Have the life you deserve.'],
  notice: ['...Can I help you?', 'Are you following me?', "You've been behind me for a while.", 'Do I know you?'],
  warn: ['Stop following me!', 'I mean it. Back off!', "I'll call the police. I will!", 'Get away from me, creep!'],
  gun: [
    'Whoa, whoa! Easy! Hands are up!',
    "Please don't shoot! I have a dentist appointment!",
    'Okay! Okay! Whatever you want!',
    'Take it easy, please! I have plants at home!',
    "Is that real? Oh. Oh no, it's real.",
  ],
  beg: [
    "Please. I won't say anything.",
    "You don't have to do this.",
    'Just let me go, okay?',
    'I never saw your face. What face?',
  ],
  rob: [
    'Here, take it! Just take it!',
    "That's all I have, I swear!",
    'The wallet was a gift. Keep it. Happy birthday.',
  ],
  bravegun: ['Put that down before you hurt yourself.', "You won't do it.", "I've had worse Mondays than you."],
  sawgun: ['Is that a gun?', 'Nope. Nope, nope, nope.', "Gun! That's a gun!", "I'm going to go stand somewhere else."],
  scream: ['HELP! Somebody help!', 'Run! RUN!', 'Oh my God!', "They're shooting!", 'Not today! NOT TODAY!'],
  body: [
    'Oh my God, is that person okay?',
    'Somebody call an ambulance!',
    "They aren't moving. Why are they not moving?",
    "I think I'm going to be sick.",
  ],
  police: [
    'Hello, police? There is a maniac here!',
    'Yes, emergency! Send somebody, quick!',
    "Police? You aren't going to believe this.",
  ],
  film: ['This is going online.', 'Wait, wait, do that again.', 'Nobody is going to believe me.'],
  hurt: ['Ow! What the hell!', 'Aah! My arm!', 'Are you crazy?', 'Why? WHY?'],
  leg: ['My leg! My leg!', "I can't walk!", 'Aah, my knee!'],
  down: ['Help me... please...', 'I can see my ex. Oh no.', 'Call... a doctor...', 'It hurts... it really hurts...'],
  bump: ['Hey! Watch it!', 'Eyes forward, pal!', 'Ow! Slow down!', 'Excuse YOU.', "I'm walking here!"],
  near: ['Are you INSANE?', "That's a sidewalk, you lunatic!", 'Learn to drive!', 'You almost killed me!'],
  late: ["I'm late, I'm late, I'm late!", "Out of the way, I'm so late!", 'If I run now I can make it!'],
  stare: ['...What?', 'Do I have something on my face?', 'Can you stare at somebody else?'],
  hi: ['Morning.', 'Hey there.', 'Nice day.', 'How is it going?', 'Buenas.'],
  kid: [
    'Are we there yet?',
    'Can I have a churro? Two churros?',
    'I saw a pigeon and it saw me.',
    'Why is the sky up?',
    'Race you to the corner!',
    "I'm a dinosaur.",
    'That car is so cool!',
  ],
  parent: [
    'Hold my hand, please.',
    'Look both ways. Both. Ways.',
    'No, we have churros at home.',
    "We don't lick that.",
    'Stay close to me.',
  ],
  protect: ['Stay behind me!', "Come on, sweetie, we're leaving. Now!", "Don't look. Keep walking."],
  chatA: [
    "So I told him, that isn't even my goat.",
    'Did you hear about the yacht guy?',
    "You wouldn't believe the rent.",
    'She named the baby WHAT?',
    'And then the taco truck exploded.',
  ],
  chatB: [
    'No! And then what?',
    'Get out of here.',
    "I'd have moved to another country.",
    "That's the third one this month.",
    "You're making that up.",
  ],
  honk: ['Hey! Green means go!', 'Any day now!', 'Come on, move it!', 'Hello? The road is for CARS!'],
  carYell: [
    'Get out of the ROAD!',
    'Are you blind? MOVE!',
    "I'll drive right over you, I swear!",
    'I have ice cream melting in here!',
  ],
  ram: ['Fine! Have it YOUR way!', 'I warned you!', 'Should have moved!'],
  getout: ["That's IT! I'm getting out!", 'You! Me! Right here!', 'Hold on, let me park. Okay. NOW we fight!'],
  tail: ['Back off my bumper!', "What's this guy doing?", 'You want to sit in my trunk?'],
  tail2: ["That's it. Brake check!", 'Quit FOLLOWING me!', 'I know that car. Why is it still there?'],
  rammed: ['My CAR! Look at my car!', 'I just finished paying for that!', 'You hit me! You actually hit me!'],
  mycar: [
    'Hey! That is MY car!',
    'Get out of my car!',
    'Come back here, thief!',
    'I still have payments on that!',
    "My kid's car seat is in there!",
  ],
  gotback: ['And STAY out!', 'Learn to walk!', 'Get your own car!'],
  thrown: ['My caaaar!', 'I just waxed iiiit!', 'Tell my wife!', 'Not agaaain!', 'I have insuraaance!'],
  carGun: ['Oh no. Oh no no no. GO!', 'Take the car! Take it!', "I'm not dying in a parking spot!"],
};
/* nobody repeats the line that was just heard */
const SAID = {};
function npcLine(k, v) {
  const l = SAY[k].filter((_, i) => !v || knows(v, i));
  let t = pick(l);
  for (let i = 0; i < 4 && SAID[k] === t; i++) t = pick(l);
  return (SAID[k] = t);
}
/* mood: 0 normal, 1 annoyed, 2 shouting or scared. p is a person or a car. Returns true when the line was said. */
function npcSay(p, t, mood = 0) {
  if (G.state !== 'play' || DLG.cut || p.dead) return false;
  const me = p.me || (p.drv && p.drv.me),
    d = dist(p.x, p.y, P.x, P.y),
    far = [240, 330, 520][mood];
  if (!me || d > far || (p.sayT > G.t && !(mood > (p.sayM || 0)))) return false;
  const clip = npcClip(me.v, t),
    len = clip ? clip.d / me.vp + 0.3 : clamp(t.length * 0.065 + 1, 1.8, 5);
  p.sayT = G.t + len + (mood ? 0.6 : 2.5);
  p.sayM = mood;
  p.talkT = len;
  if (p.bub) p.bub.t = p.bub.l;
  part(p.x, p.y, {
    txt: t,
    c: ['#f4efe6', '#ffcf6b', '#ff8a6b'][mood],
    l: Math.max(len, 1.6),
    z: p.kid ? 4 : 24,
    npc: 1,
  });
  p.bub = PRT[PRT.length - 1];
  npcVoice(p, me, t, mood, clip, d / far, len); // npcsound.js
  return true;
}
const sayK = (p, k, mood) => npcSay(p, npcLine(k, (p.me || (p.drv && p.drv.me) || {}).v), mood);
