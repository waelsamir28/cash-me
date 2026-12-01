const { app, BrowserWindow, dialog, shell } = require('electron');
const { spawn } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

let mainWindow = null;
let serverProcess = null;
let serverPort = 0;

function getAppDir() {
  // Packaged: resources/app/app ; Dev: desktop/app
  const packaged = path.join(process.resourcesPath, 'app');
  if (fs.existsSync(path.join(packaged, 'server.js'))) return packaged;
  return path.join(__dirname, 'app');
}

function waitForServer(port, timeoutMs = 30000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      http.get({ host: '127.0.0.1', port, path: '/api/health', timeout: 2000 }, (res) => {
        if (res.statusCode && res.statusCode < 500) return resolve(true);
        retry();
      }).on('error', retry);
    };
    const retry = () => {
      if (Date.now() - started > timeoutMs) return reject(new Error('انتهت مهلة تشغيل خادم CASH YOU'));
      setTimeout(tryOnce, 500);
    };
    tryOnce();
  });
}

async function startNextServer() {
  const appDir = getAppDir();
  const serverFile = path.join(appDir, 'server.js');
  if (!fs.existsSync(serverFile)) {
    throw new Error('ملفات التطبيق غير موجودة. نفّذ npm run build أولاً ثم انسخ .next/standalone إلى desktop/app');
  }
  // Find free port
  serverPort = await new Promise((resolve) => {
    const s = require('net').createServer();
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
  });
  const env = { ...process.env, PORT: String(serverPort), HOSTNAME: '127.0.0.1', NODE_ENV: 'production' };
  serverProcess = spawn(process.execPath, [serverFile], { cwd: appDir, env, windowsHide: true });
  serverProcess.stdout.on('data', (d) => process.stdout.write(`[CASH YOU] ${d}`));
  serverProcess.stderr.on('data', (d) => process.stderr.write(`[CASH YOU ERR] ${d}`));
  serverProcess.on('exit', (code) => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      dialog.showErrorBox('CASH YOU', `توقف خادم التطبيق (رمز ${code}). أعد تشغيل البرنامج.`);
    }
  });
  await waitForServer(serverPort);
  return serverPort;
}

function createWindow(port) {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: '#1e293b',
    autoHideMenuBar: true,
    title: 'CASH YOU — كاش يو',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.on('closed', () => { mainWindow = null; });
}

app.whenReady().then(async () => {
  try {
    const port = await startNextServer();
    createWindow(port);
  } catch (err) {
    dialog.showErrorBox('CASH YOU', err.message || String(err));
    app.quit();
  }
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0 && serverPort) createWindow(serverPort);
  });
});

app.on('window-all-closed', () => {
  if (serverProcess) { try { serverProcess.kill(); } catch {} }
  if (process.platform !== 'darwin') app.quit();
});

app.on('before-quit', () => {
  if (serverProcess) { try { serverProcess.kill(); } catch {} }
});
