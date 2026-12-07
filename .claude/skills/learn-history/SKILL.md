---
name: learn-history
description: Read Quyyum's own Upwork profile, work history and proposals (read-only) and turn them into preference signals. Use for "/learn-history", "learn from my profile", "my profile changed", or when the daily profile check in /scan finds a change.
---

# /learn-history

Read-only. Visit only the pages below. Never open edit, settings or apply pages.

1. Load `preferences.md` and `profile.md` (this is the one skill that reads the full profile).
2. **Profile header:** `goto` the public profile URL stored in `data/profile-state.json` (`profileUrl`; it's also in learnings.md). If it's missing, `goto https://www.upwork.com/nx/find-work/` and run `extract-profile.js`, which returns `profileUrl` from the page's profile link. Then `goto` profileUrl and run `extract-profile.js` to get the title, rate, totals, skills and work history.
   - Compare the result with `data/profile-state.json`. Write the new state with `checked: <today>`.
   - If this was only the daily check from /scan and nothing changed, stop here.
3. **Proposals:** `goto https://www.upwork.com/nx/proposals/` (the list, not a proposal), then `extract-profile.js`. It returns the proposal titles, job links and statuses (submitted, active, archived, hired, declined).
4. **Signals:** for each past job or proposal that isn't already in feedback.jsonl (check with `node scripts/store.js feedback-has <id,...>` (prints the ids not yet rated)), add a row with `source: "history"`:
   - hired or completed job: rating 10;
   - proposal he submitted: rating 8;
   - declined or withdrawn: ask him before rating it 3. Don't assume.
5. Update `profile.md` (Upwork status, completed jobs, skills) and the profile summary in `preferences.md`. Merge rules the same way the rate skill does.
6. Reply in 2–4 lines with what changed and what was learned. Run `node scripts/cleanup.js`.
