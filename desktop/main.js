const { app, BrowserWindow, dialog, ipcMain, shell, Menu, session } = require("electron");
const { tourHtml, splashHtml: splash2Html } = require("./ui");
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
  const bundled = path.join(getAppDir(), "public", "app-logo.png");
  if (fs.existsSync(bundled)) return bundled;
  const fallback = path.join(__dirname, "build", "icon.png");
  return fs.existsSync(fallback) ? fallback : undefined;
}

/** Locate the splash artwork (packaged resources first, then the repo copy). */
function splashArtPath() {
  const candidates = [];
  if (process.resourcesPath) candidates.push(path.join(process.resourcesPath, "tour", "splash-art.jpg"));
  candidates.push(path.join(__dirname, "tour", "splash-art.jpg"));
  candidates.push(path.join(__dirname, "build", "splash-art.jpg"));
  return candidates.find((file) => file && fs.existsSync(file)) || "";
}

/** Locate a bundled asset (resources first in the installed app, then the repo). */
function resourcePath(...segments) {
  const candidates = [];
  if (process.resourcesPath) candidates.push(path.join(process.resourcesPath, "app", ...segments));
  candidates.push(path.join(__dirname, "payload", ...segments));
  candidates.push(path.join(__dirname, "..", "public", ...segments));
  return candidates.find((file) => file && fs.existsSync(file)) || "";
}

/** Instant, dependency-free splash shown while Next.js boots. */
function bootSplash() {
  return splash2Html({
    art: splashArtPath(),
    logo: appIconPath(),
    version: app.getVersion(),
    font: resourcePath("fonts", "cairo-arabic.woff2"),
    fontBold: resourcePath("fonts", "cairo-latin.woff2"),
  });
}

/** Sends a live progress update to the splash (if it is still on screen). */
function splashProgress(percent, message) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  const script = `(() => {
    const bar = document.getElementById("bar"), msg = document.getElementById("msg"), pct = document.getElementById("pct");
    if (!bar) return "noop";
    bar.style.width = "${percent}%";
    if (pct) pct.textContent = "${percent}%";
    if (msg && "${String(message).replace(/["\\]/g, " ")}") msg.textContent = ${JSON.stringify(String(message))};
    return "ok";
  })()`;
  mainWindow.webContents.executeJavaScript(script, true).catch(() => {});
}

function dataUrl(html) {
  return `data:text/html;charset=utf-8,${encodeURIComponent(html)}`;
}

/* ------------------------------------------------------------------ *
 * Welcome tour (shown once, right after the installer finishes)
 * ------------------------------------------------------------------ */

let tourWindow = null;
let tourStep = 0;
let tourImages = [];

function tourDoneFile() {
  // Each copy/portable folder keeps its own marker, so a fresh portable always shows the tour once.
  return path.join(getDataRoot(), ".tour-done");
}

function shouldShowTour() {
  if (process.argv.includes("--no-tour")) return false;
  if (process.argv.includes("--tour")) return true;
  return !fs.existsSync(tourDoneFile());
}

function markTourDone() {
  try {
    fs.mkdirSync(path.dirname(tourDoneFile()), { recursive: true });
    fs.writeFileSync(tourDoneFile(), new Date().toISOString());
  } catch {
    /* the tour simply shows again next launch */
  }
}

function renderTour() {
  if (!tourWindow || tourWindow.isDestroyed()) return;
  tourWindow.loadURL(
    dataUrl(
      tourHtml(tourStep, {
        logo: appIconPath(),
        font: resourcePath("fonts", "cairo-arabic.woff2"),
        image: tourImages[tourStep],
      }),
    ),
  );
}

function closeTour() {
  if (tourWindow && !tourWindow.isDestroyed()) {
    const window = tourWindow;
    tourWindow = null;
    window.destroy();
  }
}

/** @param {(action: "start" | "skip") => void} onDone */
function createTourWindow(onDone) {
  let finished = false;
  const finish = (action) => {
    if (finished) return;
    finished = true;
    markTourDone();
    if (tourWindow && !tourWindow.isDestroyed()) tourWindow.hide();
    onDone(action);
    closeTour();
  };
  tourWindow = new BrowserWindow({
    width: 1120,
    height: 800,
    minWidth: 960,
    minHeight: 660,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#050e1c",
    title: "CASH ME — جولة تعريفية",
    icon: appIconPath(),
    webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
  });
  tourWindow.setMenu(null);
  tourWindow.once("ready-to-show", () => {
    tourWindow.show();
    tourWindow.focus();
  });
  tourWindow.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  tourWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("https://tour.cashme/")) return;
    event.preventDefault();
    const action = url.slice("https://tour.cashme/".length).replace(/[^a-z]/g, "");
    if (action === "next" && tourStep < 4) {
      tourStep += 1;
      renderTour();
      return;
    }
    if (action === "start" || action === "skip") finish(action);
  });
  tourWindow.on("closed", () => {
    tourWindow = null;
    finish("skip");
  });
  renderTour();
}

/**
 * Replays the tour from Settings. The window lives as long as the tour runs and
 * is not tied to the splash flow, so it can be shown any time.
 */
function replayTour(images) {
  if (tourWindow && !tourWindow.isDestroyed()) {
    tourWindow.focus();
    return Promise.resolve(false);
  }
  tourImages = Array.isArray(images) ? images.slice(0, 5).map((image) => typeof image === "string" && image.length <= 1100000 && /^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(image) ? image : "") : [];
  tourStep = 0;
  return new Promise((resolve) => {
    createTourWindow(() => {
      if (mainWindow && !mainWindow.isDestroyed()) mainWindow.focus();
      resolve(true);
    });
  });
}

ipcMain.handle("cashme:replay-tour", (_event, images) => replayTour(images));

function log(message) {
  const line = `[${new Date().toISOString()}] ${message}`;
  logs.push(line);
  if (logs.length > 400) logs.shift();
  console.log(line);
}

/**
 * Where the Next.js standalone server lives.
 *
 * It runs from its installed location (resources/app) — nothing is copied at
 * startup any more, which keeps the first launch near-instant even with an
 * antivirus scanning every file. The writable database lives in %APPDATA%.
 */
function getAppDir() {
  // Packaged: resources/app ; Dev: desktop/payload
  const resources = process.resourcesPath || "";
  const packaged = resources ? path.join(resources, "app") : "";
  // بعض إعدادات electron-builder تضع المحتوى في app/app — نجرّب الاثنين.
  const nested = resources ? path.join(resources, "app", "app") : "";
  if (nested && fs.existsSync(path.join(nested, "server.js"))) return nested;
  if (packaged && fs.existsSync(path.join(packaged, "server.js"))) return packaged;
  return path.join(__dirname, "payload");
}

/** Portable builds keep their data next to the EXE, so the stick carries everything. */
function portableDataRoot() {
  if (!process.env.PORTABLE_EXECUTABLE_DIR) return "";
  const base = path.join(process.env.PORTABLE_EXECUTABLE_DIR, "CASH-ME-Data");
  try {
    fs.mkdirSync(path.join(base, "database"), { recursive: true });
    return base;
  } catch {
    return "";
  }
}

function getDataRoot() {
  // %APPDATA%/Cash-Me — survives app updates and never lives inside Program Files.
  const portable = portableDataRoot();
  const dir = portable || path.join(app.getPath("userData"), "data");
  fs.mkdirSync(path.join(dir, "database"), { recursive: true });
  // Older builds copied the whole app into %APPDATA% before every launch; that
  // copy is no longer used and only wastes ~40 MB of the customer's disk.
  const legacyRuntime = path.join(dir, "runtime");
  if (fs.existsSync(legacyRuntime)) {
    try {
      fs.rmSync(legacyRuntime, { recursive: true, force: true });
      log("Removed the legacy runtime copy");
    } catch {
      /* locked file — harmless, it is ignored from now on */
    }
  }
  return dir;
}

/** Polls the local server until the API answers (or the timeout hits). */
function waitForServer(port, timeoutMs = 180000) {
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
        return reject(new Error(
          "انتهت مهلة تشغيل البرنامج.\n\nأسباب شائعة:\n" +
          "• مضاد الفيروسات يمنع تشغيل الملفات (أضف مجلد CASH ME إلى الاستثناءات).\n" +
          "• باقي نسخة قديمة تعمل في الخلفية (أغلقها من مدير المهام ثم أعد المحاولة).\n" +
          "• مساحة القرص ممتلئة أو مجلد البيانات غير قابل للكتابة.\n\n" +
          "اضغط «إعادة المحاولة» بعد المعالجة، أو أرسل الصورة للدعم: 01222355769",
        ));
      }
      setTimeout(tryOnce, 200);
    };
    tryOnce();
  });
}

/** Keeps the splash informative while the first (slow) launch finishes. */
function watchStartup() {
  const started = Date.now();
  const timer = setInterval(() => {
    const elapsed = Date.now() - started;
    if (!serverProcess || serverProcess.exitCode !== null) return clearInterval(timer);
    if (elapsed < 4000) splashProgress(26, "فتح قاعدة البيانات…");
    else if (elapsed < 12000) splashProgress(48, "تهيئة الجداول والفهارس…");
    else splashProgress(72, "أول تشغيل يستغرق وقتاً أطول — لحظات…");
  }, 1500);
  return () => clearInterval(timer);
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
  // The app now runs directly from its installed folder (read-only is fine):
  // copying ~35 MB of files into %APPDATA% took minutes on machines with an
  // antivirus and made the first launch time out.
  const runtimeDir = appDir;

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
      dialog.showErrorBox("CASH ME", `توقف خادم التطبيق (رمز ${code}).\nأعد تشغيل البرنامج.\n\n${detail}`);
    }
  });

  const stopWatching = watchStartup();
  try {
    await waitForServer(serverPort);
  } finally {
    stopWatching();
  }
  splashProgress(92, "تجهيز شاشة البيع…");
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
    title: "CASH ME — نظام المبيعات ونقاط البيع",
    icon: appIconPath(),
    show: false,
    fullscreen: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });
  mainWindow.once("ready-to-show", () => {
    if (!shouldShowTour() && process.env.CASHME_WINDOWED !== "1") mainWindow.setFullScreen(true);
    else if (process.env.CASHME_WINDOWED !== "1") setImmediate(() => mainWindow.setFullScreen(true));
    mainWindow.show();
    mainWindow.focus();
  });
  mainWindow.loadURL(dataUrl(bootSplash()));
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.on("closed", () => {
    mainWindow = null;
  });
}

/** Shows the real app inside the same (already visible) window. */
function openApp(port) {
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.loadURL(`http://127.0.0.1:${port}/`);
  mainWindow.webContents.once("did-finish-load", () => {
    log(`Window ready in ${Date.now() - startedAt} ms`);
    if (process.env.CASHME_WINDOWED !== "1" && !mainWindow.isFullScreen()) mainWindow.setFullScreen(true);
  });
}

function buildMenu() {
  Menu.setApplicationMenu(
    Menu.buildFromTemplate([
      {
        label: "CASH ME",
        submenu: [
          { label: "إعادة تحميل", accelerator: "F5", click: () => mainWindow && mainWindow.reload() },
          {
            label: "ملء الشاشة / استعادة",
            accelerator: "F11",
            click: () => mainWindow && mainWindow.setFullScreen(!mainWindow.isFullScreen()),
          },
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
    // السماح بالكاميرا (ماسح الباركود) والإشعارات — بدونها يرفض Electron طلب getUserMedia.
    try {
      session.defaultSession.setPermissionRequestHandler((_webContents, permission, callback) => {
        callback(permission === "media" || permission === "notifications");
      });
    } catch { /* handler غير مدعوم في إصدار قديم — الافتراضي يعمل */ }
    // The splash is on screen within ~200 ms, before the server is even started,
    // so the customer never stares at a frozen desktop icon.
    createWindow();
    buildMenu();
    try {
      const port = await startNextServer();
      if (shouldShowTour()) {
        createTourWindow(() => {
          if (mainWindow && !mainWindow.isDestroyed() && process.env.CASHME_WINDOWED !== "1") {
            try { mainWindow.setFullScreen(true); } catch { /* ignore */ }
          }
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.loadURL(dataUrl(bootSplash()));
            mainWindow.show();
          }
          openApp(port);
        });
      } else {
        openApp(port);
      }
    } catch (err) {
      const message = err && err.message ? err.message : String(err);
      log(`Startup failed: ${message}`);
      const detail = logs.slice(-18).join("\n");
      const { response } = await dialog.showMessageBox({
        type: "error",
        title: "CASH ME — تعذر التشغيل",
        message: "لم يتمكن البرنامج من التشغيل",
        detail: `${message}\n\n${detail}`,
        buttons: ["إعادة المحاولة", "إغلاق"],
        defaultId: 0,
        cancelId: 1,
        noLink: true,
      });
      if (response === 0) {
        app.relaunch();
        app.exit(0);
        return;
      }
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

/* ===== التحديث التلقائي: فحص GitHub Releases عند الإقلاع وكل ٦ ساعات =====
 * عند وجود إصدار أحدث يُرسل إشعار للواجهة (زر «تحديث الآن» في UpdateNotice)،
 * وعند طلب التثبيت يُنزَّل التحديث ثم يُثبَّت تلقائيًا بعد اكتماله. */
const { autoUpdater } = require("electron-updater");

function initAutoUpdater() {
  if (!app.isPackaged) return;
  autoUpdater.autoDownload = false;
  autoUpdater.on("update-available", (info) => {
    const version = info && info.version ? info.version : "";
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send("update:available", { version });
  });
  autoUpdater.on("update-downloaded", (info) => {
    const version = info && info.version ? info.version : "";
    for (const win of BrowserWindow.getAllWindows()) win.webContents.send("update:available", { version, downloaded: true });
    setImmediate(() => autoUpdater.quitAndInstall(false, true));
  });
  autoUpdater.on("error", (err) => console.error("[autoUpdater]", (err && err.message) || err));
  const check = () => { autoUpdater.checkForUpdates().catch(() => { /* لا إنترنت = لا تحديث */ }); };
  setTimeout(check, 25000);
  setInterval(check, 6 * 60 * 60 * 1000);
  ipcMain.on("update:install", () => { autoUpdater.downloadUpdate().catch(() => {}); });
  ipcMain.on("update:check", check);
}
initAutoUpdater();

app.on("before-quit", () => {
  quitting = true;
  stopServer();
});

app.on("window-all-closed", () => {
  app.quit();
});

process.on("exit", stopServer);
