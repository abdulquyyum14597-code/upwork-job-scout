# Learnings (Claude's working notes)

Facts about Upwork's pages, for fixing an extractor or building filters. Delete notes that stop being true. No session diary: ratings live in `data/`, history in git.

## Search
- URL: `https://www.upwork.com/nx/search/jobs/?...`, multi-values comma-separated. The standard search is `DEFAULTS` in `scripts/fetch.js`.
- Confirmed: `q`, `sort=recency`, `page`, `per_page=50`, `t=0,1` (hourly, fixed), `contractor_tier=1,2,3`, `client_hires=0|1-9|10-`, `amount=300-`, `hourly_rate=30-`, `payment_verified=1`, `proposals=0-4,5-9`.
- Unconfirmed: `proposals=10-14,15-19,20-49`, `duration_v3`, `workload`, `location`.
- `category2_uid`: Web, Mobile & Software Dev 531770282580668418; Data Science & Analytics 531770282580668420; IT & Networking 531770282580668419; Admin Support 531770282580668416.
- `q` with OR lists matches very loosely. Use one focused keyword.
- Keyword searches on top of the standard search were tried on 2026-12-21 and 2026-12-25 (computer vision, shopify, react, app testing): no unique job worth showing, because the keyword pages reach back days or weeks. Dropped. `list "q=..."` still works when he asks for one.
- The page sometimes renders late and returns 0 jobs at first; `fetch.js` waits and reads again.
- RSS ended in August 2024, and plain HTTP gets blocked by Cloudflare.

## Login
- Logged out, Upwork silently strips `proposals` and `payment_verified` from the URL, and job pages redirect or show the title "OUTCOMES". `fetch.js` treats these as logged out.
- The scout window logs out when its browser closes, and after long inactivity. The old SessionEnd hook closed it after every session; removed 2026-12-26.
- Everyday Chrome (2026-12-26): `/nx/find-work/` hung twice, search and job pages load. If the scout's tab is closed or lost, Playwright silently gives it a blank one, so `about:blank` means a lost tab; `fetch.js` reopens the page once.

## Selectors
- Search tile: `article[data-test="JobTile"]`; title link `a[data-test*="job-tile-title-link"]` (href has `~<id>`); `job-pubilshed-date` (typo is Upwork's). "Yesterday" means before midnight, even for a 1-hour-old job, so `fetch.js` reads the age from the job id.
- Job page: `[data-test=Description]`, `[data-test=about-client-container]`, `[data-test=proposals-insights-v2-job-activity-section]` (proposals, invites, interviews, hires), `h4` is the title. A removed or private job has no activity section.
- Proposals list: `[data-qa^="item"]` (data-qa, not data-test). Proposal ids differ from job ids, so `store.js` matches them by title. `/nx/proposals/archived` pages only by clicking.
- `scripts/extract-*.js` must each be a single function expression (`async page => …`), with no require or process.

## Upwork patterns
- Proposal counts can triple within an hour or two of the listing, so the job page count beats the tile.
- About 30-40 of every 50 tiles are locked to a language or location, or are VA, sales or recording gigs.
