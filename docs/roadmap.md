# Roadmap

Current priorities for Hedgie, maintained by the Product Manager role. Newest priorities at the top.

## In review (2026-11-30)

Seven stacked PRs from one working session, all branched in order — review from the bottom up.

| PR | Change | Role |
|---|---|---|
| #1 | Curated places + forecast follows the date filter + "Seattle" in the header | Frontend / Data Science |
| #2 | Age, cost, setting and distance filters for places | Frontend / UX |
| #3 | Plain-language data age, cadence-aware staleness flags | Backend / UX |
| #4 | Nearest-first places, closest six, 44px tap targets | UX |
| #5 | The hidden `/status` page | Backend |
| #6 | Nearest-first events, closest six, distance cap | UX |
| #7 | Place links open the device's own maps app | Frontend |

The through-line is the mission test — faster and more trustworthy for a busy dad planning today. Before this session the app answered "what dated events exist this month"; after it, it answers "what should we do today" and says how much to trust the answer.

## Next up

- **Evergreen places need more coverage.** 35 is enough to prove the model, not enough for a whole city. Eastside and north-end gaps are the obvious holes.
- **The custom SVG map.** Still unbuilt. Places now carry distance and neighbourhood, so the data is ready for pins.
- **Tagging quality.** Age ranges and conditional rules were assigned by hand in one pass and have never been checked against reality.
- **Usage signals.** Nothing is measured, so ranking is a guess. Worth deciding whether any measurement is wanted at all, given the no-third-party-services bias.

## Blocked

- **The three scheduled team workflows** (research sync, build sprint, monthly retro) have failed every run since September with `401 OAuth access token is invalid`. The repo wiring is correct and verified; the token value is rejected. Until that is fixed the self-improvement loop does not run, and all work is manual.

## Shipped

- **2026-11-30 — The site is live.** GitHub Pages was never enabled, so `deploy.yml` had failed every day since at least Nov 26. Repo made public, Pages enabled with the Actions build source, first successful deploy. <https://anthonygreenheck.github.io/hedgie/>
- **2026-09-09 — Team automation scaffolding.** `CLAUDE.md`, three scheduled workflows, `ci-checks.yml`, starter docs.
