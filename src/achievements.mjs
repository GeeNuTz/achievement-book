// Achievement text parsing.
//
// Two sources can end up here:
//   - Reddit's own achievements page (signed in) — markup unknown and unstable
//   - aeddit's page (signed out) — already handled by extract.mjs
// For page text we do not depend on markup at all: the catalogue names are
// known, so we look for each of them and read the words around the hit.

export function normalise(text) {
  return String(text || "")
    .normalize("NFKC")
    .replace(/[\u2018\u2019\u02bc]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

export function isoDate(text) {
  const m = /([a-z]{3})[a-z]*\s+(\d{1,2}),\s*(\d{4})/i.exec(String(text || ""));
  if (!m) return null;
  const mon = MONTHS[m[1].toLowerCase()];
  if (mon === undefined) return null;
  return `${m[3]}-${String(mon + 1).padStart(2, "0")}-${String(Number(m[2])).padStart(2, "0")}`;
}

const LOCKED = /\blocked\b|not unlocked|still to unlock|to go\b|remaining/;
const EARNED = /unlocked|earned|achieved|collected/;

/**
 * @param {string} text  rendered page text
 * @param {string[]} names catalogue names
 * @returns {{earned: {name: string, unlocked: string|null}[], locked: {name: string}[], streak: number}}
 */
export function parsePageText(text, names) {
  const flat = normalise(text);
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => normalise(line))
    .filter(Boolean);

  const earned = [];
  const locked = [];
  const seen = new Set();

  for (const name of names) {
    const key = normalise(name);
    if (!key || seen.has(key) || !flat.includes(key)) continue;

    // Name and status sit on adjacent lines in a card. A wide window would read
    // the next card's "locked" and mislabel this one.
    const idx = lines.findIndex((line) => line.includes(key));
    if (idx === -1) continue;

    let ctx = lines.slice(Math.max(0, idx - 1), idx + 3).join(" | ");
    if (!LOCKED.test(ctx) && !EARNED.test(ctx)) {
      ctx = lines.slice(Math.max(0, idx - 3), idx + 5).join(" | ");
    }

    const date = isoDate(ctx);
    const isLocked = LOCKED.test(ctx);
    const isEarned = EARNED.test(ctx) && !isLocked;

    seen.add(key);
    if (isEarned || (date && !isLocked)) earned.push({ name, unlocked: date });
    else locked.push({ name });
  }

  const streakMatch = /([\d,]+)\s*[- ]\s*day streak/i.exec(flat);
  const streak = streakMatch ? Number(streakMatch[1].replace(/,/g, "")) : 0;

  return { earned, locked, streak };
}
