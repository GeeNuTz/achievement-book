// Reddit access.
//
// Plain HTTP clients get "403 blocked by network security" on the JSON surface,
// and the achievements tab is login-walled for anonymous visitors. So the app
// keeps its own browser session: sign in once, and every later read runs as
// that signed-in browser — profile text, the achievements page, and the JSON
// the page itself fetches (captured for inspection).
import { BrowserWindow } from "electron";
import fs from "node:fs";
import path from "node:path";
import { parseProfileText } from "../src/profile.mjs";

export const SESSION = "persist:reddit";
const LOGIN_URL = "https://www.reddit.com/login/";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function windowFor({ show = false, parent = null, width = 1020, height = 800 } = {}) {
  const win = new BrowserWindow({
    show,
    width,
    height,
    backgroundColor: "#0b0d12",
    parent: parent || undefined,
    webPreferences: { partition: SESSION, sandbox: true, contextIsolation: true }
  });
  win.setMenuBarVisibility(false);
  return win;
}

/** The signed-in account, according to Reddit. */
export async function whoami(win) {
  const probe = `(async () => {
    try {
      const r = await fetch('/api/v1/me', { credentials: 'include', headers: { accept: 'application/json' } });
      if (!r.ok) return { ok: false, status: r.status };
      const j = await r.json();
      return { ok: true, name: j.name, karma: j.total_karma, created: j.created_utc };
    } catch (e) { return { ok: false, error: String(e) }; }
  })()`;
  return win.webContents.executeJavaScript(probe, true).catch(() => ({ ok: false }));
}

/** Open the Reddit login page; resolve when a session exists or the user gives up. */
export async function signIn(parent) {
  const win = windowFor({ show: true, parent });
  try {
    await win.loadURL(LOGIN_URL);
    const started = Date.now();
    while (Date.now() - started < 10 * 60 * 1000) {
      if (win.isDestroyed()) return { ok: false, cancelled: true };
      await sleep(1200);
      const me = await whoami(win);
      if (me.ok) return { ok: true, name: me.name };
    }
    return { ok: false, timeout: true };
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }
}

function slug(ts) {
  return ts.replace(/[:.]/g, "-");
}

/**
 * Read the profile and the achievements page in the app's session.
 * When captureDir is given, everything the achievements page fetched is dumped
 * there (JSON bodies, page text, screenshot) so the parser can be sharpened
 * against real data.
 */
export async function readReddit(user, captureDir) {
  const name = String(user || "").trim().replace(/^u\//i, "");
  const profileUrl = `https://www.reddit.com/user/${encodeURIComponent(name)}/`;
  const achievementsUrl = `${profileUrl}achievements/`;

  const win = windowFor();
  const bodies = [];
  let attached = false;

  try {
    // 1. Profile (works signed out too).
    let profileText = "";
    try {
      await win.loadURL(profileUrl);
      await sleep(3000);
      profileText = await win.webContents.executeJavaScript(
        "document.body ? document.body.innerText : ''",
        true
      );
    } catch {
      /* keep going: achievements may still work */
    }
    const profile = parseProfileText(profileText);
    const profileOk = Boolean(profile && profile.username);

    // 2. Achievements, with network capture.
    const dbg = win.webContents.debugger;
    try {
      dbg.attach("1.3");
      attached = true;
      await dbg.sendCommand("Network.enable");
      dbg.on("message", async (_event, method, params) => {
        if (method !== "Network.responseReceived") return;
        const { url, mimeType } = params.response || {};
        if (!url || !/reddit\.com/.test(url) || !/json/.test(mimeType || "")) return;
        try {
          const body = await dbg.sendCommand("Network.getResponseBody", { requestId: params.requestId });
          const text = body.base64Encoded ? Buffer.from(body.body, "base64").toString("utf8") : body.body;
          bodies.push({ url, mimeType, text });
        } catch {
          /* evicted */
        }
      });
    } catch {
      attached = false;
    }

    let finalUrl = achievementsUrl;
    try {
      await win.loadURL(achievementsUrl);
      finalUrl = win.webContents.getURL();
      await sleep(7000);
    } catch {
      finalUrl = win.webContents.getURL();
    }

    const page = await win.webContents
      .executeJavaScript(
        "({ url: location.href, title: document.title, text: document.body ? document.body.innerText : '' })",
        true
      )
      .catch(() => ({ url: finalUrl, title: "", text: "" }));

    const signedIn = !/\/login/.test(page.url || finalUrl);
    const capturedAt = new Date().toISOString();

    if (captureDir) {
      fs.mkdirSync(captureDir, { recursive: true });
      const base = path.join(captureDir, `reddit-${slug(capturedAt)}`);
      fs.writeFileSync(
        `${base}.json`,
        JSON.stringify(
          {
            capturedAt,
            user: name,
            requestedUrl: achievementsUrl,
            finalUrl: page.url || finalUrl,
            title: page.title || "",
            signedIn,
            text: page.text || "",
            json: bodies
          },
          null,
          1
        )
      );
      const png = await win.webContents.capturePage().catch(() => null);
      if (png && !png.isEmpty()) fs.writeFileSync(`${base}.png`, png.toPNG());
    }

    return {
      profile: profileOk ? profile : null,
      profileText: profileText.length,
      achievements: {
        ok: signedIn,
        url: page.url || finalUrl,
        title: page.title || "",
        text: page.text || ""
      },
      jsonResponses: bodies.length
    };
  } finally {
    if (attached) {
      try {
        win.webContents.debugger.detach();
      } catch {
        /* window is going away anyway */
      }
    }
    if (!win.isDestroyed()) win.destroy();
  }
}
