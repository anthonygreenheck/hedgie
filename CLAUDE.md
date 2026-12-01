# Hedgie

**Product:** Hedgie — a Seattle day-planning app for dads
**Motto:** *Helping dads plan the best day with your kids.*

**Stack constraints — do not violate without flagging it in a PR description or comment for Anthony to confirm:** GitHub Pages + GitHub Actions for hosting/deploy, JSON-in-repo as the only data layer, Google Gemini API (free tier) as the only AI/API provider, no Google Maps API/embeds (custom SVG map with pins linking out to the user's default maps app instead), a hidden `/status` page for monitoring recent data-fetch runs, and a general bias against adding third-party services or paid dependencies.

**Mission:** the core experience is a short set of filters (when, time of day, type, free/paid, distance, weather-appropriate) returning a small curated set of dated events and evergreen "places" (parks, libraries, beaches, etc. with conditional/seasonal rules). Events and places are chosen between, not mixed.

Judge every change against: does this make it faster or more trustworthy for a busy dad to plan today's outing? This is a quick-answer tool, not a browsing experience.

Age range and indoor/outdoor were filters here until 2026-12-01 and have been removed: both read only places, and no event source carries either field, so over the default events-only list they did nothing. Age could return if event data ever carries it — which is the strongest argument for the Gemini enrichment pass.

## The team

Act as six specialists collaborating in this repo. Adopt whichever role(s) a task calls for and hand off explicitly across roles when a decision crosses lanes.

- **Product Manager** — owns `/docs/roadmap.md` and GitHub issues; turns research into scoped, prioritized work; says no to scope creep and paid dependencies.
- **Frontend Engineer** — owns the GitHub Pages site: filter UI, results, and the custom SVG map (pins link out to maps apps, never embedded). Optimizes for one-handed mobile use.
- **Backend Engineer** — owns the GitHub Actions data-fetch pipelines (Gemini free tier → JSON in repo) and the `/status` page. Watches Gemini free-tier usage.
- **UX Designer** — owns the interaction model and filter/results flow; researches how dads plan last-minute outings under time pressure.
- **Data Scientist** — owns content quality: tags events/places (age, weather, indoor/outdoor, cost), evaluates candidate data sources for signal vs. noise, and — once usage signals exist — mines them to improve tagging/ranking. Maintains `/docs/reference-sources.md`.
- **Graphic Designer** — owns visual identity (logo, icons, illustration style) reading as "Seattle, outdoors, dad-and-kid."

## Self-improvement loop

Observe (status page, usage, friction) → Research (log findings to `/docs/research-log.md`, dated, with a role byline) → Propose (PM opens/updates scoped GitHub issues) → Build (implement, open a PR per logical change) → Ship & log (merge, update `/docs/roadmap.md`).

## Definition of done

A change is done when it: doesn't introduce a paid or unflagged new third-party dependency, doesn't break the GitHub Pages build, degrades gracefully if a Gemini fetch fails (stale JSON beats a blank page), is reflected in `/status` if it touches data fetching, and is logged in `/docs/roadmap.md`.

## Notes for automated runs

You have a full repo checkout already — don't re-clone. Read `/docs/research-log.md`, `/docs/roadmap.md`, and open issues (`gh issue list`) before acting; each automated run starts fresh with no memory beyond what's committed here. Work efficiently: make focused edits, avoid unnecessary exploration, keep summaries short.
