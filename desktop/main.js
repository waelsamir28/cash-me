const { app, BrowserWindow, dialog, shell, Menu } = require("electron");
const { spawn } = require("child_process");
const http = require("http");
const path = require("path");
const fs = require("fs");

let mainWindow = null;
let serverProcess = null;
let serverPort = 0;
let quitting = false;
const logs = [];

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  logs.push(line);
  if (logs.length > 400) logs.shift();
  console.log(line);
}

/**
 * The Next.js standalone server (copied into resources/app) needs a writable
 * working directory: Next reads/writes .next at startup and the embedded
 * PostgreSQL database lives in `cashyou-data`.
 */
function getAppDir() {
  // Packaged: resources/app ; Dev: desktop/payload
  const resources = process.resourcesPath || "";
  const packaged = resources ? path.join(resources, "app") : "";
  if (packaged && fs.existsSync(path.join(packaged, "server.js"))) return packaged;
  return path.join(__dirname, "payload");
}

function getDataRoot() {
  // %APPDATA%/CASH YOU — survives app updates and never lives inside Program Files.
  const dir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(path.join(dir, "runtime"), { recursive: true });
  fs.mkdirSync(path.join(dir, "database"), { recursive: true });
  return dir;
}

/** Copy the bundled server into the writable data folder so Next can use cwd. */
function prepareRuntime(appDir, dataRoot) {
  const runtimeDir = path.join(dataRoot, "runtime");
  const stampFile = path.join(runtimeDir, ".version");
  const version = `${app.getVersion()}|${fs.existsSync(path.join(appDir, "server.js")) ? fs.statSync(path.join(appDir, "server.js")).mtimeMs : 0}`;
  const current = fs.existsSync(stampFile) ? fs.readFileSync(stampFile, "utf8") : "";
  if (current === version) return runtimeDir;

  log("Preparing runtime files…");
  for (const entry of fs.readdirSync(runtimeDir)) {
    if (entry === "cashyou-data") continue;
    fs.rmSync(path.join(runtimeDir, entry), { recursive: true, force: true });
  }
  fs.cpSync(appDir, runtimeDir, { recursive: true });
  fs.writeFileSync(stampFile, version);
  return runtimeDir;
}

function waitForServer(port, timeoutMs = 90000) {
  const started = Date.now();
  return new Promise((resolve, reject) => {
    const tryOnce = () => {
      const request = http.get({ host: "127.0.0.1", port, path: "/api/health", timeout: 4000 }, (res) => {
        res.resume();
        if (res.statusCode && res.statusCode < 500) return resolve(true);
        retry();
      });
      request.on("timeout", () => request.destroy());
      request.on("error", retry);
    };
    const retry = () => {
      if (serverProcess && serverProcess.exitCode !== null) {
        return reject(new Error("توقف خادم التطبيق أثناء التشغيل"));
      }
      if (Date.now() - started > timeoutMs) {
        return reject(new Error("انتهت مهلة تشغيل خادم CASH YOU. تأكد من عدم حجب البرنامج بواسطة برنامج الحماية."));
      }
      setTimeout(tryOnce, 700);
    };
    tryOnce();
  });
}

function freePort() {
  return new Promise((resolve) => {
    const server = require("net").createServer();
    server.listen(0, "127.0.0.1", () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

/**
 * Electron already ships a Node.js runtime. Use it as a normal executable by
 * launching it with ELECTRON_RUN_AS_NODE=1 — no external Node.js install needed.
 */
function runtimeExecutable() {
  if (process.env.CASHYOU_NODE_BIN && fs.existsSync(process.env.CASHYOU_NODE_BIN)) {
    return process.env.CASHYOU_NODE_BIN;
  }
  return process.execPath;
}

async function startNextServer() {
  const appDir = getAppDir();
  if (!fs.existsSync(path.join(appDir, "server.js"))) {
    throw new Error("ملفات التطبيق غير موجودة داخل النسخة المثبتة (server.js). أعد تثبيت البرنامج.");
  }
  const dataRoot = getDataRoot();
  const runtimeDir = prepareRuntime(appDir, dataRoot);

  serverPort = await freePort();
  const env = {
    ...process.env,
    PORT: String(serverPort),
    HOSTNAME: "127.0.0.1",
    NODE_ENV: "production",
    NODE_OPTIONS: "",
    ELECTRON_RUN_AS_NODE: "1",
    CASHYOU_DATA_DIR: path.join(dataRoot, "database"),
  };

  const executable = runtimeExecutable();
  log(`Starting server on port ${serverPort} using ${executable}`);
  serverProcess = spawn(executable, [path.join(runtimeDir, "server.js")], {
    cwd: runtimeDir,
    env,
    windowsHide: true,
    stdio: ["ignore", "pipe", "pipe"],
  });

  serverProcess.stdout.on("data", (chunk) => log(String(chunk).trimEnd()));
  serverProcess.stderr.on("data", (chunk) => log(`ERR ${String(chunk).trimEnd()}`));
  serverProcess.on("error", (error) => log(`Server error: ${error.message}`));
  serverProcess.on("exit", (code) => {
    log(`Server exited with code ${code}`);
    if (!quitting && mainWindow && !mainWindow.isDestroyed()) {
      const detail = logs.slice(-25).join("\n");
      dialog.showErrorBox("CASH YOU", `توقف خادم التطبيق (رمز ${code}).\nأعد تشغيل البرنامج.\n\n${detail}`);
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
    backgroundColor: "#1e293b",
    autoHideMenuBar: true,
    title: "CASH YOU — كاش يو",
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "CASH YOU",
        submenu: [
          { label: "إعادة تحميل", accelerator: "F5", click: () => mainWindow && mainWindow.reload() },
          { label: "تكبير", role: "zoomIn" },
          { label: "تصغير", role: "zoomOut" },
          { type: "separator" },
          { label: "فتح مجلد البيانات", click: () => shell.openPath(getDataRoot()) },
          { type: "separator" },
          { label: "خروج", role: "quit" },
        ],
      },
      { label: "عرض", submenu: [{ role: "toggleDevTools", label: "أدوات المطور" }] },
    ])
  );
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      const port = await startNextServer();
      buildMenu();
      createWindow(port);
    } catch (err) {
      const detail = logs.slice(-25).join("\n");
      dialog.showErrorBox("CASH YOU", `${err && err.message ? err.message : String(err)}\n\n${detail}`);
      app.quit();
    }
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0 && serverPort) createWindow(serverPort);
    });
  });
}

function stopServer() {
  if (serverProcess && serverProcess.exitCode === null) {
    try {
      serverProcess.kill();
    } catch {
      /* ignore */
    }
  }
  serverProcess = null;
}

app.on("before-quit", () => {
  quitting = true;
  stopServer();
});

app.on("window-all-closed", () => {
  app.quit();
});

process.on("exit", stopServer);
