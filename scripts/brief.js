// Pipe extract-list.js output through this to save tokens: drops seen jobs, one line per job.
// playwright-cli -s=upwork run-code --filename=scripts/extract-list.js --raw | node scripts/brief.js [descChars=300]
const fs = require('fs');
const path = require('path');
const seenFile = path.join(__dirname, '..', 'data', 'seen.json');
const seen = fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, 'utf8') || '{}') : {};
const n = Number(process.argv[2]) || 300;

let s = '';
process.stdin.on('data', d => (s += d));
process.stdin.on('end', () => {
  let r;
  try { r = JSON.parse(s); } catch { console.log('NOT JSON (login/challenge page?):', s.slice(0, 200)); process.exit(1); }
  if (r.challenge) { console.log('CHALLENGE PAGE - stop and tell the user.'); process.exit(1); }
  const fresh = r.jobs.filter(j => j.id && !seen[j.id]);
  console.log(`${r.count} jobs, ${r.count - fresh.length} already seen, ${fresh.length} new | ${r.url}`);
  for (const j of fresh)
    console.log([j.id, j.posted.replace(/^Posted /, ''), 'P:' + j.proposals, j.type + (j.budget ? ' ' + j.budget : ''), j.level,
      (j.verified ? 'V' : 'unverified') + ' ' + j.spent + ' ★' + j.rating + ' ' + j.country, j.title, '[' + j.skills.join(', ') + ']',
      j.desc.slice(0, n)].join(' | '));
});
