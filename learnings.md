# Learnings (Claude's working notes)

Read this first every session. Append what worked or broke; delete notes that stop being true.
Keep it short: facts, not stories.

## Upwork
- RSS feeds ended Aug 2024; plain HTTP gets Cloudflare-blocked. Use the headed persistent browser.
- Search URL: `https://www.upwork.com/nx/search/jobs/?...`, multi-values comma-separated.
- Confirmed params (multiple scrapers): `q`, `sort=recency`, `t=0,1` (0 hourly, 1 fixed), `contractor_tier=1,2,3`,
  `client_hires=0|1-9|10-`, `amount=300-`, `hourly_rate=30-`, `payment_verified=1`, `page`.
- Unconfirmed (check in address bar, then move up): `proposals=0-4,5-9,10-14,15-19,20-49`, `duration_v3`,
  `workload`, `per_page=10|20|50`, `location`, `category2_uid`.
- Logged-in session needed for some filters (proposals, payment verified, client history) to apply.
- Job URL pattern: `https://www.upwork.com/jobs/~<id>` (id starts with `0`).

## Browser
- Mode in use: dedicated persistent profile (`-s=upwork --persistent --headed --browser=chrome`).
- Fallback if login keeps dropping: `playwright-cli attach --extension=chrome --session=upwork`.

## Selectors
- (fill in when extractors are built against the live DOM)

## Session log
- 2026-12-06: project created.
