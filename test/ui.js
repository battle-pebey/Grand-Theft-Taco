// Checks the interface the way a player uses it: keys, wheels, phone, cab, GPS and the result screens.
const open = require('./browser');
(async () => {
  const g = await open({ width: 960, height: 540 });
  let bad = 0;
  const check = async (name, f, a) => {
    const r = await g.run(f, a).catch((e) => String(e.message).slice(0, 300));
    if (r !== true) bad++;
    console.log(r === true ? 'ok  ' : 'FAIL', name, r === true ? '' : JSON.stringify(r));
  };
  await g.run(() => {
    window.key = (code, up) => dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { code, cancelable: true }));
    window.step = (n = 1) => {
      for (let i = 0; i < n; i++) tickGame(1 / 30);
    };
    SET.god = true;
    startGame();
    M.cleanup();
    DLG.clear();
    $('#dlg').classList.add('hide');
    $('#hud').classList.remove('hide');
    SAVE.cash = 5000;
    Object.assign(SAVE.own, { pistol: 1, smg: 1, machete: 1 });
    Object.assign(SAVE.ammo, { pistol: 60, smg: 90 });
    P.wp = 'fists';
    step(3);
  });
  await check('holding Tab and moving the mouse picks a weapon, without turning the camera', () => {
    const yaw = CAM.yaw;
    key('Tab');
    step(2);
    if (WHEEL.on !== 'wpn') return 'wheel did not open';
    WHEEL.aim(0, -60);
    dispatchEvent(new MouseEvent('mousemove', { movementX: 50 }));
    WHEEL.mx = WHEEL.my = 0;
    WHEEL.aim(0, -60);
    key('Tab', true);
    return (P.wp === 'pistol' && !WHEEL.on && CAM.yaw === yaw) || [P.wp, WHEEL.on, CAM.yaw - yaw];
  });
  await check('a quick tap of Tab goes back to the last weapon', () => {
    key('Tab');
    key('Tab', true);
    return P.wp === 'fists' || P.wp;
  });
  await check('time slows while a wheel is open and losing the window closes it', () => {
    key('AltLeft');
    step(20);
    const slow = G.slow < 0.3;
    dispatchEvent(new Event('blur'));
    step(40);
    return (slow && !WHEEL.on && G.slow > 0.9) || [slow, WHEEL.on, G.slow];
  });
  await check('Left Alt switches character and shows job counts', () => {
    const was = P.who;
    key('AltLeft');
    const n = document.querySelectorAll('.cs i').length;
    WHEEL.aim(60, 35);
    const want = WHO[WHEEL.cur];
    key('AltLeft', true);
    const flying = !!G.sw; // the camera flies over to the other character first
    step(140);
    if (!flying || G.sw) return 'no flight, or it never ended';
    return (n > 0 && P.who === want && want !== was) || [n, was, want, P.who];
  });
  await check('Up opens the phone and the arrow does not move the player', () => {
    key('ArrowUp');
    step(5);
    return (PHONE.on && !KEY.ArrowUp && $('#phone .app.on span').textContent === 'Contacts') || PHONE.on;
  });
  await g.page.waitForFunction('$("#phone").classList.contains("real")', null, { timeout: 15000 }).then(
    () => console.log('ok   the 3D phone body loads'),
    () => (bad++, console.log('FAIL the 3D phone body did not load')),
  );
  await check('every app opens and Backspace returns', () => {
    for (const a of APPS) {
      if (a.k === 'map') continue;
      PHONE.go(a.k);
      if (!$('#phone .ptitle').textContent) return a.k;
      key('Backspace');
      if (PHONE.top.p !== 'home') return 'back from ' + a.k;
    }
    return true;
  });
  await check('a call rings, gets an answer, then ends', () => {
    PHONE.dial('beto', 'Don Beto');
    step(95);
    const said = $('.pcall p').textContent;
    step(600);
    return (/Don Beto/.test(said) && !PHONE.call) || [said, !!PHONE.call];
  });
  await check('a job on the phone sets a GPS route', () => {
    PHONE.go('jobs');
    PHONE.move(1); // the first job is right where the game starts
    PHONE.pick();
    step(2);
    return (G.way && M.route && M.route.length > 0 && !PHONE.on) || [G.way, M.route, PHONE.on];
  });
  await check('a cab is refused when you are broke', () => {
    SAVE.cash = 1;
    PHONE.cab({ x: P.x + 3000, y: P.y, n: 'Test', f: 50 });
    return (SAVE.cash === 1 && !G.travel) || SAVE.cash;
  });
  await g.run(() => {
    SAVE.cash = 1000;
    const q = mapMarks(true).find((m) => m.k === 'job' && dist(m.x, m.y, P.x, P.y) > 2000);
    window.dest = { x: q.x, y: q.y, n: q.n, f: cabFare(q.x, q.y) };
    PHONE.cab(dest);
  });
  await g.page.waitForTimeout(2700);
  await check('a cab takes the fare and drops you at the door', () => {
    step(2);
    const d = dist(P.x, P.y, dest.x, dest.y);
    return (
      (SAVE.cash === 1000 - dest.f && d < 220 && !G.travel && !G.way && !solidAt(P.x, P.y, 6)) || [SAVE.cash, dest.f, d]
    );
  });
  await check('clicking the map sets and clears the GPS', () => {
    key('Escape');
    // the first one in the list that is not the place you are standing at
    const b = [...document.querySelectorAll('#maplist button')].find((q) => {
      q.click();
      if (G.way && dist(G.way.x, G.way.y, P.x, P.y) > 600) return true;
      clearGPS();
    });
    const on = !!G.way && !!M.route;
    b.click();
    const off = !G.way;
    UI.resume();
    step(1);
    return (on && off) || [on, off];
  });
  await check('new missions cannot be launched from the menu, finished ones can be replayed', () => {
    SAVE.done = { 1: 2 };
    UI.pause(3);
    const r = document.querySelectorAll('[data-m]').length,
      n = document.querySelectorAll('[data-gps]').length;
    UI.resume();
    return (r === 1 && n <= 1) || [r, n];
  });
  await check('stars follow the wanted level', () => {
    SET.god = false;
    HEAT.set(3);
    step(1);
    const a = document.querySelectorAll('#heat .on').length;
    HEAT.clear(true);
    step(1);
    return (a === 3 && !$('#heat').children.length) || [a, $('#heat').children.length];
  });
  await check('the mission passed screen shows and goes away', () => {
    UI.passed(MIS[0], 3, 500, 61, [{ t: 'Untouched', ok: true }]);
    const on = /1:01/.test($('#passed').textContent);
    step(300);
    return (on && $('#passed').classList.contains('hide')) || on;
  });
  await g.run(() => UI.credits());
  await g.page.waitForTimeout(500);
  await check('the credits screen shows the whole credits file', async () => {
    const t = await (await fetch('models/CREDITS.txt')).text(),
      s = $('#panel .credits').textContent;
    const miss = t.split('\n').filter((l) => l.trim() && !/^Show this text/.test(l) && !s.includes(l.trim()));
    UI.closePanel();
    return miss.length ? miss : true;
  });
  await g.run(() => {
    audioInit();
    UISND.ready();
  });
  await g.page.waitForTimeout(1500);
  await check('the recorded sounds load and play', () => {
    const all = Object.entries(UISND.buf),
      no = all.filter(([, b]) => !b).map(([n]) => n);
    const stop = UISND.play('ringback_loop', 0.1, true);
    if (stop) stop();
    return (all.length > 14 && !no.length && !!stop) || [all.length, no];
  });
  if (g.errors.length) {
    bad++;
    console.log('FAIL console', g.errors.slice(0, 5));
  }
  await g.close();
  process.exit(bad ? 1 : 0);
})();
