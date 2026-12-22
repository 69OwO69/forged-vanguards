// Desktop shell: opens the live game, so accounts, chat, market and updates are the same as on the website
const { app, BrowserWindow } = require('electron');
const path = require('path');
const SITE = 'https://forged-vanguards.overtoxicsnake.workers.dev/', OFF = path.join(__dirname, 'offline.html');
const okUrl = u => { try { return new URL(u).origin === new URL(SITE).origin } catch (e) { return false } };
if (!app.requestSingleInstanceLock()) app.quit();
else app.whenReady().then(() => {
  const w = new BrowserWindow({ width: 1280, height: 720, backgroundColor: '#000', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false, contextIsolation: true, nodeIntegration: false, sandbox: true } });
  w.setMenuBarVisibility(false);
  // only the game itself may open in this window
  w.webContents.on('will-navigate', (e, u) => { if (!okUrl(u)) e.preventDefault(); });
  w.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  w.webContents.on('did-fail-load', (e, code, d, u, main) => { if (main && code !== -3) w.loadFile(OFF); });
  w.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F11') w.setFullScreen(!w.isFullScreen());
    if (i.key === 'F5') w.loadURL(SITE);
  });
  app.on('second-instance', () => { if (w.isMinimized()) w.restore(); w.focus(); });
  w.loadURL(SITE);
});
app.on('window-all-closed', () => app.quit());
