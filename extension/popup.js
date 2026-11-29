const $ = (sel) => document.querySelector(sel);

function status(text, kind) {
  const el = $("#status");
  el.textContent = text;
  el.className = kind || "";
}

function send(type) {
  return new Promise((resolve) => chrome.runtime.sendMessage({ type }, resolve));
}

async function load() {
  const { username } = await chrome.storage.local.get("username");
  if (username) $("#username").value = username;
  const ping = await send("ping");
  if (!ping?.ok) status("The Achievement Book app is not running.", "err");
}

$("#save").onclick = async () => {
  const username = $("#username").value.trim().replace(/^u\//i, "");
  if (!username) return status("Enter your username first.", "err");
  await chrome.storage.local.set({ username });
  status(`saved u/${username}`, "ok");
};

$("#sync").onclick = async () => {
  const username = $("#username").value.trim().replace(/^u\//i, "");
  if (!username) return status("Enter your username first.", "err");
  await chrome.storage.local.set({ username });

  status("reading Reddit in this browser…");
  const result = await send("sync");
  if (result?.ok) status(`synced — ${result.done ?? "?"} achievements handed to the app`, "ok");
  else status(result?.error || "sync failed", "err");
};

load();
