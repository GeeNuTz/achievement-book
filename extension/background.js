// Achievement Book bridge — runs inside Brave, using your real Reddit session.
// It opens the achievements page in a background tab, reads what rendered,
// and posts it to the local app. No passwords, no cookies leave the browser.

const PORT = 8788;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function waitForComplete(tabId, timeoutMs = 30000) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(listener);
      reject(new Error("page did not finish loading"));
    }, timeoutMs);

    function listener(id, info) {
      if (id !== tabId || info.status !== "complete") return;
      clearTimeout(timer);
      chrome.tabs.onUpdated.removeListener(listener);
      resolve();
    }

    chrome.tabs.onUpdated.addListener(listener);
  });
}

async function readPage(username, path) {
  const url = `https://www.reddit.com/user/${encodeURIComponent(username)}/${path}`;
  const tab = await chrome.tabs.create({ url, active: false });
  try {
    await waitForComplete(tab.id);
    // The achievements view is client rendered; give its requests time to land.
    await sleep(path ? 6000 : 3500);
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({
        url: location.href,
        title: document.title,
        text: document.body ? document.body.innerText : ""
      })
    });
    return result.result;
  } finally {
    chrome.tabs.remove(tab.id).catch(() => {});
  }
}

async function post(payload) {
  const res = await fetch(`http://127.0.0.1:${PORT}/ingest`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(payload)
  });
  return res.json().catch(() => ({ ok: res.ok }));
}

async function sync() {
  const { username } = await chrome.storage.local.get("username");
  if (!username) return { ok: false, error: "Set your Reddit username in the extension popup first." };

  const achievements = await readPage(username, "achievements/");
  if (/\/login/.test(achievements.url)) {
    return { ok: false, error: "Brave is not signed in to Reddit. Log in, then sync again." };
  }

  let profile = null;
  try {
    profile = await readPage(username, "");
  } catch (err) {
    /* profile is optional */
  }

  return post({
    user: username,
    capturedAt: new Date().toISOString(),
    source: "brave-extension",
    achievements: { url: achievements.url, title: achievements.title, text: achievements.text },
    profile: profile ? { text: profile.text, url: profile.url } : null
  });
}

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "sync") {
    sync()
      .then(sendResponse)
      .catch((err) => sendResponse({ ok: false, error: String((err && err.message) || err) }));
    return true; // keep the channel open for the async reply
  }
  if (message?.type === "ping") {
    fetch(`http://127.0.0.1:${PORT}/ping`)
      .then((r) => r.json())
      .then(sendResponse)
      .catch(() => sendResponse({ ok: false, error: "app is not running" }));
    return true;
  }
  return false;
});

// A quiet daily refresh keeps the book current without opening anything.
chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create("daily-sync", { periodInMinutes: 360 });
});
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === "daily-sync") sync().catch(() => {});
});
