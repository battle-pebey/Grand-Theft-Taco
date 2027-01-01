'use strict';
/* =====================================================================
   SPANISH PRACTICE: short conversations with people on the street.
   Every answer looks right. Most of them are not.
   A turn is [what they say, what it means, ...answers]; an answer is
   [what you say, what you really said, their reaction]. The first answer of each turn is the right one.
   ===================================================================== */
const TALKS = [
  {
    t: 'Nice to meet you',
    turns: [
      [
        '¡Hola! ¿Cómo estás?',
        'Hi! How are you?',
        ['Estoy cansado, pero bien.', 'I am tired, but good.', 'Same. Every day.'],
        ['Estoy casado, pero bien.', 'I am married, but good.', 'I... did not ask. Is there a problem at home?'],
        ['Estoy cazado, pero bien.', 'I have been hunted, but good.', 'By WHO?'],
      ],
      [
        '¿Cuántos años tienes?',
        'How old are you?',
        ['Tengo treinta años.', 'I am thirty years old.', 'You look younger from far away.'],
        ['Tengo treinta anos.', 'I have thirty butts.', 'Please do not show me.'],
        ['Soy treinta baños.', 'I am thirty bathrooms.', 'That explains the smell.'],
      ],
      [
        '¿Y a qué te dedicas?',
        'And what do you do for work?',
        ['Trabajo en la cocina.', 'I work in the kitchen.', 'Good! We always need cooks.'],
        ['Trabajo en la cochina.', 'I work inside the pig.', 'There is no money in that.'],
        ['Trabajo de gallina.', 'I work as a hen.', 'Do they pay you in eggs?'],
      ],
    ],
  },
  {
    t: 'At the restaurant',
    turns: [
      [
        '¿Qué le doy, joven?',
        'What can I get you, young man?',
        ['Tengo hambre. Quiero una sopa.', 'I am hungry. I want a soup.', 'Coming right up.'],
        ['Tengo hombre. Quiero una ropa.', 'I have a man. I want a clothing.', 'Good for you. The shop is next door.'],
        ['Soy hambre. Quiero un jabón.', 'I am hunger itself. I want a soap.', 'You are scaring the other customers.'],
      ],
      [
        '¿De pollo o de pescado?',
        'Chicken or fish?',
        ['De pollo, por favor.', 'Chicken, please.', 'Excellent choice.'],
        ['De polvo, por favor.', 'Made of dust, please.', 'We have that. It is under the fridge.'],
        ['De pecado, por favor.', 'Made of sin, please.', 'That is the dessert menu.'],
      ],
      [
        '¿Algo más?',
        'Anything else?',
        ['Me falta una cuchara.', 'I am missing a spoon.', 'Here you go.'],
        ['Me falta una cucaracha.', 'I am missing a cockroach.', 'SHHH! Keep your voice down!'],
        ['Me falta un cuchillo en la espalda.', 'I am missing a knife in my back.', 'You should sit near the wall.'],
      ],
    ],
  },
  {
    t: 'Asking the way',
    turns: [
      [
        '¿Está perdido?',
        'Are you lost?',
        ['Sí, busco la playa.', 'Yes, I am looking for the beach.', 'Ah, easy!'],
        ['Sí, soy un perdedor.', 'Yes, I am a loser.', 'Oh, honey. Come here.'],
        ['Sí, busco la plaga.', 'Yes, I am looking for the plague.', 'PLEASE stand back.'],
      ],
      [
        'Siga derecho dos cuadras.',
        'Go straight for two blocks.',
        ['¿Derecho, no a la derecha?', 'Straight, not to the right?', 'Exactly! Nobody ever gets that.'],
        ['¿Tengo derecho a un abogado?', 'Do I have the right to a lawyer?', 'What did you DO?'],
        ['¿Me sigue una cuadrilla?', 'Is a gang following me?', 'Now that you mention it...'],
      ],
      [
        '¿Va a pie o en carro?',
        'Are you going on foot or by car?',
        ['Voy a pie, gracias.', 'I am going on foot, thank you.', 'Have a nice walk!'],
        ['Voy a pies, soy caro.', 'I am going to feet. I am expensive.', 'I am going to go now.'],
        ['Voy en un pie, gracias.', 'I am going on ONE foot, thank you.', 'It is two blocks. Good luck.'],
      ],
    ],
  },
  {
    t: 'An awkward moment',
    turns: [
      [
        '¡Ay! ¡Me pisó el pie!',
        'Ow! You stepped on my foot!',
        ['¡Perdón, qué vergüenza!', 'Sorry, how embarrassing!', 'It is all right. I have another one.'],
        ['¡Perdón, estoy embarazado!', 'Sorry, I am pregnant!', 'Then sit down! Somebody get a chair!'],
        ['¡Perdón, qué sinvergüenza!', 'Sorry, what a scoundrel YOU are!', 'ME?!'],
      ],
      [
        '¿Se siente bien?',
        'Are you feeling all right?',
        ['Sí, solo tengo calor.', 'Yes, I am just hot.', 'It is the shirt. That shirt would make anyone sweat.'],
        ['Sí, solo tengo un cálculo.', 'Yes, I just have a kidney stone.', 'JUST?'],
        ['Sí, solo tengo caldo.', 'Yes, I only have broth.', 'In your pockets?'],
      ],
      [
        '¿Quiere agua?',
        'Do you want some water?',
        ['Sí, muchas gracias.', 'Yes, thank you very much.', 'You are very polite, for a foot-stepper.'],
        ['Sí, muchas grasas.', 'Yes, many fats.', 'Of course. I will bring butter.'],
        ['Sí, soy un paraguas.', 'Yes, I am an umbrella.', 'You need more than water.'],
      ],
    ],
  },
  {
    t: 'Meeting the dog',
    turns: [
      [
        'Este es mi perro, Campeón.',
        'This is my dog, Champion.',
        ['¡Qué bonito perro!', 'What a pretty dog!', 'He knows.'],
        ['¡Qué bonito pero...!', 'How pretty, BUT...', 'But WHAT? Finish the sentence.'],
        ['¡Qué bonito puerro!', 'What a pretty leek!', 'He is sensitive about his shape.'],
      ],
      [
        'No muerde. ¿Tiene mascotas?',
        'He does not bite. Do you have pets?',
        ['Tengo un gato.', 'I have a cat.', 'Campeón did not hear that.'],
        ['Tengo un pato en la cama.', 'I have a duck in my bed.', 'Does the duck know?'],
        ['Soy un gato.', 'I am a cat.', 'Campeón. Stay. STAY.'],
      ],
      [
        '¿Quiere acariciarlo?',
        'Do you want to pet him?',
        ['Claro, ¿le gusta?', 'Sure, does he like it?', 'Look at that tail!'],
        ['Claro, ¿sabe rico?', 'Sure, does he taste good?', 'We are LEAVING, Campeón.'],
        ['No, gracias, ya comí.', 'No thank you, I already ate.', 'You are a monster.'],
      ],
    ],
  },
  {
    t: 'The barber',
    turns: [
      [
        'Pásele. ¿Qué le hacemos?',
        'Come in. What are we doing today?',
        ['Córteme el pelo, por favor.', 'Cut my hair, please.', 'With pleasure. It needs it.'],
        ['Córteme el perro, por favor.', 'Cut my dog, please.', 'I am a BARBER, not a butcher.'],
        ['Córteme el pie, por favor.', 'Cut off my foot, please.', 'That is extra.'],
      ],
      [
        '¿Muy corto?',
        'Very short?',
        ['Solo un poco, atrás.', 'Just a little, at the back.', 'Very elegant.'],
        ['Solo un loco, atrás.', 'Just one crazy person, at the back.', 'That is my uncle. Ignore him.'],
        ['Solo un pollo, atrás.', 'Just a chicken, at the back.', 'You want a chicken shaved into your head. Okay.'],
      ],
      [
        '¡Listo! ¿Le gusta?',
        'Done! Do you like it?',
        ['¡Me veo muy guapo!', 'I look very handsome!', 'I can only do so much, but thank you.'],
        ['¡Me veo muy grapa!', 'I look very staple!', 'Sharp. Yes.'],
        ['¡Me veo muy guacamole!', 'I look very guacamole!', 'It is the gel.'],
      ],
    ],
  },
  {
    t: 'Abuela has questions',
    turns: [
      [
        '¿Ya comiste, mijo?',
        'Have you eaten, dear?',
        ['Sí, estoy lleno.', 'Yes, I am full.', 'Lies. Sit.'],
        ['Sí, soy una ballena.', 'Yes, I am a whale.', 'A hungry whale. Sit.'],
        ['Sí, me comí a mi abuela.', 'Yes, I ate my grandmother.', 'I am going to call someone.'],
      ],
      [
        '¿Y tienes novia?',
        'And do you have a girlfriend?',
        ['Todavía no, señora.', "Not yet, ma'am.", 'My niece is a dentist. I have a photo.'],
        ['Todavía, no señora.', 'Still going. Not a lady.', 'I do not judge. Is she a dentist?'],
        ['Tengo una nube.', 'I have a cloud.', 'It will leave you. They always do.'],
      ],
      [
        '¿Me ayudas con las bolsas?',
        'Will you help me with the bags?',
        [
          'Claro que sí, con gusto.',
          'Of course, with pleasure.',
          'Good boy. I take back what I said about your shoes.',
        ],
        ['Claro que sí, con susto.', 'Of course, with terror.', 'They are only potatoes!'],
        ['Claro que sí, soy una bolsa.', 'Of course, I am a bag.', 'You are. But you are a sweet one.'],
      ],
    ],
  },
  {
    t: 'At the market',
    turns: [
      [
        '¡Bara, bara! ¿Qué va a llevar?',
        'Cheap, cheap! What will you take?',
        ['Un kilo de papas.', 'A kilo of potatoes.', 'The best ones!'],
        ['Un kilo de papás.', 'A kilo of dads.', 'I can give you my brother. He is two kilos of dad.'],
        ['Un kilo de Papas.', 'A kilo of Popes.', 'The Vatican is going to call me AGAIN.'],
      ],
      [
        'Son veinte pesos.',
        'That is twenty pesos.',
        ['¿No me hace un descuento?', 'Could you give me a discount?', 'For that accent? Eighteen.'],
        ['¿No me hace un cuento?', 'Could you tell me a story?', 'Once upon a time a man paid twenty pesos. The end.'],
        ['¿No me hace un cemento?', 'Could you make me a cement?', 'I sell FRUIT.'],
      ],
      [
        'Ándele pues. ¿Bolsa?',
        'All right then. Bag?',
        ['No, así está bien.', 'No, it is fine like this.', 'The turtles thank you.'],
        ['No, así soy bien.', 'No, I am just good like that.', 'So humble, too.'],
        ['No, asado está bien.', 'No, roasted is fine.', 'You want a roasted bag.'],
      ],
    ],
  },
  {
    t: 'Under the weather',
    turns: [
      [
        'Parece que va a llover.',
        'It looks like it is going to rain.',
        ['Sí, mira esas nubes.', 'Yes, look at those clouds.', 'My knee never lies.'],
        ['Sí, mira esas nueces.', 'Yes, look at those nuts.', 'I think we are having different days.'],
        ['Sí, yo soy la lluvia.', 'Yes. I am the rain.', 'That was beautiful. And strange.'],
      ],
      [
        '¿Trae paraguas?',
        'Did you bring an umbrella?',
        ['No, pero traigo sombrero.', 'No, but I brought a hat.', 'Smart. Two jobs, one hat.'],
        ['No, pero traigo zombis.', 'No, but I brought zombies.', 'HOW MANY?'],
        ['No, pero traigo sobrinos.', 'No, but I brought nephews.', 'Hold them over your head. That works.'],
      ],
      [
        '¡Ya empezó! ¡Corra!',
        'It started! Run!',
        ['¡Nos vemos!', 'See you!', 'Run, friend! RUN!'],
        ['¡Nos bebemos!', 'We drink each other!', 'I am running from YOU now!'],
        ['¡Nos vamos a casar!', 'We are getting married!', 'This is so SUDDEN!'],
      ],
    ],
  },
  {
    t: 'The football fan',
    turns: [
      [
        '¿Vio el partido anoche?',
        'Did you see the game last night?',
        ['¡Sí, qué golazo!', 'Yes, what a goal!', 'I cried! My wife cried! The dog cried!'],
        ['¡Sí, qué gorilazo!', 'Yes, what a huge gorilla!', 'He IS a hairy goalkeeper.'],
        ['¡Sí, estoy partido!', 'Yes, I am broken in half!', 'Walk it off. That is what the coach says.'],
      ],
      [
        '¿A qué equipo le va?',
        'Which team do you support?',
        ['Al mismo que usted.', 'The same one as you.', 'A wise, wise person!'],
        ['Al mismo que su esposa.', 'The same one as your wife.', 'And how do you know my wife?'],
        ['Al equipaje.', 'The luggage.', 'They did come last this year.'],
      ],
      [
        '¿Vemos el próximo juntos?',
        'Shall we watch the next one together?',
        ['¡Yo llevo las botanas!', 'I will bring the snacks!', 'You are family now.'],
        ['¡Yo llevo las botas!', 'I will bring the boots!', 'Good. We might have to fight.'],
        ['¡Yo llevo a las ratas!', 'I will bring the rats!', 'My wife said no more friends, and now I see why.'],
      ],
    ],
  },
];
function talk(p) {
  const T = bag('talks', TALKS);
  SAVE.stats.chats++;
  p.st = 'talk';
  p.tt = 1e9;
  const V = /^Female/.test(RB.map[p.look] || '') || p.look === 'abuela' ? 'localf' : 'localm',
    m = $('#modal');
  let i = 0,
    good = 0;
  G.modal = true;
  freeMouse();
  const box = (h) => {
    m.innerHTML = `<div class="mbox talk"><small class="tk">${esc(T.t)} · ${Math.min(i + 1, T.turns.length)} of ${T.turns.length}</small>${h}</div>`;
    m.classList.remove('hide');
  };
  const ask = () => {
    const [es, en, ...a] = T.turns[i],
      o = [...a].sort(() => Math.random() - 0.5);
    box(
      `<h2>${esc(es)}</h2><p>“${esc(en)}”</p>` +
        o.map((x, k) => `<button class="opt" data-q="${k}"><span>${k + 1}. ${esc(x[0])}</span></button>`).join(''),
    );
    Voice.say(V, es);
    $$('[data-q]', m).forEach((b) => (b.onclick = () => answer(o[b.dataset.q], o[b.dataset.q] === a[0])));
  };
  const answer = (x, ok) => {
    if (ok) good++;
    ok ? SFX.good() : SFX.bad();
    Voice.say(P.who, x[0]);
    i++;
    box(
      `<h2>${esc(x[0])}</h2><p>${ok ? 'You said' : 'You actually said'}: <b style="color:${ok ? '#7CFF6B' : '#ff9a5a'}">${esc(x[1])}</b></p><p class="re">“${esc(x[2])}”</p><button class="opt" data-n="1"><span>${i < T.turns.length ? 'Go on' : 'Say goodbye'}</span></button>`,
    );
    const b = $('[data-n]', m);
    b.onclick = i < T.turns.length ? ask : done;
    b.focus();
  };
  const done = () => {
    closeModal();
    Voice.stop();
    p.st = 'walk';
    p.tt = 0;
    addXP(4 + good * 7);
    const all = good === T.turns.length;
    if (all) {
      SAVE.cash += 25;
      SFX.clear();
    }
    txtPop(
      p.x,
      p.y,
      all ? 'Perfect! +$25' : good ? 'Not bad!' : '*laughs for a full minute*',
      all ? '#7CFF6B' : good ? '#ffe14d' : '#ff9a5a',
    );
  };
  ask();
}
