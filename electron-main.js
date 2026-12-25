'use strict';

const { app, BrowserWindow, screen, session } = require('electron');
const path = require('node:path');

let mainWin = null;
let gameWin = null;
let ytWin = null;
let topBoardWin = null;
let ytVolPct = 25;

global.__openTopBoard = () => {
  if (topBoardWin && !topBoardWin.isDestroyed()) {
    topBoardWin.show();
    topBoardWin.focus();
    return;
  }
  topBoardWin = new BrowserWindow({
    width: 520,
    height: 460,
    backgroundColor: '#000000',
    title: 'TOP TAP TIM | TOP DONATE',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });
  topBoardWin.loadURL('http://127.0.0.1:3010/top-board.html');
  topBoardWin.on('closed', () => { topBoardWin = null; });
};

function applyYtVolToWindow() {
  if (!ytWin || ytWin.isDestroyed()) return;
  const v = Math.max(0, Math.min(1, ytVolPct / 100));
  ytWin.webContents.executeJavaScript(`(() => { const vid = document.querySelector('video'); if (vid) { vid.volume = ${v}; vid.muted = false; } })()`).catch(() => {});
}

global.__openYoutubePlayer = (rawUrl, volPct) => {
  ytVolPct = Number.isFinite(volPct) ? volPct : 25;
  let url = String(rawUrl || '').trim();
  if (!url) return;
  if (/^[a-zA-Z0-9_-]{11}$/.test(url)) url = `https://www.youtube.com/watch?v=${url}`;
  else if (!/^https?:\/\//i.test(url)) url = 'https://' + url;

  if (!ytWin || ytWin.isDestroyed()) {
    ytWin = new BrowserWindow({
      width: 420,
      height: 280,
      backgroundColor: '#0b0f17',
      title: 'Nhạc nền YouTube · Tây Du Ký Online',
      icon: path.join(__dirname, 'assets', 'icon.png'),
      autoHideMenuBar: true,
      webPreferences: {
        nodeIntegration: false,
        contextIsolation: true,
        backgroundThrottling: false,
      },
    });
    ytWin.on('closed', () => { ytWin = null; });
    ytWin.webContents.on('did-finish-load', () => {
      setTimeout(applyYtVolToWindow, 1200);
      setTimeout(applyYtVolToWindow, 3000);
    });
  }
  ytWin.loadURL(url);
};

global.__setYoutubeVolume = (volPct) => {
  ytVolPct = Number.isFinite(volPct) ? volPct : 25;
  applyYtVolToWindow();
};

global.__closeYoutubePlayer = () => {
  if (ytWin && !ytWin.isDestroyed()) ytWin.close();
  ytWin = null;
};

function createWindow() {
  mainWin = new BrowserWindow({
    width: 1180,
    height: 780,
    backgroundColor: '#0b0f17',
    title: 'Tây Du Ký Online · Self-Hosted',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });

  mainWin.loadURL('http://127.0.0.1:3010/launcher.html');
  mainWin.on('closed', () => {
    mainWin = null;
    if (gameWin && !gameWin.isDestroyed()) gameWin.close();
    if (ytWin && !ytWin.isDestroyed()) ytWin.close();
    if (topBoardWin && !topBoardWin.isDestroyed()) topBoardWin.close();
  });

  const { workArea } = screen.getPrimaryDisplay();
  // Unified 9:16 Portrait Stage (540x960): Top black (for Cam) + Center 16:9 Game + Bottom-Right TOP TIM | TOP DONATE!
  const gameH = Math.min(960, Math.max(680, workArea.height - 44));
  const gameW = Math.round((gameH * 9) / 16);

  gameWin = new BrowserWindow({
    width: gameW,
    height: gameH,
    useContentSize: true,
    resizable: true,
    maximizable: true,
    fullscreenable: true,
    x: Math.max(0, workArea.x + workArea.width - gameW - 16),
    y: Math.max(0, workArea.y + Math.floor((workArea.height - gameH) / 2)),
    backgroundColor: '#000000',
    title: 'Tây Du Ký Online · LIVE 9:16',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
    },
  });

  gameWin.loadURL('http://127.0.0.1:3010/stage.html');
  gameWin.on('closed', () => {
    gameWin = null;
  });
}

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('js-flags', '--max-old-space-size=384');
app.commandLine.appendSwitch('force-gpu-mem-available-mb', '256');
app.commandLine.appendSwitch('renderer-process-limit', '2');
app.commandLine.appendSwitch('disable-gpu-shader-disk-cache');

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    callback(permission === 'media' || permission === 'clipboard-sanitized-write');
  });
  session.defaultSession.webRequest.onBeforeSendHeaders(
    { urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*'] },
    (details, callback) => {
      details.requestHeaders['Referer'] = 'https://www.youtube.com/';
      callback({ requestHeaders: details.requestHeaders });
    }
  );
  process.env.TAYDUKY_DATA_DIR = path.join(app.getPath('userData'), 'data');
  try {
    require(path.join(__dirname, 'server.js'));
  } catch (e) {
    console.error('[server]', e);
  }
  setTimeout(createWindow, 120);
});

app.on('window-all-closed', () => {
  app.quit();
});
