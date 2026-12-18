// Desktop shell: serves the game from app://game/ (a secure origin, so audio files load and localStorage saves work)
const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('path'), { pathToFileURL } = require('url');
protocol.registerSchemesAsPrivileged([{ scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } }]);
const root = path.join(__dirname, 'dist');
app.whenReady().then(() => {
  protocol.handle('app', req => {
    let p = decodeURIComponent(new URL(req.url).pathname); if (p === '/' || p === '') p = '/index.html';
    const f = path.normalize(path.join(root, p)); if (!f.startsWith(root)) return new Response('', { status: 403 });
    return net.fetch(pathToFileURL(f).toString());
  });
  const w = new BrowserWindow({ width: 1280, height: 720, backgroundColor: '#000', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false } });
  w.setMenuBarVisibility(false);
  w.loadURL('app://game/index.html');
  w.webContents.on('before-input-event', (e, i) => { if (i.type === 'keyDown' && i.key === 'F11') w.setFullScreen(!w.isFullScreen()); });
});
app.on('window-all-closed', () => app.quit());
