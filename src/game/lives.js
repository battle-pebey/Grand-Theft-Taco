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
    n: 'baker', pay: 1, sp: [15, 19], hurry: 0.15,
    say: ['Up since three. The bread does not bake itself.', 'You smell that? That is my whole morning.'],
    call: ['No, the sourdough is not "sad". It is resting.', 'Forty rolls. Four, zero. Not four hundred.', 'Then who ordered four hundred?'],
  },
  nurse: {
    n: 'nurse', pay: 1, sp: [17, 21], hurry: 0.4, wear: ['medic0', 'medic1'],
    say: ['Twelve hours on my feet. Please be normal.', 'Drink some water. You look like a raisin.'],
    call: ['Is he awake? Good. Is he still singing?', 'No, you cannot keep the cast as a hat.', 'I am two blocks away, hold the elevator.'],
  },
  builder: {
    n: 'construction worker', pay: 1, sp: [15, 19], hurry: 0.15, wear: ['builder0', 'builder1'],
    say: ['That wall? Built it. That crack? Not me.', 'Lunch is the best part of the building.'],
    call: ['It is supposed to lean. A little. Do not touch it.', 'How many bags of cement? And where did you put it?', 'On the boss\'s car. Okay. Nobody move.'],
  },
  lawyer: {
    n: 'lawyer', pay: 3, sp: [18, 22], hurry: 0.45, wear: ['biz0', 'biz1', 'biz2'],
    say: ['This conversation is being billed.', 'I would advise you not to finish that sentence.'],
    call: ['Tell him to say nothing. Nothing at all.', 'He said WHAT to the judge?', 'Fine. We plead creative.'],
  },
  teacher: {
    n: 'teacher', pay: 1, sp: [16, 20], hurry: 0.25,
    say: ['Walk, do not run. Sorry. Habit.', 'Thirty-one kids and one working marker.'],
    call: ['He ate the whole glue stick? Which flavor?', 'No, dragons are not a history topic.', 'I will call his mother. Again.'],
  },
  fisher: {
    n: 'fisherman', pay: 0, sp: [14, 17], hurry: 0.05,
    say: ['It was this big. Bigger. Ask anyone who was not there.', 'The sea is in a mood today.'],
    call: ['If the boat is sinking, why are you calling me?', 'Use the bucket. The other bucket.', 'Fine, I am coming.'],
  },
  student: {
    n: 'student', pay: 0, sp: [16, 21], hurry: 0.35, wear: ['sport0', 'sport1'],
    say: ['I have an exam in ten minutes. On what, I do not know.', 'Is there free food near here?'],
    call: ['Did you study? No? Great, we fail together.', 'Just write your name big. It fills space.', 'Bro. BRO. It was today?'],
  },
  cook: {
    n: 'taco cook', pay: 0, sp: [15, 19], hurry: 0.3, wear: ['chef0'],
    say: ['Everybody wants extra salsa. Nobody respects the salsa.', 'I dream in tortillas.'],
    call: ['We are out of cilantro? We are out of TIME, Hector.', 'Do not serve that. Do not even look at it.', 'Ten minutes. Hide the health inspector.'],
  },
  office: {
    n: 'office worker', pay: 2, sp: [17, 21], hurry: 0.45, wear: ['biz0', 'biz2', 'biz3'],
    say: ['That meeting was an email. The email was a mistake.', 'If anyone asks, I was at the dentist.'],
    call: ['Yes, I see the spreadsheet. I see it when I sleep.', 'Can you hear me? I can hear you. Can you hear me?', 'You are on mute, Ricardo.'],
  },
  banker: {
    n: 'banker', pay: 3, sp: [17, 21], hurry: 0.35, wear: ['biz0', 'biz1', 'biz3'],
    say: ['Your money is safe. Mine is safer.', 'Interest rates are a feeling, really.'],
    call: ['How much? In which currency? Since when?', 'Do not say "gone". Say "moved".', 'Sell. No, the other one. Oh no.'],
  },
  courier: {
    n: 'courier', pay: 0, sp: [19, 23], hurry: 0.7, wear: ['courier0', 'sport0'],
    say: ['Cannot stop. The app is watching me.', 'This soup was hot when I got it.'],
    call: ['I am outside. No, the other outside.', 'It says "blue door". They are ALL blue doors.', 'Five stars, please. I have a cat.'],
  },
  janitor: {
    n: 'janitor', pay: 0, sp: [14, 18], hurry: 0.1,
    say: ['You would not believe what people flush.', 'I just mopped there. Spiritually.'],
    call: ['A goat? In which bathroom?', 'Do not chase it. It can tell.', 'I am bringing the big mop.'],
  },
  waiter: {
    n: 'waiter', pay: 0, sp: [16, 20], hurry: 0.3,
    say: ['They tipped me in advice again.', 'The soup of the day is yesterday.'],
    call: ['Table six wants to marry table nine. Let them.', 'Tell him the fish is fresh. It is. To us.', 'I am five minutes away, cover for me.'],
  },
  mechanic: {
    n: 'mechanic', pay: 1, sp: [15, 19], hurry: 0.15, wear: ['builder0'],
    say: ['I can hear your alternator crying from here.', 'Duct tape is a philosophy.'],
    call: ['If it is smoking, stop driving it. Yes, now.', 'You put WHAT in the radiator?', 'Horchata. Okay. That is a new one.'],
  },
  realtor: {
    n: 'real estate agent', pay: 2, sp: [16, 20], hurry: 0.3, wear: ['biz2', 'biz3'],
    say: ['Cozy means small. Charming means haunted.', 'I could get you a great deal on a sinkhole.'],
    call: ['Ocean view, yes. On a clear day. From the roof.', 'It is not a crack, it is a feature wall.', 'Cash? I am running. Do not move.'],
  },
  coder: {
    n: 'programmer', pay: 2, sp: [15, 20], hurry: 0.2,
    say: ['It works on my machine.', 'I have not seen the sun in a week. It is loud.'],
    call: ['Did you turn it off and on? Off, AND on?', 'Who deployed on a Friday?', 'It was me. Hang up.'],
  },
  doctor: {
    n: 'doctor', pay: 3, sp: [17, 21], hurry: 0.4, wear: ['medic0', 'medic1'],
    say: ['That cough? Ten more minutes of it and call me.', 'I am off duty. Bleed quietly.'],
    call: ['Count the sponges again. Count them slowly.', 'No, WebMD is not a second opinion.', 'Prep the room, I am parking.'],
  },
  trainer: {
    n: 'surf instructor', pay: 0, sp: [16, 21], hurry: 0.05, wear: ['sport0', 'sport1', 'sport2'],
    say: ['You have got to feel the wave, man.', 'I have sand in places sand should not be.'],
    call: ['Dude. Dude. Is the board okay?', 'And Kevin? Is Kevin okay?', 'But the board is okay.'],
  },
  musician: {
    n: 'musician', pay: 0, sp: [14, 19], hurry: 0.1, wear: ['mariachi'],
    say: ['Three weddings, one funeral, same playlist.', 'I know four chords and a lot of heartbreak.'],
    call: ['They want the sad one? At a birthday?', 'Fine, but the trumpet costs extra.', 'He is the birthday boy AND the divorce. Got it.'],
  },
  retired: {
    n: 'retired', pay: 1, sp: [10, 13], hurry: 0, wear: ['abuela', 'elder0', 'elder1'],
    say: ['In my day this was all avocado trees.', 'Stand up straight. You look like a question mark.'],
    call: ['Who is this? No, who is THIS?', 'I am holding it to my ear. Which ear?', 'Did you eat? You sound like you did not eat.'],
  },
  tourist: {
    n: 'tourist', pay: 2, sp: [12, 17], hurry: 0.02, wear: ['tourist', 'sport2'],
    say: ['Is this the authentic part?', 'Excuse me, where is the beach? Oh. That is the beach.'],
    call: ['Honey, they have pyramids AND wifi.', 'I am not sunburned, I am glowing.', 'It is very safe here! Hold on. Someone is shouting.'],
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
  biz0: 'Business_Male_01', biz1: 'Business_Male_06', biz2: 'Business_Female_01', biz3: 'Business_Male_05',
  medic0: 'Medical_Female_01', medic1: 'Medical_Male_01', builder0: 'Construction_Male_01', builder1: 'Construction_Male_03',
  courier0: 'Delivery_Male_01', chef0: 'Chef_Female_01', sport0: 'Sports_Female_01', sport1: 'Sports_Male_01',
  sport2: 'Sports_Male_03', elder0: 'Male_Adult_05', elder1: 'Gardener_Male_01',
  kid0: 'Male_Child_01', kid1: 'Female_Child_01', kid2: 'Male_Child_02', kid3: 'Female_Child_02',
});
/* more ordinary people: these join the crowd as soon as their models exist */
const CIV2 = ('Male_Adult_06 Male_Adult_11 Male_Adult_12 Male_Adult_17 Male_Adult_18 Male_Adult_20 Female_Adult_02 Female_Adult_03 ' +
  'Female_Adult_05 Female_Adult_07 Female_Adult_09 Female_Adult_11 Female_Adult_12 Female_Adult_14').split(' ');
CIV2.forEach((m, i) => {
  RB.map['cit' + i] = m;
  CIV2[i] = 'cit' + i;
});
for (const k in RB.map)
  if (!LOOKS[k])
    LOOKS[k] = {
      ...LOOKS[/^Female/.test(RB.map[k]) ? 'civ3' : 'civ2'],
      ...(/^biz/.test(k) ? { shirt: '#fff', vest: '#3d4657', pants: '#3d4657', hat: null } : {}),
      ...(/^kid/.test(k) ? { shirt: ['#e4572e', '#ffd93d', '#3a86ff', '#9b5de5'][k.slice(3)], dress: null, hat: null, stache: null, shorts: 1 } : {}),
    };
const isWoman = (L) => /^Female|^[A-Za-z]+_Female/.test(RB.map[L] || '');
/* before the 3D people are loaded everything counts as available */
const worn = (L) => !RB.ready || RB.has(L);

const NAMES = {
  w: 'Maya Rosa Claire Elena Denise Lucia Hannah Pilar Joan Carmen Tess Ines Grace Paloma Nora Sofia Ruth Camila'.split(' '),
  m: 'Mateo Frank Hector Leo Oscar Dave Ramon Marcus Luis Pete Diego Andre Tomas Glenn Rafael Victor Sam Emilio'.split(' '),
};
/* Each person gets one of these voices with a small shift of their own. Higher r is faster, higher p is higher. */
const NPCV = {
  w: [[1.05, 1.02, 'af_bella'], [1.18, 1.12, 'af_sky'], [0.94, 0.94, 'af_sarah'], [1.12, 0.98, 'af_nicole'], [1, 1.14, 'af_heart'], [0.9, 1.05, 'bf_emma']],
  m: [[0.92, 1, 'am_adam'], [1.06, 1.12, 'am_eric'], [0.78, 0.92, 'am_fenrir'], [0.98, 0.95, 'am_liam'], [0.86, 1.1, 'bm_george'], [1.1, 1.04, 'am_echo']],
};
for (const g in NPCV)
  NPCV[g].forEach(([p, r, nv], i) => {
    VOX['npc' + g + i] = {
      n: 'Passerby', c: '#e8e2d6', p, r, p0: p, r0: r, l: 'en', f: (g === 'w' ? 250 : 150) * p, w: 'triangle', nv,
      want: g === 'w' ? /female|zira|jenny|aria|samantha|susan|hazel|karen/i : /david|mark|guy|ryan|eric|daniel|alex|male/i,
    };
  });

function persona(look, o = {}) {
  const rg = o.rg || '',
    job = o.job || (look === 'tourist' ? 'tourist' : look === 'mariachi' ? 'musician' : look === 'abuela' ? 'retired' : pick(JOBMIX[rg] || JOBMIX[''])),
    J = JOBS[job],
    // four temperaments, equally likely in every job
    temper = pick(['calm', 'calm', 'hot', 'hot', 'timid', 'timid', 'brave']);
  if (!look) {
    const w = (J.wear || []).filter(worn);
    look = w.length && rnd() < (job === 'tourist' || job === 'retired' ? 0.8 : 0.55) ? pick(w) : pick([...CIV, ...CIV2.filter(worn)]);
  }
  const g = isWoman(look) ? 'w' : 'm';
  return {
    look, job, J, temper, g,
    n: pick(NAMES[g]),
    pay: J.pay,
    pat: temper === 'hot' ? rnd(3, 9) : temper === 'calm' ? rnd(10, 24) : rnd(5, 18), // seconds of nonsense they put up with
    late: rnd() < J.hurry,
    sp: rnd(...J.sp) * (temper === 'timid' ? 0.95 : 1),
    newPhone: rnd() < [0.15, 0.35, 0.75, 0.95][J.pay],
    cash: Math.round([12, 30, 75, 160][J.pay] * rnd(0.5, 1.6)),
    v: 'npc' + g + rint(0, 5),
    vp: rnd(0.92, 1.08),
    ht: rnd(0.95, 1.05),
    lean: rnd(-0.03, 0.07),
    sway: rnd(0.4, 1.3),
    busy: rnd(), // how likely they are to be on the phone
  };
}

/* ---------- what people say ---------- */
const SAY = {
  excuse: ['Excuse me.', 'Sorry, can I get by?', 'Pardon me.', 'Coming through.', 'Mind if I squeeze past?'],
  blocked: ['Hey. You are in my way.', 'Seriously? Move.', 'The sidewalk is THIS wide. Pick a side.', 'Are you a statue? Move!', 'Do you need help walking?'],
  yell: ['MOVE! What is wrong with you?', 'Get OUT of my way!', 'I swear, one more second of this!', 'Back UP! Right now!', 'You want a problem? Because this is how you get one!'],
  fight: ['That is it. Come here!', 'Okay! You asked for it!', 'Hold my phone. No, actually, I will hold it.', 'I did ONE karate class and I remember all of it!', 'You picked the wrong Tuesday!'],
  taunt: ['Come on!', 'Is that all?', 'Stay still!', 'My grandmother hits harder!', 'Not the face!'],
  won: ['Yeah, lie there and think about it.', 'And STAY down.', 'Somebody had to do it.'],
  quit: ['Okay, okay, you win!', 'I am done! I am done!', 'Not worth it!'],
  walkaway: ['You know what? Not worth it.', 'I do not have time for this.', 'Have the life you deserve.'],
  notice: ['...Can I help you?', 'Are you following me?', 'You have been behind me for a while.', 'Do I know you?'],
  warn: ['Stop following me!', 'I mean it. Back off!', 'I will call the police. I will!', 'Get away from me, creep!'],
  gun: ['Whoa, whoa! Easy! Hands are up!', 'Please do not shoot! I have a dentist appointment!', 'Okay! Okay! Whatever you want!', 'Take it easy, please! I have plants at home!', 'Is that real? Oh. Oh no, it is real.'],
  beg: ['Please. I will not say anything.', 'You do not have to do this.', 'Just let me go, okay?', 'I never saw your face. What face?'],
  rob: ['Here, take it! Just take it!', 'That is all I have, I swear!', 'The wallet was a gift. Keep it. Happy birthday.'],
  bravegun: ['Put that down before you hurt yourself.', 'You will not do it.', 'I have had worse Mondays than you.'],
  sawgun: ['Is that a gun?', 'Nope. Nope, nope, nope.', 'Gun! That is a gun!', 'I am going to go stand somewhere else.'],
  scream: ['HELP! Somebody help!', 'Run! RUN!', 'Oh my God!', 'They are shooting!', 'Not today! NOT TODAY!'],
  body: ['Oh my God, is that person okay?', 'Somebody call an ambulance!', 'They are not moving. Why are they not moving?', 'I think I am going to be sick.'],
  police: ['Hello, police? There is a maniac here!', 'Yes, emergency! Send somebody, quick!', 'Police? You are not going to believe this.'],
  film: ['This is going online.', 'Wait, wait, do that again.', 'Nobody is going to believe me.'],
  hurt: ['Ow! What the hell!', 'Aah! My arm!', 'Are you crazy?', 'Why? WHY?'],
  leg: ['My leg! My leg!', 'I cannot walk!', 'Aah, my knee!'],
  down: ['Help me... please...', 'I can see my ex. Oh no.', 'Call... a doctor...', 'It hurts... it really hurts...'],
  bump: ['Hey! Watch it!', 'Eyes forward, pal!', 'Ow! Slow down!', 'Excuse YOU.', 'I am walking here!'],
  near: ['Are you INSANE?', 'That is a sidewalk, you lunatic!', 'Learn to drive!', 'You almost killed me!'],
  late: ['I am late, I am late, I am late!', 'Out of the way, I am so late!', 'If I run now I can make it!'],
  stare: ['...What?', 'Do I have something on my face?', 'Can you stare at somebody else?'],
  hi: ['Morning.', 'Hey there.', 'Nice day.', 'How is it going?', 'Buenas.'],
  kid: ['Are we there yet?', 'Can I have a churro? Two churros?', 'I saw a pigeon and it saw me.', 'Why is the sky up?', 'Race you to the corner!', 'I am a dinosaur.', 'That car is so cool!'],
  parent: ['Hold my hand, please.', 'Look both ways. Both. Ways.', 'No, we have churros at home.', 'We do not lick that.', 'Stay close to me.'],
  protect: ['Stay behind me!', 'Come on, sweetie, we are leaving. Now!', 'Do not look. Keep walking.'],
  chatA: ['So I told him, that is not even my goat.', 'Did you hear about the yacht guy?', 'You would not believe the rent.', 'She named the baby WHAT?', 'And then the taco truck exploded.'],
  chatB: ['No! And then what?', 'Get out of here.', 'I would have moved to another country.', 'That is the third one this month.', 'You are making that up.'],
  honk: ['Hey! Green means go!', 'Any day now!', 'Come on, move it!', 'Hello? The road is for CARS!'],
  carYell: ['Get out of the ROAD!', 'Are you blind? MOVE!', 'I will drive right over you, I swear!', 'I have ice cream melting in here!'],
  ram: ['Fine! Have it YOUR way!', 'I warned you!', 'Should have moved!'],
  getout: ['That is IT! I am getting out!', 'You! Me! Right here!', 'Hold on, let me park. Okay. NOW we fight!'],
  tail: ['Back off my bumper!', 'What is this guy doing?', 'You want to sit in my trunk?'],
  tail2: ['That is it. Brake check!', 'Quit FOLLOWING me!', 'I know that car. Why is it still there?'],
  rammed: ['My CAR! Look at my car!', 'I just finished paying for that!', 'You hit me! You actually hit me!'],
  carGun: ['Oh no. Oh no no no. GO!', 'Take the car! Take it!', 'I am not dying in a parking spot!'],
};
/* nobody repeats the line that was just heard */
const SAID = {};
function lineFor(k) {
  const l = SAY[k];
  let t = pick(l);
  for (let i = 0; i < 4 && SAID[k] === t; i++) t = pick(l);
  return (SAID[k] = t);
}
const TALK = { t: 0, pri: 0 }; // the one passer-by who can be heard right now
/* mood: 0 normal, 1 annoyed, 2 shouting or scared. p is a person or a car. Returns true when the line was said. */
function npcSay(p, t, mood = 0) {
  if (G.state !== 'play' || DLG.cut || p.dead) return false;
  const me = p.me || (p.drv && p.drv.me),
    d = dist(p.x, p.y, P.x, P.y),
    far = [240, 330, 520][mood];
  if (!me || d > far || (p.sayT > G.t && !(mood > (p.sayM || 0)))) return false;
  const len = clamp(t.length * 0.065 + 1, 1.8, 5);
  p.sayT = G.t + len + (mood ? 0.6 : 2.5);
  p.sayM = mood;
  p.talkT = len;
  if (p.bub) p.bub.t = p.bub.l;
  part(p.x, p.y, { txt: t, c: ['#f4efe6', '#ffcf6b', '#ff8a6b'][mood], l: len, z: p.kid ? 4 : 24, npc: 1 });
  p.bub = PRT[PRT.length - 1];
  // heard out loud only when nobody in the story is talking
  if (d < far * 0.75 && !DLG.cur && (G.t > TALK.t || mood > TALK.pri) && VOX[me.v]) {
    const v = VOX[me.v];
    v.p = v.p0 * me.vp * (p.kid ? 1.55 : 1) * [1, 1.06, 1.16][mood];
    v.r = v.r0 * [1, 1.08, 1.22][mood];
    Voice.say(me.v, mood === 2 ? t.replace(/\.$/, '!') : t);
    TALK.t = G.t + len;
    TALK.pri = mood;
  }
  return true;
}
const sayK = (p, k, mood) => npcSay(p, lineFor(k), mood);
