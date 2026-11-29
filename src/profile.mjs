// Public Reddit profile page -> numbers.
//
// Reddit renders the overview for anyone, logged in or not: karma,
// contributions, account age, moderated communities, trophy case. The
// achievements tab is the only part behind a login wall.
// Everything here is a pure text parse, so it is testable without a browser.

const NUM = (s) => Number(String(s).replace(/[^\d]/g, "")) || 0;

/** Age line looks like "13 y"; fall back to "13 years". */
function parseAge(line) {
  const m = /(\d+)\s*(y|yr|year)/i.exec(String(line || ""));
  return m ? Number(m[1]) : null;
}

export function parseProfileText(text) {
  const lines = String(text || "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  const find = (pred, from = 0) => lines.findIndex((line, i) => i >= from && pred(line));

  const userLine = find((line) => /^u\/[A-Za-z0-9_-]+$/.test(line));
  const username = userLine >= 0 ? lines[userLine].slice(2) : null;
  const display = userLine > 0 ? lines[userLine - 1] : null;

  const karmaAt = find((line) => /^karma$/i.test(line));
  const contribAt = find((line) => /^contributions$/i.test(line));
  const ageAt = find((line) => /^reddit age$/i.test(line));

  const karma = karmaAt > 0 ? NUM(lines[karmaAt - 1]) : null;
  const contributions = contribAt > 0 ? NUM(lines[contribAt - 1]) : null;
  const ageYears = ageAt > 0 ? parseAge(lines[ageAt - 1]) : null;

  const modsAt = find((line) => /^moderator of these communities$/i.test(line));
  const trophiesAt = find((line) => /^trophy case$/i.test(line));

  const moderates = [];
  if (modsAt >= 0) {
    for (let i = modsAt + 1; i < lines.length && !/^trophy case$/i.test(lines[i]); i++) {
      const m = /^r\/([A-Za-z0-9_]{2,})/.exec(lines[i]);
      if (m) moderates.push(m[1]);
      if (moderates.length >= 20) break;
    }
  }

  const trophies = [];
  if (trophiesAt >= 0) {
    for (let i = trophiesAt + 1; i < lines.length; i++) {
      const line = lines[i];
      if (/^(home|popular|news|explore|best of reddit|reddit rules|privacy policy|user agreement|accessibility|impressum)$/i.test(line)) break;
      if (/^reddit,? inc/i.test(line)) break;
      trophies.push(line);
      if (trophies.length >= 40) break;
    }
  }

  return { username, display, karma, contributions, ageYears, moderates, trophies };
}
