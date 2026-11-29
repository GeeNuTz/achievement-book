# Changelog

## 0.4.0 — 2026-11-29

Added

- Six tabs: **Overview, Karma, Streak, Achievements, Trophies, Analysis**.
- Karma history chart and streak history chart, drawn from your own snapshots — the more you sync,
  the more the line means.
- Milestone ladder for the streak: every milestone, earned / current / days left.
- Achievement art from Reddit's own CDN for everything you have unlocked; locked ones carry a
  neutral marker because Reddit only ships the image once you earn it.
- Analysis: what is left per effort bucket, per category, the closest five, and pace.
- Glass UI: translucent panels, ambient gradient, accent glow, inline SVG icons.

Changed

- Screenshots regenerated for the new layout; the README shows the Karma tab as well.

## 0.3.1 — 2026-11-29

Added

- **Brave bridge**: a small extension reads the achievements page inside your own Brave profile —
  the session you are already signed in with — and hands the result to the app over loopback.
  No re-login, no cookie copying, no passwords.

Fixed

- The sign-in window closed about one second after opening. Logged out, Reddit answers
  `/api/v1/me` with `200` and a feature object that has no `name`, so the session check reported
  success immediately. A session now requires an actual account name.
- Login popups (Apple / Google) are allowed instead of being silently denied.

## 0.3.0 — 2026-11-29

Added

- Optional **Sign in to Reddit**. A persistent session inside the app reads your own achievements
  and streak straight from Reddit, with no third party involved.
- Network capture: while the signed-in achievements page loads, every JSON response is written to
  the app's capture folder, so the direct parser can be sharpened against real data instead of guesses.

Changed

- Refresh tries Reddit first and falls back to aeddit only when signed out or when the page yields
  no recognisable list; the footer states which source produced the numbers.

## 0.2.0 — 2026-11-29

Changed

- No Reddit login. The account is read anonymously: public profile page for karma, contributions,
  account age, moderated communities and trophies; aeddit.com for achievements and streak, which
  Reddit only shows to a logged-in visitor.
- The window shows the profile strip (karma / contributions / age / trophies / moderates) above the
  categories, with a live progress line while a refresh runs.

Fixed

- Removed the sign-in window from 0.1.0; it was a dead end because Reddit does not expose the
  achievement list to scripts even with a session.

## 0.1.0 — 2026-11-29

Added

- Desktop app (Electron) with the full 81-achievement catalogue, grouped by Reddit's five categories.
- "To do" list sorted closest-first across seven time buckets.
- Streak card: current days, next milestone, expected date.
- Earned list with unlock dates, newest first; per-category progress.
- Evening reminder when today's streak is not confirmed yet.
- Offline snapshots: the last fetch stays readable and is labelled with its age.
- Cross-platform packaging: AppImage, NSIS installer, DMG.
