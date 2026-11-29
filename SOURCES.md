# Sources — evidence behind every claim

One line per fact the code or the README relies on. Type is one of:
**measured** (we ran it), **official** (Reddit's own docs), **community** (curated by players),
**source** (read from the shipped artefact).

| # | Fact | Type | Where |
| --- | --- | --- | --- |
| 1 | Reddit's `.json` and `oauth.reddit.com` endpoints answer `403 blocked by network security` from this network; plain pages return only an 8 KB SPA shell | measured | `curl` against `www.reddit.com/user/<name>/about.json` and `oauth.reddit.com/api/v1/me`, 2026-11-29 |
| 2 | Reddit blocks hosting/VPN ranges by IP reputation (the probe IP resolved to a Vienna hosting ASN) | measured | `ipinfo.io` on the probe address, same day |
| 3 | aeddit.com serves the achievement catalogue, unlock dates and streak in server-rendered-after-JS pages | measured | headless Brave `--dump-dom` of `/user/<name>/achievements/` and `/user/<name>/streak/` |
| 4 | Page structure used by the extractor: `#ac-list`, `h2.sec`, `div.ag`, `div.ach`, `details.ac-left`, `.ac-prog`, `.tn` | measured | same DOM dumps |
| 5 | 81 achievements total; a non-moderator sees 66 (7 + 19 + 22 + 18) and the 15 moderation ones are hidden | measured | rendered page: `25 of 81`, four visible sections |
| 6 | Streak counts consecutive days with at least one upvote / post / comment / share | official + community | Reddit Help "Community achievements"; r/Redditachievments |
| 7 | Achievement names, thresholds and category membership | community | Jake Lee's catalogue (Feb 2026) cross-checked against aeddit's live list |
| 8 | Requirement text for thresholds not encoded in the name (Super Contributor, Content Connoisseur, mod toolkit) | community | same guide; wording paraphrased, not copied |
| 9 | aeddit's user pages are client-rendered from an endpoint under `/api/`, which its `robots.txt` disallows | measured | `robots.txt` + `app.js`; hence the app renders the page instead of calling the API |
| 10 | Electron renders these pages headlessly and the extractors return the same numbers as the site | measured | `work/probe.mjs` → 25 achievements, 31-day streak |
| 11 | A real Chromium engine loads `reddit.com` HTML normally, while `fetch('/user/<name>/about.json')` inside that same page still returns 403 — the block is on the JSON surface, not the network | measured | `work/probe-json.mjs`, `work/probe-reddit.mjs` |
| 12 | `/user/<name>/achievements/` redirects to `/login?dest=…` for anonymous visitors, for any profile | measured | `work/probe-profile.mjs` |
| 13 | The anonymous profile page exposes karma, contributions, account age, moderated communities and the trophy case as text | measured | same probe: 1,491 karma · 854 contributions · 13 y · r/legendsunfiltered · 13-Year Club |
| 14 | Combined run: Reddit profile + aeddit pages produce one snapshot | measured | `work/probe-collect.mjs` → karma 1,491, 25/81, 31-day streak |

Anything not in this table (layout choices, bucket boundaries, reminder timing) is a product
decision, documented in the README under "Meaning of numbers", not a claim about Reddit.
