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
5. **List:** `goto` the URL, then `run-code --filename=scripts/extract-list.js`. If the result has more than ~10 jobs and a page 2 is useful, fetch `&page=2`. Two list pages at most.
6. **Filter:** drop ids already in `data/seen.json` (`node scripts/store.js seen-has <id,...>` (prints the unseen ids)) and jobs older than any age limit he gave.
7. **Read jobs:** for each remaining job (cap 20): `goto` the job url, wait 2–4 s (random), then `run-code --filename=scripts/extract-job.js`. If you hit a challenge or login page, stop and report.
8. **Score 1–10, loosely,** against preferences.md (likes, dislikes, rules) and the recent ratings. Drop only ≤3 and list those on one line as `skipped: title (reason), …`.
9. **Reply** with the shortlist, best first:

   | # | Score | Job | Posted | Budget | Proposals | Skills match | Why |
   |---|---|---|---|---|---|---|---|
   | 1 | 8 | [Title](https://www.upwork.com/jobs/~id) | 35m ago | $50 fixed | 5 to 10 | Python, Pandas ✔ / Airflow ✘ | Matches real-estate ML project; small scoped task |

   Then:
   `Rate them: 1:5 "great fit" 2:1 "data entry" …  (5 great · 4 good · 3 okay · 2 bad · 1 very bad, comment optional)`

10. **Save:** `node scripts/store.js seen-add <id,...>` for every job shown. Write the shortlist to `data/last-scan.json` with the Write tool (`[{n,id,title,url,skills,budget,type,score}]`) so `/rate` can map numbers to jobs.
11. **Cleanup:** `node scripts/cleanup.js`. Append one line to learnings.md's session log: date, filters, list and job page counts, anything that broke.
