// Assemble one snapshot from the two live sources:
//   Reddit profile page  -> karma, contributions, age, trophies, moderated subs
//   aeddit pages         -> achievements catalogue and streak (Reddit login-walls those)
// Pure functions; the browser work happens in electron/.

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

export function parseDate(text) {
  if (!text) return null;
  const m = /([A-Za-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})/.exec(String(text));
  if (!m) return null;
  const mon = MONTHS[m[1].toLowerCase()];
  if (mon === undefined) return null;
  return `${m[3]}-${String(mon + 1).padStart(2, "0")}-${String(Number(m[2])).padStart(2, "0")}`;
}

/** "Unlocked 43 times · last Oct 22, 2026" -> "2026-10-22". */
export function unlockedDate(meta) {
  const text = Array.isArray(meta) ? meta.join(" ") : String(meta || "");
  const parts = text.split("·");
  return parseDate(parts[parts.length - 1]);
}

export function categoryFromLabel(label) {
  return String(label || "").split("·")[0].trim();
}

/** aeddit extractor output -> achievement list. */
export function achievementsFromSections(sections) {
  const earned = [];
  const locked = [];
  const byCategory = {};
  for (const section of sections || []) {
    const category = categoryFromLabel(section.label);
    byCategory[category] = { earned: section.earned.length, locked: section.locked.length };
    for (const item of section.earned) {
      earned.push({ name: item.name, category, unlocked: unlockedDate(item.meta) });
    }
    for (const item of section.locked) {
      locked.push({ name: item.name, category });
    }
  }
  return { earned, locked, byCategory };
}

/**
 * @param {object} p
 * @param {string} p.user
 * @param {object} p.aeddit       { achievements: extractor output, streak: extractor output }
 * @param {object} p.profile      parseProfileText() output
 * @param {string} p.capturedAt
 */
export function buildSnapshot({ user, aeddit, profile, capturedAt }) {
  const achievements = achievementsFromSections(aeddit?.achievements?.sections);
  const streak = aeddit?.streak || {};

  return {
    capturedAt: capturedAt || new Date().toISOString(),
    user: user || profile?.username || null,
    display: profile?.display || null,
    sources: {
      profile: profile ? "reddit" : null,
      achievements: aeddit?.achievements ? "aeddit" : null,
      streak: aeddit?.streak ? "aeddit" : null
    },
    profile: profile
      ? {
          karma: profile.karma,
          contributions: profile.contributions,
          ageYears: profile.ageYears,
          moderates: profile.moderates || [],
          trophies: profile.trophies || []
        }
      : null,
    achievements: {
      total: aeddit?.achievements?.total ?? 81,
      done: aeddit?.achievements?.done ?? achievements.earned.length,
      earned: achievements.earned,
      locked: achievements.locked,
      byCategory: achievements.byCategory
    },
    streak: {
      current: streak.current ?? 0,
      next: (streak.milestones || []).filter((m) => m.toGo),
      unlocked: (streak.unlocked || []).map((u) => ({ name: u.name, unlocked: unlockedDate(u.meta) }))
    }
  };
}
