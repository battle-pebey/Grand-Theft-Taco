// Runs the real desktop app and checks that the mouse is captured again after every menu without a click.
// Linux without a screen: xvfb-run -a node test/desktop.js
const { _electron } = require('playwright');
const path = require('path');
(async () => {
  const args = [path.join(__dirname, '..')];
  if (process.platform === 'linux')
    args.push(
      '--no-sandbox',
      '--use-gl=angle',
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    );
  const app = await _electron.launch({ args, executablePath: require('electron') });
  const page = await app.firstWindow();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let bad = 0;
  const check = async (name, f) => {
    const t = Date.now();
    const ok = await page.waitForFunction(f, null, { timeout: 15000 }).then(
      () => true,
      () => false,
    );
    if (!ok) bad++;
    console.log(ok ? 'ok  ' : 'FAIL', name, `${Date.now() - t} ms`);
    if (!ok)
      console.log(
        '    ',
        await page.evaluate(() =>
          JSON.stringify({
            lock: !!document.pointerLockElement,
            paused: G.paused,
            modal: G.modal,
            cut: DLG.cut,
            state: G.state,
            focus: document.hasFocus(),
            fps: 1 / G.fa,
          }),
        ),
      );
  };
  const locked = '!!document.pointerLockElement && !G.paused';
  await page.waitForFunction('typeof G !== "undefined" && G.state === "title"', null, { timeout: 150000 });
  console.log(
    'window title:',
    await page.title(),
    '| data folder:',
    await app.evaluate(({ app: a }) => a.getPath('userData')),
  );
  // everything below goes through script calls, which do not count as the player clicking
  await page.evaluate(() => {
    SET.quality = 'low';
    SET.auto = false;
    resize();
    R3.setPixelRatio(0.25);
    startGame();
  });
  await page.evaluate(() => DLG.skip());
  await check('captured after the opening scene', locked);
  await page.keyboard.press('Escape');
  await check('Escape opens the menu and frees the mouse', '!document.pointerLockElement && G.paused');
  await page.evaluate(() => UI.resume());
  await check('captured again after the menu', locked);
  await page.evaluate(() => {
    M.cleanup();
    UI.shop({ t: 'ferre', name: 'Test' });
  });
  await check('a shop frees the mouse', '!document.pointerLockElement');
  await page.evaluate(() => closeModal());
  await check('captured again after the shop', locked);
  await page.evaluate(() => PHONE.open());
  await check(
    'José and Abuela Lupe load from the installed files',
    "RB.map.brad === 'Jose' && RB.map.abuela === 'Lupe'",
  );
  await page.evaluate(() => {
    DLG.clear();
    Voice.say('brad', BARK.brad.steal[0]);
  });
  await check('a recorded line plays', 'Voice.el && Voice.now && Voice.el.currentTime > 0.2');
  await page.evaluate(() => {
    SET.station = 1;
    P.veh = VEH[0];
  });
  await check('the car radio plays a song', 'Radio.song && Radio.song.a.duration > 30 && !Radio.song.a.paused');
  await page.evaluate(() => (P.veh = null));
  await check('the phone model loads from the installed files', '$("#phone").classList.contains("real")');
  await page.evaluate(() => (PHONE.close(), UI.credits()));
  await check('the credits load from the installed files', '/CC BY 4.0/.test($("#panel").textContent)');
  await page.keyboard.press('Shift');
  await check('the sounds load from the installed files', '!!UISND.buf.mission_passed');
  if (errors.length) {
    bad++;
    console.log('FAIL errors', errors.slice(0, 3));
  }
  await app.close();
  process.exit(bad ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
