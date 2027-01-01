// Grand Theft Taco - Windows desktop wrapper (Electron)
const { app, BrowserWindow, ipcMain, session } = require('electron');
const fs = require('fs');
const path = require('path');

let win = null;

// The game used to be called Chancla Heat. Its saves live in that folder, so keep using it when it is there.
const oldData = path.join(app.getPath('appData'), 'Chancla Heat');
if (fs.existsSync(oldData)) app.setPath('userData', oldData);

// Laptops with two graphics chips: ask for the fast one.
app.commandLine.appendSwitch('force_high_performance_gpu');
// Let the loading-screen music start without waiting for a click.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 720,
    minWidth: 960,
    minHeight: 540,
    title: 'Grand Theft Taco',
    backgroundColor: '#000000',
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      backgroundThrottling: false
    }
  });
  win.removeMenu();
  win.once('ready-to-show', () => win.show());
  // The game never needs to open or visit another page.
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.on('closed', () => { win = null; });
  win.loadFile(path.join(__dirname, 'index.html'));
}

// Optional neural voices: lets the game read replies from a voice server
// running on this same computer (Kokoro or Piper). No other site is touched.
function allowLocalVoices() {
  const filter = { urls: ['http://localhost:*/*', 'http://127.0.0.1:*/*'] };
  session.defaultSession.webRequest.onHeadersReceived(filter, (details, done) => {
    const headers = { ...details.responseHeaders };
    for (const k of Object.keys(headers)) {
      if (k.toLowerCase() === 'access-control-allow-origin') delete headers[k];
    }
    headers['Access-Control-Allow-Origin'] = ['*'];
    done({ responseHeaders: headers });
  });
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    allowLocalVoices();
    createWindow();
  });
}

// A page may only capture the mouse right after a click or key press, which is why the camera used to stay loose after
// closing a menu. Running the request from here counts as a user action, so it works every time.
ipcMain.on('lock-mouse', () => {
  if (win && win.isFocused()) win.webContents.executeJavaScript('lockMouse()', true).catch(() => {});
});
ipcMain.on('quit-app', () => app.quit());
ipcMain.on('toggle-fullscreen', () => {
  if (win) win.setFullScreen(!win.isFullScreen());
});
app.on('window-all-closed', () => app.quit());
