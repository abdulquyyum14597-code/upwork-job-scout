// Session cleanup: delete playwright-cli dumps and temp data, prune seen.json (>14 days).
// Run: node scripts/cleanup.js [--close]   (--close also closes the upwork browser session)
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');

for (const dir of ['.playwright-cli', 'data/tmp'])
  fs.rmSync(path.join(root, dir), { recursive: true, force: true });

const seenFile = path.join(root, 'data/seen.json');
if (fs.existsSync(seenFile)) {
  const seen = JSON.parse(fs.readFileSync(seenFile, 'utf8') || '{}');
  const cutoff = Date.now() - 14 * 864e5;
  const kept = Object.fromEntries(Object.entries(seen).filter(([, d]) => Date.parse(d) >= cutoff));
  fs.writeFileSync(seenFile, JSON.stringify(kept) + '\n');
}

if (process.argv.includes('--close'))
  try { require('child_process').execSync('playwright-cli -s=upwork close', { stdio: 'ignore', shell: true }); } catch {}
