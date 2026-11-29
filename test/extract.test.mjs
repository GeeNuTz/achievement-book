import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseHTML } from "linkedom";
import { extractAchievements, extractStreak, PAGE_SCRIPTS } from "../src/extract.mjs";
import { parseDate, unlockedDate, buildSnapshot, achievementsFromSections, streakFromPages } from "../src/snapshot.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const fixture = (name) => parseHTML(fs.readFileSync(path.join(HERE, "fixtures", name), "utf8")).document;

test("achievements page: sections, earned and locked", () => {
  const result = extractAchievements(fixture("achievements.html"));
  assert.equal(result.total, 81);
  assert.equal(result.done, 4);
  assert.equal(result.sections.length, 3);
  assert.deepEqual(result.sections[1].locked.map((l) => l.name), ["10-Day Streak", "40-Day Streak"]);
});

test("streak page: current day count and milestones", () => {
  const result = extractStreak(fixture("streak.html"));
  assert.equal(result.current, 31);
  assert.equal(result.milestones[0].toGo, "9 days to go");
  assert.equal(result.unlocked.length, 2);
});

test("page scripts serialise without module scope", () => {
  assert.ok(PAGE_SCRIPTS.achievements.includes("function extractAchievements"));
  assert.ok(!PAGE_SCRIPTS.streak.includes("import "));
});

test("date helpers read the site's formats", () => {
  assert.equal(parseDate("Apr 7, 2026"), "2026-04-07");
  assert.equal(unlockedDate("Unlocked 43 times · last Oct 22, 2026"), "2026-10-22");
  assert.equal(parseDate("nonsense"), null);
});

test("buildSnapshot merges a profile with achievement lists", () => {
  const flat = achievementsFromSections(extractAchievements(fixture("achievements.html")).sections);
  const snapshot = buildSnapshot({
    user: "example",
    achievements: { total: 81, earned: flat.earned, locked: flat.locked, byCategory: flat.byCategory },
    streak: streakFromPages(extractStreak(fixture("streak.html"))),
    sources: { profile: "reddit", achievements: "aeddit", streak: "aeddit" },
    profile: {
      username: "example",
      display: "Example",
      karma: 1491,
      contributions: 854,
      ageYears: 13,
      moderates: ["legendsunfiltered"],
      trophies: ["13-Year Club"]
    },
    capturedAt: "2026-11-29T08:00:00.000Z"
  });

  assert.equal(snapshot.user, "example");
  assert.equal(snapshot.sources.profile, "reddit");
  assert.equal(snapshot.sources.achievements, "aeddit");
  assert.equal(snapshot.profile.karma, 1491);
  assert.equal(snapshot.profile.trophies.length, 1);
  assert.equal(snapshot.achievements.done, 4);
  assert.equal(snapshot.streak.current, 31);
  assert.equal(snapshot.streak.next.length, 3);
});

test("buildSnapshot survives a missing profile", () => {
  const flat = achievementsFromSections(extractAchievements(fixture("achievements.html")).sections);
  const snapshot = buildSnapshot({
    user: "example",
    achievements: { total: 81, earned: flat.earned, locked: flat.locked },
    streak: streakFromPages(extractStreak(fixture("streak.html"))),
    sources: { profile: null, achievements: "aeddit", streak: "aeddit" },
    profile: null,
    capturedAt: "2026-11-29T08:00:00.000Z"
  });
  assert.equal(snapshot.profile, null);
  assert.equal(snapshot.sources.profile, null);
  assert.equal(snapshot.achievements.done, 4);
});
