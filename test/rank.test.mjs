import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildTodo, summarise, nameKey, BUCKETS } from "../src/rank.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const catalog = JSON.parse(fs.readFileSync(path.join(HERE, "..", "src", "catalog.json"), "utf8"));

test("catalogue covers all 81 achievements", () => {
  assert.equal(catalog.items.length, 81);
});

test("catalogue names are unique", () => {
  const keys = catalog.items.map((i) => nameKey(i.name));
  assert.equal(new Set(keys).size, keys.length);
});

test("every bucket id has a label", () => {
  for (const item of catalog.items) {
    assert.ok(BUCKETS[item.bucket], `bucket ${item.bucket} for ${item.name}`);
  }
});

test("todo starts with the closest streak and skips earned", () => {
  const earned = ["5-Day Streak", "10-Day Streak", "20-Day Streak", "30-Day Streak", "40-Day Streak"];
  const todo = buildTodo({ items: catalog.items, earned, streak: 31, today: new Date("2026-11-29T00:00:00Z") });
  const streakLeft = todo.filter((t) => t.category === "streak");
  assert.equal(streakLeft[0].name, "50-Day Streak");
  assert.equal(streakLeft[0].remainingLabel, "19 more days");
  assert.equal(streakLeft[0].due, "2026-12-18");
  assert.ok(!todo.some((t) => t.name === "30-Day Streak"), "earned items are excluded");
});

test("buckets are ordered: quick actions before long hauls", () => {
  const todo = buildTodo({ items: catalog.items, earned: [], streak: 0 });
  for (let i = 1; i < todo.length; i++) {
    assert.ok(todo[i - 1].bucket <= todo[i].bucket, `${todo[i - 1].name} <= ${todo[i].name}`);
  }
  assert.equal(todo[todo.length - 1].bucket, 6);
});

test("percent achievements sort easiest percentage first", () => {
  const only = catalog.items.filter((i) => i.cat === "community" && i.kind === "percent");
  const todo = buildTodo({ items: only, earned: [], streak: 0 });
  const order = todo.map((t) => t.goal);
  assert.deepEqual(order, [...order].sort((a, b) => b - a));
  assert.equal(todo[0].goal, 25);
});

test("nameKey folds typographic apostrophes", () => {
  assert.equal(nameKey("That’s Me"), nameKey("That's Me"));
  assert.equal(nameKey("  1,000 Weekly   Visitors "), "1,000 weekly visitors");
});

test("summarise counts earned against the catalogue", () => {
  const s = summarise(catalog.items, ["Joined Reddit", "5-Day Streak"]);
  assert.deepEqual(s, { total: 81, done: 2, percent: 2 });
});
