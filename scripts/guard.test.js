// Run: node scripts/guard.test.js
const assert = require('assert');
const { check } = require('./guard');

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
  'npx playwright-cli upload f.txt',
];
const allowed = [
  'playwright-cli -s=upwork goto "https://www.upwork.com/nx/search/jobs/?q=python&sort=recency"',
  'playwright-cli -s=upwork run-code --filename=scripts/extract-list.js',
  'playwright-cli -s=upwork open https://www.upwork.com/nx/find-work/ --persistent --headed --browser=chrome',
  'playwright-cli -s=upwork tab-list',
  'playwright-cli --help',
  'git commit -m "click fill type"',
  'node scripts/cleanup.js --close',
];
for (const c of blocked) assert.ok(check(c), `should block: ${c}`);
for (const c of allowed) assert.strictEqual(check(c), null, `should allow: ${c}`);
console.log(`guard ok: ${blocked.length} blocked, ${allowed.length} allowed`);
