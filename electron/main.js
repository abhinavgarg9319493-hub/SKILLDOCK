import { app, BrowserWindow, shell, dialog, Menu } from 'electron';
import { fileURLToPath, pathToFileURL } from 'url';
import path from 'path';
import http from 'http';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3456;
let mainWindow = null;
let httpServer = null;   // reference to the Express http.Server so we can close it

// ─── Resolve paths ─────────────────────────────────────────────────────────────

function getServerEntryPath() {
  return path.join(app.getAppPath(), 'server', 'index.js');
}

function getClientDistPath() {
  return path.join(app.getAppPath(), 'client', 'dist');
}

function getIconPath() {
  const candidates = [
    path.join(__dirname, 'icon.ico'),
    path.join(app.getAppPath(), 'electron', 'icon.ico'),
  ];
  return candidates.find(p => fs.existsSync(p));
}

// ─── Start the Express server IN-PROCESS ───────────────────────────────────────
// We dynamically import the server module so it runs inside Electron's Node.js.
// The server module calls app.listen() and returns nothing we need to hook;
// we just wait until the port is accepting connections.

async function startServer() {
  const serverEntry = getServerEntryPath();
  console.log('[Electron] Loading server from:', serverEntry);

  // Override PORT env so the server binds to our chosen port
  process.env.PORT = String(PORT);
  process.env.NODE_ENV = 'production';
  process.env.ELECTRON = '1';

  // Set the client dist path so the server can serve the React build
  process.env.CLIENT_DIST_PATH = getClientDistPath();

  // Dynamic import runs the server module in-process.
  // The module calls app.listen() as a top-level side-effect.
  try {
    await import(pathToFileURL(serverEntry).href);
    console.log('[Electron] Server module loaded.');
  } catch (err) {
    throw new Error(`Failed to load server module: ${err.message}`);
  }

  // Poll until the port is actually accepting TCP connections (max 15 s)
  await waitForPort(PORT, 15000);
}

function waitForPort(port, timeoutMs) {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;

    function tryConnect() {
      const req = http.get(`http://127.0.0.1:${port}/api/agents`, res => {
        res.resume();           // drain the body
        resolve();              // port is up
      });
      req.on('error', () => {
        if (Date.now() >= deadline) {
          reject(new Error(`Server on port ${port} did not start within ${timeoutMs / 1000}s`));
        } else {
          setTimeout(tryConnect, 400);
        }
      });
      req.setTimeout(600, () => req.destroy());
    }

    tryConnect();
  });
}

// ─── Loading splash ────────────────────────────────────────────────────────────

function createSplash() {
  const splash = new BrowserWindow({
    width: 400,
    height: 220,
    frame: false,
    transparent: false,
    alwaysOnTop: true,
    resizable: false,
    icon: getIconPath(),
    backgroundColor: '#0f172a',
    webPreferences: { nodeIntegration: false },
  });

  splash.loadURL(`data:text/html;charset=utf-8,<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<style>
*{margin:0;padding:0;box-sizing:border-box}
body{
  background:#0f172a;color:#e2e8f0;
  font-family:system-ui,-apple-system,sans-serif;
  display:flex;flex-direction:column;
  align-items:center;justify-content:center;
  height:100vh;
}
.icon{font-size:2.6rem;margin-bottom:14px}
h2{font-size:1.25rem;font-weight:600;color:#f8fafc;margin-bottom:6px}
p{font-size:.82rem;color:#94a3b8;margin-bottom:22px}
.bar{width:220px;height:4px;background:#1e293b;border-radius:2px;overflow:hidden}
.fill{height:100%;background:linear-gradient(90deg,#10b981,#3b82f6);
      border-radius:2px;animation:load 2.4s ease-in-out infinite}
@keyframes load{0%{width:5%}70%{width:88%}100%{width:96%}}
</style>
</head>
<body>
  <div class="icon">⚓</div>
  <h2>SkillDock</h2>
  <p>Docking AI Agent Environments…</p>
  <div class="bar"><div class="fill"></div></div>
</body>
</html>`);

  return splash;
}

// ─── Main window ───────────────────────────────────────────────────────────────

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    title: 'SkillDock — Universal AI Skill Manager',
    icon: getIconPath(),
    backgroundColor: '#0b0f17',
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  if (process.platform !== 'darwin') {
    Menu.setApplicationMenu(null);
  }

  mainWindow.loadURL(`http://127.0.0.1:${PORT}`);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  // Open external links in the default browser, not inside the app
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// ─── App lifecycle ─────────────────────────────────────────────────────────────

app.whenReady().then(async () => {
  const splash = createSplash();

  try {
    await startServer();
    console.log(`[Electron] Server ready on port ${PORT}`);
  } catch (err) {
    splash.close();
    console.error('[Electron] Server failed:', err);
    dialog.showErrorBox(
      'SkillDock — Startup Error',
      `Could not start the backend server.\n\n${err.message}\n\nMake sure port ${PORT} is not already in use.`
    );
    app.quit();
    return;
  }

  createMainWindow();

  mainWindow.once('ready-to-show', () => splash.close());

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createMainWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

process.on('uncaughtException', err => {
  console.error('[Electron] Uncaught exception:', err);
});
