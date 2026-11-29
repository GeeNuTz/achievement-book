// Achievement Book — main process.
// Two sources, no account: Reddit's public profile page (karma, age, trophies)
// and aeddit.com for the achievements/streak that Reddit login-walls.
import { app, BrowserWindow, ipcMain, shell, Notification } from "electron";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { collect } from "./sources.mjs";
import { viewModel } from "../src/state.mjs";
import { createStore } from "../src/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(HERE, "..");
const catalog = JSON.parse(fs.readFileSync(path.join(ROOT, "src", "catalog.json"), "utf8"));

app.setName("achievement-book");
if (!app.requestSingleInstanceLock()) app.quit();
app.commandLine.appendSwitch("class", "achievement-book");

const store = createStore(app.getPath("userData"));
let win = null;
let busy = false;
let lastRun = null;
let progress = "";

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 860,
    minWidth: 880,
    minHeight: 600,
    backgroundColor: "#0b0d12",
    title: "Achievement Book",
    icon: path.join(ROOT, "build", "icon.png"),
    webPreferences: {
      preload: path.join(HERE, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  win.loadFile(path.join(ROOT, "src", "ui", "index.html"));
  win.on("closed", () => {
    win = null;
  });
}

function state(extra = {}) {
  const snapshot = store.latest();
  return {
    settings: store.settings(),
    bestStreak: store.bestStreak(),
    snapshots: store.snapshots().length,
    lastRun,
    progress,
    view: viewModel({ catalog, snapshot }),
    error: null,
    ...extra
  };
}

function report(text) {
  progress = text;
  if (win && !win.isDestroyed()) win.webContents.send("book:progress", text);
}

async function refresh(username) {
  if (busy) throw new Error("A refresh is already running");
  const user = String(username || store.settings().username || "").trim().replace(/^u\//i, "");
  if (!user) throw new Error("Enter your Reddit username");

  busy = true;
  try {
    const { snapshot, meta } = await collect(user, { log: report });
    store.addSnapshot(snapshot);
    store.saveSettings({ username: user });
    lastRun = { at: snapshot.capturedAt, ...meta };
    const missing = [meta.profile.ok ? null : "profile", meta.aeddit.ok ? null : "achievements"].filter(Boolean);
    return state({
      error: missing.length ? `could not read: ${missing.join(", ")}` : null
    });
  } finally {
    busy = false;
    progress = "";
  }
}

ipcMain.handle("book:state", () => state());
ipcMain.handle("book:refresh", async (_event, username) => {
  try {
    return await refresh(username);
  } catch (err) {
    return state({ error: String(err?.message || err) });
  }
});
ipcMain.handle("book:settings", (_event, patch) => {
  store.saveSettings(patch || {});
  return state();
});
ipcMain.handle("book:open", (_event, url) => {
  if (typeof url === "string" && /^https:\/\/(www\.)?(reddit|aeddit)\.com\//.test(url)) shell.openExternal(url);
});

function reminderTick() {
  const settings = store.settings();
  const snapshot = store.latest();
  const now = new Date();
  if (now.getHours() < (settings.reminderHour ?? 20)) return;
  if (!snapshot || !snapshot.streak || !snapshot.streak.current) return;
  const today = now.toISOString().slice(0, 10);
  const seenToday = String(snapshot.capturedAt || "").slice(0, 10) === today;
  const key = `lastReminder:${settings.username}`;
  if (seenToday || settings[key] === today) return;
  new Notification({
    title: `${snapshot.streak.current}-day Reddit streak at risk`,
    body: "One upvote, post, comment or share keeps it alive."
  }).show();
  store.saveSettings({ [key]: today });
}

app.whenReady().then(() => {
  createWindow();
  setInterval(reminderTick, 60 * 1000);
  setTimeout(reminderTick, 5000);
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
