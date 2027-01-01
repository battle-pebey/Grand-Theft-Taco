// Switching and calling characters, starting missions from the ring, Spanish conversations, radio and music.
const open = require('./browser');
(async () => {
  const g = await open();
  const r = await g.run(() => {
    const out = [];
    const ok = (n, c, x = '') => out.push((c ? 'ok   ' : 'FAIL ') + n + ' ' + x);
    const tick = (n) => {
      for (let i = 0; i < n; i++) tickGame(1 / 30);
    };
    SET.god = true;
    startGame();
    DLG.skip();
    M.cleanup();
    ok('only José has a job at first', jobsFor('brad').length >= 1 && !jobsFor('kyle').some((m) => !m.side));
    SAVE.done[1] = 3;
    ok(
      'then Kyle',
      jobsFor('kyle').some((m) => m.id === 2) && !jobsFor('brad').some((m) => !m.side),
      jobsFor('brad').map((m) => m.id),
    );
    const a = charSpot('kyle');
    ok('elsewhere', dist(a.x, a.y, P.x, P.y) > 300);
    const ox = P.x,
      oy = P.y;
    onKey({ code: 'F6', preventDefault() {} });
    ok('flight', !!G.sw);
    tick(130);
    ok('is kyle', P.who === 'kyle' && !G.sw && !DLG.lock, P.who + ' ' + JSON.stringify(G.sw));
    ok('at his spot', dist(a.x, a.y, P.x, P.y) < 60, dist(a.x, a.y, P.x, P.y));
    ok(
      'José stays',
      (() => {
        const q = charSpot('brad');
        return dist(q.x, q.y, ox, oy) < 20;
      })(),
    );
    ok(
      'own car',
      VEH.some((v) => v.m === 'scooter' && dist(v.x, v.y, P.x, P.y) < 560),
    );
    ok('speaks', DLG.cur && DLG.cur.w === 'kyle', DLG.cur && DLG.cur.t);
    // ring
    const m = MIS[1],
      q = ringOf(m);
    P.x = q.x + 300;
    P.y = q.y;
    tick(3);
    ok('not started far', !M.a);
    P.x = q.x;
    P.y = q.y;
    tick(2);
    ok('ring starts it', M.a === m, M.a && M.a.t);
    DLG.skip();
    tick(2);
    M.abandon();
    tick(5);
    if (P.veh) exitVeh(true);
    ok('no restart while standing in it', !M.a);
    P.x += 400;
    tick(3);
    P.x = q.x;
    P.y = q.y;
    HEAT.set(1);
    tick(2);
    ok('not while wanted', !M.a);
    HEAT.clear(true);
    P.jz = 0;
    tick(8);
    ok('restart after stepping out', !!M.a);
    M.abandon();
    // wrong person
    setWho('cletus');
    P.x += 400;
    tick(3);
    P.x = q.x;
    P.y = q.y;
    tick(3);
    ok('wrong person cannot', !M.a);
    // call
    P.x += 200;
    tick(3);
    const c = callChar('brad');
    ok('call', c.ok, c.line);
    let n = 0;
    while (!allyOf('brad') && n++ < 2600) tick(1);
    ok('arrives', !!allyOf('brad'), (n / 30).toFixed(0) + 's');
    tick(30);
    ok('swap with friend at once', switchChar('brad') && P.who === 'brad' && !!allyOf('cletus') && !G.sw);
    callChar('cletus');
    tick(2);
    ok('sends home', !allyOf('cletus'));
    // all hang-outs are on dry open ground
    const bad = [];
    for (const w of WHO)
      for (const h of HANG[w]) {
        const s = openSpot(h.at),
          p = pl(h.at);
        if (!p) {
          bad.push(h.at);
          continue;
        }
        if (solidAt(s.x, s.y, 10) || isWater(s.x, s.y) || dist(s.x, s.y, p.x, p.y) > 600)
          bad.push(h.at + Math.round(dist(s.x, s.y, p.x, p.y)));
      }
    ok('hang-outs', !bad.length, bad.join());
    // every ring reachable on foot
    const rb = [];
    for (const m of [...MIS, ...SIDE]) {
      const q = ringOf(m),
        o = { x: q.x, y: q.y };
      collide(o, 7);
      if (dist(o.x, o.y, q.x, q.y) > 25 || isWater(q.x, q.y)) rb.push(m.id + m.at);
    }
    ok('rings reachable', !rb.length, rb.join());
    // talk
    const man = mkPed('civ1', P.x + 20, P.y);
    talk(man);
    let k = 0;
    while (G.modal && k++ < 20) {
      const b = document.querySelector('#modal [data-q],#modal [data-n]');
      b.click();
    }
    ok('conversation ends', !G.modal && k >= 6, k);
    // look behind, special
    P.sp = 100;
    onKey({ code: 'CapsLock', preventDefault() {} });
    ok('caps lock special', P.special);
    const y = CAM.yaw;
    KEY.KeyC = true;
    tick(1);
    ok('look behind', Math.abs(Math.abs(angDiff(y, CAM.yaw)) - PI) < 0.1);
    KEY.KeyC = false;
    tick(1);
    ok('and back', Math.abs(angDiff(y, CAM.yaw)) < 0.1);
    // radio and score
    const song = () => {
      for (let i = 0; i < 40; i++) Radio.upd(0.1);
      return [
        Radio.song && Radio.song.a.src.split('/').pop(),
        Object.keys(Radio.score)
          .filter((k) => Radio.score[k].to > 0)
          .join(),
      ];
    };
    M.cleanup();
    M.a = null;
    const oldv = P.veh;
    P.veh = { m: 'scooter' };
    SET.station = 2;
    ok('car radio', /^mexican/.test(song()[0] || ''), song().join());
    P.veh = oldv;
    SET.station = 0;
    HEAT.set(3);
    ok('chase music', /^chase/.test(song()[1]), song().join());
    HEAT.clear(true);
    for (let i = 0; i < 80; i++) Radio.upd(0.1);
    ok('then quiet', song()[1] === '', song().join());
    ok(
      'every line has a recording',
      (() => {
        const miss = [];
        for (const w in BARK) for (const e in BARK[w]) for (const x of BARK[w][e]) if (!Voice.clip(w, x)) miss.push(x);
        for (const m of MIS)
          for (const s of m.s)
            for (const l of [...(s.l || []), ...(s.say || [])])
              if (l[0] !== '!' && !Voice.clip(l.slice(0, l.indexOf('|')), l.slice(l.indexOf('|') + 1))) miss.push(l);
        return !miss.length || miss.slice(0, 3).join();
      })() === true,
    );
    // order: play all the way in job order
    const seen = [];
    SAVE.done = {};
    let guard = 0;
    for (; guard < 80; guard++) {
      const o = MIS.filter(isOpen);
      if (!o.length) break;
      const m = pick(o);
      seen.push(m.id);
      SAVE.done[m.id] = 1;
    }
    ok('story can always continue', seen.length === 65, seen.length);
    return out;
  });
  console.log(r.join('\n'));
  console.log(g.errors.slice(0, 8));
  const bad = r.some((x) => x.startsWith('FAIL')) || g.errors.length;
  await g.close();
  process.exit(bad ? 1 : 0);
})();
