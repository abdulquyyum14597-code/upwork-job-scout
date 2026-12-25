# Upwork Job Scout

**A read-only Upwork job scout that learns which jobs I actually want, from my own ratings and my Upwork history.**

I was spending too much time scrolling the Upwork feed, opening jobs one by one, and checking proposal counts and client history before deciding whether a job was worth my connects. This project does that first pass for me. It reads the filtered search results, opens the promising jobs, ranks them against my skills and past choices, and hands me a short list with links. I make the final call and write every proposal myself.

It runs when I ask, and three times a day on its own, when it emails me the best 5 to 10 jobs.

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
2. **Extract.** `scripts/fetch.js` loads the pages one at a time, and small DOM extractors turn them into compact JSON. For a search page that means the title, posted time, proposals tier, budget, level, skills, description, and the client's verification, spend, rating and country. Only the best candidates get a second look at their job page, which adds connects cost, interviews, invites, hires and the client's hire rate. Jobs where someone is already hired or interviewing are flagged before scoring.
3. **Score.** Every job gets a 1–10 fit score with a one-line reason tied to a project or completed job of mine. Scoring is deliberately loose. Upwork's own filters already do the hard filtering, so only clear mismatches are dropped.
4. **Rate.** I reply with ratings from 1 to 10 (the same scale as the scout score), plus an optional comment.
5. **Learn.** Ratings go into a feedback log. A pattern that repeats (for example "dislikes data entry" or "likes small BigCommerce fixes") becomes a dated rule in my preferences file, with a count, and contradicted rules get removed. Once a day the scout re-reads my Upwork profile and proposals, and records what I applied to, which clients replied and who hired me. It also compares its past scores with my ratings and corrects for the difference. Over the last 40 ratings it scored jobs 0.37 points too high on average.

## Features

- Read-only. A `PreToolUse` guard hook blocks browser commands that could change anything (`click`, `type`, `fill`, `press`, `upload`, cookie access, arbitrary `eval`) and refuses the apply, message, settings and billing pages. Extraction runs only through the reviewed scripts in `scripts/`.
- Page limits in code. `fetch.js` waits a few seconds on every page, opens at most 10 jobs per call and 100 pages a day, and stops at any CAPTCHA, login wall or "unusual activity" page.
- Scheduled scans at 08:00, 17:00 and 22:00, with the results sent to my own inbox. The guard blocks email to any other address.
- Learns from little data. It scores with written rules, my most recent rated jobs and a calibration figure. I also tested a similar-jobs ranker on my 110 rated jobs. It was barely better than guessing the average (mean error 1.54 against 1.56), so I left it out.
- Low token use. Claude sees one line per job and never a full page snapshot.
- Each job is shown once. Everything listed in a scan is remembered for 14 days.
- My profile, preferences, ratings and history are gitignored. Only the templates are public.

## Tech

| Piece | Used for |
|---|---|
| [Playwright CLI](https://github.com/microsoft/playwright-cli) | Drives a separate Chrome window for scans I start, and my normal Chrome for scheduled ones |
| Claude Code skills | `/scan`, `/rate` and `/learn-history` workflows in `.claude/skills/` |
| Claude Code hooks | The read-only guard (`scripts/guard.js`) and temp file cleanup (`scripts/cleanup.js`) |
| Node.js | Page fetching, DOM extractors and a small JSON store, with no dependencies |
| Windows Task Scheduler and the Gmail connector | Scheduled scans and the email |
| Markdown memory | `preferences.md` (my taste) and `learnings.md` (Upwork's page quirks) |

## Project structure

```
.claude/
  settings.json            guard + cleanup hooks
  skills/scan/             /scan workflow
  skills/rate/             /rate workflow
  skills/learn-history/    /learn-history workflow
scripts/
  fetch.js                 loads pages, applies limits, prints compact results
  extract-list.js          search results → JSON
  extract-job.js           job page → JSON
  extract-profile.js       my profile / proposals → JSON
  store.js                 ratings, calibration, saved shortlists
  guard.js                 blocks browser writes and email to anyone else
  auto-scan.ps1            runs and installs the scheduled scans
  cleanup.js               deletes temp dumps, prunes old data
  test.js                  tests for the scripts above
CLAUDE.md                  operating rules for the agent
learnings.md               notes on Upwork's DOM, URL params and quirks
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
echo '{"profileUrl":"https://www.upwork.com/freelancers/~YOUR_ID"}' > data/profile-state.json
```

Open the project in Claude Code. The first `/scan` opens a headed Chrome window. Log in to Upwork there, and keep the window open between scans, because closing it usually logs you out.

### Scheduled scans (Windows)

1. Install the [Playwright extension](https://chromewebstore.google.com/detail/playwright-extension/mmlmfjhmonkocbjadbfplnigmagldckm) in the Chrome profile where you use Upwork.
2. Click the extension's icon. The page shows `PLAYWRIGHT_MCP_EXTENSION_TOKEN=...`. Save the part after the equals sign: `setx PLAYWRIGHT_MCP_EXTENSION_TOKEN "<token>"`. Without it, Chrome asks for approval on every run. Treat it like a password.
3. Connect Gmail to Claude, and put your address in `data/email.txt`.
4. Run `powershell -ExecutionPolicy Bypass -File scripts\auto-scan.ps1 -Install`. Use `-Uninstall` to remove the schedule.

The PC has to be on with you signed in to Windows. A run missed during sleep starts when the PC wakes. Each run is logged in `data/auto-scan.log`.

## Usage

```text
/learn-history                       # read my profile and proposals now
/scan                                # use the filters currently set in the browser window
/scan last 3 hours, fixed price, payment verified, python, under 10 proposals
/rate 1:8 "niche, low competition" 2:6 3:3.5 "big budget, 50+ proposals"
/rate morning 1:7 2:4                # rate an emailed scan
```

A scan replies with a table like this:

| # | Score | Job | Posted | Budget | Proposals | Client hire rate · spent | Skills match | Why |
|---|---|---|---|---|---|---|---|---|
| 1 | 8 | [Fix LangChain chatbot output formatting](https://www.upwork.com/) | 54m ago | $10 fixed | 20 to 50 | 0% · $0 | Python, NLP ✔ | Small, well-scoped Python fix; fits my NLP work |

## Roadmap

- [ ] Add a weekly summary of which job types convert into interviews.

## Responsible use

Upwork's terms restrict automated access, and scheduled scans carry more risk for the account than ones you start by hand. This tool reads a small number of pages at human speed, never acts on the account, and stops at the first challenge page. It does not apply to jobs, and it never will. If you use it, keep it that way.

---

Built by **Muhammad Abdul Qayyum Khan** · CS @ NUST · [GitHub](https://github.com/abdulquyyum14597-code)
