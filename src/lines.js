'use strict';
/* =====================================================================
   LINES: what the characters say outside missions.
   José talks in deals, Kyle in worries, Cletus in stories that should worry you.
   After changing a line, record it again: see tools/voices/README.md.
   ===================================================================== */
const BARK = {
  brad: {
    catch: [
      'José Ramírez, founder, visionary, hat owner. Shake my hand, count your fingers.',
      'I never lie, my friend. I just describe tomorrow.',
      'People see the hat and they think, party. Then they see the contract.',
    ],
    special: [
      'Let me tell you about an opportunity!',
      'Act now! Supplies are limited! So is your time!',
      'This offer expires when YOU do!',
      'Sign here, here, and DUCK!',
      'I am closing! I am CLOSING!',
    ],
    tag: [
      'The boss is here. Nobody touch the hat.',
      'Okay. Who needs a miracle at a reasonable price?',
      'Step aside, amigo. Watch a professional.',
    ],
    found: [
      "No, no, the pool is not leaking. It is sharing. Ah. Hello. I'll call you back.",
      'Buy one coin, get a second coin of equal nothing! Wait, where are you going?',
      'Look at me. I dance like a man with no court dates.',
      'So you are telling me the boat comes WITH a captain? And he has feelings? Interesting.',
      'Two hundred for a hat? I am WEARING a better hat, my friend. Look at it. Look at it.',
    ],
    arrive: [
      'You called, I came. That is what the brochure says.',
      'I hope this is about money. If not, I hope there is lunch.',
      'Relax, everybody. José has arrived.',
    ],
    bye: ['Fine, fine. My people will call your people. I am my people.', 'I have a meeting anyway. With a hammock.'],
    busy: ['Not now! I am in the middle of becoming rich!', 'Call me back. I am negotiating with a goat.'],
    hot: [
      'I can hear the sirens, my friend. I love you, but no.',
      'Lose the police first. I have a reputation. It is bad enough.',
    ],
    soon: ['I am already driving! Well. I am already looking for my keys.', 'Two minutes! Mexican minutes!'],
    coming: [
      'Stay there. I bring the car, the hat, and the charm.',
      'For you? Of course. I will only bill you half.',
      'On my way. Do not sign anything without me.',
    ],
    steal: [
      'Think of it as a test drive with no end date.',
      'I will return it! In a spiritual sense!',
      'You were underusing this asset, my friend!',
      'Tell your insurance José says hello!',
    ],
    crash: [
      'That wall came out of nowhere, and it has no insurance!',
      'It is fine! It is FINE! It now has character.',
      'My hat! Is my hat okay?',
      'We do not put that in the brochure.',
    ],
    hurt: ['Ay! This is a silk shirt!', 'Careful! I am the product!', 'Ow! I will remember that in the contract!'],
    low: [
      'Okay. Okay. Maybe today I delegate.',
      'I am bleeding on a very expensive shirt!',
      'Tell my mother I was a doctor!',
    ],
    kill: [
      'Nothing personal. Actually, a little personal.',
      'Consider your subscription cancelled.',
      'You should have taken the first offer.',
      'And THAT is why you read the small print.',
    ],
    boom: [
      'We are disrupting the neighborhood!',
      'Beautiful! Nobody invoice me for that!',
      'And THAT is called a grand opening!',
    ],
    wanted: [
      'Officer! There has been a misunderstanding, and it is me!',
      'I have a cousin in the police! He is also looking for me!',
      'Do not run, they said. So, we drive.',
    ],
    wanted4: [
      'This is a LOT of police for one small entrepreneur!',
      'Are they bringing a helicopter? I am flattered! I am also terrified!',
    ],
    escaped: [
      'Gone. Like my investors.',
      'And that, my friend, is called an exit strategy.',
      'They will remember the hat. I should have thought about the hat.',
    ],
    respawn: ['I am back! Death asked for references.', 'I had a dream I was broke. Then I woke up, and, well.'],
    newgun: ['Good. Now I have a closing tool.', 'I do not like violence. I like leverage.'],
    spend: [
      'You have to spend money to look like you have money.',
      'It is an investment! Stop looking at me like that!',
    ],
    swim: ['The hat floats. I do not know if I do!', 'This is wet! Nobody told me the ocean was this wet!'],
    fly: ['Look at all those little people with little wallets!', 'I do have a license! It is for a restaurant!'],
    rain: ['Rain. Free water. Somebody should be charging for this.', 'Under this hat, my friend, it is always sunny.'],
    fast: ['Time is money and I am late for both!', 'Faster! The bill is behind us!'],
    idle: [
      'I am not standing around. I am letting the market come to me.',
      'You know what this street needs? My face. On a big sign.',
      'I once sold sand on a beach. He came back for more.',
      'Somewhere, right now, someone is almost ready to buy.',
    ],
    night: ['The night is young, and so am I, in this light.', 'At night, every building looks paid for.'],
    around: [
      'Good afternoon! You look like a person with savings!',
      'Smell that? Opportunity. And tacos. Mostly tacos.',
      "One day all of this will be somebody else's problem. I mean, mine. All mine.",
    ],
  },
  kyle: {
    catch: [
      "Dude, my scooter only has two gears and one of them is 'prayer.'",
      'I have a two point one rating and no dental. Hi.',
      'I read the whole instruction manual. Nobody reads the manual. I read the manual.',
    ],
    special: [
      'Five-star delivery, coming through!',
      'Contactless drop-off! CONTACTLESS!',
      'Okay, okay, okay, this is the good part!',
      'Please rate this turn!',
      "Don't think, just steer! Don't think, just steer!",
    ],
    tag: [
      "Okay, okay, I'm clocking in!",
      'Do I get paid extra for this? No? Cool.',
      'Hi. Me again. Is this going to be loud?',
    ],
    found: [
      "Mmm. Okay, this is the best thing that's happened to me since, like, March.",
      "No, ma'am, I can't un-deliver it. Because you ate it. Ma'am.",
      "I said no onions. It's fine. I'll eat around the onions. It's fine.",
      "Is this train late, or is this just a wall? I've been here an hour.",
      'And a one, and a two, and nobody saw that. Right? Nobody saw that?',
    ],
    arrive: [
      "I'm here! I'm here. I parked kind of illegally, so let's keep moving.",
      'Hey! So is this a hang, or a felony?',
      'Got here as fast as I could. I ran one light. I feel sick about it.',
    ],
    bye: ["Oh, cool, yeah, I've got laundry anyway.", 'Okay! Text me when you get home! Seriously, text me!'],
    busy: ["Can't talk, I'm doing something really dumb!", 'Bad time! Very bad time! Call you back!'],
    hot: [
      'Are those sirens? Nope. Love you, man. Nope.',
      "I'm already on probation with the APP, dude. Lose the cops first.",
    ],
    soon: ["I'm coming! There's a cow in the road!", 'Two minutes! The map says two minutes. The map lies.'],
    coming: [
      'Yeah, okay. I was just sitting here refreshing my rating.',
      'On my way! Should I bring snacks? I have snacks.',
      "Sure. Is it safe? You know what, don't tell me.",
    ],
    steal: [
      "I'm so sorry! I'm a really good driver, if that helps!",
      "I'll leave it somewhere nice, I promise!",
      'Sorry! Sorry! I love what you did with the seats!',
      'This is borrowing. This is fast, scary borrowing.',
    ],
    crash: [
      'Nope, nope, nope, that was my fault!',
      "Is that smoke? That's smoke. That's normal smoke, right?",
      "Oh man, I didn't get the extra insurance!",
      'Everybody okay? Am I okay? Okay.',
    ],
    hurt: ['Ow! Okay! OW!', "Dude! I don't have health care!", "I'm just the driver! I'm JUST the driver!"],
    low: [
      "I can see a light. It's a truck. I think it's a truck.",
      "That's a lot of my blood, you guys.",
      "Someone's gonna have to finish my shift!",
    ],
    kill: [
      "Oh my gosh. Oh my gosh. Okay. Don't look at it.",
      'You started it! Everyone saw you start it!',
      "I'm gonna need so much therapy.",
      'Sorry! Sorry. Sorry!',
    ],
    boom: ['WHOA! Did I do that? I did that!', 'Okay, we were never here!', 'My ears! I can hear the color blue!'],
    wanted: [
      'Cops! Cops cops cops cops cops!',
      "Be cool. I'm cool. I'm not cool!",
      'Okay, hands at ten and two, and FLOOR IT.',
    ],
    wanted4: [
      "That's the ARMY! Who calls the army on a delivery guy?",
      "Mom's gonna see this on the news! In ENGLISH!",
    ],
    escaped: [
      'We lost them. I think I lost a year off my life, too.',
      'Breathe in, four seconds. Breathe out. Okay. Never again.',
      'Did we win? I think we won.',
    ],
    respawn: ['Ugh. Did anyone get my scooter?', 'I had the weirdest dream. There was a bill in it.'],
    newgun: [
      "Cool, cool, cool. Where's the 'off'?",
      "I've only ever used one of these in a game, and I was bad at it.",
    ],
    spend: ['There goes rent.', 'I want a receipt. I always want a receipt.'],
    swim: ["My phone! My phone's in my pocket!", 'Something touched my foot. Something TOUCHED my foot.'],
    fly: ["Don't look down. I looked down.", 'How do I land? Like, hypothetically, how do I land?'],
    rain: ['Great. Wet roads, wet socks, soggy tacos.', 'I love rain. From inside.'],
    fast: ["THIS is what I'm good at!", 'Green light, green light, yellow is basically green!'],
    idle: [
      "So, we're just standing here. That's cool. I'm good at standing.",
      'Do I look suspicious? I feel like I look suspicious.',
      'I should call my mom. I should not tell my mom anything.',
      'If I close the app, am I free? Can they still see me?',
    ],
    night: ['Night shift. Double pay, triple weirdos.', 'Everything good is closed and everything open is scary.'],
    around: [
      'Hi! Not stealing anything! Just walking!',
      "I've delivered to that building. They tip in compliments.",
      'You know, when nobody is shooting, this is a really pretty town.',
    ],
  },
  cletus: {
    catch: [
      "Don't touch Princess! She's an emotional support iguana with a taste for human thumbs!",
      'WOOOO! Taste the worm, boys!',
      "I've been struck by lightning twice. Second time was my idea.",
    ],
    special: [
      "I'm bulletproof and sunburned, baby!",
      'WOOOO! Taste the worm, boys!',
      "Princess, look away! Daddy's workin'!",
      'Now you done woke up the swamp!',
      "Come on, then! I ain't had my breakfast!",
    ],
    tag: ["Tag me in, I ain't had breakfast!", "Princess says it's our turn.", "Alright, who needs wrestlin'?"],
    found: [
      "No, Princess, that's MY sandwich. We talked about this.",
      "So I says to the fish, I says, buddy, you ain't even from here. Oh. Howdy.",
      "Ain't no band! I'm just dancin' to the one in my head!",
      "Reckon she'll fly? She'll fly. Everything flies once.",
      "And THAT'S why I ain't allowed in no more zoos. Anyhow. What're we doin'?",
    ],
    arrive: [
      'Heard there was trouble. Brought more.',
      "Me and Princess was just talkin' about you! All good! Mostly good!",
      "Got here quick! Took a shortcut. Through a fella's wedding.",
    ],
    bye: ['Alrighty. Me and Princess got a hole to dig.', "Holler if you need somethin' broke!"],
    busy: ["Can't talk, I'm holdin' a gator!", "Call back! It's gettin' away!"],
    hot: ['Aw, you got cops! Save me some next time!', "Shake them boys first. I owe three of 'em money."],
    soon: ["Hold yer horses! I'm ridin' one!", 'Nearly there! I can smell you!'],
    coming: [
      "Well, shoot, I was only watchin' paint. Comin'!",
      "Don't start without me! Or do, and I'll finish it!",
      'Be right there. Princess calls the window seat.',
    ],
    steal: [
      'Finders keepers, partner!',
      "I'll take good care of her! I won't, but I'll feel bad!",
      'My truck now! Go on! Git!',
      "You'd have wrecked it too, eventually!",
    ],
    crash: [
      "That's how you park in Florida!",
      "Princess! You okay? She's laughin'. She's fine.",
      "Hit somethin'. Felt expensive.",
      'I meant to do that! Most of that!',
    ],
    hurt: [
      'That tickles! That tickles a whole lot!',
      'I been bit harder by a turtle!',
      "Ow! Alright! Now it's a party!",
    ],
    low: [
      'I seen worse. That was me, too.',
      'Princess, if I go, you get the truck.',
      "Startin' to get a mite breezy in here!",
    ],
    kill: [
      'Night night, partner.',
      'Shoulda stayed in bed, son!',
      "And he was doin' so good, too.",
      "Next! Who's next? Form a line!",
    ],
    boom: ["WOOOO! Smell that? That's BREAKFAST!", 'Do it again! Do it AGAIN!', 'There go my eyebrows!'],
    wanted: [
      'Here come the po-lice! Everybody wave!',
      "I ain't even done nothin' yet! I was gettin' TO it!",
      'Race ya, officer!',
    ],
    wanted4: ['They brought a TANK? Princess! They brought us a TANK!', "Now THAT'S a turnout! Hi, boys!"],
    escaped: [
      "Lost 'em. Shoot. I was havin' fun.",
      'Learned that one from a raccoon.',
      "They'll be back. They always miss me.",
    ],
    respawn: ["I ain't dead! Devil said I talk too much!", "Had me a nice nap. Who's got my boots?"],
    newgun: ["Well, hello, darlin'.", 'Christmas come early and it come LOADED!'],
    spend: ["Money's just paper that's scared of me.", 'There goes the tooth fund.'],
    swim: ['Any gators in here? Here, gator gator gator!', 'Bath day! Princess, count to ten!'],
    fly: [
      "I ain't never read the book, but I seen the cover!",
      "If God didn't want me up here he'd have hid the keys!",
    ],
    rain: ['Free shower! WOOO!', "This ain't rain. Back home this is just Tuesday sweatin'."],
    fast: ["She's shakin'! That means she LIKES it!", 'Brakes is for quitters!'],
    idle: [
      'I once stared at a cow for two hours. She blinked first.',
      "You hear that? That's nothin'. I hate nothin'.",
      "Princess says you're thinkin' too loud.",
      "I could fight that mailbox. I ain't gonna. But I could.",
    ],
    night: ["Nighttime. That's when the good frogs come out.", "Moon's out. Shirt's off. Wait, was it ever on?"],
    around: [
      "Howdy! Don't mind the lizard!",
      'Folks here are real nice. They cross the street to give me room!',
      'Smells like rain, tacos, and bad decisions.',
    ],
  },
  chente: {
    catch: [
      'Super Bowl Sunday guacamole moves nations.',
      'You destroyed my orchard for a cryptocurrency? I am going to turn you into artisanal pico de gallo.',
    ],
  },
  morales: { catch: ['Every time I see a man in cargo shorts, my blood pressure goes up twenty points.'] },
  beto: {
    catch: [
      'In 1987, I put El Toro Negro through a flaming table! Today, I bypass two hundred and fifty-six bit encryption! Same hands!',
    ],
  },
};
/* Two friends with nothing to shoot at. Keys are both ids in WHO order. */
const BANTER = {
  brad_kyle: [
    ['kyle|José, how much do we actually owe?', 'brad|Kyle. My friend. We owe it to OURSELVES to stop asking.'],
    [
      'brad|You know what your problem is? You think before you sign.',
      'kyle|That is the nicest thing you have ever said to me.',
    ],
    [
      'kyle|Is the hat load-bearing? Like, if you took it off, would you still be you?',
      'brad|I have never checked. Nobody should check.',
    ],
    ['brad|One day, Kyle, you will have your own people to ignore your calls.', 'kyle|I just want dental.'],
    [
      'kyle|My app says I drove ninety miles today and made six dollars.',
      'brad|Six dollars! And you said you had nothing to invest!',
    ],
    [
      'kyle|Your mom called me. She asked if you were eating.',
      'brad|What did you tell her? Did you tell her about the yacht? Tell her I am a doctor.',
    ],
  ],
  brad_cletus: [
    ['cletus|José, you ever wrassle a gator?', 'brad|I once did business with a lawyer. Same teeth.'],
    ['brad|Cletus, the lizard is looking at my hat again.', "cletus|She ain't lookin'. She's measurin'."],
    ['cletus|You still owe me forty-one dollars.', 'brad|And I still carry that, my friend. Here. In my heart.'],
    ['brad|What is your five-year plan?', 'cletus|Lunch.'],
    ['cletus|Princess had a dream you was honest.', 'brad|Did she wake up screaming?', "cletus|Laughin'."],
  ],
  kyle_cletus: [
    ['kyle|Has Princess had, like, shots?', 'cletus|Just the one. Tequila. It was her birthday.'],
    [
      "cletus|Kyle, you worry too much. You'll get a worry bump.",
      'kyle|A worry bump? Is that real? Cletus, is that REAL?',
    ],
    ['cletus|I ever tell you how I lost this tooth?', 'kyle|Four times. It was a different animal every time.'],
    ['kyle|Do you ever get scared?', 'cletus|Once. Saw a real small clown.'],
    ["cletus|I like ridin' with you. You scream real regular.", 'kyle|Thanks. I think it is a breathing thing.'],
  ],
};
/* what you shout with T. Starts mostly English and gets better with the Spanish level. */
const SPL = [
  'Hey! I am, uh, the boss! Of... around here!',
  'Back off! I have a library card and I am not afraid to use it!',
  "Hands up! Or down! Dealer's choice!",
  'I am very dangerous, and also very hydrated!',
  "Don't make me angry! I skipped lunch!",
  'Look, amigo, I know the subjunctive, and I will USE it!',
  'Get out of here, or I tell you about my podcast! ¡Órale!',
  'One more step, and I call your mother! ¡Tu mamá!',
  'I run this street, and my grandma backs me up! ¡Ándale!',
  '¡A volar, palomas! Fly away, little pigeons! The boss is here!',
];
