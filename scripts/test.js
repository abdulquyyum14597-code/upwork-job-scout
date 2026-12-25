// Run: node scripts/test.js
const assert = require('assert');
const { check, checkMail } = require('./guard');
const { ageHours, searchUrl, jobFacts } = require('./fetch');
const { historyRows, calibration, examples } = require('./store');

// guard: browser commands
const blocked = [
  'playwright-cli -s=upwork click e1',
  'playwright-cli fill e3 "hello"',
  'playwright-cli -s=upwork type hi',
  'playwright-cli -s=upwork eval "document.title"',
  'playwright-cli -s=upwork run-code "async page => page.click(\'x\')"',
  'playwright-cli -s=upwork run-code --filename=evil.js',
  'cd x && playwright-cli -s=upwork press Enter',
  'playwright-cli -s=upwork goto https://upwork.com; playwright-cli -s=upwork click e9',
  'playwright-cli -s=upwork cookie-set a b',
  'playwright-cli -s=upwork cookie-get session',
  'playwright-cli -s=upwork state-save x.json',
  '"playwright-cli" -s=upwork click e1',
  'npx playwright-cli upload f.txt',
  'playwright-cli -s=upwork goto "https://www.upwork.com/nx/proposals/job/~02/apply/"',
  'playwright-cli -s=upwork goto https://www.upwork.com/ab/messages/rooms',
];
const allowed = [
  'playwright-cli -s=upwork goto "https://www.upwork.com/nx/search/jobs/?q=python&sort=recency"',
  'playwright-cli -s=upwork run-code --filename=scripts/extract-list.js',
  'playwright-cli -s=upwork open https://www.upwork.com/nx/find-work/ --persistent --headed --browser=chrome',
  'playwright-cli -s=upwork tab-list',
  'playwright-cli --help',
  'git commit -m "click fill type"',
  'node scripts/fetch.js list',
];
for (const c of blocked) assert.ok(check(c), `should block: ${c}`);
for (const c of allowed) assert.strictEqual(check(c), null, `should allow: ${c}`);

// guard: email only to himself
const me = 'me@example.com';
assert.strictEqual(checkMail({ to: ['Me@example.com'], subject: 'x' }, me + '\n'), null);
for (const m of [{ to: ['other@example.com'] }, { to: [me, 'other@example.com'] }, { to: [me], bcc: ['x@y.z'] }, { to: [me], draftId: '1' }, {}])
  assert.ok(checkMail(m, me));
assert.ok(checkMail({ to: [''] }, ''), 'an empty address file blocks everything');

// fetch
assert.strictEqual(ageHours({ posted: 'Posted 30 minutes ago' }), 0.5);
assert.strictEqual(ageHours({ posted: 'Posted 8 hours ago' }), 8);
// A real job seen as "5 minutes ago" at 20:18 UTC; after midnight the same tile says "yesterday".
const age = ageHours({ posted: 'Posted yesterday', id: '022136556063185041342' }, Date.parse('2026-12-25T21:14:00Z'));
assert.ok(age > 0.9 && age < 1.1, `age from the id: ${age}`);
const u = new URL(searchUrl('q=app testing&proposals=0-4', 2)).searchParams;
assert.deepStrictEqual([u.get('q'), u.get('proposals'), u.get('page'), u.get('sort')], ['app testing', '0-4', '2', 'recency']);
const flags = (activity, client) => jobFacts({ activity, client }).flags;
assert.deepStrictEqual(flags(['Proposals(Less than 5)', 'Invites(1)Sent:1', 'Interviews(0)', 'Hires(0)'], '1 job posted0% hire rate'), []);
assert.strictEqual(flags(['Proposals(5 to 10)', 'Invites(24)Sent:24', 'Interviews(1)', 'Hires(1)'], '77 jobs posted0% hire rate').length, 4);

// store: an application is recorded once, upgraded when the client replies, and hires are not repeated
const known = [{ id: 'proposal-7', title: 'Celebration for c (card site)', source: 'applied', rating: 8 }, { title: 'Old job', source: 'applied', rating: 8 }, { title: 'Won it', source: 'history', rating: 10 }];
const prop = (group, title) => ({ group, title, date: 'd', link: 'https://x/9' });
const rows = historyRows(known,
  [{ ...prop('Submitted proposals (2)', 'Celebration for c'), link: 'https://x/7' }, prop('Submitted proposals (2)', 'Old job'), prop('Active proposals (1)', 'Old job'), prop('Submitted proposals (2)', 'New job'), prop('Invitations (1)', 'Spam')],
  ['Won itRating is 5.0Dec 1, 2026', 'Fresh winNov 1, 2026 - Present']);
assert.deepStrictEqual(rows.map(r => [r.title, r.rating]), [['Old job', 9], ['New job', 8], ['Fresh win', 10]]);

const rated = Array.from({ length: 12 }, (_, i) => ({ title: 'Job ' + i, source: 'scan', score: 5, rating: 4, date: `2026-12-${10 + i}` }));
assert.match(calibration(rated), /-1\.00/);
assert.match(examples(rated).split('RATED 4 OR LESS')[1], /^\s+4 \[scan\] Job 11/, 'newest dislikes come first');

console.log('all tests passed');
