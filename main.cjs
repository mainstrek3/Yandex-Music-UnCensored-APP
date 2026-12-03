'use strict';

const { app, BrowserWindow, Menu, session, shell, dialog } = require('electron');
const path = require('node:path');

app.setName('Yandex Music UnCensored Desktop');
app.setAppUserModelId('local.yandex.music.uncensored.desktop');

const MUSIC_URL = 'https://music.yandex.ru/';
const ALLOWED_HOST = /^(?:music|passport|oauth)\.yandex\.(?:ru|com|kz|by|uz)$|^sso\.(?:passport\.yandex|ya)\.(?:ru|com|kz|by|uz)$/;

async function createWindow() {
  const musicSession = session.fromPartition('persist:ymu-desktop');
  const extensionPath = path.join(__dirname, 'extension');
  const extension = await musicSession.extensions.loadExtension(extensionPath);
  console.info(`[YMU Desktop] Loaded extension ${extension.name} (${extension.id})`);

  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 850,
    minHeight: 650,
    show: false,
    title: 'Яндекс Музыка',
    backgroundColor: '#111111',
    webPreferences: {
      session: musicSession,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  win.webContents.setUserAgent(win.webContents.getUserAgent().replace(/\sElectron\/[^\s]+/, ''));
  win.webContents.setWindowOpenHandler(({ url }) => {
    try {
      const target = new URL(url);
      if (target.protocol === 'https:' && ALLOWED_HOST.test(target.hostname)) return { action: 'allow' };
    } catch { /* Invalid URLs are denied below. */ }
    void shell.openExternal(url);
    return { action: 'deny' };
  });
  win.once('ready-to-show', () => win.show());
  win.on('page-title-updated', event => event.preventDefault());
  win.webContents.on('did-fail-load', (_event, code, description, url, isMainFrame) => {
    if (isMainFrame) console.error(`[YMU Desktop] Page load failed (${code}): ${description} — ${url}`);
  });
  await win.loadURL(MUSIC_URL);
  return win;
}

app.whenReady().then(async () => {
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    { label: 'Файл', submenu: [{ role: 'reload', label: 'Обновить' }, { type: 'separator' }, { role: 'quit', label: 'Выход' }] },
    { label: 'Вид', submenu: [{ role: 'zoomIn', label: 'Увеличить' }, { role: 'zoomOut', label: 'Уменьшить' }, { role: 'resetZoom', label: 'Обычный размер' }, { type: 'separator' }, { role: 'toggleDevTools', label: 'Инструменты разработчика' }] }
  ]));
  try {
    await createWindow();
  } catch (error) {
    console.error('[YMU Desktop] Startup failed', error);
    dialog.showErrorBox('Не удалось запустить Яндекс Музыку', `${error.message || error}\n\nОфициальное приложение не затронуто.`);
    app.quit();
  }
});

app.on('window-all-closed', () => app.quit());
