// The only way a scan touches Upwork: fixed read-only pages, human pace, hard page limits.
// node scripts/fetch.js list [tab | "q=react&t=1"]  -> unseen jobs from the last 20h, one line each
// node scripts/fetch.js jobs <id,id,...>            -> job page details, max 10 per call
// node scripts/fetch.js me [force]                  -> daily profile/proposals check, records new applications and hires
// node scripts/fetch.js wait-login                  -> waits up to 9 min for him to log in
// node scripts/fetch.js done                        -> marks every listed job as seen
// node scripts/fetch.js detach                      -> lets go of his everyday Chrome and closes the scout's tab
// SCOUT_BROWSER=everyday uses his normal Chrome through the Playwright extension (scheduled scans);
// otherwise the scout has its own Chrome window and profile.
// Exit codes: 2 = login needed, 3 = challenge or anything unexpected (stop, do not retry).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const store = require('./store');

const root = path.join(__dirname, '..');
const file = n => path.join(root, 'data', n);
const SEARCH = 'https://www.upwork.com/nx/search/jobs/';
const DEFAULTS = {
  category2_uid: '531770282580668420,531770282580668418,531770282580668419,531770282580668416',
  contractor_tier: '1,2', proposals: '0-4,5-9', sort: 'recency', per_page: '50',
};
const MAX_AGE_H = 20;
const MAX_PAGES_PER_DAY = 100;

const sleep = ms => new Promise(r => setTimeout(r, ms));
const stop = (code, msg) => { console.log(msg); process.exit(code); };
const readJson = (name, empty) => { try { return JSON.parse(fs.readFileSync(file(name), 'utf8')); } catch { return empty; } };

// ---------- pure helpers (tested in scripts/test.js) ----------
// "yesterday" only means before midnight, so fall back to the creation time inside the job id:
// after the "02" prefix it is a snowflake id (milliseconds since the Twitter epoch, shifted left 22 bits).
const idTime = id => Number(BigInt(id.slice(2)) >> 22n) + 1288834974657;
const ageHours = ({ posted, id }, now = Date.now()) => {
  const m = posted.match(/(\d+)\s*(second|minute|hour)/);
  if (!m) return (now - idTime(id)) / 36e5;
  return m[2] === 'hour' ? +m[1] : m[2] === 'minute' ? m[1] / 60 : 0;
};
const searchUrl = (extra = '', page = 1) => {
  const p = new URLSearchParams(DEFAULTS);
  for (const [k, v] of new URLSearchParams(extra)) p.set(k, v);
  p.set('page', page);
  return `${SEARCH}?${p}`.replace(/%2C/g, ',');
};
const jobFacts = j => {
  const activity = j.activity.join(' ');
  const count = n => Number((activity.match(new RegExp(n + '\\((\\d+)\\)')) || [])[1] || 0);
  const num = re => Number((j.client.match(re) || [, NaN])[1]);
  const f = {
    proposals: (activity.match(/Proposals\(([^)]*)\)/) || [, '?'])[1],
    interviews: count('Interviews'), invites: count('Invites'), hires: count('Hires'),
    hireRate: num(/(\d+)% hire rate/), posted: num(/(\d+) jobs? posted/),
  };
  f.flags = [
    f.hires > 0 && `${f.hires} hired`,
    f.interviews > 0 && `${f.interviews} interviewing`,
    f.invites >= 20 && `${f.invites} invites`,
    f.hireRate === 0 && f.posted > 3 && `0% hire rate over ${f.posted} jobs`,
  ].filter(Boolean);
  return f;
};

// ---------- browser ----------
function cliPath() {
  for (const d of (process.env.PATH || '').split(path.delimiter))
    for (const base of [d, path.join(d, '..', 'lib')]) {
      const p = path.join(base, 'node_modules', '@playwright', 'cli', 'playwright-cli.js');
      if (fs.existsSync(p)) return p;
    }
  stop(3, 'Playwright CLI not found: npm install -g @playwright/cli');
}
const everyday = process.env.SCOUT_BROWSER === 'everyday';
const session = everyday ? 'upwork-auto' : 'upwork';
let cli;
const pw = (...args) => execFileSync(process.execPath, [cli ||= cliPath(), `-s=${session}`, ...args],
  { cwd: root, encoding: 'utf8', timeout: 90000, stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
const currentUrl = () => (pw('tab-list').match(/\(current\).*\((https?:[^)\s]+)\)/) || [, ''])[1];
const isLogin = url => /account-security|\/login/.test(url);
const needLogin = () => stop(2, `LOGIN NEEDED: he has to log in to Upwork in ${everyday ? 'his everyday' : "the scout's"} Chrome.`);

function countPage() {
  const saved = readJson('pages.json', {});
  const n = saved.date === store.today() ? saved.n : 0;
  if (n >= MAX_PAGES_PER_DAY) stop(3, `Daily limit of ${MAX_PAGES_PER_DAY} page loads reached. Stop until tomorrow.`);
  fs.writeFileSync(file('pages.json'), JSON.stringify({ date: store.today(), n: n + 1 }));
}
async function ensureOpen() {
  let url = '';
  try { url = currentUrl(); } catch {} // no browser yet
  if (!url && everyday) {
    // No start page here: find-work hung in his everyday Chrome, and read() opens the page it needs.
    try { pw('attach', '--extension=chrome', `--session=${session}`); }
    catch { stop(3, 'FAILED: could not connect to his everyday Chrome. Check that PLAYWRIGHT_MCP_EXTENSION_TOKEN is set (README, Scheduled scans).'); }
  } else if (!url) {
    countPage();
    pw('open', 'https://www.upwork.com/nx/find-work/', '--persistent', '--headed', '--browser=chrome');
    await sleep(4000);
    url = currentUrl();
  }
  if (isLogin(url)) needLogin();
}
// Loads one page and runs one extractor on it. `ready` says whether the content has rendered.
async function read(url, extractor, ready, reopened = false) {
  countPage();
  pw('goto', url);
  const extract = async ms => {
    await sleep(ms);
    const r = JSON.parse(pw('run-code', `--filename=scripts/${extractor}.js`, '--raw'));
    if (isLogin(r.url)) needLogin();
    if (r.challenge) stop(3, 'CHALLENGE PAGE: stop and tell him. Do not retry.');
    return r;
  };
  const r = await extract(2500 + Math.random() * 2000);
  // The scout's tab was closed or lost and replaced by a blank one: open the page again, once.
  if (r.url === 'about:blank' && !reopened) return read(url, extractor, ready, true);
  return ready(r) ? r : extract(4000);
}

// ---------- commands ----------
async function list(arg = '') {
  await ensureOpen();
  if (arg === 'tab') {
    const u = currentUrl();
    arg = u.startsWith(SEARCH) ? new URL(u).search : '';
  }
  const seen = store.readSeen();
  const jobs = new Map(); // keyed by title + country, so reposts show once
  const listed = [];
  for (const page of [1, 2]) {
    const url = searchUrl(arg, page);
    const r = await read(url, 'extract-list', x => x.count > 0);
    if (!r.url.startsWith(SEARCH)) stop(3, `Unexpected page: ${r.url}`);
    // Upwork silently strips this filter when logged out.
    if (new URL(url).searchParams.get('proposals') && !new URL(r.url).searchParams.get('proposals')) needLogin();
    if (!r.count) break;
    for (const j of r.jobs.filter(x => x.id)) {
      listed.push(j.id);
      const key = j.title + j.country;
      if (!seen[j.id] && ageHours(j) <= MAX_AGE_H && !jobs.has(key)) jobs.set(key, j);
    }
    const last = r.jobs[r.jobs.length - 1];
    if (r.count < 50 || seen[last.id] || ageHours(last) > 15) break;
  }
  fs.writeFileSync(file('pending.json'), JSON.stringify([...new Set([...readJson('pending.json', []), ...listed])]));
  console.log(`${listed.length} listed, ${jobs.size} new within ${MAX_AGE_H}h (reposts merged)`);
  for (const j of jobs.values())
    console.log([j.id, j.posted.replace(/^Posted /, ''), 'P:' + j.proposals, j.type + (j.budget ? ' ' + j.budget : ''), j.level,
      `${j.verified ? 'V' : 'unverified'} ${j.spent} ★${j.rating} ${j.country}`, j.title, `[${j.skills.join(', ')}]`, j.desc.slice(0, 220)].join(' | '));
}

async function jobs(arg = '') {
  const ids = arg.split(',').map(s => s.trim().replace(/^~/, '')).filter(Boolean);
  if (!ids.length || ids.length > 10 || ids.some(i => !/^\d{15,25}$/.test(i))) stop(1, 'jobs expects 1-10 numeric job ids');
  await ensureOpen();
  for (const id of ids) {
    const r = await read(`https://www.upwork.com/jobs/~${id}`, 'extract-job', x => x.title && x.activity.length);
    // Logged-out job pages redirect or show "OUTCOMES"; another scan could also be driving the tab.
    if (!r.url.includes(id) || r.title === 'OUTCOMES') stop(3, `Expected job ${id} but got ${r.url}: logged out, or the tab is in use.`);
    if (!r.activity.length) { console.log(`## ${id} | no details (job removed or private)\n`); continue; }
    const f = jobFacts(r);
    console.log(`## ${id} | ${r.title}${f.flags.length ? ' | DROP: ' + f.flags.join(', ') : ''}
P:${f.proposals} interviews:${f.interviews} invites:${f.invites} hires:${f.hires} | connects:${r.connects || '?'} | ${r.posted} | ${r.terms}
client: ${r.client.slice(0, 260)}`);
    console.log(f.flags.length ? '' : `skills: ${r.skills.join(', ')}\n${r.desc}\n`);
  }
}

async function me(arg) {
  const state = readJson('profile-state.json', {});
  if (!state.profileUrl) stop(1, 'Put {"profileUrl":"https://www.upwork.com/freelancers/~..."} in data/profile-state.json first.');
  if (state.checked === store.today() && arg !== 'force') return console.log('profile already checked today');
  await ensureOpen();
  const p = await read(state.profileUrl, 'extract-profile', x => x.rate);
  const q = await read('https://www.upwork.com/nx/proposals/', 'extract-profile', x => x.proposals?.length);
  if (!p.rate || !q.proposals) stop(3, 'Profile or proposals page did not load as expected; nothing recorded.');
  const rows = store.historyRows(store.readFeedback(), q.proposals, p.history || []);
  if (rows.length) store.addFeedback(rows);
  const now = { title: p.headings[1] || state.title, rate: p.rate };
  const changed = Object.keys(now).filter(k => now[k] !== state[k]).map(k => `${k} is now: ${now[k]}`);
  fs.writeFileSync(file('profile-state.json'), JSON.stringify({ ...state, ...now, checked: store.today(), stats: p.stats, skills: p.skills }, null, 1));
  console.log(['profile checked', p.headings.find(h => /^Connects: \d+/.test(h)), ...changed,
    ...rows.map(r => `recorded ${r.rating}: ${r.title} (${r.comment})`)].filter(Boolean).join('\n'));
}

async function waitLogin() {
  for (let i = 0; i < 54; i++) {
    let u = '';
    try { u = currentUrl(); } catch {}
    if (/upwork\.com/.test(u) && !isLogin(u)) return console.log('logged in');
    await sleep(10000);
  }
  needLogin();
}

function detach() {
  if (everyday) try { pw('detach', '--close-tabs'); } catch {} // nothing attached
}

function done() {
  const ids = readJson('pending.json', []);
  store.addSeen(ids);
  fs.rmSync(file('pending.json'), { force: true });
  console.log(`marked ${ids.length} jobs as seen`);
}

if (require.main === module) {
  const [cmd, arg] = process.argv.slice(2);
  const run = { list, jobs, me, 'wait-login': waitLogin, done, detach }[cmd];
  if (!run) stop(1, 'usage: fetch.js list|jobs|me|wait-login|done|detach');
  Promise.resolve().then(() => run(arg)).catch(e => stop(3, `FAILED: ${String(e.stdout || e.stderr || e.message).slice(0, 400)}`));
}
module.exports = { idTime, ageHours, searchUrl, jobFacts };
