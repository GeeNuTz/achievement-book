// Collect one snapshot from both live sources, in order.
import { readProfile } from "./reddit.mjs";
import { readAeddit } from "./aeddit.mjs";
import { buildSnapshot } from "../src/snapshot.mjs";

export async function collect(user, { log = () => {} } = {}) {
  const name = String(user || "").trim().replace(/^u\//i, "");
  if (!name) throw new Error("Enter your Reddit username");

  log("reading Reddit profile");
  const profile = await readProfile(name);

  log("reading achievement catalogue");
  let aeddit = null;
  let aedditError = null;
  try {
    aeddit = await readAeddit(name);
  } catch (err) {
    aedditError = String((err && err.message) || err);
  }

  const snapshot = buildSnapshot({
    user: name,
    aeddit,
    profile: profile.ok ? profile : null,
    capturedAt: new Date().toISOString()
  });

  return {
    snapshot,
    meta: {
      profile: { ok: profile.ok, error: profile.error, textLength: profile.textLength },
      aeddit: aeddit ? { ok: true } : { ok: false, error: aedditError }
    }
  };
}
