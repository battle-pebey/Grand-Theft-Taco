// Chancla Heat: El Sueño Mexicano - Windows desktop wrapper (Electron)
const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');

let win = null;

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
    title: 'Chancla Heat: El Sueño Mexicano',
    backgroundColor: '#0D0A14',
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

ipcMain.on('quit-app', () => app.quit());
ipcMain.on('toggle-fullscreen', () => {
  if (win) win.setFullScreen(!win.isFullScreen());
});
app.on('window-all-closed', () => app.quit());
