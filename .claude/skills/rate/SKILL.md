---
name: rate
description: Record Quyyum's 1-10 ratings and comments on a scan's jobs and update preferences.md so future scans learn his taste. Use for "/rate", or a reply like `1:8 "great" 3:4 "too much competition"`, `morning 1:8 2:4`, "2 and 4 are good", "skip 3 because...", "I applied to 2".
---

# /rate [morning|evening|night] 1:8 "comment" 2:3.5 …

Scale 1-10, the same as the scout score. "3 to 4" is 3.5. Free text counts too: "2 is great, 5 is data entry junk" is 2:9, 5:1. If the mapping is ambiguous, ask once.

1. **Find the shortlist:** `node scripts/store.js scans` lists them as `date-time-slot.json`. Use the slot or day he names, otherwise the newest one. Read that file in `data/scans/` to map each `#` to its job.
2. **Record:** write `[{"id","rating","comment"}]` to `data/tmp/rate.json` and run `node scripts/store.js feedback-add data/tmp/rate.json`. Title, skills, budget, your score and the date are filled in from the shortlist.
   - Unrated jobs in a batch he did rate mean he agrees: record `rating` = your score, comment "agreed with scout score". A batch he never answered is not a signal, so record nothing.
   - "I applied to #2": `"source":"applied"`, rating 9 (8 if it was only okay). Hired: `"source":"hired"`, rating 10. The newest row for a job wins.
3. **Learn:**
   - `preferences-log.md`: a dated bullet per point he made, condensed, in his words.
   - `preferences.md`: update the rule each point supports or contradicts. Rating 7+ feeds Likes, 4 or less feeds Dislikes. A pattern seen twice becomes `- rule (since YYYY-MM-DD, seen N×)`. Raise N when it repeats, rewrite or delete a rule the new ratings contradict, and merge duplicates.
   - Don't write scoring-bias notes. `store.js examples` computes the bias and the biggest misses from the ratings.
4. **Reply** in 1-3 lines: what you learned and which rules changed. Never commit the preferences files.
