// Turn the two scraped pages into a snapshot, then a snapshot into a view model.
// Pure functions: no Electron, no filesystem — unit-testable.

import { buildTodo, summarise, categoryLabel } from "./rank.mjs";

const MONTHS = {
  jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
  jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11
};

/** "Apr 7, 2026" -> "2026-04-07" (null when unparseable). */
export function parseDate(text) {
  if (!text) return null;
  const m = /([A-Za-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})/.exec(String(text));
  if (!m) return null;
  const mon = MONTHS[m[1].toLowerCase()];
  if (mon === undefined) return null;
  const dd = String(Number(m[2])).padStart(2, "0");
  const mm = String(mon + 1).padStart(2, "0");
  return `${m[3]}-${mm}-${dd}`;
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

/**
 * @param {object} p
 * @param {string} p.user
 * @param {object} p.achievements  result of extractAchievements()
 * @param {object} p.streak        result of extractStreak()
 * @param {string} p.capturedAt    ISO timestamp
 */
export function snapshotFromPages({ user, achievements, streak, capturedAt }) {
  const earned = [];
  const locked = [];
  const byCategory = {};

  for (const section of achievements?.sections || []) {
    const cat = categoryFromLabel(section.label);
    byCategory[cat] = { earned: section.earned.length, locked: section.locked.length };
    for (const item of section.earned) {
      earned.push({ name: item.name, category: cat, unlocked: unlockedDate(item.meta) });
    }
    for (const item of section.locked) {
      locked.push({ name: item.name, category: cat });
    }
  }

  return {
    capturedAt: capturedAt || new Date().toISOString(),
    user,
    source: "aeddit",
    achievements: {
      total: achievements?.total ?? 81,
      done: achievements?.done ?? earned.length,
      earned,
      locked,
      byCategory
    },
    streak: {
      current: streak?.current ?? 0,
      next: (streak?.milestones || []).filter((m) => m.toGo),
      unlocked: (streak?.unlocked || []).map((u) => ({
        name: u.name,
        unlocked: unlockedDate(u.meta)
      }))
    }
  };
}

export function viewModel({ catalog, snapshot, today = new Date() }) {
  const items = catalog.items;
  const earnedNames = snapshot?.achievements?.earned?.map((e) => e.name) || [];
  const totals = summarise(items, earnedNames);
  const streak = snapshot?.streak?.current || 0;

  const todo = buildTodo({ items, earned: earnedNames, streak, today });

  const categories = [];
  for (const cat of [...new Set(items.map((i) => i.cat))]) {
    const catItems = items.filter((i) => i.cat === cat);
    const done = catItems.filter((i) => earnedNames.some((n) => n.toLowerCase() === i.name.toLowerCase()));
    categories.push({
      key: cat,
      label: categoryLabel(cat),
      done: done.length,
      total: catItems.length,
      hidden: cat === "moderation" && done.length === 0
    });
  }

  const earned = (snapshot?.achievements?.earned || [])
    .slice()
    .sort((a, b) => String(b.unlocked || "").localeCompare(String(a.unlocked || "")));

  return {
    user: snapshot?.user || null,
    capturedAt: snapshot?.capturedAt || null,
    source: snapshot?.source || null,
    totals,
    streak: {
      current: streak,
      next: (snapshot?.streak?.next || []).slice(0, 5)
    },
    todo,
    earned,
    categories
  };
}
