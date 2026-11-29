import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { extractAchievements, extractStreak } from "../src/extract.mjs";
import { parseDate, unlockedDate, snapshotFromPages, viewModel } from "../src/state.mjs";
import { createStore } from "../src/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(HERE, "..", "src", "catalog.json"), "utf8"));
const fixture = (name) =>
  parseHTML(fs.readFileSync(path.join(HERE, "fixtures", name), "utf8")).document;

test("parseDate handles the site's date format", () => {
  assert.equal(parseDate("Apr 7, 2026"), "2026-04-07");
  assert.equal(parseDate("Expected Dec 8, 2026"), "2026-12-08");
  assert.equal(parseDate("nonsense"), null);
  assert.equal(parseDate(null), null);
});

test("unlockedDate keeps the last date of a repeat entry", () => {
  assert.equal(unlockedDate("Unlocked 43 times · last Oct 22, 2026"), "2026-10-22");
  assert.equal(unlockedDate("Unlocked Apr 7, 2026"), "2026-04-07");
});

test("snapshotFromPages normalises both pages", () => {
  const snapshot = snapshotFromPages({
    user: "example",
    achievements: extractAchievements(fixture("achievements.html")),
    streak: extractStreak(fixture("streak.html")),
    capturedAt: "2026-11-29T08:00:00.000Z"
  });

  assert.equal(snapshot.user, "example");
  assert.equal(snapshot.achievements.total, 81);
  assert.equal(snapshot.achievements.done, 4);
  assert.equal(snapshot.streak.current, 31);
  assert.equal(snapshot.streak.next.length, 3);
  assert.equal(snapshot.streak.unlocked.length, 2);

  const joined = snapshot.achievements.earned.find((e) => e.name === "Joined Reddit");
  assert.equal(joined.unlocked, "2013-10-30");

  const elder = snapshot.achievements.earned.find((e) => e.name === "Elder");
  assert.equal(elder.unlocked, "2026-10-22");
});

test("viewModel merges snapshot with the catalogue", () => {
  const snapshot = snapshotFromPages({
    user: "example",
    achievements: extractAchievements(fixture("achievements.html")),
    streak: extractStreak(fixture("streak.html")),
    capturedAt: "2026-11-29T08:00:00.000Z"
  });
  const view = viewModel({ catalog, snapshot, today: new Date("2026-11-29T00:00:00Z") });

  assert.equal(view.user, "example");
  assert.equal(view.totals.done, 4);
  assert.equal(view.totals.total, 81);
  assert.equal(view.streak.current, 31);
  assert.ok(view.todo.every((t) => t.name !== "5-Day Streak"), "earned streak is gone from the todo list");
  const streakTodo = view.todo.filter((t) => t.category === "streak");
  assert.equal(streakTodo[0].name, "10-Day Streak", "closest unearned streak comes first");
  const cats = view.categories.find((c) => c.key === "streak");
  assert.equal(cats.done, 1);
  assert.equal(cats.total, 19);
});

test("store keeps history, dedupes the same minute and tracks best streak", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "book-"));
  const store = createStore(dir);

  store.addSnapshot({ capturedAt: "2026-11-29T08:00:00.000Z", streak: { current: 10 } });
  store.addSnapshot({ capturedAt: "2026-11-29T08:00:20.000Z", streak: { current: 11 } });
  assert.equal(store.snapshots().length, 1, "same minute replaces instead of stacking");
  assert.equal(store.latest().streak.current, 11);

  store.addSnapshot({ capturedAt: "2026-11-30T08:00:00.000Z", streak: { current: 12 } });
  assert.equal(store.snapshots().length, 2);
  assert.equal(store.bestStreak(), 12);

  store.saveSettings({ username: "example", reminderHour: 21 });
  assert.equal(store.settings().username, "example");
  assert.equal(store.settings().reminderHour, 21);
});
