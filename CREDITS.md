# Credits

This app reads public profile pages and uses facts published by other people.

## Reddit profile pages

Karma, contributions, account age, moderated communities and trophies are read from the public
profile page Reddit renders for every visitor ([reddit.com](https://www.reddit.com/)). The
achievement catalogue itself is Reddit's feature, described in
[Reddit Help](https://support.reddithelp.com/hc/en-us/articles/25564722077588).

## aeddit.com

The achievement list, unlock dates and streak figures shown in the app come from
[aeddit.com](https://www.aeddit.com/), which publishes public Reddit profile statistics. The app
renders its user pages in a hidden window and reads what the page displays — the same content a
visitor sees. aeddit.com is an independent site, not affiliated with Reddit, Inc.

## Reddit

Achievement names, categories and requirements are Reddit's own feature, described in
[Reddit Help — Community achievements](https://support.reddithelp.com/hc/en-us/articles/25564722077588)
and catalogued by the community at [r/Redditachievments](https://www.reddit.com/r/Redditachievments/).

## Jake Lee — achievement guide

The requirement wording for achievements that do not spell out their own threshold in the name
(e.g. "Super Contributor", "Content Connoisseur") was taken from
[A guide to unlocking all of the Reddit app's new achievements](https://jakelee.co.uk/reddit-mobile-achievements-guide/),
updated February 2026.

## Tooling

- [Electron](https://www.electronjs.org/) — application shell (MIT).
- [electron-builder](https://www.electron.build/) — installers (MIT).
- [linkedom](https://github.com/WebReflection/linkedom) — DOM for the test suite only (ISC).
- Inter and system UI fonts render the interface; no fonts are bundled.
