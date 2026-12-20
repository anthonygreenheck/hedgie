# Roadmap

Current priorities for Hedgie, maintained by the Product Manager role. Newest priorities at the top.

## Shipped (2026-12-01, date picker opens in Chrome)

- **The calendar opens when you tap 📅.** The chip was a button that opened a hidden 1px input through `showPicker()`, which Chrome could refuse, so nothing happened. The chip is now the date input itself, laid invisibly over the glyph, so a tap opens the native calendar directly. Desktop Chrome, which only opens from its own small icon, is asked explicitly on click.
- **Saved filters can no longer leave the app looking broken.** A date picked yesterday was restored as-is, which emptied the event list and replaced the weather card with a "no forecast" note. A pick now only survives while it is today or later; otherwise the default range comes back. "Pick a date" with no date, and saved values the dropdowns no longer offer, also fall back to the defaults instead of silently meaning "whole month". Past days can't be picked.
- The data load now starts on DOMContentLoaded, after the `lib/forecast.js` module has run, so the date helpers it exposes are always defined first.
- **"Another date…" in the When dropdown.** Once a date was picked its option read "Dec 5", and choosing it again fired no change, so the dropdown could not reopen the calendar. The new option appears only after a date is picked.

## Shipped (2026-12-01, weather card follows the date)

- **The top weather card now shows the day you are planning.** Today, Tomorrow and a picked date each redraw the card with that day's forecast (its high, condition, rain chance and indoor/outdoor verdict), label it ("Tomorrow, Wednesday, Dec 2"), and link to that day on weather.com. Spans like "This week" and the Activities tab stay on today. A picked date past the 7-day forecast gets a plain "no forecast yet" note rather than today's weather under the wrong date.

## Shipped (2026-12-01, code audit)

- **Finished events no longer show.** "This month" has no date window, and the source keeps a month's past events, so on Dec 1 it listed 56 finished November events. Any event whose last date is before today is now dropped.
- **Gemini tags are now used.** Events the audit marks `kid_suitable: false` (bar crawls, adult shows) are hidden. A time read off the event's own page fills in when the listing has none. The one-line reason shows as the description. All of this is display only: filters still run on the scraped facts.
- **Tags survive a failed audit.** The daily scrape used to wipe every tag before Gemini ran. It now carries the last tags forward, so a failed or skipped run leaves yesterday's answers in place instead of none. Tested.
- **One broken data file no longer blanks the page.** Places and events load independently.
- **`/status` shows the Gemini audit**: how old it is, the model, calls last run, tagged count, and how many events were hidden. Values from the pipeline are now HTML-escaped.
- Places with no known distance are kept under a distance filter, the same rule events follow. Removed some duplicate CSS.

## Shipped (2026-11-30 to 12-01)

Thirty-plus PRs across two sessions. The app went from a list of scraped events to a filtered, two-mode planner.

- **Places** — 35 curated spots with conditional weather and season rules, so there is an answer on an ordinary day.
- **Events vs Activities** — a segmented control, not one mixed list. Events lead because they are what is actually happening; places are the fallback.
- **Filters** — when, time of day, type carousel, free/paid, distance (15 miles by default), and a live "⚡ Now".
- **Event times** parsed out of the source's date text, with fleeting events flagged (`today only`, `ends soon`).
- **Hourly weather** for Today and Tomorrow, matched to the real date rather than whatever is first in the file.
- **iOS design pass** — system palette, inset grouped list, whole-row tap targets.
- **Skeleton loading** — cumulative layout shift from 0.1167 to under 0.08.
- **Daily event refresh** instead of monthly, with cadence-aware staleness on `/status`.
- **Multi-source pipeline** — source adapters plus merge and dedupe, with the repo's first tests in CI.

Removed again after trying them: swipe gestures, the age filter, the indoor/outdoor filter.

## Next up

- **Evergreen places need more coverage.** 35 is enough to prove the model, not enough for a whole city. Eastside and north-end gaps are the obvious holes.
- **The custom SVG map.** Still unbuilt. Places now carry distance and neighbourhood, so the data is ready for pins.
- **Tagging quality.** Age ranges and conditional rules were assigned by hand in one pass and have never been checked against reality.
- **Usage signals.** Nothing is measured, so ranking is a guess. Worth deciding whether any measurement is wanted at all, given the no-third-party-services bias.

## Blocked

- **The three scheduled team workflows** (research sync, build sprint, monthly retro) have failed every run since September with `401 OAuth access token is invalid`. The repo wiring is correct and verified; the token value is rejected. Until that is fixed the self-improvement loop does not run, and all work is manual.

## Shipped

- **2026-12-01 — Fixed the Pages deploy; both lists now always show in full (#45).** `upload-pages-artifact@v3` used the retired v3 artifact backend, so `deploy-pages@v4` found 0 artifacts. Every step passed except the last one. An earlier re-run that happened to succeed had been written off as a one-off, and the bug kept the hours from #44 off the site. Bumped to `@v4`. Separately, the show-more button is gone, so all events and activities render. Deploys have succeeded since then.
- **2026-12-01 — A picked date now shows the hourly forecast, not just a daily card.** Only "Today" and "Tomorrow" got the hourly strip; a specific calendar pick fell straight to a single daily high/low card even when hourly data for that day existed. `hoursForDate` moved to `src/lib/forecast.js` (first unit-tested frontend logic — `scripts/test-forecast.mjs`) and is now reused for the picked-date case too; a pick outside the forecast's hourly reach still falls back to the daily card.
- **2026-12-01 — Fixed: picking "Pick a date…" from the dropdown did nothing in Chrome.** Choosing that option directly (instead of tapping the 📅 button) set the filter to `pick` but never gave the hidden date input a value or opened the native calendar, so there was no way to actually pick a date. The `date-filter` change handler now opens the picker itself.
- **2026-11-30 — The site is live.** GitHub Pages was never enabled, so `deploy.yml` had failed every day since at least Nov 26. Repo made public, Pages enabled with the Actions build source, first successful deploy. <https://anthonygreenheck.github.io/hedgie/>
- **2026-09-09 — Team automation scaffolding.** `CLAUDE.md`, three scheduled workflows, `ci-checks.yml`, starter docs.
