---
name: rate
description: Record Quyyum's 1-5 ratings and comments on the last scan's jobs and update preferences.md so future scans learn his taste. Use for "/rate", or a reply like `1:5 "great" 3:2 "too vague"`, "2 and 4 are good", "skip 3 because...".
---

# /rate 1:5 "comment" 2:1 …

Scale: 5 great · 4 good · 3 okay · 2 bad · 1 very bad. Comments are optional, and free-text replies count too ("2 is great, 5 is data entry junk" means 2:5, 5:1 "data entry junk"). If the mapping is ambiguous, ask once.

1. Read `data/last-scan.json` to map each `#` to its job. If it's missing, ask him for the job link.
2. Append one JSON line per rating to `data/feedback.jsonl`:
   `{"id","title","url","skills":[],"budget","type","score":<scout score>,"rating":1-5,"comment","date":"YYYY-MM-DD","source":"scan"}`
   Use `node scripts/store.js feedback-add <file.json>` (write the array to `data/tmp/rate.json` first).
3. **Update `preferences.md`:**
   - Rating 4–5: add or strengthen the "Likes" entries (skills, job type, budget band, client type).
   - Rating 1–2: do the same under "Dislikes".
   - Comments are his stated reasons. Write them almost verbatim into the matching rule.
   - A pattern seen 2 or more times becomes a rule: `- rule (since YYYY-MM-DD, seen N×)`. Increase N when it shows up again.
   - Remove or soften a rule that the new ratings contradict.
   - When your scout score and his rating differ by 2 or more points (on a 1–5 vs 1–10 scale, i.e. score/2), add a "Scoring notes" line saying what you misjudged.
   - Keep the file under ~150 lines by merging similar rules.
4. Reply in 1–3 lines: what you learned and which rules changed. Do not commit preferences.md (it's gitignored).
