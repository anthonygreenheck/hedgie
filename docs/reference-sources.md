# Reference Sources

Candidate and in-use sources for Seattle events and evergreen places, maintained by the Data Scientist role.

## In use

- **events12.com/seattle** — monthly roundup, scraped by `scripts/scrape-events.js`. One static page, facts only (no description text, for copyright). Currently the only event source.
  - **Coverage: thin.** 134 events for a whole month, heavily weighted to downtown and seasonal runs. In December nearly every listing is a Christmas display.
  - **Times: 38% (51/134).** The index page lists a time for some events and not others.
  - **No age, no indoor/outdoor, no structured cost.**

## Evaluated 2026-11-30

### ParentMap — strongest candidate by a wide margin

`https://www.parentmap.com/wp-json/tribe/events/v1/events`

A standard WordPress "The Events Calendar" REST API, open and unauthenticated. Verified working.

- **4,039 events** in the index; **156 for Dec 1–2 alone** — more in two days than events12 carries in a month.
- **Exact start and end datetimes on every event.** This alone would close the 62% missing-time gap.
- Structured `cost` / `cost_details` (`"Free"` observed), full `venue` object with `address`, `city`, `state`, `zip`, `website`, `phone`.
- `categories` (7 total: Education + Learning, Arts + Culture, Play + Recreation, Festivals + Community, Seasonal + Holiday, Parent + Caregiver, Inclusive + Sensory Friendly), `description`, `excerpt`, `image`, `is_virtual`.
- Date filtering works: `?start_date=&end_date=`. Pagination via `per_page`/`page`.
- Editorially kid-focused — it is a parenting publication, so the signal-to-noise ratio is far better than a general listings site.
- Covers Seattle, Bellevue, Everett, Kent, Tacoma, Olympia. Venue `city` makes geographic filtering possible.

**Gaps and cautions:**

- **No age field in the API.** The website filters by age (Baby, Toddlers + Preschoolers, Elementary…) but `tags` and `custom_fields` came back empty on sampled events; the taxonomy is not exposed through this endpoint. Age would still have to be inferred.
- **`robots.txt` blocks `CCBot` and `GPTBot` with `Disallow: /`.** No rule covers `/wp-json/` and no `Crawl-delay` is set, but blocking AI crawlers is a clear signal about how the publisher views automated reuse.
- **Republishing permission is unresolved.** An open endpoint is not a licence. ParentMap is a commercial publication and its curated calendar is editorial product. Individual facts are not copyrightable, but wholesale reuse of a curated database is a different question.
- **Action before use: email `calendar@parentmap.com`** and ask. A personal, non-commercial hobby app that links back to their event pages is a reasonable ask, and asking costs nothing. Do not ship it unanswered.

### Seattle Public Library (BiblioCommons) — best content fit, needs work

`https://gateway.bibliocommons.com/v2/libraries/seattle/events` → **403 Forbidden** unauthenticated.

Story times are close to ideal Hedgie content: free, explicitly for young children, indoors, spread across every neighbourhood, and recurring on a predictable schedule. The BiblioCommons SPA consumes a JSON gateway that rejects plain requests; it likely needs specific headers or a session. Worth a focused attempt — this is the highest-value *content* even though ParentMap is the easiest *access*.

### Seattle's Child — no feed found

Runs WordPress with Events Calendar Pro, but `/wp-json/tribe/events/v1/events` returns 404 and `/events/feed/` returns HTML. The REST API appears disabled. Would require HTML scraping, i.e. the same fragility as events12 for a second time.

### City of Seattle Open Data — cleanest licence, wrong content

`https://data.seattle.gov/resource/dm95-f8w5.json` (Special Events Permits, Socrata)

Genuinely open data with an unambiguous licence and a real API — legally the safest option by far. But the content is **permits**, not outings: the first records returned are things like "Red Carpet Valet — Queen Anne Manor", and sampled records date from 2019. Street festivals do appear in this dataset, so it may be worth a filtered pass later, but it cannot carry the app.

### Trumba-hosted venue calendars — checked, did not pan out

Trumba publishes `.json`, `.ics`, `.rss` and `.csv` feeds from any hosted calendar by appending the extension, and feeds exist precisely to be syndicated — which would have sidestepped the permission question entirely.

**But the obvious Seattle venues do not appear to use it.** Searching for Trumba-hosted calendars at Seattle Center, Woodland Park Zoo and the major museums turned up nothing, and Seattle Center's own calendar exposes no feed URL, no recognisable platform and no API in its markup. Visit Seattle has no WordPress REST API either (404).

This was previously listed here as the recommended next step. It is not — the clean, permission-free path does not exist for this city's venues, at least not via Trumba. Individual venue calendars would have to be scraped one at a time, each as fragile as events12.

### Aggregators — not recommended

`allevents.in`, `seattle-wa.events`: mostly ticketed commercial shows (one listing averaged $184), weak kid filtering, and aggregator sites are generally hostile to scraping. Low signal for a free-outing tool.

## Conclusion

The event thinness is a **sourcing** problem, not a UI one, and ParentMap would fix most of it in one step — particularly event times, which no amount of frontend work can invent. The blocker is permission, not technology.

There is no permission-free shortcut. The realistic options are:

1. **Email ParentMap and ask.** By far the best data, and one unanswered question stands between us and it.
2. **Write more HTML scrapers** (Seattle's Child, individual venues), accepting the same brittleness events12 already has, for worse data than ParentMap would give.
3. **Solve BiblioCommons' 403** for library story times — narrow but excellent content, and a public library is the least likely of anyone to object.

Whichever is chosen, a second source needs merge-and-deduplicate plumbing, since any two sources will list the same festival. That work is source-agnostic and could be built before the choice is made.

Age remains unavailable from every source examined and would have to be inferred regardless.
