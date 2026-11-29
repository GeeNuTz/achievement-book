import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { extractAchievements, extractStreak, PAGE_SCRIPTS } from "../src/extract.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => parseHTML(fs.readFileSync(path.join(HERE, "fixtures", name), "utf8")).document;

test("achievements: sections, earned and locked lists", () => {
  const result = extractAchievements(fixture("achievements.html"));
  assert.ok(result, "extractor found #ac-list");
  assert.equal(result.total, 81);
  assert.equal(result.done, 4);
  assert.equal(result.sections.length, 3);

  const [started, streak, community] = result.sections;
  assert.equal(started.label, "Getting Started · 2");
  assert.deepEqual(started.earned.map((e) => e.name), ["Joined Reddit", "Profile Perfectionist"]);
  assert.equal(streak.earned.length, 1);
  assert.deepEqual(streak.locked.map((l) => l.name), ["10-Day Streak", "40-Day Streak"]);
  assert.equal(community.earned[0].name, "Elder");
  assert.match(community.earned[0].meta[0], /last Oct 22, 2026/);
});

test("achievements: locked names carry no lock glyph", () => {
  const result = extractAchievements(fixture("achievements.html"));
  for (const section of result.sections) {
    for (const locked of section.locked) {
      assert.ok(!/lock/i.test(locked.name), `no icon text in "${locked.name}"`);
    }
  }
});

test("streak: current day count and milestones", () => {
  const result = extractStreak(fixture("streak.html"));
  assert.equal(result.current, 31);
  assert.equal(result.milestones.length, 3);
  assert.equal(result.milestones[0].name, "40-Day Streak");
  assert.equal(result.milestones[0].toGo, "9 days to go");
  assert.match(result.milestones[0].expected, /Dec 8, 2026/);
  assert.equal(result.milestones[1].toGo, "19 to go");
  assert.deepEqual(result.unlocked.map((u) => u.name), ["30-Day Streak", "20-Day Streak"]);
});

test("page scripts serialise without module scope", () => {
  assert.ok(PAGE_SCRIPTS.achievements.includes("function extractAchievements"));
  assert.ok(PAGE_SCRIPTS.streak.includes("function extractStreak"));
  assert.ok(!PAGE_SCRIPTS.achievements.includes("import "));
});
