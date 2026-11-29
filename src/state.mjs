// Snapshot + catalogue -> the view model the window renders.
// Pure functions: no Electron, no filesystem.

import { buildTodo, summarise, categoryLabel } from "./rank.mjs";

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
    profile: snapshot?.profile || null,
    sources: snapshot?.sources || {},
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
