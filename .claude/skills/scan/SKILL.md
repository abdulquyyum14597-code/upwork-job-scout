---
name: scan
description: Scan Upwork job listings (read-only) using the filters in the open browser tab or given in chat, read each job's proposals/skills/description, and reply with a ranked shortlist with links. Use for "/scan", "find me jobs", "check upwork", "any good jobs".
---

# /scan [filters]

Read-only. Follow CLAUDE.md hard rules. Be quick.

1. **Load context:** `learnings.md`, `preferences.md` (whole file: what he told me plus the rules), and `node scripts/store.js examples 12` (his best- and worst-rated jobs with comments). Score new jobs by how much they resemble the liked and applied examples versus the disliked ones.
2. **Browser:** if `playwright-cli list` shows no `upwork` session, open it (see CLAUDE.md, Browser). If it lands on a login page, tell him to log in, then poll `playwright-cli -s=upwork tab-list` every 10 s (up to ~9 min, never reload or click) until the URL is no longer a login page, and continue the scan on your own without waiting for him to say so. Keep the browser open between scans.
3. **Daily auto-learn** (first scan of the day, when `data/profile-state.json`'s `checked` date isn't today): run learn-history steps 2–4 automatically. Read his profile header, then `/nx/proposals/`. Every proposal not yet in feedback (`store.js feedback-has`) is saved as `source: "applied"`, rating 8, and every new hire as 10. Tell him in one line what was added. He never has to report applications by hand.
4. **Source URL:**
   - No args: `playwright-cli -s=upwork tab-list` and use the current search URL (he set the filters in the window).
   - With args: turn the plain-English filters into params (see learnings.md, Upwork), merge them into the current or default search URL, and keep `sort=recency`. Put age limits ("last 2h") aside for step 6.
5. **List:** add `per_page=50` if it's missing, `goto` the URL, then `run-code --filename=scripts/extract-list.js --raw | node scripts/brief.js`, which drops already-seen jobs and prints one line per job. The tiles already carry the posted time, proposals tier, type and budget, level, client verified/spent/rating/country, skills and a 600-char description. If `challenge` is true, stop and report. Search window is the last ~15h (he wants 12–15h covered): if page 1's oldest tile is under ~12h, also fetch `&page=2` (2–4 s later). Ignore tiles older than 15h.
5b. **Keyword searches (trial since 2026-12-21, see learnings.md):** after the broad pages, run up to 2 extra searches, 1 page each. Use the same URL and filters plus one `q=<keyword>` (one focused keyword, never OR lists), picked from his profile and rotated between scans: computer vision, image processing, machine learning python, FastAPI, next.js, react, shopify, bigcommerce, wix, squarespace, QA tester, app testing. Pipe the broad and keyword briefs through `tee data/tmp/list-<name>.txt` so you can count how many keyword ids are NOT in the broad lists (unique). Treat unique jobs like any other tile (filter, score, deep-read). Log in learnings.md's trial table: keyword, tiles, unique, unique with score ≥5. Judge the trial after ~3 days (3+ scans): if keyword results mostly repeat the broad list (no unique job scoring ≥5), drop the keyword searches and tell him; if they add good unique jobs, keep them.
6. **Filter:** brief.js already dropped seen ids. Drop jobs older than any age limit he gave.
7. **Score 1–10, loosely,** from the tile data against preferences.md (likes, dislikes, rules) and the recent ratings. Drop only ≤3 and list those below the table (never in it) as `skipped: [title](https://www.upwork.com/jobs/~id) (reason), …`. Every skipped job he'd plausibly check gets a clickable title; bulk language/location/sales gigs can stay a plain count.
8. **Deep-read the shortlist:** for every job you will show (score ≥5; deep-read up to 15 so that ~10 survive, since he wants about 10 jobs per scan; fill with 4.5–5 scorers if needed): `goto` the job url, wait 2–4 s (random), then `run-code --filename=scripts/extract-job.js --raw`. This gives the full description, connects cost, interviews, invites and hires, and the client's hire rate and member-since date. Adjust the score using preferences.md's competition rules: proposals already high or rising, big budget or generous hourly rate, or interviewing/hired lowers it. Fresh (< 1h), or 6–7h old with a good hire rate and < 10 proposals, raises it. **Interviews:** drop any job with 1 or more interviews unless it is a very specific, very strong fit; if you keep one, flag the count in "Why". **Invites:** fewer is better, so lower the score as invites rise. If `challenge` is true, stop and report.
9. **Reply** with the shortlist, best first:

   | # | Score | Job | Posted | Budget | Proposals · interviews · invites | Client hire rate · spent | Skills match | Why |
   |---|---|---|---|---|---|---|---|---|
   | 1 | 8 | [Title](https://www.upwork.com/jobs/~id) | 35m ago | $50 fixed | 5 to 10 · 0 · 1 | 66% · $55K | Python, Pandas ✔ / Airflow ✘ | Niche, low competition; matches real-estate ML project |

   Then:
   `Rate them 1–10: 1:8 "great fit" 2:3.5 "too much competition" … (comment optional)`

10. **Save:** `node scripts/store.js seen-add <id,...>` for every job shown. Write the shortlist to `data/last-scan.json` with the Write tool (`[{n,id,title,url,skills,budget,type,score}]`) so `/rate` can map numbers to jobs.
11. **Cleanup:** `node scripts/cleanup.js`. Append one line to learnings.md's session log: date, filters, list and job page counts, anything that broke.
