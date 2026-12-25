# Learnings (Claude's working notes)

Read this first every session. Append what worked or broke; delete notes that stop being true.
Keep it short: facts, not stories.

## Upwork
- RSS feeds ended Aug 2024; plain HTTP gets Cloudflare-blocked. Use the headed persistent browser.
- Search URL: `https://www.upwork.com/nx/search/jobs/?...`, multi-values comma-separated.
- Confirmed params (multiple scrapers): `q`, `sort=recency`, `t=0,1` (0 hourly, 1 fixed), `contractor_tier=1,2,3`,
  `client_hires=0|1-9|10-`, `amount=300-`, `hourly_rate=30-`, `payment_verified=1`, `page`.
- Confirmed live 2026-12-06: `per_page=50`, `t=0`, `proposals=0-4,5-9` (tiles showed "Fewer than 5", "5 to 10"),
  `payment_verified=1`.
- Unconfirmed (check in address bar, then move up): `proposals=10-14,15-19,20-49`, `duration_v3`, `workload`,
  `location`, `category2_uid`.
- Search tiles already include proposals tier, skills, description and client info, so job pages are only needed for
  connects, interviews, invites, hires and client hire rate.
- His public profile: `https://www.upwork.com/freelancers/~010cfa5cce7fd8ac6a`. Do NOT use `/freelancers/settings/profile`
  (settings page).
- Proposals: `/nx/proposals/` (offers, invites, active, submitted) and `/nx/proposals/archived` (10 per page, 30 total
  on 2026-12-06). Archived pagination is click-only (`?page=`/`?pageNumber=` are ignored), so only the newest 10 are
  readable. Each item links to `/nx/proposals/<id>`, which is a view-only page; don't open it.
- Category param `category2_uid` (confirmed 2026-12-07): Web, Mobile & Software Dev = 531770282580668418; 531770282580668416 showed as Admin Support. Data Science & Analytics = 531770282580668420, IT & Networking = 531770282580668419 (all four confirmed 2026-12-07).
- His standard search: `?category2_uid=531770282580668420,531770282580668418,531770282580668419,531770282580668416&contractor_tier=1,2&proposals=0-4,5-9&sort=recency&per_page=50` (3,265 jobs on 2026-12-07). Verify with `scripts/extract-filters.js` (it reads the category label).
- When logged out, Upwork silently strips `payment_verified` and `proposals` from the URL. If those vanish, check the login first.
- Logged-in session needed for some filters (proposals, payment verified, client history) to apply.
- Job URL pattern: `https://www.upwork.com/jobs/~<id>` (id starts with `0`).

## Browser
- Mode in use: dedicated persistent profile (`-s=upwork --persistent --headed --browser=chrome`).
- Login dropped 2026-12-07 overnight and again 2026-12-08 when the browser was reopened (it had closed between scans; reopen showed 0 jobs and the `proposals` param stripped). Ask him to tick "Keep me logged in". Drops are normal: Upwork logs out after long inactivity (he confirmed 2026-12-09). Just ask him to log in; no fallback needed.
- Fallback if login keeps dropping: `playwright-cli attach --extension=chrome --session=upwork`.

## Selectors
- Search tile: `article[data-test="JobTile"]`; title link `a[data-test*="job-tile-title-link"]` (href has `~<id>`);
  `[data-test=job-pubilshed-date]` (typo is Upwork's), `proposals-tier`, `job-type-label`, `experience-level`,
  `is-fixed-price`, `duration-label`, `payment-verified .is-verified`, `total-spent`, `total-feedback`, `location`,
  `token` (skills), `JobDescription`.
- Job page: `[data-test=Description]`, `[data-test=about-client-container]`,
  `[data-test=proposals-insights-v2-job-activity-section]` (proposals, invites, interviews, hires); connects via the
  "Send a proposal for: N Connects" text; `h4` holds the title.
- Proposals list: `[data-qa^="item"]` (data-qa, not data-test); group heading is `h2-h4` in the section's parent.
- Profile: headings give the title and section names; skills `.air3-token`; stats come from a regex on
  "Total earnings/jobs/hours".
- run-code files must be a single function expression (`async page => …`); no require/process.

## Session log
- 2026-12-06: project created.
- 2026-12-06: extractors built against the live DOM, plus the first /learn-history: 19 history signals (3 hired, 16 applied) and profile-state saved. About 14 page loads, no challenges.
- 2026-12-06: first test scan with a broad `q=(a OR b OR …)` query. Upwork's OR matching is very loose (it returned copywriting, mystery shopping and so on), so prefer his browser filters or 1–2 focused keywords. 1 list page plus 5 job pages, no challenges. Fixed `posted` picking up "·Proposals" text. Job pages are worth it: one job's proposals went from 5–10 to 15–20 between the list load and the job page.
- 2026-12-07: switched ratings to a 1–10 scale (history converted ×2). Shortlisted jobs are always deep-read so the client hire rate can be shown.
- 2026-12-07: logged in again, standard search with filters confirmed. 1 list page plus 10 job pages, no challenges. About half of the 50 tiles were locked to a location or language (native speaker, site visit, "US only"); skip those on sight. Proposal tiers move fast: n8n went 10–15 to 15–20 in minutes, and Twilio had 6 interviews in 25 minutes.
- 2026-12-08: daily auto-learn (profile unchanged, no new proposals) + standard search. 1 list page + 11 job pages, no challenges. ~30 of 46 tiles were language/location/on-site gigs. Ski map had 21 invites, crypto OSINT 16 (both <5 proposals; invites hide competition).
- 2026-12-08 (scan 2): standard search after re-login. 2 list pages + 15 job pages, no challenges. Interview/hire filter cut hard: 7 of 15 deep-read jobs already had interviews (1-3) or a hire. Page 2 is 5-14h old (he now wants it scanned anyway, 2026-12-13).
- 2026-12-08 (scan 3): 1 list page + 6 job pages, no challenges. Only ~10 new jobs 40 min after the previous scan; rescans closer than ~1h give thin results.
- 2026-12-09: login had expired (inactivity, normal); he re-logged. Daily auto-learn: HubSpot test is now a hire (recorded 10), skills added HubSpot/Manual & Beta Testing, no new proposals. Standard search: 1 list page + 11 job pages, no challenges. ~35 of 50 tiles were language/location/on-site/vague. Honduras tester had 5 interviews + 13 invites at 3h. extract-job output is long; pipe it through a field picker instead of head -c.
- 2026-12-09 (scan 2, "gimme 10 jobs"): standard search, 1 list page + 14 job pages, no challenges. Few strong fits; filled 10 with 4-5 scorers. Windows tester had 30 invites + 4 interviews (US/CA/MX only).
- 2026-12-11: login had expired again (inactivity); he re-logged. Daily auto-learn: rate $10→$8/hr, gold VA proposal moved to Active, nothing new to record. Standard search: 1 list page + 10 job pages, no challenges. ~30 of 50 tiles language/location/VA-sales. Desktop tester again US/CA-only with 10 invites.
- 2026-12-11 (scan 2): standard search 1h after scan 1, 1 list page + 5 job pages, no challenges. Only ~15 new tiles; skipped jobs from the last scan reappear because only shown jobs are marked seen.
- 2026-12-13: login expired again (inactivity); he re-logged. Daily auto-learn: title now ends "| Shopify" (was Big Commerce); eBay researcher moved to Submitted, recorded as applied 8. Proposal ids (/nx/proposals/<id>) differ from job ids, so feedback-has always says new; match by title. Standard search: 1 list page + 9 job pages, no challenges. Same client (361 jobs, 96%) posted Squarespace + eBay jobs, and both had 1 invite + 1 interview within 20 min.
- 2026-12-14: first 15h-window scan. Daily auto-learn: no changes. Standard search: 2 list pages (page 2 reached ~15h, 'yesterday' tiles) + 17 job pages, no challenges. Only 7 of 17 survived: 9 had interviews, a hire or a <30% hire-rate client. Job pages for 'yesterday' jobs return an empty posted field. A deep-read loop plus an inline node -e with regex escapes got blocked by the rm safety check; use a separate picker script instead.
- 2026-12-14 (scan 2): ~2h after scan 1. 1 list page (the 'yesterday' tiles below the fresh ones had all been reviewed in scan 1, so page 2 was skipped) + 10 job pages, no challenges. 4 of 10 dropped for interviews/invites.
- 2026-12-14/15 (scan 3): browser had closed; reopen stripped proposals= (logged out), he re-logged. 2 list pages + 15 job pages, no challenge, but the login dropped again ~8 pages in (around midnight): job URLs redirected to public /freelance-jobs/apply/... pages and extract-job returned 'OUTCOMES' or 'page closed' errors. Treat a title of 'OUTCOMES' or an empty activity field as logged out and stop.
- 2026-12-15: re-logged after midnight drop. Daily auto-learn: profile unchanged; 3 new proposals from 12-14 (Health & Beauty research, NZ history site, puzzle game review) recorded as applied 8. 1 list page (only 1 new tile ~10 min after scan 3) + 8 job pages (the 7 the logout cut off + 1 new), no challenges.
- 2026-12-16: login expired (inactivity); he re-logged. Daily auto-learn: 2 new proposals from 12-15 (Sarah J. Maas beta readers, Substack homepage refresh) recorded as applied 8. Standard search: 2 list pages (100 tiles, all 'yesterday' or newer) + 15 job pages, no challenges. 6 of 15 dropped for interviews/hire/20 invites. brief.js reported 0 seen on both pages. The scratchpad pick.js had been wiped; rewrote it.
- 2026-12-16 (scan 2): browser had closed again and reopened logged out (2nd drop today); he re-logged. 2 list pages (page 2 reached ~11h) + 14 job pages, no challenges. 4 of 14 dropped (1 hire, 1 interview ×2, 30 invites). Login drops track browser closes: keep the session open between scans.
- 2026-12-20: browser had closed (4 days since last scan); reopened logged out, he re-logged. Daily auto-learn: 3 new proposals from 12-19/20 (Python/Playwright betting bot, Manual Game Tester, YouTube game haters) recorded as applied 8. Standard search: first extract-list right after goto returned 0 jobs (page not rendered yet); sleeping ~4 s and re-running worked. 1 list page (oldest tile 13h, page 2 skipped) + 13 job pages, no challenges. Very few tech jobs in the 50 tiles (~6); ~30 were VA/survey/language/location gigs. After asking him to log in, poll `playwright-cli tab-list` every 10 s until the login URL is gone, then continue without being told.
- 2026-12-21: asked to scan 13-20h: 2 list pages (page 2 reached 2-day-old tiles; tiles say 'yesterday' so use id order) + 13 job pages, no challenges. Nothing strong: 8 of 13 had interviews/invites/hires, a location lock or a 0%-hire client. One job page returned empty fields (job removed/private).
- 2026-12-21 (scan 2): browser had closed; reopened logged out, he re-logged (auto-detect poll worked). Daily auto-learn: 1 new proposal (Christmas card site) + 1 new completed hire (AI model feedback session, 5.0). 2 broad list pages (reached ~14h) + 2 keyword pages + 20 job pages, no challenges. 13 of 20 deep-read jobs dropped (interviews, hires, 46 invites, 0%-hire clients, needs own tools). Only 7 shown.
- 2026-12-25: browser had closed; reopened logged out, he re-logged (auto-detect poll worked). Daily auto-learn: 2 new proposals from 12-23 (RealDash UI skin, HubSpot integration test) recorded as applied 8. Standard search: 2 broad list pages (reached ~1 day) + 2 keyword pages + 13 job pages, no challenges. Holiday-thin: most tiles were language/location/recording gigs. 9 of 13 deep-read jobs dropped (interviews, hires, 24 invites, low hire rates). Only 4 shown.

## Keyword-search trial (started 2026-12-21, judge ~2026-12-24)
He asked for keyword searches from his profile skills on top of the broad filtered search. Keep them only if they bring unique jobs (not in the broad list) that score >=5. Log each scan below: keyword | tiles | unique | unique >=5.
- 2026-12-21 scan 2: computer vision | 14 | 14 | 0 (only 1 tile within 20h; rest 1 day to 2 months old) ; shopify | 44 | 42 | 0 (2 within 20h; the rest days-weeks old, many office-furniture reposts). With proposals=0-9 the keyword pages reach far back in time, so "unique" is mostly stale jobs.
- 2026-12-25 (2nd trial scan): react | 20 | 18 | 0 (none within a day) ; app testing | 50 | 40 | 0 (5 within ~a day: phone-recording gigs, a $5 Shopify repost, a US-only beta). Running total: 4 keywords, 0 good unique jobs. One more scan, then drop if still 0.
