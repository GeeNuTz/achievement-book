// DOM extractors for aeddit user pages.
//
// Each function is self-contained (no imports, no closure over module scope) so
// it can be serialised with Function.prototype.toString and executed inside the
// page. Tests run the very same functions against saved markup via linkedom.

export function extractAchievements(doc) {
  const list = doc.querySelector("#ac-list");
  if (!list) return null;
  const sections = [];
  let current = null;

  for (const el of Array.from(list.children)) {
    const tag = (el.tagName || "").toUpperCase();
    if (tag === "H2") {
      const label = (el.textContent || "").replace(/\s+/g, " ").trim();
      current = { label, earned: [], locked: [] };
      sections.push(current);
      continue;
    }
    if (!current) continue;

    if (el.classList && el.classList.contains("ag")) {
      for (const card of Array.from(el.querySelectorAll(".ach"))) {
        const name = (card.querySelector("h3")?.textContent || "").trim();
        if (!name) continue;
        const smalls = Array.from(card.querySelectorAll("small")).map((s) =>
          (s.textContent || "").replace(/\s+/g, " ").trim()
        );
        current.earned.push({ name, meta: smalls });
      }
    } else if (el.classList && el.classList.contains("ac-left")) {
      for (const span of Array.from(el.querySelectorAll(".ac-lc span"))) {
        // The lock icon contributes a glyph, so take the last text node.
        const name = (span.textContent || "").replace(/\s+/g, " ").trim();
        if (name) current.locked.push({ name });
      }
    }
  }

  const progressEl = doc.querySelector(".ac-prog");
  const progressText = progressEl ? (progressEl.textContent || "").replace(/\s+/g, " ").trim() : "";
  const totalMatch = /of\s+([\d,]+)/i.exec(progressText);
  const doneMatch = /^([\d,]+)/.exec(progressText);

  return {
    sections,
    total: totalMatch ? Number(totalMatch[1].replace(/,/g, "")) : null,
    done: doneMatch ? Number(doneMatch[1].replace(/,/g, "")) : null
  };
}

export function extractStreak(doc) {
  const h1 = doc.querySelector("h1");
  const header = h1 && h1.parentElement ? h1.parentElement : null;
  const sub = header ? header.querySelector("p") : null;
  const subText = sub ? (sub.textContent || "").replace(/\s+/g, " ").trim() : "";
  const m = /([\d,]+)\s*-\s*day streak/i.exec(subText);
  const current = m ? Number(m[1].replace(/,/g, "")) : 0;

  const milestones = [];
  for (const node of Array.from(doc.querySelectorAll(".tn"))) {
    const name = (node.querySelector("b")?.textContent || "").trim();
    if (!name) continue;
    const smalls = Array.from(node.querySelectorAll("small")).map((s) =>
      (s.textContent || "").replace(/\s+/g, " ").trim()
    );
    const find = (re) => smalls.find((t) => re.test(t)) || null;
    milestones.push({
      name,
      className: node.className || "",
      toGo: find(/to go/i),
      expected: find(/expected/i),
      before: find(/unlocked before/i),
      reached: find(/^reached/i),
      firstUnlocked: find(/^first unlocked/i)
    });
  }

  const unlocked = [];
  for (const card of Array.from(doc.querySelectorAll(".ach"))) {
    const name = (card.querySelector("h3")?.textContent || "").trim();
    if (!name) continue;
    const small = (card.querySelector("small")?.textContent || "").replace(/\s+/g, " ").trim();
    unlocked.push({ name, meta: small });
  }

  return { current, header: subText, milestones, unlocked };
}

// Scripts handed to webContents.executeJavaScript. Kept here so tests can prove
// the serialisation still works.
export const PAGE_SCRIPTS = {
  achievements: "(" + extractAchievements.toString() + ")(document)",
  streak: "(" + extractStreak.toString() + ")(document)"
};
