# Upwork Job Scout

**A read-only Upwork job scout that learns which jobs I actually want, from my own ratings and my Upwork history.**

I was spending too much time scrolling the Upwork feed, opening jobs one by one, and checking proposal counts and client history before deciding whether a job was worth my connects. This project does that first pass for me. It reads the filtered search results, opens the promising jobs, ranks them against my skills and past choices, and hands me a short list with links. I make the final call and write every proposal myself.

The more I rate its picks, the better it gets.

---

## How it works

```
 ┌────────────────────┐   ┌──────────────────────┐   ┌──────────────────────┐
 │ 1. Filters         │──▶│ 2. Extract (read-only)│──▶│ 3. Score & rank      │
 │ set in the browser │   │ search tiles → JSON   │   │ profile + learned    │
 │ or typed in chat   │   │ top jobs → details    │   │ preferences + recent │
 └────────────────────┘   └──────────────────────┘   │ rated examples       │
                                                     └──────────┬───────────┘
 ┌────────────────────┐   ┌──────────────────────┐              │
 │ 5. Learn           │◀──│ 4. I rate 1–10       │◀─────────────┘
 │ preferences.md     │   │ "1:8 great fit       │   ranked shortlist with
 │ rules get updated  │   │  3:3 too crowded"    │   links, proposals, skills
 └────────────────────┘   └──────────────────────┘
```

1. **Filters.** I set filters in the scout's browser window as I normally would, or describe them in plain English ("fixed price, payment verified, under 10 proposals, Python"). They become Upwork search URL parameters.
2. **Extract.** Small DOM extractors turn each search page into compact JSON. That JSON holds the title, posted time, proposals tier, budget, level, skills, description, and the client's verification, spend, rating and country. Only the best candidates get a second look at their job page, which adds connects cost, interviews, invites, hires and the client's hire rate.
3. **Score.** Every job gets a 1–10 fit score with a one-line reason tied to a project or completed job of mine. Scoring is deliberately loose. Upwork's own filters already do the hard filtering, so only clear mismatches are dropped.
4. **Rate.** I reply with ratings from 1 to 10 (the same scale as the scout score), plus an optional comment.
5. **Learn.** Ratings go into a feedback log. A pattern that repeats (for example "dislikes data entry" or "likes small BigCommerce fixes") becomes a dated rule in my preferences file, with a count, and contradicted rules get removed. The scout also re-reads my Upwork profile and proposal history once a day, so jobs I applied to and won feed back in automatically.

## Features

- **Strictly read-only.** A `PreToolUse` guard hook blocks every browser command that could change anything (`click`, `type`, `fill`, `press`, `upload`, cookie and storage writes, arbitrary `eval`). Navigation happens only through URLs, and extraction runs only through the reviewed scripts in `scripts/`. The scout cannot apply, message, save or edit anything.
- **Account-safe by design.** It moves at human speed with random pauses, reads a small number of pages per scan, never runs on a schedule unless I ask, and stops immediately on any CAPTCHA, login wall or "unusual activity" page.
- **Learns from little data.** It uses few-shot preference learning: a written profile, learned rules and my most recent rated jobs. That works from the first rating, unlike classifiers that need hundreds of labels.
- **Token-efficient.** There are no full-page snapshots or screenshots. Extractors return trimmed JSON, logs are read by their tail only, and a `SessionEnd` hook deletes temporary browser dumps after every session.
- **Never shows a job twice.** Seen job IDs are remembered for 14 days.
- **Private by default.** My profile, preferences, ratings and history are gitignored, and only the templates are public.

## Tech

| Piece | Used for |
|---|---|
| [Playwright CLI](https://github.com/microsoft/playwright-cli) | A headed Chrome with a persistent profile, so I log in once and the session survives restarts |
| Claude Code skills | `/scan`, `/rate` and `/learn-history` workflows in `.claude/skills/` |
| Claude Code hooks | The read-only guard (`scripts/guard.js`) and session cleanup (`scripts/cleanup.js`) |
| Node.js | DOM extractors and a small JSONL / JSON store with no dependencies |
| Markdown memory | `preferences.md` (my taste, learned) and `learnings.md` (site quirks and selectors, learned) |

## Project structure

```
.claude/
  settings.json            guard + cleanup hooks
  skills/scan/             /scan workflow
  skills/rate/             /rate workflow
  skills/learn-history/    /learn-history workflow
scripts/
  extract-list.js          search results → JSON
  extract-job.js           job page → JSON
  extract-profile.js       my profile / proposals → JSON
  guard.js (+ test)        blocks any write-capable browser command
  store.js                 seen-job and feedback lookups
  cleanup.js               deletes temp dumps, prunes old seen IDs
CLAUDE.md                  operating rules for the agent
learnings.md               living notes on Upwork's DOM, URL params and quirks
profile.example.md         template for profile.md (private)
preferences.example.md     template for preferences.md (private)
```

## Setup

```bash
npm install -g @playwright/cli          # browser automation CLI
git clone https://github.com/abdulquyyum14597-code/upwork-job-scout
cd upwork-job-scout
cp profile.example.md profile.md        # fill in your own profile
cp preferences.example.md preferences.md
mkdir data
```

Open the project in Claude Code. The first `/scan` opens a headed Chrome window. Log in to Upwork there once, and the persistent profile keeps you logged in.

## Usage

```text
/learn-history                       # read my profile + proposals once, seed preferences
/scan                                # use the filters currently set in the browser window
/scan last 3 hours, fixed price, payment verified, python, under 10 proposals
/rate 1:8 "niche, low competition" 2:6 3:3.5 "big budget, 50+ proposals"
```

A scan replies with a table like this:

| # | Score | Job | Posted | Budget | Proposals | Client hire rate · spent | Skills match | Why |
|---|---|---|---|---|---|---|---|---|
| 1 | 8 | [Fix LangChain chatbot output formatting](https://www.upwork.com/) | 54m ago | $10 fixed | 20 to 50 | 0% · $0 | Python, NLP ✔ | Small, well-scoped Python fix; fits my NLP work |

## Roadmap

- [ ] Add a TF-IDF + logistic-regression pre-ranker trained on `feedback.jsonl` once it passes ~100 ratings, then blend it with the LLM score.
- [ ] Add an embedding-similarity signal against my top-rated jobs.
- [ ] Add a weekly summary of which job types convert into interviews.

## Responsible use

Upwork's terms restrict automated access. This tool is built to stay within personal, human-paced use: it browses only what I would open myself, it never acts on my account, and it stops at the first sign of a challenge page. It does not apply to jobs, and it never will. If you use it, keep it that way.

---

Built by **Muhammad Abdul Qayyum Khan** · CS @ NUST · [GitHub](https://github.com/abdulquyyum14597-code)
