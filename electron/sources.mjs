// Collect one snapshot: Reddit first (signed in), aeddit only as a fallback.
import { readReddit } from "./reddit.mjs";
import { readAeddit } from "./aeddit.mjs";
import { parsePageText } from "../src/achievements.mjs";
import { buildSnapshot, achievementsFromSections, streakFromPages } from "../src/snapshot.mjs";

// A page that yields fewer hits than this is not a rendered achievement list.
const MIN_HITS = 8;

export async function collect(user, { names, captureDir, log = () => {} }) {
  const name = String(user || "").trim().replace(/^u\//i, "");
  if (!name) throw new Error("Enter your Reddit username");

  log("reading Reddit");
  const reddit = await readReddit(name, captureDir);

  let achievements = null;
  let streak = null;
  let source = { profile: reddit.profile ? "reddit" : null, achievements: null, streak: null };
  let note = null;

  if (reddit.achievements.ok) {
    const parsed = parsePageText(reddit.achievements.text, names);
    const hits = parsed.earned.length + parsed.locked.length;
    if (hits >= MIN_HITS) {
      achievements = { total: names.length, earned: parsed.earned, locked: parsed.locked };
      if (parsed.streak) streak = { current: parsed.streak, next: [], unlocked: [] };
      source.achievements = "reddit";
      source.streak = parsed.streak ? "reddit" : null;
    } else {
      note = `signed in, but the page yielded only ${hits} names`;
    }
  } else {
    note = "not signed in";
  }

  if (!achievements) {
    log("reading the fallback catalogue");
    try {
      const aeddit = await readAeddit(name);
      const flat = achievementsFromSections(aeddit.achievements?.sections);
      achievements = {
        total: aeddit.achievements?.total ?? names.length,
        earned: flat.earned,
        locked: flat.locked,
        byCategory: flat.byCategory
      };
      streak = streakFromPages(aeddit.streak);
      source.achievements = "aeddit";
      source.streak = "aeddit";
    } catch (err) {
      note = `${note || ""} · fallback failed: ${String((err && err.message) || err)}`.trim();
    }
  }

  return {
    snapshot: buildSnapshot({
      user: name,
      profile: reddit.profile,
      achievements,
      streak,
      sources: source,
      capturedAt: new Date().toISOString()
    }),
    meta: {
      signedIn: reddit.achievements.ok,
      jsonResponses: reddit.jsonResponses,
      pageTitle: reddit.achievements.title,
      note
    }
  };
}
