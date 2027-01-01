// Opens the game in a headless browser for the tests. Needs Playwright (npm i -D playwright, or a global install).
const { chromium } = require('playwright');
const http = require('http');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const TYPE = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
};

module.exports = async function open({ width = 320, height = 180, render = false, draw = render, init, scale = 1 } = {}) {
  const srv = http
    .createServer((q, r) => {
      const f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0]));
      fs.readFile(f, (e, d) => {
        r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' });
        r.end(e ? '' : d);
      });
    })
    .listen(0, '127.0.0.1');
  await new Promise((ok) => srv.once('listening', ok));
  const browser = await chromium.launch({
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  const errors = [];
  page.on('console', (m) => {
    if (['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader|GL Driver/i.test(m.text()))
      errors.push(m.type() + ': ' + m.text().slice(0, 500));
  });
  page.on('pageerror', (e) => errors.push('uncaught: ' + (e.stack || e.message || e)));
  if (init) await page.addInitScript(init);
  await page.goto(`http://127.0.0.1:${srv.address().port}/index.html`);
  await page.waitForFunction('LOAD.ready', null, { timeout: +process.env.LOAD_MS || 120000 });
  // tests that only look at the rules do not wait for pictures to be drawn
  if (!draw) await page.evaluate(() => (POST.render = REFL.update = () => {}));
  await page.evaluate(() => (LOAD.skip = true));
  await page.waitForFunction('G.state === "title"', null, { timeout: 30000 });
  // tests step the game themselves, so stop the normal frame loop
  if (!render) await page.evaluate(() => (window.requestAnimationFrame = () => 0));
  return {
    page,
    errors,
    run: (f, a) => page.evaluate(f, a),
    close: async () => {
      await browser.close();
      srv.close();
    },
  };
};
