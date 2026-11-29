// Reddit profile reader (anonymous).
//
// Reddit's JSON API refuses plain clients ("blocked by network security") and
// even refuses in-page fetch of /user/<name>.json. The HTML profile page,
// however, renders for anyone. So we open it in a real engine and read the
// rendered text: karma, contributions, account age, moderated subs, trophies.
import { BrowserWindow } from "electron";
import { parseProfileText } from "../src/profile.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readProfile(user) {
  const target = `https://www.reddit.com/user/${encodeURIComponent(user)}/`;
  const win = new BrowserWindow({
    show: false,
    width: 1200,
    height: 900,
    webPreferences: { sandbox: true, contextIsolation: true }
  });

  let loaded = true;
  let error = null;
  try {
    await win.loadURL(target);
    await sleep(3500);
  } catch (err) {
    loaded = false;
    error = String((err && err.message) || err);
  }

  const page = await win.webContents
    .executeJavaScript(
      `({ url: location.href, title: document.title, text: document.body ? document.body.innerText : "" })`,
      true
    )
    .catch((err) => ({ url: target, title: "", text: "", error: String(err) }));

  if (!win.isDestroyed()) win.destroy();

  const text = page.text || "";
  const missing = /nobody on reddit goes by that name|page not found/i.test(`${page.title} ${text}`);
  const parsed = parseProfileText(text);

  return {
    ok: loaded && !missing && !!parsed.username,
    error: error || (missing ? "user not found" : null),
    url: page.url || target,
    title: page.title,
    textLength: text.length,
    ...parsed
  };
}
