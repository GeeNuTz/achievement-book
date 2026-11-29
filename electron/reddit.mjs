// Reddit profile reader (anonymous).
//
// Reddit refuses plain HTTP clients on the JSON surface ("blocked by network
// security"), but the HTML profile page renders for anyone. So we open it in a
// real engine and read the rendered text: karma, age, trophies, moderated subs.
// Achievements come from the Brave extension when signed in, or aeddit when not.
import { BrowserWindow } from "electron";
import { parseProfileText } from "../src/profile.mjs";

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function readProfile(user) {
  const name = String(user || "").trim().replace(/^u\//i, "");
  const target = `https://www.reddit.com/user/${encodeURIComponent(name)}/`;

  const win = new BrowserWindow({
    show: false,
    width: 1200,
    height: 900,
    webPreferences: { sandbox: true, contextIsolation: true }
  });

  let error = null;
  let text = "";
  try {
    await win.loadURL(target);
    await sleep(3200);
    text = await win.webContents.executeJavaScript(
      "document.body ? document.body.innerText : ''",
      true
    );
  } catch (err) {
    error = String((err && err.message) || err);
  } finally {
    if (!win.isDestroyed()) win.destroy();
  }

  const parsed = parseProfileText(text);
  const missing = /nobody on reddit goes by that name|page not found/i.test(text);
  const ok = Boolean(parsed.username) && !missing;

  return {
    ok,
    error: error || (missing ? "user not found" : null),
    textLength: text.length,
    ...parsed
  };
}
