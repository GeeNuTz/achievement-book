import test from "node:test";
import assert from "node:assert/strict";
import { parseProfileText } from "../src/profile.mjs";

const PAGE = `
Skip to main content
GeeNuTz (u/example) - Reddit
Open menu
Log In
Expand user menu
GeeNuTz
u/example
Overview
Posts
Comments
Welcome!
u/example likes to keep their posts hidden, but check out their stats to learn more about them.
GeeNuTz
Follow
...Just an ape drifting through space...
1,491
Karma
854
Contributions
13 y
Reddit Age
MODERATOR OF THESE COMMUNITIES
r/legendsunfiltered
1.7K members
TROPHY CASE
13-Year Club
Verified Email
Home
Popular
News
Reddit Rules
Reddit, Inc. © 2026. All rights reserved.
`;

test("profile: username, display name and stats", () => {
  const p = parseProfileText(PAGE);
  assert.equal(p.username, "example");
  assert.equal(p.display, "GeeNuTz");
  assert.equal(p.karma, 1491);
  assert.equal(p.contributions, 854);
  assert.equal(p.ageYears, 13);
});

test("profile: moderated communities and trophy case", () => {
  const p = parseProfileText(PAGE);
  assert.deepEqual(p.moderates, ["legendsunfiltered"]);
  assert.deepEqual(p.trophies, ["13-Year Club", "Verified Email"]);
});

test("profile: a missing section yields empty lists, not throws", () => {
  const p = parseProfileText("u/empty\nnothing here");
  assert.equal(p.username, "empty");
  assert.equal(p.karma, null);
  assert.deepEqual(p.moderates, []);
  assert.deepEqual(p.trophies, []);
});
