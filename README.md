# Achievement Book

What is left on your Reddit achievement list, ordered by how close it actually is — plus your
streak, your karma and the trophies you already carry.

Works signed out (public profile + Aeddit for the login-walled parts). Install the small **Brave
bridge** extension and the numbers come from your own Brave session — the profile you are already
signed in with — with no third party and no re-login.

![Achievement Book](docs/screenshots/book.png)

![Karma tab](docs/screenshots/karma.png)

## What it does

- Shows all **81** Reddit achievements, split by the five real categories.
- Marks what you have (with unlock dates) and what is missing.
- Sorts what is left **closest first**, in seven time buckets, not alphabetically.
- Tracks your **streak**: current days and the next milestone.
- Reads your **public profile** straight from Reddit: karma, contributions, account age,
  moderated communities, trophy case.
- Reminds you in the evening when today's streak is not confirmed yet.
- Keeps working offline: the last snapshot stays on screen with its age.

## Install

| Platform | Asset |
| --- | --- |
| Linux | `achievement-book-<version>.AppImage` |
| Windows | `achievement-book-Setup-<version>.exe` |
| macOS | `achievement-book-<version>.dmg` |

On Linux, make it executable first:

```sh
chmod +x achievement-book-0.2.0.AppImage
./achievement-book-0.2.0.AppImage
```

Type your username and press **Build my book**. There is no password field and no login window.

## Using it

| Area | Action |
| --- | --- |
| Username | Reddit name, without `u/` |
| Brave login | Opens Reddit's login page in Brave, in case that session is not signed in |
| Sync from Brave | Tells you to press Sync in the extension; the app updates the moment it arrives |
| Refresh | Read the sources again (profile from Reddit, achievements from Aeddit when the bridge is idle) |
| Settings | Username, evening reminder hour |
| Overview | Four headline numbers, the closest six, the newest six |
| Karma | Total, delta since your first snapshot, history chart, breakdown |
| Streak | Current streak, milestone ladder, history chart |
| Achievements | Filters: To do (grouped by effort), Earned, All |
| Trophies | The trophy case as Reddit lists it |
| Analysis | What is left by effort bucket and category, closest five, pace |
| Open on Reddit | Opens your real achievements page in your browser |

## Why two sources

Reddit's public JSON API refuses this app (`403 blocked by network security` for every
`.json` endpoint, even from inside a real browser session). The HTML pages work, so:

| Data | Signed out | Brave bridge |
| --- | --- | --- |
| Karma, contributions, account age, trophies, moderated subs | `reddit.com/user/<name>/` | same, read inside Brave |
| Achievements and streak | `aeddit.com/user/<name>/achievements/` and `/streak/` | `reddit.com/user/<name>/achievements/`, in your Brave session |

Reddit shows the achievements tab **only to a logged-in visitor**, for every profile — there is no
anonymous route to it. So signed out the app borrows Aeddit's rendering for that slice. Signed in
through the bridge, it reads Reddit inside your own browser and Aeddit is not used at all.

## Brave bridge (optional, recommended)

The app cannot read Brave's cookies — different browser, encrypted profile — so the reading happens
**inside Brave**, by a tiny extension, and only the result is handed over.

Brave installed as a **flatpak cannot read your home folder**, so it cannot load the extension
straight from this repository. Copy it somewhere Brave can see first:

```sh
./tools/sync-extension.sh          # -> ~/Desktop/achievement-book-extension
```

1. Open `brave://extensions`, turn on **Developer mode**.
2. **Load unpacked** → `~/Desktop/achievement-book-extension`.
3. Click the extension icon (it may hide behind the puzzle piece — pin it), type your username, **Save**.
4. Press **Sync now**. The app updates immediately.

After changing the extension, re-run `tools/sync-extension.sh` and hit ⟳ on its card.

The extension opens the achievements page in a background tab, waits for it to render, sends the
text to `http://127.0.0.1:8788/ingest`, and closes the tab. It never reads passwords, never reads
cookies, and has no network permission except `reddit.com` and that loopback port.

Signed in, the page's own JSON responses are also written to the app's `captures` folder — that is
how the direct parser is validated against real data rather than guessed markup.

The app renders those pages in a hidden window with a normal browser user agent and reads what a
visitor would see. If you ever do sign in to Reddit in a browser, Reddit still will not hand the
achievement list to a script, so aeddit remains the only account-free path for that slice.

## Behaviour

| Category | Count | What it covers |
| --- | --- | --- |
| Getting Started | 7 | first joins, profile, search |
| Reddit Streak | 19 | consecutive active days, 5 to 1000 |
| Exploration | 22 | shares, banana lengths, upvotes on your content |
| Building Community | 18 | monthly top-percent ranks, repeat contribution, flair |
| Community Moderation | 15 | running a subreddit; only shown to moderators |

Ordering buckets ("To do"):

| Bucket | Why it sits there |
| --- | --- |
| Do it now | one-off actions: join, flair, share once, profile |
| A few minutes | tapping through shares/bananas, or a small lucky post |
| Days | days of activity: 5–30 day streaks, 20-day contributions |
| Weeks to months | 40–100 day streaks, a good month in a community |
| Months to a year | 150–365 day streaks, top 5%/1%, 3-year membership |
| Long haul | 400+ day streaks, 100k upvotes, 500k+ bananas |
| Needs a subreddit | moderation achievements — gated on owning a community |

## Meaning of numbers

- **Streak** — consecutive days with at least one upvote, post, comment or share, as reported.
- **N / 81** — achievements unlocked over the full catalogue. Moderator-only ones count.
- **Percent** — unlocked ÷ 81, rounded.
- **Best streak seen** — the highest streak this app has recorded on this machine. Local history,
  not a Reddit figure; empty on a fresh install.
- **Karma / Contributions / Account age** — read from the profile page as displayed to visitors.
- **Trophies** — the trophy case list; the number is how many entries it shows.
- **Next up** — the first row of the "To do" list.
- **~date** — today + the days a streak milestone still needs. Arithmetic, not a prediction.

## Data & privacy

| Request | When | Why |
| --- | --- | --- |
| `reddit.com/user/<name>/` | on refresh | karma, age, trophies, moderated subs |
| `aeddit.com/user/<name>/achievements/` | on refresh | achievement list and unlock dates |
| `aeddit.com/user/<name>/streak/` | on refresh, signed out | streak and next milestones |
| `127.0.0.1:8788/ping` and `/ingest` | when the extension syncs | loopback hand-off inside this machine |

Nothing else leaves the machine. Snapshots live in the app's user-data directory and are never
uploaded. No credentials are stored: there is nothing to store.

## Development

```sh
npm install
npm test          # node --test, 20 tests, no browser needed
npm run app       # run from source
npm run dist      # AppImage / NSIS / DMG via electron-builder
```

| Suite | Covers |
| --- | --- |
| `test/extract.test.mjs` | aeddit page extraction, date helpers, snapshot merge |
| `test/profile.test.mjs` | Reddit profile text parsing |
| `test/rank.test.mjs` | catalogue integrity, bucket order, streak arithmetic |
| `test/state.test.mjs` | view model, store history, best streak |

## Versioning

`0.3.x` adds the Brave bridge line. `version.json`, `package.json` and the git tag move together.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## Credits & thanks

- **Reddit** — the profile page and the achievement catalogue itself, described in
  [Reddit Help](https://support.reddithelp.com/hc/en-us/articles/25564722077588). Achievement names,
  categories and requirements are Reddit's feature, not this app's.
- **aeddit.com** — public Reddit profile statistics: the achievement list, unlock dates and streak
  figures the app displays. Independent site, not affiliated with Reddit, Inc.
- **[r/Redditachievments](https://www.reddit.com/r/Redditachievments/)** — the community catalogue of
  how each achievement is actually earned.
- **Electron** and **electron-builder** — desktop runtime and installers.

Thanks to aeddit.com for keeping public profile statistics readable without a login, and to the people
in r/Redditachievments who work out what each achievement actually requires — that documentation is
the reason the "closest next" ordering means anything.

## License

MIT — see [LICENSE](LICENSE).
