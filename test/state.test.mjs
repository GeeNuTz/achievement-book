import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { extractAchievements, extractStreak } from "../src/extract.mjs";
import { buildSnapshot, achievementsFromSections, streakFromPages } from "../src/snapshot.mjs";
import { viewModel } from "../src/state.mjs";
import { createStore } from "../src/store.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(HERE, "..", "src", "catalog.json"), "utf8"));
const names = catalog.items.map((i) => i.name);

const fixture = (name) =>
  parseHTML(fs.readFileSync(path.join(HERE, "fixtures", name), "utf8")).document;

const snapshot = () => {
  const flat = achievementsFromSections(extractAchievements(fixture("achievements.html")).sections);
  return buildSnapshot({
    user: "example",
    achievements: { total: 81, earned: flat.earned, locked: flat.locked },
    streak: streakFromPages(extractStreak(fixture("streak.html"))),
    sources: { profile: "reddit", achievements: "aeddit", streak: "aeddit" },
    profile: { username: "example", display: "Example", karma: 1491, contributions: 854, ageYears: 13, moderates: [], trophies: [] },
    capturedAt: "2026-11-29T08:00:00.000Z"
  });
};

test("viewModel merges snapshot with the catalogue", () => {
  const view = viewModel({ catalog, snapshot: snapshot(), today: new Date("2026-11-29T00:00:00Z") });

  assert.equal(view.user, "example");
  assert.equal(view.totals.total, 81);
  assert.equal(view.totals.done, 4);
  assert.equal(view.streak.current, 31);

  const streakTodo = view.todo.filter((t) => t.category === "streak");
  assert.equal(streakTodo[0].name, "10-Day Streak", "closest unearned streak first");
  assert.ok(!view.todo.some((t) => t.name === "5-Day Streak"), "earned stays out of the todo list");

  const cats = view.categories.find((c) => c.key === "streak");
  assert.equal(cats.done, 1);
  assert.equal(cats.total, 19);
});

test("viewModel keeps unlock dates and sorts them newest first", () => {
  const view = viewModel({ catalog, snapshot: snapshot() });
  const dates = view.earned.map((e) => e.unlocked);
  assert.deepEqual([...dates].sort().reverse(), dates);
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
