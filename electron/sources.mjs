// Collect one snapshot: Reddit profile + achievements.
// Achievements come from aeddit here; the Brave extension path posts its own
// snapshot straight into main.mjs, so this function is only the signed-out path.
import { readProfile } from "./reddit.mjs";
import { readAeddit } from "./aeddit.mjs";
import { buildSnapshot, achievementsFromSections, streakFromPages } from "../src/snapshot.mjs";

export async function collect(user, { names, log = () => {} }) {
  const name = String(user || "").trim().replace(/^u\//i, "");
  if (!name) throw new Error("Enter your Reddit username");

  log("reading the Reddit profile");
  const profile = await readProfile(name);

  log("reading the achievement catalogue");
  const aeddit = await readAeddit(name);
  const flat = achievementsFromSections(aeddit.achievements?.sections);

  return {
    snapshot: buildSnapshot({
      user: name,
      profile: profile.ok ? profile : null,
      achievements: {
        total: aeddit.achievements?.total ?? names.length,
        earned: flat.earned,
        locked: flat.locked,
        byCategory: flat.byCategory
      },
      streak: streakFromPages(aeddit.streak),
      sources: {
        profile: profile.ok ? "reddit" : null,
        achievements: "aeddit",
        streak: "aeddit"
      },
      capturedAt: new Date().toISOString()
    }),
    meta: { signedIn: false, via: "aeddit", note: null }
  };
}
