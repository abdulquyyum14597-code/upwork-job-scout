// Small lookups so Claude never loads seen.json / feedback.jsonl whole into context.
// node scripts/store.js seen-has <id,id>      -> prints ids NOT yet seen (comma-separated)
// node scripts/store.js seen-add <id,id>      -> marks ids as seen today
// node scripts/store.js feedback-has <id,id>  -> prints ids NOT yet in feedback.jsonl
// node scripts/store.js feedback-add <file>   -> appends a JSON array of rating rows
const fs = require('fs');
const path = require('path');
const data = path.join(__dirname, '..', 'data');
const seenFile = path.join(data, 'seen.json');
const fbFile = path.join(data, 'feedback.jsonl');
fs.mkdirSync(data, { recursive: true });

const ids = s => (s || '').split(',').map(x => x.trim()).filter(Boolean);
const readSeen = () => (fs.existsSync(seenFile) ? JSON.parse(fs.readFileSync(seenFile, 'utf8') || '{}') : {});
const fbIds = () => new Set((fs.existsSync(fbFile) ? fs.readFileSync(fbFile, 'utf8') : '')
  .split('\n').filter(Boolean).map(l => { try { return JSON.parse(l).id; } catch { return null; } }));

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'seen-has') {
  const seen = readSeen();
  console.log(ids(arg).filter(id => !seen[id]).join(','));
} else if (cmd === 'seen-add') {
  const seen = readSeen();
  const today = new Date().toISOString().slice(0, 10);
  for (const id of ids(arg)) seen[id] = today;
  fs.writeFileSync(seenFile, JSON.stringify(seen) + '\n');
  console.log(`seen: ${Object.keys(seen).length}`);
} else if (cmd === 'feedback-has') {
  const have = fbIds();
  console.log(ids(arg).filter(id => !have.has(id)).join(','));
} else if (cmd === 'feedback-add') {
  const rows = JSON.parse(fs.readFileSync(arg, 'utf8'));
  if (!Array.isArray(rows) || rows.some(r => !r.id || !(r.rating >= 1 && r.rating <= 10)))
    throw new Error('feedback-add expects [{id, rating 1-10, ...}]');
  fs.appendFileSync(fbFile, rows.map(r => JSON.stringify(r)).join('\n') + '\n');
  console.log(`feedback +${rows.length}`);
} else {
  console.error('usage: store.js seen-has|seen-add|feedback-has <ids> | feedback-add <file.json>');
  process.exit(1);
}
