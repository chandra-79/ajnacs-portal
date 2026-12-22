# ajnacs.com

The website for Ajna Consulting Services. Static HTML and CSS, published by
GitHub Pages from `main` on the custom domain **ajnacs.com**.

The site itself has **no framework, no CDN and no runtime dependencies**. The
generator that produces it is local tooling and never ships.

## Layout

```
content/          markdown source + manifest.json (the publishing queue)
tools/            the generator — runs locally or in CI, output is committed
assets/css|js     hand-authored stylesheets and progressive-enhancement scripts
insights/ notes/  generated article pages
series/ topics/   generated index pages
images/           logo and favicon
```

## Working on it

```sh
npm install          # installs `marked`, used only by the generator
npm run build        # regenerate every page from content/
npm test             # verify the result before committing
python3 -m http.server 8797   # preview at http://127.0.0.1:8797
```

`npm run build` is not optional after editing anything under `content/` or
`tools/`. CI fails a push whose committed HTML does not match what the
generator produces.

## Publishing cadence

Articles are not all live. `content/manifest.json` gives every article a date,
and the generator only emits articles whose date has arrived. Everything later
stays in the repository as markdown and produces no page.

A scheduled workflow (`.github/workflows/deploy.yml`) runs daily at
06:17 UTC. The site calendar is **America/New_York**, frozen once per run so
scheduling, build and verification agree even across UTC midnight. It commits
whatever has come due and explicitly requests the GitHub Pages build; a token
push by itself is not treated as proof of deployment.

To change the cadence, edit the schedule in `tools/schedule.mjs` and re-run:

```sh
node tools/ingest.mjs    # re-read source markdown, normalise, remap dates
node tools/rank.mjs      # score articles for launch relevance
npm run schedule        # reconcile published/queued dates without rewriting history
npm run build
```

The scheduler preserves published dates and distinct future Mon/Wed/Fri slots.
An article with `"pinned": true` keeps its own date, on any weekday, and does
not take a queue slot.
Future chapters use their series order within the series' reserved slots.
New articles and future date collisions receive separate free slots. Running
it twice on the same day is idempotent. `npm run schedule:check` verifies that
the calendar is reconciled. `TODAY=YYYY-MM-DD` provides a validated as-of date
for reproducible previews and tests.

Current/past-year snapshot headlines take the earliest future dates ahead of
evergreen posts, retaining the overall reserved slot set and any early timely
anchors. Unpublished prerequisites accompany a dated series chapter. See
`docs/PUBLISHING.md` for the seven 2025/2026 snapshots scheduled for November.

The optional ingest command reads the sibling `chandralanka-portfolio` project;
set `AJNA_SOURCE_ROOT` to use another source checkout. Distinct guides and essays
with the same source filename keep separate publishing paths.

Article heroes and cards use original source-specific vector illustrations,
not a hash-selected decorative template. The same subject direction covers
published pages and the entire planned queue. `npm test` checks every article,
selected subject regressions, unique paths, clipping identifiers, and calendar
invariants before checking the generated website.

Artwork now uses eight subject-led composition/material families, with exact
concept scenes for topics such as C4 boundaries, TLS certificates, SQL windows,
VM guests and code examples. Every editorial card and chapter/note row has a
thumbnail. Each page and article has its own PNG share preview, versioned by
its actual SVG source hash. The old generic topic JPEG templates are retired.

`node tools/image-inventory.mjs` refreshes the complete use/source/relevance/crop
inventory in `docs/image-audit.json`. Optional browser reviews are
`tools/image-geometry-check.mjs` and `tools/brand-lab-check.mjs`; they reuse a
local Playwright package (`AJNA_PLAYWRIGHT_PACKAGE`) without adding a production
dependency. The default logo motion is the selected eight-petal Option B;
the wordmark remains an ordinary home link.

To bring one article forward, set its `date` in `content/manifest.json` to
today or earlier and rebuild.

## Where the writing came from

The articles are Chandra Lanka's own, carried over from a personal Astro site.
The ingest step drops PhD coursework entries, holds anything marked `draft`,
normalises frontmatter, derives missing descriptions **from the article's own
opening sentence** rather than generating new copy, demotes body-level `H1`s so
heading order is correct, and consolidates the tag list.

Personal essays live under `/notes/` with their own styling, deliberately kept
out of the Insights feed and off the homepage.

## Attribution

Articles are original. The `References & further reading` block on an article is
generated from `tools/references.mjs`, which links **only** projects the article
already names, and only to that project's own documentation. Every URL in that
file was checked before it was added. Nothing is attributed to a source the
author did not mention.

Third-party logos previously stored in `images/` were removed: they were not
displayed anywhere on the site, and they included corporate marks and a state
insignia that had not been cleared for use. They remain in git history; purging
them from history would need a rewrite and a force push.

## Forms

The contact form posts to Formspree over `fetch`, so the visitor stays on the
page. It carries a honeypot field, uses `novalidate` so validation messages are
ours rather than the browser's, and reports failure instead of showing a false
success — which the previous `mailto:` version did.

## Interactive reading

`tools/explore.mjs` writes the authored figures, steps and metrics into each
page as hidden `data-explore` hooks, and `assets/js/interact.js` turns them into
exercises: a quick check, sliders to try other values, a step-by-step walk and
an ordering test. A new post gets them from its concept figure, with nothing
extra to write. Without JavaScript the hooks stay hidden and the page is
complete. Measured lab data gets no sliders.

Reading history (`acs-reading` in local storage) stays in the reader's browser.
The privacy page describes it and has the button that clears it.

## Accessibility

Skip link, landmark regions, labelled controls, visible focus rings, live
regions where content actually changes, `prefers-reduced-motion` and
`forced-colors` support. `npm test` checks the ones that can be checked
statically.
