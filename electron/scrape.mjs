// Rendering + extraction. Kept out of main.mjs so a probe script can exercise
// exactly the same code path without starting the window.
import { BrowserWindow } from "electron";
import { PAGE_SCRIPTS } from "../src/extract.mjs";
import { snapshotFromPages } from "../src/state.mjs";

const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(win, probe, timeoutMs = 25000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      if (await win.webContents.executeJavaScript(probe, true)) return true;
    } catch {
      /* page still navigating */
    }
    await sleep(400);
  }
  return false;
}

// One reader window for the whole run: the pages are on the same origin, and a
// fresh window per page trips the site's bot protection often enough to matter.
function createReader() {
  return new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, contextIsolation: true, javascript: true }
  });
}

async function readOnce(win, url, probe, script) {
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      await win.loadURL(url, { userAgent: UA });
      if (!(await waitFor(win, probe))) throw new Error(`page did not render: ${url}`);
      return await win.webContents.executeJavaScript(script, true);
    } catch (err) {
      if (attempt === 2) throw err;
      await sleep(1500);
    }
  }
}

export async function scrape(username) {
  const user = String(username || "").trim().replace(/^u\//i, "");
  if (!user) throw new Error("Set your Reddit username first");
  const base = `https://www.aeddit.com/user/${encodeURIComponent(user)}`;

  const reader = createReader();
  try {
    const achievements = await readOnce(
      reader,
      `${base}/achievements/`,
      "!!document.querySelector('#ac-list')",
      PAGE_SCRIPTS.achievements
    );
    await sleep(800);
    const streak = await readOnce(
      reader,
      `${base}/streak/`,
      "!!document.querySelector('.tn')",
      PAGE_SCRIPTS.streak
    );

    return snapshotFromPages({
      user,
      achievements,
      streak,
      capturedAt: new Date().toISOString()
    });
  } finally {
    reader.destroy();
  }
}
