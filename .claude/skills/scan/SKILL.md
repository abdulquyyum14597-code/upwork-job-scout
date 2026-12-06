---
name: scan
description: Scan Upwork job listings (read-only) using the filters in the open browser tab or given in chat, read each job's proposals/skills/description, and reply with a ranked shortlist with links. Use for "/scan", "find me jobs", "check upwork", "any good jobs".
---

# /scan [filters]

Read-only. Follow CLAUDE.md hard rules. Be quick.

1. **Load context (cheap):** `learnings.md`, `preferences.md`, `Get-Content data/feedback.jsonl -Tail 10`.
2. **Browser:** if `playwright-cli list` shows no `upwork` session, open it (see CLAUDE.md, Browser). If it lands on a login page, ask him to log in and stop.
3. **Daily profile check:** if `data/profile-state.json` is missing or its `checked` date isn't today, follow step 2 of the learn-history skill (profile header only). If anything changed, tell him in one line and offer `/learn-history`.
4. **Source URL:**
   - No args: `playwright-cli -s=upwork tab-list` and use the current search URL (he set the filters in the window).
   - With args: turn the plain-English filters into params (see learnings.md, Upwork), merge them into the current or default search URL, and keep `sort=recency`. Put age limits ("last 2h") aside for step 6.
5. **List:** add `per_page=50` if it's missing, `goto` the URL, then `run-code --filename=scripts/extract-list.js --raw | node scripts/brief.js`, which drops already-seen jobs and prints one line per job. The tiles already carry the posted time, proposals tier, type and budget, level, client verified/spent/rating/country, skills and a 600-char description. If `challenge` is true, stop and report. Fetch `&page=2` only if he asked for a wide scan.
6. **Filter:** brief.js already dropped seen ids. Drop jobs older than any age limit he gave.
7. **Score 1–10, loosely,** from the tile data against preferences.md (likes, dislikes, rules) and the recent ratings. Drop only ≤3 and list those on one line as `skipped: title (reason), …`.
8. **Deep-read the top ones:** for jobs scoring ≥6 (cap 10): `goto` the job url, wait 2–4 s (random), then `run-code --filename=scripts/extract-job.js --raw`. This gives the full description, connects cost, interviews, invites and hires, and the client's hire rate and member-since date. Adjust the score: for example, already interviewing or hired lowers it, few connects raises it. If `challenge` is true, stop and report.
9. **Reply** with the shortlist, best first:

   | # | Score | Job | Posted | Budget | Proposals | Skills match | Why |
   |---|---|---|---|---|---|---|---|
   | 1 | 8 | [Title](https://www.upwork.com/jobs/~id) | 35m ago | $50 fixed | 5 to 10 | Python, Pandas ✔ / Airflow ✘ | Matches real-estate ML project; small scoped task |

   Then:
   `Rate them: 1:5 "great fit" 2:1 "data entry" …  (5 great · 4 good · 3 okay · 2 bad · 1 very bad, comment optional)`

10. **Save:** `node scripts/store.js seen-add <id,...>` for every job shown. Write the shortlist to `data/last-scan.json` with the Write tool (`[{n,id,title,url,skills,budget,type,score}]`) so `/rate` can map numbers to jobs.
11. **Cleanup:** `node scripts/cleanup.js`. Append one line to learnings.md's session log: date, filters, list and job page counts, anything that broke.
