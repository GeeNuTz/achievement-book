# Achievement Book

A desktop book for your Reddit achievements: what you already have, what is left, ordered by
how close it actually is — plus your streak and the next milestone date.

![Achievement Book](docs/screenshots/book.png)

## What it does

- Shows all **81** Reddit achievements, split by the five real categories.
- Marks what you have (with unlock dates) and what is missing.
- Sorts what is left **closest first**, in seven time buckets, not alphabetically.
- Tracks your **streak**: current days, the next milestone and its expected date.
- Reminds you in the evening when today's streak is not confirmed yet.
- Keeps working offline: the last snapshot stays on screen and is labelled with its age.

## Install

Releases carry a build per platform:

| Platform | Asset |
| --- | --- |
| Linux | `achievement-book-<version>.AppImage` |
| Windows | `achievement-book Setup <version>.exe` |
| macOS | `achievement-book-<version>.dmg` |

On Linux make the file executable first — a downloaded AppImage is not:

```sh
chmod +x achievement-book-0.1.0.AppImage
./achievement-book-0.1.0.AppImage
```

First launch asks for your Reddit username. Nothing else is needed: no Reddit login, no API key.

## Using it

| Area | Action |
| --- | --- |
| Username prompt | Your Reddit name, without `u/` |
| Refresh | Fetch the current numbers again |
| Settings | Change the username, or the hour of the evening reminder |
| To do | Everything still missing, closest first, grouped by bucket |
| Earned | Unlocked achievements, newest first |
| Categories | Progress per category |
| Open on aeddit | Opens the same profile in your browser |

## Behaviour

Categories, as Reddit defines them:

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

- **Streak** — consecutive days with at least one upvote, post, comment or share, as Reddit reports it.
- **N / 81** — achievements unlocked over the full catalogue. Moderator-only achievements count.
- **Percent** — unlocked ÷ 81, rounded.
- **Best streak seen** — the highest streak this app has ever recorded for the account on this
  machine. It is local history, not a Reddit figure, and starts empty on a new install.
- **Next up** — the first row of the "To do" list.
- **~date** — today + the days a streak milestone still needs. It is arithmetic, not a prediction.

## Data & privacy

| Request | When | Why |
| --- | --- | --- |
| `aeddit.com/user/<name>/achievements/` | on refresh | the achievement list and unlock dates |
| `aeddit.com/user/<name>/streak/` | on refresh | the streak and next milestones |

Both pages are rendered in a hidden window with a normal browser user agent, exactly as a browser
would load them. Nothing else leaves the machine; the snapshot is stored under the app's user-data
directory and never uploaded. Reddit's own API is not called — it blocks API traffic from many
networks, including the one this was built on.

aeddit.com is a third-party site. If it changes its markup, the reader stops finding data; that is
a known and stated dependency, see [CREDITS.md](CREDITS.md).

## Development

```sh
npm install
npm test          # node --test, 17 tests, no browser needed
npm run app       # run from source
npm run dist      # AppImage / NSIS / DMG via electron-builder
```

| Suite | Covers |
| --- | --- |
| `test/extract.test.mjs` | DOM extraction from saved markup (linkedom) |
| `test/rank.test.mjs` | catalogue integrity, bucket order, streak arithmetic |
| `test/state.test.mjs` | page → snapshot → view model, store history |

## Versioning

`0.1.x` is the first line. `version.json`, `package.json` and the git tag move together.

## Changelog

See [CHANGELOG.md](CHANGELOG.md).

## License

MIT — see [LICENSE](LICENSE).
