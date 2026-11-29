// Snapshot + catalogue -> the view model the window renders.
// Pure functions: no Electron, no filesystem.

import { buildTodo, summarise, categoryLabel, BUCKETS } from "./rank.mjs";

function series(snapshots) {
  return (snapshots || [])
    .filter((s) => s && s.capturedAt)
    .map((s) => ({
      at: s.capturedAt,
      karma: s.profile?.karma ?? null,
      contributions: s.profile?.contributions ?? null,
      streak: s.streak?.current ?? 0,
      done: s.achievements?.done ?? 0
    }))
    .sort((a, b) => String(a.at).localeCompare(String(b.at)));
}

export function viewModel({ catalog, snapshot, snapshots = [], today = new Date() }) {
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

  const iconByName = new Map(items.map((i) => [i.name.toLowerCase(), i.icon || null]));
  const earned = (snapshot?.achievements?.earned || [])
    .map((e) => ({ ...e, icon: iconByName.get(String(e.name).toLowerCase()) || null }))
    .sort((a, b) => String(b.unlocked || "").localeCompare(String(a.unlocked || "")));

  const history = series(snapshots);
  const karmaNow = snapshot?.profile?.karma ?? null;
  const karmaFirst = history.find((h) => h.karma != null)?.karma ?? null;
  const karmaDelta = karmaNow != null && karmaFirst != null ? karmaNow - karmaFirst : null;

  const byBucket = BUCKETS.map((bucket) => {
    const rows = todo.filter((t) => t.bucket === bucket.id);
    return { id: bucket.id, label: bucket.label, hint: bucket.hint, count: rows.length };
  }).filter((b) => b.count > 0);

  // Streak ladder: every streak milestone, with the earned/locked split.
  const streakLadder = items
    .filter((i) => i.kind === "streak")
    .sort((a, b) => a.goal - b.goal)
    .map((i) => ({
      name: i.name,
      days: i.goal,
      done: earnedNames.some((n) => n.toLowerCase() === i.name.toLowerCase()),
      left: Math.max(0, i.goal - streak)
    }));

  return {
    user: snapshot?.user || null,
    display: snapshot?.display || null,
    capturedAt: snapshot?.capturedAt || null,
    source: snapshot?.source || null,
    sources: snapshot?.sources || {},
    profile: snapshot?.profile || null,
    totals,
    streak: {
      current: streak,
      next: (snapshot?.streak?.next || []).slice(0, 5),
      ladder: streakLadder
    },
    todo,
    earned,
    categories,
    byBucket,
    history,
    karma: {
      total: karmaNow,
      first: karmaFirst,
      delta: karmaDelta,
      contributions: snapshot?.profile?.contributions ?? null,
      points: history.filter((h) => h.karma != null)
    }
  };
}
