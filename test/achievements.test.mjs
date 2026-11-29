import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parsePageText, isoDate, normalise } from "../src/achievements.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const names = JSON.parse(fs.readFileSync(path.join(HERE, "..", "src", "catalog.json"), "utf8")).items.map(
  (i) => i.name
);

const PAGE = `
u/example
31-day streak
Getting Started
Joined Reddit
Unlocked Oct 30, 2013
Newcomer
Unlocked Jun 18, 2024
Reddit Streak
40-Day Streak
Unlocked May 19, 2026
50-Day Streak
Locked
Exploration
Cool Comment
Unlocked Apr 13, 2026
Peak Post
Locked
`;

test("earned and locked are separated by the words around the name", () => {
  const parsed = parsePageText(PAGE, names);
  const earned = parsed.earned.map((e) => e.name);
  const locked = parsed.locked.map((l) => l.name);
  assert.ok(earned.includes("Joined Reddit"));
  assert.ok(earned.includes("40-Day Streak"));
  assert.ok(locked.includes("50-Day Streak"));
  assert.ok(locked.includes("Peak Post"));
  assert.equal(parsed.streak, 31);
});

test("unlock dates survive", () => {
  const parsed = parsePageText(PAGE, names);
  assert.equal(parsed.earned.find((e) => e.name === "Joined Reddit").unlocked, "2013-10-30");
});

test("a name in one card does not steal the next card's status", () => {
  const parsed = parsePageText(PAGE, names);
  assert.ok(!parsed.locked.some((l) => l.name === "Joined Reddit"), "earned card is not relabelled by its neighbour");
});

test("nothing on the page yields empty lists, not a crash", () => {
  const parsed = parsePageText("Log in to continue", names);
  assert.deepEqual(parsed.earned, []);
  assert.deepEqual(parsed.locked, []);
  assert.equal(parsed.streak, 0);
});

test("isoDate and normalise handle the site's punctuation", () => {
  assert.equal(isoDate("Unlocked Apr 7, 2026"), "2026-04-07");
  assert.equal(isoDate("nothing"), null);
  assert.equal(normalise("  That’s   Me "), "that's me");
});
