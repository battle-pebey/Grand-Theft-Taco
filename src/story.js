'use strict';
/* =====================================================================
   07 STORY: 65 missions, 3 endings, side quests (all original)
   Line format: "speaker|text".  "!cmd" lines trigger in-scene effects.
   ===================================================================== */
/* tiny builders keep the mission table readable */
const cut = (...l) => ({ k: 'cut', l }),
  go = (p, x, o) => ({ k: 'go', p, x, ...o }),
  kill = (p, n, en, x, o) => ({ k: 'kill', p, n, en, x, ...o }),
  get = (p, n, x, o) => ({ k: 'get', p, n, x, ...o }),
  boom = (p, n, x, o) => ({ k: 'boom', p, n, x, ...o }),
  chase = (m, p, x, o) => ({ k: 'chase', m, p, x, ...o }),
  tail = (m, p, sec, x, o) => ({ k: 'tail', m, p, sec, x, ...o }),
  lose = (lv, x, o) => ({ k: 'lose', lv, x, ...o }),
  hold = (p, sec, en, x, o) => ({ k: 'hold', p, sec, en, x, ...o }),
  mini = (g, x, o) => ({ k: 'mini', g, x, ...o }),
  speed = (veh, mph, sec, x, o) => ({ k: 'speed', veh, mph, sec, x, ...o }),
  boss = (p, en, name, hp, x, o) => ({ k: 'boss', p, en, name, hp, x, ...o }),
  sneak = (p, n, x, o) => ({ k: 'sneak', p, n, x, ...o }),
  deliver = (ps, time, x, o) => ({ k: 'deliver', ps, time, x, ...o }),
  race = (ps, time, x, o) => ({ k: 'race', ps, time, x, ...o }),
  train = (sec, x, o) => ({ k: 'train', sec, x, ...o }),
  air = (n, x, o) => ({ k: 'air', n, x, ...o });
const MIS = [];
const ms = (t, act, who, at, b, s, o = {}) => MIS.push({ id: MIS.length + 1, t, act, who, at, b, s, ...o });
/* ============ ACT I — HATS & DEBT ============ */
ms(
  'Prologue: Rug Pull Regatta',
  1,
  'brad',
  'marina',
  'SalsaCoin just hit zero. Every investor José owes is on the same dock as José.',
  [
    cut(
      'brad|Welcome, my friends, to the SalsaCoin launch party! One tiny update. The coin is down slightly. One hundred percent slightly.',
      'angry|My retirement was in there!',
      'brad|And now it is in our HEARTS. Please do not check your wallets. Or the exits.',
      'angry|GET HIM!',
    ),
    kill('marina', 4, 'investor', 'Fend off the angry investors'),
    go('cove', 'Escape along the coast on a jet ski', {
      veh: 'jetski',
      water: 1,
      say: ['brad|I am not running away! I am expanding to a new region!'],
    }),
    cut('brad|New beach. New shirt. Same hat. How hard can it be?', 'narr|It was, in fact, quite hard.'),
  ],
  { rw: 400 },
);
ms(
  'Cold Tacos, Hot Pursuit',
  1,
  'kyle',
  'abuela',
  'Kyle has four orders of birria, one working brake, and an app that docks pay for sweating.',
  [
    cut(
      'abuela|Four orders, mijo. And the consommé stays INSIDE the cup this time.',
      'kyle|Dude, my scooter only has two gears and one of them is "prayer."',
      'abuela|Then pray in second.',
    ),
    deliver(['plaza', 'bank', 'arena', 'pollo'], 150, 'Deliver the birria before it cools', {
      veh: 'scooter',
      say: ['kyle|Five-star delivery coming through!'],
    }),
    cut('kyle|Four for four! What did they tip?', 'abuela|A coupon. For a competitor.'),
  ],
  { rw: 350 },
);
ms(
  'Mariachi Madness',
  1,
  'kyle',
  'malecon',
  'One catering order, one relaunch party, one flare gun. What could catch fire?',
  [
    cut(
      'kyle|Uh, ninety tacos for... "José, Chief Hat Officer"?',
      'brad|Tacos! Perfect timing! Tonight we launch the coin again. New name, same promise!',
      'kyle|Is that a flare gun?',
      'brad|It is a CONFETTI gun, my friend. Same family. Three, two, one, to the moon!',
      '!flare',
      '!van',
      'mariachi|My guitar! My van! My OTHER guitar!',
      'brad|Okay. Small problem. Good news, though. You are hired!',
      'kyle|Hired for WHAT?',
      'brad|Driving! Now! Very, very quickly!',
    ),
    lose(2, 'Get José away from the burning mariachi van', {
      veh: 'sport',
      say: [
        'brad|Drive toward the money! No, AWAY from the mariachis, toward the money!',
        "kyle|Bro, I'm literally just a gig worker!",
      ],
    }),
    go('villa', 'Take José home to his villa'),
    cut(
      'brad|My friend, you drive like a man with nothing to lose.',
      'kyle|I have a 2.1 rating and no dental.',
      'brad|Perfect. Welcome to management.',
    ),
  ],
  { rw: 600, crew: ['brad'] },
);
ms(
  'Unpaid Internship',
  1,
  'brad',
  'villa',
  'José needs an office. Every chair in town has his name on a lawsuit.',
  [
    cut(
      'brad|First job, partner. Five crates of company hats washed up on the beach. MY hats.',
      'kyle|Is this stealing?',
      'brad|Stealing? No, no, no. It is rescue. We are rescuing them. From the sea. And the police.',
    ),
    get('beach', 5, 'Recover the merch crates on the beach', { ic: '📦', foes: 3, en: 'investor' }),
    lose(1, 'Shake off the neighbors you woke up'),
    cut('kyle|These are all visors that say "HODL MY BEER."', 'brad|A thousand of them! Kyle, we are RICH! In visors!'),
  ],
  { rw: 450, crew: ['kyle'] },
);
ms(
  'Avocado Toast',
  1,
  'brad',
  'orchard',
  "To mine a new coin, José plugged forty servers into a farm's water pumps. It is a very important farm.",
  [
    cut(
      'brad|The computers get hot, so I cooled them with free water. From that little orchard over there.',
      'kyle|The pumps are smoking. José. The TREES are smoking.',
      'brad|Okay. Kill the computers. Kill them POLITELY.',
    ),
    boom('orchard', 4, 'Destroy the overheating mining rigs', { prop: 'rig' }),
    cut(
      '!fire',
      'chente|Good evening. I am Don Chente. Those trees were planted by my grandfather.',
      'brad|And sir, what a beautiful story that is. Have you thought about a T-shirt?',
      'chente|You destroyed my prized Hass orchard for a cryptocurrency? I am going to turn you into artisanal pico de gallo.',
      'chente|Or: fifty million pesos. I am a reasonable man, with a very sharp spoon.',
    ),
    lose(2, "Escape Don Chente's land", {
      veh: 'pickup',
      foes: 4,
      say: ['kyle|FIFTY MILLION?', 'brad|PESOS, Kyle! It sounds worse than it is! It is also exactly that bad!'],
    }),
  ],
  { rw: 300, crew: ['kyle'] },
);
ms(
  'Guac & Roll',
  1,
  'kyle',
  'hacienda',
  'First debt payment: drive a truck of guacamole across the state before it turns brown.',
  [
    cut(
      'chente|Super Bowl Sunday guacamole moves nations. Tonight it moves in that truck.',
      'kyle|What happens if it goes brown?',
      'chente|Then so does your future.',
    ),
    race(['w_e', 'police', 'arena', 'resort'], 165, 'Rush the guacamole to the resort before it browns', {
      veh: 'tacotruck',
      say: ['kyle|Lime juice! Does anyone have LIME JUICE?'],
    }),
    kill('resort', 5, 'thug', 'A rival dip crew wants the shipment'),
    cut('kyle|Delivered. Green as envy.', 'chente|One payment down, young man. Three hundred and ninety-nine to go.'),
  ],
  { rw: 700 },
);
ms(
  'El Luchador Hacker',
  1,
  'kyle',
  'gym',
  'To pay this off they need a job. To plan a job they need a man in a mask.',
  [
    cut(
      'beto|You seek Don Beto? First, survive my students!',
      'kyle|I just wanted your Wi-Fi password.',
      'beto|THAT is what they all say.',
    ),
    kill('gym', 3, 'luchador', "Survive Don Beto's students (fists recommended)"),
    mini('hack', "Repeat Beto's pattern to prove your memory"),
    cut(
      'beto|In 1987, I put El Toro Negro through a flaming table! Today, I bypass two hundred and fifty-six bit encryption! Same hands!',
      'kyle|So you are in?',
      'beto|There is a train. It carries sixty million pesos in hundred-year-old tequila. I am ALREADY in.',
    ),
  ],
  { rw: 500, solo: 1 },
);
ms(
  'Heist Prep: Agave Blues',
  1,
  'kyle',
  'agave',
  'The train job needs a flatbed and something that melts steel. The distillery has both.',
  [
    cut('beto|The distillery cutters burn at two thousand degrees. Bring me three. Try not to hug them.'),
    sneak('distillery', 5, 'Sneak past the guards and grab the cutting torches', { ic: '🔥' }),
    go('garage', 'Drive the flatbed back to the garage', {
      veh: 'flatbed',
      lose: 1,
      say: ['kyle|Why does it only turn left when I think about it?'],
    }),
    cut('beto|Good. Now, wardrobe.'),
  ],
  { rw: 500 },
);
ms(
  'Heist Prep: Suits & Sequins',
  1,
  'brad',
  'plaza',
  'Nobody searches a mariachi. The suits are in a van, and the van is leaving.',
  [
    cut(
      'brad|Gentlemen. Brothers. I would like to borrow your trousers.',
      'mariachi|These trousers played for three presidents.',
      'brad|So that is a maybe.',
      'mariachi|That is a no. In E minor.',
    ),
    chase('tacotruck', 'plaza', 'Stop the wardrobe van', { hp: 220, sp: 330 }),
    get('plaza', 4, 'Collect the scattered charro suits', { ic: '🎺' }),
    cut('brad|Tell me the truth. How do I look?', 'kyle|Like a disco ball with a lawyer.'),
  ],
  { rw: 500 },
);
ms(
  'HEIST 1: The Tequila Train',
  1,
  'kyle',
  'canyon',
  "Two mariachis. One moving train. Sixty million pesos of tequila older than their entire countries' Wi-Fi.",
  [
    cut(
      'beto|The train slows at the canyon. Ride beside it. Pump the tequila across. Do not drink the evidence.',
      'brad|What if we drink a LITTLE of the evidence?',
      'beto|JOSÉ.',
    ),
    train(26, 'Ride beside the train and siphon the tequila', {
      veh: 'dirtbike',
      say: [
        'brad|Kyle! We are stealing from a TRAIN! Like in the movies!',
        'kyle|It keeps going! Trains just keep GOING!',
      ],
    }),
    mini('drill', 'Cut through the vault car'),
    kill('canyon', 7, 'thug2', 'Hold off the train guards'),
    go('rivermouth', 'Escape down the river on jet skis', {
      veh: 'jetski',
      water: 1,
      from: 'rivermid',
      say: ['kyle|Five-star delivery, baby!'],
    }),
    cut(
      'kyle|We did it. We actually did it.',
      'brad|Sixty million! Kyle, we are FREE!',
      'beto|Interest. You owe eighty now.',
      "brad|...I would like to speak to the debt's manager.",
    ),
  ],
  { rw: 6000, h: 1, crew: ['brad'] },
);
ms(
  'Timeshare Terror',
  1,
  'brad',
  'timeshare',
  'A salesman sold José one week a year in a condo that is a drawing of a condo. José is furious. He wishes he had thought of it.',
  [
    cut(
      'brad|There is no building, Gary! I went to apartment forty B. It is a PELICAN.',
      'gary|It is a pelican WITH OCEAN VIEWS.',
    ),
    go('marina', 'Chase Gary to the marina'),
    chase('speedboat', 'bay', "Catch Gary's getaway boat", { hp: 170, veh: 'jetski', sea: 1, nogun: 1 }),
    cut(
      'gary|Fine! Refund! Untie me from the parasail!',
      'brad|Enjoy the view, Gary! You own it for ninety minutes, twice a year!',
    ),
  ],
  { rw: 800 },
);
ms(
  'Piñata Panic',
  1,
  'kyle',
  'mercado',
  "A van full of fireworks. A bomb wired to the speedometer. A children's birthday, somehow.",
  [
    cut(
      'beto|Do not go below thirty-five. The whole van is a piñata.',
      'kyle|Thirty-five what? Miles? Kilometers?',
      'beto|YES.',
    ),
    speed('tacotruck', 35, 35, 'Keep the piñata van above 35 mph', {
      say: ['kyle|Why is every light red? WHY IS EVERY LIGHT RED?'],
    }),
    go('beach', 'Dump the van at the beach'),
    cut('!confetti', 'kyle|Well. Happy birthday, everybody.'),
  ],
  { rw: 800, solo: 1 },
);
ms(
  'Namaste, Motherboard',
  1,
  'brad',
  'yoga',
  "A Wall Street whistleblower is hiding at a jungle retreat. His laptop has José's whole history on it.",
  [
    cut(
      'brad|I am here to find myself. Specifically, a laptop with myself on it.',
      'guru|Breathe in gratitude, José.',
      'brad|I am breathing in a mosquito.',
    ),
    sneak('yoga', 6, "Steal the laptop without breaking anyone's inner peace", { ic: '💻' }),
    mini('balance', 'Hold the warrior pose to blend in'),
    lose(1, 'Leave before the gong'),
    cut('brad|I have the laptop. I lost a shoe, and my inner peace. Good deal.'),
  ],
  { rw: 700, solo: 1 },
);
ms(
  'Lucha Libre Fix',
  1,
  'kyle',
  'arena',
  'Kyle is supposed to lose in round two. Nobody told his folding chair.',
  [
    cut(
      'beto|You are The Crazy Delivery Man! You lose in the second round. Beautifully.',
      'kyle|I can lose. I am GREAT at losing.',
    ),
    kill('arena', 2, 'luchador', 'Round one: warm up the crowd'),
    boss('arena', 'luchador', 'EL TITÁN DEL BAJÍO', 420, 'Round two: lose beautifully (or do not)', { w: 'fists' }),
    cut(
      'beto|You knocked out the champion.',
      'kyle|I slipped! With a chair! Repeatedly!',
      'beto|We owe the bookmakers everything. Also, I have never been so proud.',
    ),
  ],
  { rw: 900, solo: 1 },
);
ms(
  'Taco Stand Standoff',
  1,
  'kyle',
  'abuela',
  "A franchise wants Abuela Lupe's corner. Abuela Lupe wants the franchise's kneecaps.",
  [
    cut('abuela|They offered me money for my corner.', 'kyle|What did you say?', 'abuela|I said it with a ladle.'),
    hold('abuela', 55, 'thug', 'Defend the taco stand', { say: ['abuela|Kyle! Duck! I am throwing the good one!'] }),
    cut('abuela|You fought well. Eat. You are thin like a rumor.'),
  ],
  { rw: 900, crew: ['cletusX'] },
);
ms(
  'Yacht Rock',
  1,
  'brad',
  'yachtclub',
  "José's yacht was impounded. The onboard smooth-jazz trio never stopped playing.",
  [
    cut(
      'brad|That is my yacht. Those are my dolphins. And that, my friend, is my jazz trio.',
      'guard|Sir, they have been playing for six weeks. Please take them.',
    ),
    kill('marina', 6, 'cop1', 'Clear the impound guards', { noheat: 1 }),
    go('cove', 'Sail the yacht to the lighthouse cove', {
      veh: 'yacht',
      water: 1,
      lose: 1,
      say: ['brad|Somebody tell the saxophone this is an ESCAPE!'],
    }),
    cut('brad|Home, sweet, sweet, unpaid home.'),
  ],
  { rw: 1000 },
);
ms(
  'Avocado Diplomacy',
  1,
  'brad',
  'hacienda',
  'Don Chente invites them to talk. In a hedge maze. At night. With numbered exits.',
  [
    cut(
      'chente|I thought we would walk and discuss terms.',
      'kyle|Why is there a scoreboard?',
      'chente|For the terms.',
    ),
    kill('hacienda', 8, 'thug', 'Fight through the hedge maze', { r: 330 }),
    lose(3, 'Get out of Tierra Roja', {
      veh: 'bestia',
      say: ['brad|We are taking his truck! It has SPIKES, Kyle! SPIKES!'],
    }),
    cut('brad|I think he likes us now.', 'kyle|He carved our names into a pit.'),
  ],
  { rw: 1000, crew: ['kyle'], night: 1 },
);
ms(
  'Borderline Crazy',
  1,
  'kyle',
  'border',
  'Don Chente is shipping something north. Kyle has a dirt bike and terrible judgment.',
  [
    cut(
      'beto|The convoy carries ripening gas. Without it, his avocados stay hard as his heart.',
      'kyle|That is the saddest heist I have ever heard.',
    ),
    chase('flatbed', 'border', 'Wreck the lead truck', { veh: 'dirtbike', hp: 240, sp: 360, foe: 1 }),
    chase('flatbed', 'base', 'Wreck the second truck', { veh: 'dirtbike', hp: 260, sp: 380, foe: 1 }),
    lose(2, 'Lose the border patrol'),
    cut('kyle|Tell Chente his guac is gonna crunch.'),
  ],
  { rw: 1200 },
);
/* ============ ACT II — FLORIDA MAN IN COSTA VERDE ============ */
ms(
  'The Iguana Queen',
  2,
  'cletus',
  'swamp',
  'A hurricane carried Cletus here by airboat. He has made exactly one friend, and she has been iguana-napped.',
  [
    cut(
      "cletus|They took Princess! She was wearin' her good hat!",
      "cletus|Don't touch Princess! She's an emotional support iguana with a taste for human thumbs!",
    ),
    go('mang', 'Tear through the lagoon in El Flamenco', { veh: 'airboat', water: 1 }),
    kill('compound', 7, 'thug', 'Take back the compound'),
    get('compound', 1, 'Rescue Princess', { ic: '🦎' }),
    cut("cletus|There's my girl. Did they hurt you? Did YOU hurt THEM? ...That's my girl."),
  ],
  { rw: 900, solo: 1 },
);
ms(
  'Bag Holder',
  2,
  'cletus',
  'compound',
  'Cletus checks on his life savings: forty-one dollars, invested in something called SalsaCoin.',
  [
    cut(
      'cletus|Forty-one dollars. That was my truck money. My TOOTH money.',
      "cletus|Says here the fella that did it is hosting a pool party. Well, Princess. Let's go to a pool party.",
    ),
    race(['pyramid', 'base', 'dam'], 170, 'Cross the mountains to the crop-duster strip', { veh: 'pickup' }),
    kill('airstrip', 5, 'thug', 'Take the airstrip'),
    cut("cletus|I ain't never flown a plane.", "cletus|But I've fallen off a lot of roofs."),
  ],
  { rw: 800, solo: 1 },
);
ms(
  'Crash Landing',
  2,
  'cletus',
  'airstrip',
  'One biplane. One infinity pool. One refund request.',
  [
    cut(
      'cletus|Okay, Princess. Seatbelt. ...Fine. No seatbelt.',
      "cletus|This lever says up. This one says don't. So that's both of 'em, then.",
    ),
    race(['strip2', 'rivermid', 'plaza', 'villa'], 150, "Fly the crop duster to José's villa", {
      veh: 'biplane',
      say: ["cletus|Princess, you're the co-pilot! Stop eatin' the map!"],
    }),
    cut(
      '!plane',
      "cletus|WHERE'S MY FORTY-ONE DOLLARS?!",
      'brad|MY POOL! MY BEAUTIFUL POOL!',
      'kyle|There is a plane in the pool. There is a man in the plane. There is a lizard on the man.',
      'cletus|Forty-one dollars, hat man!',
      'brad|...Forty-one? That is the smallest lawsuit I have ever had. Kyle, pay the man.',
      'kyle|With WHAT?',
      'brad|Fine. FINE. You are a partner now. Congratulations.',
      'cletus|Princess wants a board seat.',
    ),
  ],
  { rw: 1000, at2: 'villa' },
);
ms(
  'Federale Follies',
  2,
  'kyle',
  'police',
  'Comandante Morales has photos of everything. He would like to discuss his retirement.',
  [
    cut(
      'morales|Every time I see a man in cargo shorts, my blood pressure goes up twenty points.',
      'cletus|These are capris.',
      'morales|Twenty-five points. You will work for me now, or I will file the paperwork. ALL of the paperwork.',
    ),
    tail('suv', 'police', 32, "Follow Morales's contact without losing him"),
    sneak('hotel', 5, 'Steal the blackmail folder', { ic: '📁' }),
    cut('kyle|He has a photo of me crying at a red light.', 'brad|We all have that photo, Kyle. It is my wallpaper.'),
  ],
  { rw: 1000, crew: ['cletus'] },
);
ms(
  'Robo-Rooster',
  2,
  'cletus',
  'base',
  'A general built a two-million-peso robot rooster. It has a name, and red eyes, and it does not blink.',
  [
    cut("cletus|Lord, he's beautiful.", 'kyle|It just did my taxes and threatened me.'),
    sneak('base', 7, 'Steal El Gallo 3000 from the base', { ic: '🐓' }),
    lose(3, 'Escape the army with a robot rooster', {
      veh: 'humvee',
      say: ["cletus|He's pickin' the radio station! He's got TASTE!"],
    }),
    cut('kyle|Where did the rooster go?', 'cletus|He got a job. In finance.'),
  ],
  { rw: 1200, crew: ['kyle'] },
);
ms(
  'Telenovela Terror',
  2,
  'brad',
  'tv',
  'To reach a crooked senator, José must act on live TV. He is playing a coma patient. Nobody told him.',
  [
    cut(
      'director|You are Rodrigo! You wake from the coma! You are ALSO the priest!',
      'brad|I was BORN for this. What is my motivation?',
      'director|MUSTACHE.',
    ),
    mini('rhythm', 'Hit your dramatic beats on live television'),
    kill('tv', 6, 'thug2', "The senator's bodyguards rush the set"),
    chase('suv', 'tv', 'Catch the senator', { hp: 220, sp: 340 }),
    cut(
      'director|Magnificent! We renewed you for nine seasons!',
      'brad|Nine? I thought I died in the first one.',
      'director|You die in ALL of them.',
    ),
  ],
  { rw: 1300 },
);
ms(
  'Foam Party Siege',
  2,
  'cletus',
  'spring',
  "Don Chente's men hit the resort during foam hour. Cletus was already in the foam.",
  [
    cut("cletus|Somebody turned off the music. Somebody's gonna turn it back on."),
    hold('spring', 60, 'thug2', 'Hold the resort', {
      foam: 1,
      say: ['brad|There is foam in my BOOTS! There is foam in my HAT!', "cletus|I'm bulletproof and sunburned, baby!"],
    }),
    cut('kyle|We saved spring break.', 'brad|I have never been less proud of anything. Did anyone film it?'),
  ],
  { rw: 1300, crew: ['brad', 'kyle'] },
);
ms(
  'Heist Prep: Borrowed Submarine',
  2,
  'brad',
  'dock',
  'The marine lab has a yellow two-seat submarine. The marine lab will be reimbursed. Eventually.',
  [
    cut('brad|It is a rental! We are only skipping the part where we rent it.'),
    sneak('dock', 5, 'Get the submarine keys', { ic: '🔑' }),
    go('grotto', 'Sail the mini-sub south to the hidden grotto', {
      veh: 'minisub',
      water: 1,
      say: ['brad|I am not afraid of small spaces. I am not afraid of small... IS IT SHRINKING? IT IS SHRINKING!'],
    }),
    cut('brad|I parked it under a boat, under a cliff. I will remember. I will not remember.'),
  ],
  { rw: 1200, solo: 1 },
);
ms(
  'HEIST 2: The Deep Dip Job',
  2,
  'brad',
  'marina',
  "Somewhere under the bay, a smuggler's submersible carries forty million in black-market guac money.",
  [
    cut(
      'beto|José goes down. Kyle holds the dock. Cletus flies you out.',
      'kyle|Why does Cletus have the helicopter?',
      'cletus|Dibs.',
    ),
    tail('narcosub', 'bay', 24, 'Shadow the smuggler sub', {
      veh: 'minisub',
      sea: 1,
      say: ['brad|Hello, fishes. Please do not tell the other submarine.'],
    }),
    mini('drill', 'Cut into the hull'),
    kill('marina', 8, 'thug2', 'Fight off the dock crew'),
    air(2, 'Take the helicopter and swat the pursuit', { veh: 'heli' }),
    go('villa', 'Fly the money home', { veh: 'heli' }),
    cut(
      'brad|Forty million! Goodbye, debt! Goodbye forever!',
      'beto|Late fees.',
      'brad|HOW ARE THERE LATE FEES?!',
      'beto|He charges them for sighing.',
    ),
  ],
  { rw: 9000, h: 1, crew: ['kyle', 'cletus'] },
);
ms(
  'Mezcal Moonshine',
  2,
  'cletus',
  'distillery',
  'Batch forty-one has a worm, a scorpion, and opinions. Cletus drinks it to be polite.',
  [
    cut("cletus|Smooth. Hints of oak. Hints of... Princess, why're you talkin' Spanish?"),
    kill('agave', 9, 'skeleton', 'Defeat the neon mariachi skeletons', { trip: 1, prop: 'speaker', conf: 1 }),
    mini('rhythm', 'Win the duel of the haunted trumpets', { trip: 1 }),
    cut(
      'cletus|So the skeletons were real?',
      'kyle|You beat up a marching band, man.',
      "cletus|They were HAUNTED marchin'.",
    ),
  ],
  { rw: 1300, solo: 1, night: 1 },
);
ms(
  'The Tourist Trap',
  2,
  'kyle',
  'pierA',
  'A cruise ship has photos of the Governor in a fanny pack and socks. In that order.',
  [
    cut(
      'beto|With those photos, the Governor will do anything.',
      'kyle|What is so bad about a fanny pack?',
      'beto|It is ALL he is wearing. Besides the socks.',
    ),
    go('reef', 'Take a speedboat to the cruise ship', { veh: 'speedboat', water: 1 }),
    mini('hack', "Crack the ship's photo booth"),
    chase('speedboat', 'reef', 'Stop ship security from calling it in', { veh: 'speedboat', sea: 1, hp: 200, foe: 1 }),
    cut('kyle|I have seen the photos.', 'kyle|I would like to un-see the photos.'),
  ],
  { rw: 1400 },
);
ms(
  'Glass Bottom Justice',
  2,
  'cletus',
  'marina',
  'A speedboat crew ran over a sea turtle nest. Cletus takes this personally.',
  [
    cut("cletus|That turtle's name was Dale."),
    chase('speedboat', 'bay', 'Ram the speedboat with a glass-bottom tour boat', {
      veh: 'glassboat',
      sea: 1,
      hp: 220,
      sp: 360,
    }),
    chase('speedboat', 'deep', 'There is a second one', { veh: 'glassboat', sea: 1, hp: 240, sp: 380 }),
    cut('guest|This is the best tour I have ever been on.', "cletus|Tips are appreciated. Dale's got a family."),
  ],
  { rw: 1300, solo: 1 },
);
ms(
  'Cart Crash',
  2,
  'brad',
  'mercado',
  "José's ex-partner Chad is in the market. So are forty motorized shopping carts.",
  [
    cut(
      "chad|José, bro! I turned your apology into a coin and it's already worthless!",
      'brad|CHAD! Come back here so I can invest in your FACE!',
    ),
    chase('cart', 'mercado', 'Run Chad down through the city', { veh: 'cart', hp: 130, sp: 270 }),
    cut(
      "chad|Okay! Okay! I'll sign it! Whatever it is, I'll sign it!",
      'brad|In CURSIVE, Chad. Like your grandmother taught you.',
    ),
  ],
  { rw: 1300, solo: 1 },
);
ms(
  'El Chupacabra Express',
  2,
  'cletus',
  'village',
  'Fifty rescued reptiles. One school bus. Zero brakes.',
  [
    cut('kyle|Where are the brakes?', "cletus|I gave 'em to a fella who needed 'em."),
    race(['pyramid', 'base', 'dam', 'border'], 210, 'Drive the reptiles over the Sierra', {
      veh: 'bus',
      nobrake: 1,
      say: ['cletus|Everybody hold on! That means you too, Gerald!'],
    }),
    cut('cletus|Fifty reptiles delivered.', 'kyle|I counted fifty-one.', "cletus|Ma'am, are you with the bus?"),
  ],
  { rw: 1500, crew: ['kyle'] },
);
ms(
  'Salsa Sabotage',
  2,
  'kyle',
  'hacienda',
  "A corrupt general's wedding. A bowl of salsa. A laxative with a military patent.",
  [
    cut('beto|One drop per guest.', 'kyle|I tripped. It was one bottle per guest.'),
    sneak('hacienda', 6, 'Reach the salsa bowl unseen', { ic: '🌶️' }),
    mini('timing', 'Pour with precision'),
    lose(2, 'Leave before the first dance'),
    cut('kyle|Is it bad?', 'beto|They are calling it the Wedding of the Long Line.'),
  ],
  { rw: 1400, solo: 1 },
);
ms(
  'Drone Strike',
  2,
  'kyle',
  'eats',
  'Ándale Eats is testing armed delivery drones. Kyle finally gets a promotion.',
  [
    cut(
      'manager|Congratulations, Kyle. You are now Regional Drone.',
      'kyle|Regional drone PILOT?',
      'manager|We will see.',
    ),
    air(4, 'Clear the skies over San Cristóbal', { veh: 'drone', m: 'drone' }),
    boom('bank', 3, 'Destroy the jammer speakers', { prop: 'speaker', veh: 'drone' }),
    cut('kyle|Do I get a raise?', 'manager|You get a hat.'),
  ],
  { rw: 1500, solo: 1 },
);
ms(
  'Beach Bum Bounty',
  2,
  'brad',
  'beachclub',
  "Tanner, José's brand ambassador, owes money to everyone with a boat. He also borrowed a jet-pack.",
  [
    cut("tanner|Bro. They took me 'cause I said I was your CFO.", 'brad|You are in charge of the COOLER, Tanner!'),
    race(['pierA', 'reef', 'bay', 'marina'], 110, 'Fly the prototype jet-pack through the rings', { veh: 'jetpack' }),
    kill('marina', 6, 'thug2', 'Free Tanner'),
    cut('tanner|You came for me?', 'brad|Of course, my friend. Also, you have my other hat.'),
  ],
  { rw: 1500 },
);
ms(
  'Off the Rails',
  2,
  'cletus',
  'trainyard',
  'A runaway train of fireworks is headed for a town with a very nice fountain.',
  [
    cut(
      'beto|Get alongside. Pull the emergency brake.',
      "cletus|Which one's the brake?",
      'beto|The one that is not the horn!',
    ),
    train(24, 'Match speed with the runaway train', { veh: 'bestia', say: ['cletus|Whoa there, choo-choo!'] }),
    mini('timing', 'Pull the brake at the right moment'),
    cut('kyle|You saved the whole town!', "cletus|I was aimin' for the snack car."),
  ],
  { rw: 1600 },
);
ms(
  "La Llorona's Revenge",
  2,
  'cletus',
  'swamp',
  'Midnight in the mangroves. Something is wailing. It is slightly off-key.',
  [
    cut('kyle|That is La Llorona. We should leave.', "cletus|That's a Bluetooth speaker."),
    boom('swamp', 4, 'Smash the ghost speakers', { prop: 'speaker', foes: 5, en: 'ghost', r: 300 }),
    boss('swamp', 'ghost', 'LA "LLORONA" (REGIONAL SALES)', 420, 'Unmask the ghost', { w: 'smg', look: 'catrina' }),
    cut(
      'ghost|We were just scaring people off our smuggling route!',
      "cletus|You scared Princess. Now you apologize to her. In writin'.",
    ),
  ],
  { rw: 1600, night: 1, crew: ['kyle'] },
);
/* ============ ACT III — PYRAMID SCHEMES & AVOCADO WARS ============ */
ms(
  'Breach of Contract',
  3,
  'cletus',
  'pyramid',
  "Don Chente offers Cletus a full refund for José's address. All forty-one dollars.",
  [
    cut(
      'chente|Forty-one dollars. Exact change.',
      'cletus|And all I gotta do is say where José lives?',
      'chente|You already did, on the phone. Loudly.',
      'cletus|...Aw, heck.',
      'kyle|They have José? CLETUS!',
    ),
    kill('pyramid', 8, 'thug2', 'Fight up to the pyramid'),
    tail('suv', 'pyramid', 26, 'Follow the car that took José'),
    cut(
      "cletus|I'll get him back. A man's worth more than forty-one dollars.",
      'kyle|How much more?',
      "cletus|Don't push it.",
    ),
  ],
  { rw: 1500, crew: ['kyle'] },
);
ms(
  'Churro Chase',
  3,
  'kyle',
  'plaza',
  "José's phone is moving. Kyle is on a dirt bike. Between them: every churro cart in the city.",
  [
    cut(
      'beto|His phone is moving, Kyle! Fast! Through the market!',
      'kyle|How fast is fast?',
      'beto|Like a man who has seen the bill.',
      "kyle|Okay. Dirt bike. Crowded streets. What's the worst that could happen?",
    ),
    race(['mercado', 'police', 'bank', 'tv', 'arena', 'metro'], 125, "Track José's phone across the city", {
      veh: 'dirtbike',
      say: ['kyle|SORRY! Sorry! That looked delicious! SORRY!'],
    }),
    kill('metro', 6, 'thug2', "Take down the kidnappers' lookouts"),
    cut(
      "kyle|This is just José's phone. In a churro.",
      'beto|He left a trail! In the only language he knows: dessert.',
    ),
  ],
  { rw: 1500, solo: 1 },
);
ms(
  'Dip Factory Blues',
  3,
  'cletus',
  'distillery',
  'José has been put to work on the guacamole line. He has already tried to unionize it, then sell the union.',
  [
    cut('brad|Thank God! Cletus, they made me WORK! With my HANDS! Look at them!'),
    boom('distillery', 4, 'Smash the dip machines', { prop: 'crate', foes: 7, en: 'thug' }),
    boss('distillery', 'heavy', 'EL MOLCAJETE', 520, 'Beat the floor manager', { w: 'shotgun' }),
    go('villa', 'Bring José home', { lose: 1 }),
    cut(
      'brad|You sold me for forty-one dollars.',
      'cletus|And I came back for free.',
      'brad|...Nobody has ever done that for me. Usually after they betray me, they just leave.',
    ),
  ],
  { rw: 1700, crew: ['kyle'] },
);
ms(
  'The Chicken Summit',
  3,
  'kyle',
  'pollo',
  'Morales and Don Chente agree to meet at a chicken restaurant. So does everyone else.',
  [
    cut('morales|One leg quarter, no drama.', 'chente|I ordered the drama.'),
    kill('pollo', 5, 'cop2', "Fight Morales's squad", { noheat: 1 }),
    kill('pollo', 6, 'thug2', "And now Don Chente's"),
    lose(3, 'Leave with the coleslaw'),
    cut('kyle|Everyone hates everyone now.', 'brad|That means business is good, Kyle.'),
  ],
  { rw: 1700, crew: ['brad', 'cletus'] },
);
ms(
  'Heist Prep: The Golden Pit',
  3,
  'brad',
  'reserve',
  'The National Avocado Reserve holds one object worth more than the whole debt: a solid-gold avocado.',
  [
    cut(
      'beto|The Golden Avocado. Two hundred million. During the Day of the Dead parade, half a million people will be outside.',
      'brad|And we will be INSIDE!',
      'beto|No, you will be UNDER.',
    ),
    sneak('reserve', 7, 'Photograph the vault schedule', { ic: '📷' }),
    mini('hack', 'Copy the guard rotation'),
    cut('beto|We need a drill, floats, masks, and tubas.', 'kyle|Tubas?', 'beto|TRUST the tubas.'),
  ],
  { rw: 1500, solo: 1 },
);
ms(
  'Heist Prep: Tunnel Rats',
  3,
  'cletus',
  'metro',
  'The city is digging a new subway. Cletus would like to help, permanently.',
  [
    cut('cletus|Princess, look at the size of that drill bit.'),
    kill('metro', 3, 'heavy', "Clear the dig crew's hired muscle", { n2: 1 }),
    go('garage', 'Tow the tunnel drill to the garage', {
      veh: 'flatbed',
      lose: 2,
      say: ['cletus|WIDE LOAD! WIDE LOAD!'],
    }),
    cut('beto|It is perfect. Why is it wearing a hat?', 'cletus|Manners.'),
  ],
  { rw: 1600, solo: 1 },
);
ms(
  'Heist Prep: Parade Floats',
  3,
  'kyle',
  'garage',
  'Three giant papier-mâché skulls need armor plating. Kyle needs a nap.',
  [
    cut(
      'abuela|Three skulls. Papier-mâché. My design.',
      "kyle|They're beautiful, Lupe. Are they bulletproof?",
      'abuela|They are PAPER, Kyle.',
      "kyle|Right. Okay. So I'll go find some metal.",
    ),
    get('trainyard', 5, 'Collect armor plate from the rail yard', { ic: '🛡️', foes: 5, en: 'thug2' }),
    go('cathedral', 'Test-drive a calavera float to the cathedral', {
      veh: 'float',
      time: 150,
      say: ['kyle|It handles like a wedding cake!'],
    }),
    cut('abuela|You made the skull too skinny.', 'kyle|It is a SKULL.', 'abuela|It should eat.'),
  ],
  { rw: 1600 },
);
ms(
  'Heist Prep: Catrina Masks',
  3,
  'brad',
  'mercado',
  'The best mask-maker in the state works alone. Today she has company.',
  [
    cut('flor|These masks stop bullets. They also stop conversation.'),
    hold('mercado', 60, 'thug2', 'Protect the mask shop'),
    get('mercado', 4, 'Collect the bulletproof masks', { ic: '💀' }),
    cut('brad|Look at me. I am gorgeous. I am a gorgeous skeleton.', 'flor|You put it on upside down.'),
  ],
  { rw: 1700, crew: ['cletus'] },
);
ms(
  'Heist Prep: Tuba Diplomacy',
  3,
  'brad',
  'plaza',
  'Twenty tubas. Twenty smoke launchers. One very suspicious audition.',
  [
    cut(
      'mariachi|You want us to play... smoke?',
      'brad|I want you to play SUCCESS! Which, yes, looks a lot like smoke.',
    ),
    mini('rhythm', "Pass the band's audition"),
    deliver(['arena', 'cathedral', 'gym'], 140, 'Deliver the modified tubas', { veh: 'tacotruck' }),
    cut('mariachi|We open with a waltz and close with tear gas.'),
  ],
  { rw: 1600 },
);
ms(
  'Peso Plunge',
  3,
  'cletus',
  'bank',
  "Don Chente's cash rides in armored vans. Cletus rides in whatever he finds.",
  [
    cut(
      'kyle|Chente moves his cash in two armored vans. We need a plan.',
      "cletus|I got a plan. I hit 'em.",
      'kyle|With what?',
      "cletus|I'll know when I'm in it.",
    ),
    chase('federal', 'bank', 'Destroy the first cash van', { hp: 340, sp: 320, foe: 1 }),
    chase('federal', 'police', 'Destroy the second cash van', { hp: 360, sp: 340, foe: 1 }),
    lose(3, 'Lose the heat'),
    cut("cletus|It's rainin' money!", 'kyle|It is ON FIRE, Cletus!', "cletus|It's rainin' WARM money!"),
  ],
  { rw: 2000 },
);
ms(
  'Crop Dusted',
  3,
  'cletus',
  'airstrip',
  'Morales has helicopters. Cletus has a biplane and no concept of odds.',
  [
    cut('cletus|WOOOO! Taste the worm, boys!'),
    air(4, 'Shoot down the Federal helicopters', { veh: 'biplane' }),
    go('lighthouse', 'Buzz the lighthouse on the way home', { veh: 'biplane' }),
    cut('morales|That was my entire aviation budget.'),
  ],
  { rw: 1800, solo: 1 },
);
ms(
  "Abuela's Blessing",
  3,
  'kyle',
  'abuela',
  'Drive Abuela Lupe to church. Do not spill the pozole. Someone will be shooting.',
  [
    cut('abuela|If one drop touches the seat, we walk home, and you carry the seat.'),
    go('cathedral', 'Drive Abuela to church. Do NOT crash', {
      veh: 'lowrider',
      fragile: 100,
      foes: 5,
      time: 120,
      say: ["kyle|Sorry, Grandma Lupe! Please don't throw the shoe! Not the SHOE!"],
    }),
    mini('balance', 'Carry the pozole up the steps'),
    cut('abuela|Not one drop. Mijo, you are ready to rob the government.'),
  ],
  { rw: 1700, solo: 1 },
);
ms(
  'Mind the Gap',
  3,
  'kyle',
  'metro',
  'Sensors go under the Reserve. The tunnels are flooded, dark, and home to a very old busker.',
  [
    cut(
      'beto|Three sensors, under the vault. The tunnels are dark and wet, and someone down there plays the accordion.',
      'kyle|Is he dangerous?',
      'beto|He only knows one song, Kyle. So, yes.',
    ),
    get('metro', 3, 'Pick up the seismic sensors', { ic: '📡', foes: 4, en: 'thug' }),
    deliver(['reserve', 'bank', 'tv'], 130, 'Plant the sensors around the vault', { veh: 'atv' }),
    cut('beto|I can hear the vault. It hums in B flat.'),
  ],
  { rw: 1600, solo: 1 },
);
ms(
  'Bull Market',
  3,
  'brad',
  'bullring',
  "Morales's squad has them cornered in an abandoned bullring. The bulls are not abandoned.",
  [
    cut('brad|Gentlemen! This is a bull market! And those are the BULLS!'),
    kill('bullring', 9, 'cop2', "Turn the bullring on Morales's squad", { noheat: 1, r: 300 }),
    boss('bullring', 'heavy', 'EL TORO (HE IS A MAN NAMED TORO)', 560, 'Beat the squad leader', { w: 'shotgun' }),
    cut('kyle|The bulls just sat down.', 'brad|They know a good boss when they see one.'),
  ],
  { rw: 1900, crew: ['kyle', 'cletus'] },
);
ms(
  'Golden Guacamole',
  3,
  'cletus',
  'gym',
  "Don Chente finds Don Beto's gym. Don Beto finds the fireworks.",
  [
    cut(
      'beto|They found us. Twenty men, maybe more.',
      'brad|We could negotiate?',
      'beto|José. They brought a battering ram.',
      "cletus|Aw, they shouldn't have.",
    ),
    hold('gym', 70, 'thug2', 'Defend the gym', { heavy: 1, say: ['beto|They broke my door! That door won a TITLE!'] }),
    boss('gym', 'heavy', 'LA APLANADORA', 600, 'Stop the last attacker', { w: 'shotgun' }),
    cut('beto|Forty years, nobody has pinned this gym. Tonight, still nobody.'),
  ],
  { rw: 1900, crew: ['kyle', 'brad'] },
);
ms(
  'The Final Rehearsal',
  3,
  'kyle',
  'garage',
  'Three in the morning. Move the floats across the city without anyone noticing three giant skulls.',
  [
    cut(
      'beto|Tonight we practice. Nobody must notice the floats.',
      "kyle|They're four-meter glowing skulls.",
      'beto|So drive casually.',
    ),
    race(['metro', 'cathedral', 'reserve'], 150, 'Roll the float into position', {
      veh: 'float',
      say: ['kyle|Nobody look at the giant skull. Nobody LOOK at it.'],
    }),
    sneak('reserve', 7, 'Mark the drill point unseen', { ic: '✖️' }),
    cut('brad|Did anyone see you?', 'kyle|One guy. He took a selfie.'),
  ],
  { rw: 1700, night: 1 },
);
ms(
  'Cable Car Confessions',
  3,
  'brad',
  'peak',
  'A stalled cable car, a cliff, and a long-overdue conversation. Then the assassins arrive.',
  [
    cut(
      'brad|While we are stuck here... I am sorry about the forty-one dollars.',
      "cletus|Well, while we're stuck... I'm sorry I told him where you live.",
      'brad|And I am sorry I called Princess a gecko.',
      'cletus|You WHAT?',
    ),
    kill('peak', 8, 'thug2', 'Fight off the assassins'),
    cut("cletus|We're good, you and me.", 'brad|Then why is she still biting me?', "cletus|She's hearin' you out."),
  ],
  { rw: 1800, crew: ['cletus'] },
);
ms(
  'Eve of the Dead',
  3,
  'cletus',
  'police',
  'The vault codes are in the head of a corrupt captain. His head is in a very large helmet.',
  [
    cut('beto|He memorized the codes. So make him nervous. He recites when nervous.'),
    boss('police', 'cop2', 'CAPITÁN QUIÑONES', 620, 'Make the captain nervous', { w: 'smg', minions: 5, noheat: 1 }),
    lose(3, 'Get away with the codes'),
    cut('kyle|What are the codes?', 'cletus|One two three four.', 'beto|...I trained six months for this.'),
  ],
  { rw: 2000 },
);
ms(
  'HEIST 3: The Day of the Dead Job',
  3,
  'kyle',
  'cathedral',
  'Half a million people. Three armored skulls. One golden avocado. Everybody smile.',
  [
    cut(
      'beto|Masks on. Tubas ready. Tonight we are ghosts.',
      'brad|RICH ghosts.',
      'kyle|I am going to throw up in this mask.',
    ),
    go('reserve', 'Drive the float through the parade', { veh: 'float', confetti: 1 }),
    mini('drill', 'Drill up into the vault'),
    mini('hack', 'Enter the vault pattern'),
    get('reserve', 1, 'Take the Golden Avocado', { ic: '🥑' }),
    kill('reserve', 10, 'catrina', 'Fight the disguised tactical team', { conf: 1 }),
    lose(4, 'Escape with the avocado', { veh: 'vocho', say: ['brad|WE ARE RICH! DRIVE! WE ARE RICH! DRIVE!'] }),
    go('villa', 'Bring it home'),
    cut(
      'brad|Two hundred million. Mamá, your son is done with debt.',
      'beto|And I just heard from both of them. Chente AND Morales. They want to talk to Kyle.',
      'kyle|Why ME?',
      'beto|You are the only one who reads his messages.',
    ),
  ],
  { rw: 15000, h: 1, crew: ['brad', 'cletus'], night: 1 },
);
/* ============ ACT IV — THE LAST HAND ============ */
ms(
  'Buy the Mayor (Lightly Used)',
  4,
  'brad',
  'hotel',
  'Every mayor in the state is for sale. One is on clearance.',
  [
    cut('mayor|I am not for sale!', 'brad|Of course not, sir. What an insult.', 'mayor|I am for LEASE.'),
    deliver(['police', 'plaza', 'tv'], 150, 'Deliver the envelopes', { veh: 'sport' }),
    kill('tv', 5, 'thug2', 'Someone made a counter-offer'),
    cut('brad|We now own two and a half mayors. Do not ask about the half.'),
  ],
  { rw: 2000 },
);
ms(
  'Ring Rigging',
  4,
  'kyle',
  'arena',
  'If there is going to be a last stand, it is going to have pyrotechnics.',
  [
    cut(
      'beto|Six boxes of fireworks, one trapdoor, zero permits.',
      "kyle|Shouldn't a professional do this?",
      'beto|You have steady hands, and no lawyer. Go.',
    ),
    get('arena', 6, 'Wire the arena with fireworks', { ic: '🎆' }),
    mini('timing', 'Test the trapdoor'),
    cut('beto|The trapdoor works!', 'kyle|I know! I am IN it!'),
  ],
  { rw: 1800, solo: 1 },
);
ms(
  'Guitar Shopping',
  4,
  'cletus',
  'mercado',
  'Don Beto knows a luthier. The luthier does not ask what you will be playing.',
  [
    cut(
      'luthier|This guitarrón has a very deep tone.',
      'cletus|How deep?',
      'luthier|About twelve feet. Then it explodes.',
    ),
    boom('bullring', 5, 'Test the guitarrón launcher', { prop: 'pinata', conf: 1, give: 'rocket' }),
    lose(2, 'Leave the test range'),
    cut("cletus|I ain't never been so moved by music."),
  ],
  { rw: 2000, solo: 1 },
);
ms(
  'Getting the Band Back Together',
  4,
  'brad',
  'cathedral',
  'The mariachis whose van burned down are the only backup in town. Time to apologize.',
  [
    cut(
      'mariachi|You burned our van.',
      'brad|And I have brought you a NEW one!',
      'mariachi|This one is also stolen.',
      'brad|But my friend. Look at it. It is NOT on fire.',
    ),
    mini('rhythm', 'Play the apology ballad'),
    race(['gym', 'plaza', 'arena'], 110, 'Drive the band to the arena', { veh: 'tacotruck' }),
    cut('mariachi|You are forgiven. In E major.'),
  ],
  { rw: 1900 },
);
ms(
  'Pirate Signal',
  4,
  'kyle',
  'tv',
  'Morales is jamming every phone in the city. Beto wants the tower.',
  [
    cut(
      'beto|Morales has silenced every phone in the city. We need the television tower.',
      'cletus|Can I be on the TV?',
      "kyle|We're hiding from the police, Cletus.",
      "cletus|I'll wear a hat.",
    ),
    sneak('tv', 7, 'Reach the broadcast desk', { ic: '📻' }),
    mini('hack', 'Take over the signal'),
    hold('tv', 45, 'cop2', 'Keep the signal alive', { noheat: 1 }),
    cut('beto|People of San Cristóbal! The arena! Tonight! Bring your grandmother! Bring her slipper!'),
  ],
  { rw: 2100, crew: ['cletus'] },
);
ms(
  'The Last Orchard',
  4,
  'brad',
  'orchard',
  "José has replanted Don Chente's orchard. By himself. Badly. It is the first honest work of his life.",
  [
    cut(
      'brad|My grandfather had trees like these. They take seven years to give fruit.',
      'kyle|You planted a tree?',
      'brad|I planted FORTY. I have blisters, Kyle. Real ones. I am very proud of them.',
    ),
    hold('orchard', 50, 'thug', 'Protect the saplings'),
    cut('brad|If anyone asks, I did it for the taxes.'),
  ],
  { rw: 2000, crew: ['kyle'] },
);
ms(
  'Abuela Assembles',
  4,
  'kyle',
  'abuela',
  'Every abuela in the state owes Lupe a favor. She is calling all of them. On one phone.',
  [
    cut(
      'abuela|I made one call. One. Now everyone is coming.',
      'kyle|Everyone who?',
      'abuela|You will need the big bus.',
    ),
    deliver(['village', 'lighthouse', 'plaza'], 260, "Pick up Lupe's oldest friends", {
      veh: 'bus',
      say: ["abuela|Drive faster, mijo. Carmen's hip is cold."],
    }),
    cut('abuela|Forty grandmothers. Eighty slippers.', 'kyle|I have never felt so safe, or so afraid.'),
  ],
  { rw: 2200, solo: 1 },
);
ms(
  'Night Before the Bell',
  4,
  'cletus',
  'beach',
  'One quiet night on the beach. It lasts about ninety seconds.',
  [
    cut(
      'kyle|When this is over, what do you want?',
      'brad|To answer the phone without being afraid.',
      'cletus|A bar. Right here. With a little stool for Princess.',
      'kyle|...That is actually a great plan.',
      "cletus|Company's comin'.",
    ),
    kill('beach', 10, 'thug2', 'Protect the last good night'),
    mini('mash', 'Settle it like adults: habanero contest'),
    cut('brad|I cannot feel my face. Is it still handsome?', "cletus|That's friendship."),
  ],
  { rw: 2200, crew: ['brad', 'kyle'], night: 1 },
);
ms(
  'FINALE: The Ultimatum',
  4,
  'kyle',
  'plaza',
  'Two phones ring at once. Don Chente has an offer. Morales has an offer. Kyle has a choice.',
  [
    cut(
      'chente|Kyle. Come work for me. All of you. Forever. Benefits include breathing.',
      'morales|Kyle. Testify against your friends. I can finally retire.',
      'beto|Or, muchacho... you ring MY bell.',
    ),
    { k: 'choice', x: 'Choose how the story ends' },
  ],
  { rw: 0 },
);
/* endings are run as follow-on missions */
const ENDS = {
  A: {
    id: 'A',
    t: 'Ending A: Adiós, Cletus',
    act: 4,
    who: 'kyle',
    at: 'distillery',
    b: 'Kyle signs with Don Chente. Cletus eats page nine and runs.',
    rw: 5000,
    s: [
      cut(
        'chente|Sign here, here, and here. Welcome to middle management.',
        "cletus|I ain't wearin' a lanyard!",
        'kyle|Cletus, give back the contract!',
        'cletus|I ATE THE CONTRACT!',
      ),
      chase('airboat', 'distillery', 'Catch Cletus before he digests page nine', { hp: 260, sp: 330, land: 1 }),
      cut(
        "cletus|You'll never cage a free man, Kyle!",
        'narr|Cletus climbed into an oak barrel, tipped it over, and rolled onto a northbound freight train, singing.',
        'brad|He looked happy. I am going to miss that lizard.',
        "chente|Monday. Eight o'clock. There is a team-building ropes course.",
        'kyle|...I should have picked the wrestler.',
      ),
    ],
    fin: 'Kyle and José now run Regional Dip Compliance. The snacks are excellent. Postcards arrive from Tijuana, signed with a tiny claw print.',
  },
  B: {
    id: 'B',
    t: 'Ending B: Sunset on the Pyramid',
    act: 4,
    who: 'kyle',
    at: 'pyramid',
    b: "Kyle takes Morales's deal. José takes a stand, on top of a pyramid, with a churro.",
    rw: 5000,
    s: [
      cut(
        'morales|Bring me José, and it is over.',
        'kyle|He just wants to talk to you, José!',
        'brad|NOBODY just wants to talk, Kyle! I INVENTED just wanting to talk!',
      ),
      chase('sport', 'pyramid', 'Follow José to the pyramid', { hp: 240, sp: 360 }),
      kill('pyramid', 6, 'investor', "José's last loyal investors"),
      cut(
        'brad|Wait! Wait! I have here a picture of a monkey! It is worth MILLIONS!',
        "kyle|José. It's a drawing.",
        'brad|It is a drawing with FRIENDS, Kyle! It has FRIE...',
        'narr|José stepped on a churro. He went down one hundred and four steps, politely apologizing to each, and into the gift shop.',
        'morales|He is not hurt. He is... organizing the magnets.',
        'kyle|He looks good at it.',
      ),
    ],
    fin: 'José is Employee of the Month at the pyramid gift shop. He has never been audited, or happier. Morales retired and bought long pants for the whole precinct.',
  },
  C: {
    id: 'C',
    t: 'Ending C: Everybody in the Ring',
    act: 4,
    who: 'cletus',
    at: 'arena',
    b: 'Ring the bell. Everybody in.',
    rw: 50000,
    crew: ['brad', 'kyle'],
    night: 1,
    s: [
      cut(
        'beto|Listen to me. Outside are two armies. Inside are three fools, eleven mariachis, and forty abuelas.',
        'kyle|Those are bad numbers, right?',
        'beto|In 1987 they told me the table was too big, and on fire. What did I say?',
        'cletus|You said "tag me in."',
        'beto|I said TAG ME IN.',
        'brad|My whole life, I leave before the bill comes. Not tonight. Tonight, I pay.',
        'abuela|Everyone take a guitar case. Take a sandwich also.',
        'cletus|WOOOO! Taste the worm, boys!',
      ),
      hold('arena', 70, 'thug2', 'Hold the ring against both armies', {
        give: 'rocket',
        heavy: 1,
        mix: 'cop2',
        noheat: 1,
        confetti: 1,
        say: ['beto|Tag in! Tag in! TAG IN!', 'abuela|This one is for my corner! And THIS one is for my sauce!'],
      }),
      boss('arena', 'heavy', 'LA MURALLA, BODYGUARD', 700, "Beat Don Chente's bodyguard", {
        w: 'shotgun',
        minions: 4,
        noheat: 1,
      }),
      chase('federal', 'resort', 'Catch Morales at the resort', { hp: 420, sp: 340, foe: 1, veh: 'vocho' }),
      cut(
        'morales|Fine. FINE. I resign. I am so tired. Do you know what cargo shorts DO to a man?',
        'kyle|Go home, Comandante.',
        'morales|...Can I keep the hat?',
      ),
      boss('beachclub', 'heavy', 'DON CHENTE', 760, 'Finish it with Don Chente on the beach', {
        w: 'smg',
        look: 'chente',
        minions: 5,
        noheat: 1,
      }),
      mini('timing', 'Launch the giant piñata'),
      cut(
        '!pinata',
        'chente|This is undignified!',
        "cletus|That's the POINT!",
        'narr|Don Chente sailed over Puerto Dorado inside a four-meter donkey and landed in the sea, entirely unharmed and covered in candy.',
        "chente|...The orchard. Who replanted my grandfather's orchard?",
        'brad|I did. By hand. Badly.',
        'chente|It is terrible work.',
        'chente|...Thank you.',
        'kyle|So the debt?',
        'chente|We will call it even. Bring limes.',
      ),
    ],
    fin: 'The Last Refund opens every day at noon-ish on Playa Dorada. The cortado is oat milk. The music is live. There is a little stool for Princess, and nobody owes anybody anything.',
  },
};
/* side quests: Strangers & Freaks */
const SIDE = [
  {
    id: 'S1',
    t: 'The Chupacabra Hunter',
    who: 'cletus',
    at: 'village',
    side: 1,
    ic: '👁️',
    b: 'A man with four cameras swears a monster is eating goats and leaving hats.',
    rw: 1200,
    s: [
      cut('hunter|It has scales! Red eyes! And a tiny SOMBRERO!', 'cletus|...Huh. What size sombrero?'),
      get('swamp', 4, 'Photograph the tracks', { ic: '🐾' }),
      tail('atv', 'swamp', 20, 'Follow the beast', { veh: 'atv' }),
      cut('hunter|There! The chupacabra!', 'cletus|PRINCESS! You said you was at yoga!'),
    ],
  },
  {
    id: 'S2',
    t: 'The Influencer Rescue',
    who: 'kyle',
    at: 'beachclub',
    side: 1,
    ic: '🤳',
    b: 'Three influencers are sinking in quicksand. They will not put down the ring light.',
    rw: 1100,
    s: [
      cut('star|Omg help! But like, from my LEFT side!'),
      deliver(['beach', 'lighthouse', 'yoga'], 230, 'Reach the influencers before their batteries die', { veh: 'atv' }),
      mini('mash', 'Pull them out!'),
      cut('star|We got four million views!', 'kyle|Do I get a tag?', 'star|Who are you?'),
    ],
  },
  {
    id: 'S3',
    t: 'Habanero Eating Contest',
    who: 'brad',
    at: 'mercado',
    side: 1,
    ic: '🌶️',
    b: 'Five peppers. One hat. No milk.',
    rw: 800,
    rep: 1,
    s: [
      cut(
        'judge|Champion eats five. Loser sees his ancestors.',
        'brad|I am MEXICAN. I had this in my baby bottle. Begin.',
      ),
      mini('mash', 'Eat the habaneros!', { hot: 1 }),
      cut('brad|I lied. I am from the mild part. I can hear COLORS.'),
    ],
  },
  {
    id: 'S4',
    t: 'Birria Rush',
    who: 'kyle',
    at: 'abuela',
    side: 1,
    ic: '🌮',
    b: 'Repeatable work: three random drops, one short clock.',
    rw: 500,
    rep: 1,
    rand: 1,
    s: [
      cut('abuela|Three orders, Kyle. Hot. If they complain, you bring me their names.'),
      deliver(['?', '?', '?'], 150, 'Deliver the birria', { veh: 'scooter' }),
    ],
  },
];
const PROPS = [
  { id: 'club', t: 'Puerto Dorado Beach Club', who: 'brad', at: 'beachclub', off: [-150, 0], price: 8000, inc: 260 },
  { id: 'tacos', t: 'San Cristóbal Taco Empire', who: 'kyle', at: 'pollo', off: [-130, 0], price: 5000, inc: 170 },
  {
    id: 'mezcal',
    t: 'Costa Verde Mezcal Distillery',
    who: 'cletus',
    at: 'compound',
    off: [-160, 0],
    price: 6500,
    inc: 210,
  },
  { id: 'arena', t: 'Arena Nueva León', who: null, at: 'arena', off: [-190, 0], price: 20000, inc: 700 },
];
