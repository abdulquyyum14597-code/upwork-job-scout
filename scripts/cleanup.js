// Deletes browser dumps and temp data; prunes seen jobs and saved shortlists older than 14 days.
// It must not close the browser: that logs him out of Upwork.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const cutoff = Date.now() - 14 * 864e5;

for (const dir of ['.playwright-cli', 'data/tmp'])
  fs.rmSync(path.join(root, dir), { recursive: true, force: true });

const seenFile = path.join(root, 'data/seen.json');
if (fs.existsSync(seenFile)) {
  const seen = JSON.parse(fs.readFileSync(seenFile, 'utf8') || '{}');
  const kept = Object.fromEntries(Object.entries(seen).filter(([, d]) => Date.parse(d) >= cutoff));
  fs.writeFileSync(seenFile, JSON.stringify(kept) + '\n');
}

const scans = path.join(root, 'data/scans');
if (fs.existsSync(scans))
  for (const f of fs.readdirSync(scans))
    if (Date.parse(f.slice(0, 10)) < cutoff) fs.rmSync(path.join(scans, f));
