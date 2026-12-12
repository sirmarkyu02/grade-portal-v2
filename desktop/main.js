const { app, BrowserWindow, Tray, Menu, dialog, ipcMain, shell, nativeImage } = require('electron');
const path = require('path');
const fs = require('fs');

app.setAppUserModelId('com.sirmarkyu.gradeportal.v2');

let mainWindow = null;
let splashWindow = null;
let tray = null;
let serverHandle = null;
let resolvedDataDir = null;
let cleanedUp = false;

function getConfigPath() {
  return path.join(app.getPath('userData'), 'desktop-config.json');
}

function readDesktopConfig() {
  try {
    const fp = getConfigPath();
    if (fs.existsSync(fp)) {
      return JSON.parse(fs.readFileSync(fp, 'utf8'));
    }
  } catch {}
  return {};
}

function writeDesktopConfig(cfg) {
  try {
    const dir = app.getPath('userData');
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(getConfigPath(), JSON.stringify(cfg, null, 2));
  } catch (err) {
    console.error('Failed to write desktop config:', err);
  }
}

function isDirWritable(dir) {
  try {
    if (!dir || !fs.existsSync(dir)) return false;
    const probe = path.join(dir, `.gp_write_probe_${process.pid}`);
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    return true;
  } catch {
    return false;
  }
}

function resolveDataDir() {
  if (process.env.GRADE_PORTAL_SMOKE_TEST === '1' && process.env.GRADE_PORTAL_SMOKE_DATA_DIR) {
    return process.env.GRADE_PORTAL_SMOKE_DATA_DIR;
  }

  const cfg = readDesktopConfig();
  if (cfg.customDataDir && fs.existsSync(cfg.customDataDir) && isDirWritable(cfg.customDataDir)) {
    return cfg.customDataDir;
  }

  const portableDir = process.env.PORTABLE_EXECUTABLE_DIR;
  if (
    portableDir &&
    (fs.existsSync(path.join(portableDir, 'Grades')) || fs.existsSync(path.join(portableDir, 'settings.json'))) &&
    isDirWritable(portableDir)
  ) {
    return portableDir;
  }

  if (!app.isPackaged) {
    return path.join(__dirname, '..');
  }

  return path.join(app.getPath('userData'), 'Data');
}

function seedInitialData(dataDir) {
  const dirs = ['Grades', 'Grades_History', 'Templates', 'Templates_History', path.join('uploads', 'photos'), path.join('uploads', 'tmp')];
  for (const d of dirs) {
    const full = path.join(dataDir, d);
    if (!fs.existsSync(full)) fs.mkdirSync(full, { recursive: true });
  }

  const targetTemplatesDir = path.join(dataDir, 'Templates');
  const existingTemplates = fs.existsSync(targetTemplatesDir)
    ? fs.readdirSync(targetTemplatesDir).filter(f => f.toLowerCase().endsWith('.xlsx'))
    : [];

  if (existingTemplates.length === 0) {
    const bundledTemplatesDir = app.isPackaged
      ? path.join(process.resourcesPath, 'templates')
      : path.join(__dirname, '..', 'Templates');
    if (fs.existsSync(bundledTemplatesDir)) {
      for (const f of fs.readdirSync(bundledTemplatesDir).filter(x => x.toLowerCase().endsWith('.xlsx'))) {
        try {
          fs.copyFileSync(path.join(bundledTemplatesDir, f), path.join(targetTemplatesDir, f));
        } catch {}
      }
    }
  }
}

function getAssetPath(...parts) {
  return path.join(__dirname, '..', ...parts);
}

function getNativeIconPath(...parts) {
  if (app.isPackaged) {
    const unpacked = path.join(process.resourcesPath, 'app.asar.unpacked', ...parts);
    if (fs.existsSync(unpacked)) return unpacked;
  }
  return getAssetPath(...parts);
}

function updateSplashStatus(msg) {
  if (splashWindow && !splashWindow.isDestroyed()) {
    splashWindow.webContents.send('splash-status', msg);
  }
}

function pushDesktopStatus() {
  if (mainWindow && !mainWindow.isDestroyed() && serverHandle) {
    mainWindow.webContents.send('desktop:status-updated', {
      ...serverHandle.getStatus(),
      port: serverHandle.port,
      serverUrl: serverHandle.url
    });
  }
}

function createSplashWindow() {
  splashWindow = new BrowserWindow({
    width: 460,
    height: 330,
    frame: false,
    transparent: true,
    resizable: false,
    center: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    icon: getNativeIconPath('build', 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'splash-preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  splashWindow.loadFile(path.join(__dirname, 'splash.html'));
}

function createTray() {
  try {
    const trayIconPath = fs.existsSync(getNativeIconPath('build', 'tray.png'))
      ? getNativeIconPath('build', 'tray.png')
      : getNativeIconPath('build', 'icon.png');
    const image = nativeImage.createFromPath(trayIconPath);
    tray = new Tray(image);
    tray.setToolTip('Grade Portal v2 — Desktop Edition');

    const buildMenu = () => Menu.buildFromTemplate([
      {
        label: 'Open Grade Portal v2',
        click: () => {
          if (mainWindow) {
            if (mainWindow.isMinimized()) mainWindow.restore();
            mainWindow.show();
            mainWindow.focus();
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Open Grades Folder',
        click: () => resolvedDataDir && shell.openPath(path.join(resolvedDataDir, 'Grades'))
      },
      {
        label: 'Open Data Directory',
        click: () => resolvedDataDir && shell.openPath(resolvedDataDir)
      },
      {
        label: 'Sync from Cloud Server',
        click: async () => {
          if (serverHandle?.syncFromCloud) {
            await serverHandle.syncFromCloud({ force: true, timeoutMs: 15000 });
            pushDesktopStatus();
            if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload();
          }
        }
      },
      {
        label: 'Reload Excel Workbooks',
        click: () => {
          if (serverHandle) {
            serverHandle.reloadAllData();
            pushDesktopStatus();
            if (mainWindow && !mainWindow.isDestroyed()) mainWindow.webContents.reload();
          }
        }
      },
      { type: 'separator' },
      {
        label: 'Quit Grade Portal v2',
        click: () => {
          app.quit();
        }
      }
    ]);

    tray.setContextMenu(buildMenu());
    tray.on('click', () => {
      if (mainWindow) {
        if (mainWindow.isMinimized()) mainWindow.restore();
        mainWindow.show();
        mainWindow.focus();
      }
    });
  } catch (err) {
    console.warn('Tray init skipped:', err.message);
  }
}

function registerIpcHandlers() {
  ipcMain.handle('desktop:get-info', () => ({
    isDesktop: true,
    platform: process.platform,
    version: app.getVersion(),
    isPackaged: app.isPackaged,
    port: serverHandle?.port || 3001,
    serverUrl: serverHandle?.url || 'http://127.0.0.1:3001',
    dataDir: resolvedDataDir,
    gradesDir: resolvedDataDir ? path.join(resolvedDataDir, 'Grades') : '',
    ...(serverHandle ? serverHandle.getStatus() : { totalStudents: 0, filesLoaded: 0, teachersCount: 0, cloudOnline: false })
  }));

  ipcMain.handle('desktop:open-grades-folder', async () => {
    if (!resolvedDataDir) return { ok: false };
    const gradesPath = path.join(resolvedDataDir, 'Grades');
    if (!fs.existsSync(gradesPath)) fs.mkdirSync(gradesPath, { recursive: true });
    const err = await shell.openPath(gradesPath);
    return { ok: !err, error: err || null };
  });

  ipcMain.handle('desktop:open-data-folder', async () => {
    if (!resolvedDataDir) return { ok: false };
    const err = await shell.openPath(resolvedDataDir);
    return { ok: !err, error: err || null };
  });

  ipcMain.handle('desktop:choose-data-folder', async () => {
    const res = await dialog.showOpenDialog(mainWindow, {
      title: 'Select Grade Portal Workspace Folder',
      defaultPath: resolvedDataDir || app.getPath('documents'),
      properties: ['openDirectory', 'createDirectory']
    });
    if (res.canceled || !res.filePaths?.[0]) return { canceled: true };
    const chosen = res.filePaths[0];
    if (!isDirWritable(chosen)) {
      return { canceled: false, ok: false, error: 'Selected folder is not writable.' };
    }
    const cfg = readDesktopConfig();
    writeDesktopConfig({ ...cfg, customDataDir: chosen });
    const confirm = await dialog.showMessageBox(mainWindow, {
      type: 'question',
      buttons: ['Restart Now', 'Later'],
      defaultId: 0,
      title: 'Workspace Folder Updated',
      message: `Data directory set to:\n${chosen}`,
      detail: 'Restart Grade Portal v2 now to load grades and settings from the new folder.'
    });
    if (confirm.response === 0) {
      if (serverHandle) {
        try { await serverHandle.close(); } catch {}
        serverHandle = null;
      }
      cleanedUp = true;
      app.relaunch();
      app.exit(0);
    }
    return { canceled: false, ok: true, dataDir: chosen };
  });

  ipcMain.handle('desktop:reload-data', () => {
    if (!serverHandle) return { ok: false };
    serverHandle.reloadAllData();
    const st = serverHandle.getStatus();
    pushDesktopStatus();
    return { ok: true, ...st };
  });

  ipcMain.handle('desktop:sync-cloud', async () => {
    if (!serverHandle?.syncFromCloud) return { ok: false, error: 'Sync engine unavailable.' };
    const res = await serverHandle.syncFromCloud({ force: true, timeoutMs: 15000 });
    const st = serverHandle.getStatus();
    pushDesktopStatus();
    return { ok: Boolean(res?.success), ...res, ...st };
  });

  ipcMain.handle('desktop:print-page', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.print({ silent: false, printBackground: true });
      return { ok: true };
    }
    return { ok: false };
  });

  ipcMain.handle('desktop:set-titlebar-theme', (_event, opts = {}) => {
    if (mainWindow && !mainWindow.isDestroyed() && process.platform === 'win32') {
      try {
        mainWindow.setTitleBarOverlay({
          color: opts.color || '#00000000',
          symbolColor: opts.symbolColor || '#334155',
          height: 38
        });
      } catch {}
    }
    return { ok: true };
  });
}

function createMainWindow(url) {
  mainWindow = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 960,
    minHeight: 640,
    show: false,
    backgroundColor: '#f8fafc',
    title: 'Grade Portal v2',
    icon: getNativeIconPath('build', 'icon.ico'),
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#00000000',
      symbolColor: '#334155',
      height: 38
    },
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  Menu.setApplicationMenu(null);

  mainWindow.webContents.setWindowOpenHandler(({ url: targetUrl }) => {
    if (/^https?:\/\//i.test(targetUrl) && !targetUrl.startsWith(serverHandle.url)) {
      shell.openExternal(targetUrl);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (e, targetUrl) => {
    if (serverHandle && !targetUrl.startsWith(serverHandle.url)) {
      e.preventDefault();
      if (/^https?:\/\//i.test(targetUrl)) shell.openExternal(targetUrl);
    }
  });

  mainWindow.webContents.on('before-input-event', (_event, input) => {
    if (input.type === 'keyDown') {
      if (input.key === 'F11') {
        mainWindow.setFullScreen(!mainWindow.isFullScreen());
      } else if (!app.isPackaged && input.control && input.shift && input.key.toUpperCase() === 'I') {
        mainWindow.webContents.toggleDevTools();
      }
    }
  });

  let shown = false;
  const showMain = async () => {
    if (shown) return;
    shown = true;
    if (process.env.GRADE_PORTAL_SMOKE_TEST === '1' && process.env.GRADE_PORTAL_SMOKE_SPLASH_SHOT && splashWindow && !splashWindow.isDestroyed()) {
      try {
        const splashImg = await splashWindow.webContents.capturePage();
        fs.writeFileSync(process.env.GRADE_PORTAL_SMOKE_SPLASH_SHOT, splashImg.toPNG());
      } catch {}
    }
    if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.close();
      splashWindow = null;
    }
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.show();
      mainWindow.focus();
    }
  };

  if (process.env.GRADE_PORTAL_SMOKE_TEST === '1') {
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        for (let i = 0; i < 20; i++) {
          const ready = await mainWindow.webContents.executeJavaScript(
            `Boolean(document.querySelector('input, .login-btn, .login-card, form'))`
          ).catch(() => false);
          if (ready) break;
          await new Promise(r => setTimeout(r, 250));
        }
        await new Promise(r => setTimeout(r, 350));
        const probe = await mainWindow.webContents.executeJavaScript(`
          (async () => {
            const info = await window.desktopAPI?.getInfo?.();
            const titlebar = document.querySelector('.desktop-titlebar');
            const loginUi = document.querySelector('input, .login-btn, .login-card, form');
            const apiStatus = await fetch('/api/status').then(r => r.json()).catch(() => null);
            return {
              isDesktop: Boolean(window.desktopAPI?.isDesktop),
              hasDesktopClass: document.documentElement.classList.contains('is-desktop-app'),
              hasTitlebar: Boolean(titlebar),
              titlebarHeight: titlebar ? titlebar.getBoundingClientRect().height : 0,
              titlebarText: titlebar ? titlebar.innerText.replace(/\\s+/g, ' ').trim() : '',
              hasUiContent: Boolean(loginUi),
              apiStatus
            };
          })()
        `);
        if (process.env.GRADE_PORTAL_SMOKE_SHOT) {
          const img = await mainWindow.webContents.capturePage();
          fs.writeFileSync(process.env.GRADE_PORTAL_SMOKE_SHOT, img.toPNG());
        }
        console.log('SMOKE_TEST_OK', JSON.stringify(probe));
      } catch (err) {
        console.error('SMOKE_TEST_FAIL', err);
        process.exitCode = 1;
      } finally {
        app.quit();
      }
    });
  }

  mainWindow.once('ready-to-show', () => {
    setTimeout(showMain, 260);
  });
  setTimeout(showMain, 5000);

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadURL(url);
}

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.show();
      mainWindow.focus();
    } else if (splashWindow && !splashWindow.isDestroyed()) {
      splashWindow.show();
      splashWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    createSplashWindow();
    registerIpcHandlers();

    try {
      updateSplashStatus('Resolving workspace directory...');
      resolvedDataDir = resolveDataDir();
      seedInitialData(resolvedDataDir);

      process.env.GRADE_PORTAL_DATA_DIR = resolvedDataDir;
      process.env.GRADE_PORTAL_DIST_DIR = app.isPackaged
        ? path.join(process.resourcesPath, 'frontend-dist')
        : getAssetPath('frontend', 'dist');
      process.env.GRADE_PORTAL_DESKTOP = '1';

      updateSplashStatus('Loading workspace...');
      const { startServer } = require(getAssetPath('server.js'));
      serverHandle = await startServer({ fallbackPort: true });

      const status = serverHandle.getStatus();
      updateSplashStatus(`Loaded ${status.totalStudents} students (${status.filesLoaded} files)`);

      createTray();
      createMainWindow(serverHandle.url);

      if (process.env.GRADE_PORTAL_DISABLE_AUTO_SYNC !== '1' && serverHandle.syncFromCloud) {
        serverHandle.syncFromCloud({ timeoutMs: 15000 }).then((syncRes) => {
          pushDesktopStatus();
          if (mainWindow && !mainWindow.isDestroyed() && syncRes?.online) {
            mainWindow.webContents.executeJavaScript("window.dispatchEvent(new CustomEvent('grades-synced'))").catch(() => {});
          }
        }).catch(() => {});
      }
    } catch (err) {
      console.error('Desktop startup failure:', err);
      if (splashWindow && !splashWindow.isDestroyed()) splashWindow.close();
      dialog.showErrorBox(
        'Grade Portal v2 Startup Error',
        `Unable to start the local portal server:\n\n${err.message}`
      );
      app.quit();
    }
  });

  app.on('before-quit', async (e) => {
    if (serverHandle && !cleanedUp) {
      e.preventDefault();
      cleanedUp = true;
      try {
        if (tray && !tray.isDestroyed()) tray.destroy();
      } catch {}
      try {
        await serverHandle.close();
      } catch {}
      serverHandle = null;
      app.quit();
    } else if (tray && !tray.isDestroyed()) {
      try { tray.destroy(); } catch {}
    }
  });

  app.on('window-all-closed', () => {
    app.quit();
  });
}
