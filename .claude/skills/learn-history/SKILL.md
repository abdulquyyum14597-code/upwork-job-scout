---
name: learn-history
description: Read Quyyum's own Upwork profile, work history and proposals (read-only) and turn them into preference signals. Use for "/learn-history", "learn from my profile", "my profile changed".
---

# /learn-history

`/scan` already does the recording part once a day. Use this when he wants it now, or when his profile changed.

1. `node scripts/fetch.js me force` reads his profile and proposals and records new applications (8), client replies (9) and hires (10).
2. If it recorded something or his title or rate changed, update the summary and Likes in `preferences.md`, and `profile.md` (status, completed jobs, skills).
3. Reply in 2-4 lines with what changed and what it teaches about his taste.
