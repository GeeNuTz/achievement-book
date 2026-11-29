// Ranking: turn catalogue + earned set + current streak into an ordered to-do list.
// The order is deliberately explainable: a "bucket" (how much calendar time the
// achievement inherently costs) first, then the raw magnitude inside the bucket.
// No invented rates, no random weights — see README "How the order is computed".

export const BUCKETS = [
  { id: 0, label: "Do it now", hint: "one-off actions, a minute each" },
  { id: 1, label: "A few minutes", hint: "tapping or a small lucky post" },
  { id: 2, label: "Days", hint: "days of activity, not weeks" },
  { id: 3, label: "Weeks to months", hint: "weeks of consistency or a good month" },
  { id: 4, hint: "months of consistency or a viral hit", label: "Months to a year" },
  { id: 5, label: "Long haul", hint: "a year or more, or six-figure upvotes" },
  { id: 6, label: "Needs a subreddit", hint: "moderation achievements — gated on running a community" }
];

const CAT_LABELS = {
  "getting-started": "Getting Started",
  streak: "Reddit Streak",
  exploration: "Exploration",
  community: "Building Community",
  moderation: "Community Moderation"
};

// Names come back from the site with typographic punctuation; compare on a
// normalised key so "That's Me" and "That’s Me" are the same achievement.
export function nameKey(name) {
  return String(name || "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

export function categoryLabel(cat) {
  return CAT_LABELS[cat] || cat;
}

// Percent achievements: a bigger percentage is an easier achievement
// (top 25% is easier than top 1%), so they sort descending inside their bucket.
function magnitude(item) {
  if (item.goal == null) return Number.MAX_SAFE_INTEGER;
  return item.kind === "percent" ? -item.goal : item.goal;
}

function describe(item, streak) {
  if (item.kind === "streak") {
    const left = Math.max(0, item.goal - streak);
    return left === 1 ? "1 more day" : `${left} more days`;
  }
  if (item.kind === "percent") return `top ${item.goal}% in a month`;
  if (item.goal == null) return item.req;
  const unit = item.unit || "";
  const n = item.goal.toLocaleString("en-US");
  if (unit === "years") return `${n} years in one community`;
  if (unit === "days") return `${n} days`;
  if (unit === "bananas") return `${n} banana lengths`;
  if (unit === "visitors") return `${n} weekly visitors`;
  return `${n} ${unit}`;
}

export function dueDate(daysFromNow, today = new Date()) {
  const d = new Date(today.getTime());
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString().slice(0, 10);
}

/**
 * @param {object} opts
 * @param {Array} opts.items      catalogue entries
 * @param {string[]} opts.earned  achievement names the account already has
 * @param {number} opts.streak    current streak in days (0 when unknown)
 * @param {Date} [opts.today]
 */
export function buildTodo({ items, earned, streak = 0, today = new Date() }) {
  const have = new Set((earned || []).map(nameKey));
  const todo = [];

  for (const item of items) {
    if (have.has(nameKey(item.name))) continue;
    const row = {
      name: item.name,
      category: item.cat,
      categoryLabel: categoryLabel(item.cat),
      requirement: item.req,
      bucket: item.bucket,
      bucketLabel: BUCKETS[item.bucket]?.label || "Other",
      kind: item.kind,
      goal: item.goal,
      unit: item.unit,
      icon: item.icon || null,
      progress: null,
      remainingLabel: describe(item, streak),
      due: null
    };

    if (item.kind === "streak") {
      row.progress = { current: streak, goal: item.goal };
      const left = Math.max(0, item.goal - streak);
      row.due = left > 0 ? dueDate(left, today) : null;
    }
    todo.push(row);
  }

  todo.sort((a, b) => {
    if (a.bucket !== b.bucket) return a.bucket - b.bucket;
    // Inside "Needs a subreddit" the visitor ladder is still the easy end.
    const ma = magnitude({ goal: a.goal, kind: a.kind });
    const mb = magnitude({ goal: b.goal, kind: b.kind });
    if (ma !== mb) return ma - mb;
    return a.name.localeCompare(b.name);
  });

  return todo;
}

export function summarise(items, earned) {
  const have = new Set((earned || []).map(nameKey));
  const total = items.length;
  const done = items.filter((i) => have.has(nameKey(i.name))).length;
  return {
    total,
    done,
    percent: total ? Math.round((done / total) * 100) : 0
  };
}
