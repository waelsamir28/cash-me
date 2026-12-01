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
const startedAt = Date.now();

function appIconPath() {
  const packaged = process.resourcesPath ? path.join(process.resourcesPath, "app", "public", "app-logo.png") : "";
  if (packaged && fs.existsSync(packaged)) return packaged;
  const dev = path.join(__dirname, "payload", "public", "app-logo.png");
  if (fs.existsSync(dev)) return dev;
  const fallback = path.join(__dirname, "build", "icon.png");
  return fs.existsSync(fallback) ? fallback : undefined;
}

/** Instant, dependency-free splash shown while Next.js boots. */
function splashHtml() {
  const icon = appIconPath();
  const image = icon ? `<img src="${"file://" + icon.replace(/\\/g, "/")}" alt="" />` : "";
  return `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8">
<style>
:root{color-scheme:dark}
*{margin:0;box-sizing:border-box}
body{height:100vh;display:grid;place-items:center;font-family:"Segoe UI",Tahoma,Arial,sans-serif;
background:radial-gradient(circle at 50% 15%,#1e3a8a,#0f172a 60%,#020617);color:#e2e8f0;overflow:hidden}
.card{display:flex;flex-direction:column;align-items:center;gap:16px;padding:26px}
img{width:190px;height:190px;object-fit:contain;filter:drop-shadow(0 18px 30px rgba(0,0,0,.45));animation:float 2.6s ease-in-out infinite}
h1{font-size:26px;letter-spacing:1px;font-weight:800}
h1 span{color:#fbbf24}
.bar{width:250px;height:5px;border-radius:99px;background:rgba(255,255,255,.12);overflow:hidden}
.bar i{display:block;height:100%;width:35%;border-radius:99px;background:linear-gradient(90deg,#38bdf8,#6366f1,#fbbf24);animation:slide 1.15s ease-in-out infinite}
p{font-size:12px;color:#93a5bd}
@keyframes float{0%,100%{transform:translateY(-6px)}50%{transform:translateY(6px)}}
@keyframes slide{0%{transform:translateX(-120%)}100%{transform:translateX(320%)}}
</style></head>
<body><div class="card">${image}<h1>Cash<span>-Me</span></h1><div class="bar"><i></i></div>
<p>جاري تجهيز مساحة العمل…</p></div></body></html>`;
}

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
  // %APPDATA%/Cash-Me — survives app updates and never lives inside Program Files.
  const dir = path.join(app.getPath("userData"), "data");
  fs.mkdirSync(path.join(dir, "runtime"), { recursive: true });
  fs.mkdirSync(path.join(dir, "database"), { recursive: true });
  return dir;
}

/** Copy the bundled server into the writable data folder so Next can use cwd. */
function prepareRuntime(appDir, dataRoot) {
  const runtimeDir = path.join(dataRoot, "runtime");
  const stampFile = path.join(runtimeDir, ".version");
  const version = `${app.getVersion()}|${fs.statSync(path.join(appDir, "server.js")).mtimeMs}|${fs.statSync(path.join(appDir, ".next", "BUILD_ID")).mtimeMs}`;
  const current = fs.existsSync(stampFile) ? fs.readFileSync(stampFile, "utf8") : "";
  if (current === version && fs.existsSync(path.join(runtimeDir, "server.js"))) return runtimeDir;

  log("Preparing runtime files…");
  const started = Date.now();
  for (const entry of fs.readdirSync(runtimeDir)) {
    if (entry === "database") continue;
    fs.rmSync(path.join(runtimeDir, entry), { recursive: true, force: true });
  }
  fs.cpSync(appDir, runtimeDir, { recursive: true });
  fs.writeFileSync(stampFile, version);
  log(`Runtime ready in ${Date.now() - started} ms`);
  return runtimeDir;
}

function waitForServer(port, timeoutMs = 60000) {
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
        return reject(new Error("انتهت مهلة تشغيل خادم Cash-Me. تأكد من عدم حجب البرنامج بواسطة برنامج الحماية."));
      }
      setTimeout(tryOnce, 200);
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
    NODE_NO_WARNINGS: "1",
    NEXT_TELEMETRY_DISABLED: "1",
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
      dialog.showErrorBox("Cash-Me", `توقف خادم التطبيق (رمز ${code}).\nأعد تشغيل البرنامج.\n\n${detail}`);
    }
  });

  await waitForServer(serverPort);
  return serverPort;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    backgroundColor: "#0f172a",
    autoHideMenuBar: true,
    title: "Cash-Me — كاش مي",
    icon: appIconPath(),
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  mainWindow.once("ready-to-show", () => mainWindow.show());
  mainWindow.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(splashHtml())}`);
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/** Shows the real app, then closes the splash window. */
function openApp(port) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  log(`Window ready in ${Date.now() - startedAt} ms`);
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "Cash-Me",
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
    // The splash is on screen within ~200 ms, before the server is even started,
    // so the customer never stares at a frozen desktop icon.
    createWindow();
    buildMenu();
    try {
      const port = await startNextServer();
      openApp(port);
    } catch (err) {
      const detail = logs.slice(-25).join("\n");
      dialog.showErrorBox("Cash-Me", `${err && err.message ? err.message : String(err)}\n\n${detail}`);
      app.quit();
    }
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0 && serverPort) createWindow();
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
