// Ratings, seen jobs and saved shortlists. Output stays small so Claude never loads the data files whole.
// node scripts/store.js examples [n]             -> calibration plus recent liked / disliked jobs, for scoring
// node scripts/store.js save-scan <file.json> [morning|evening|night] -> saves a shortlist so it can be rated later
// node scripts/store.js scans                    -> lists the saved shortlists
// node scripts/store.js feedback-add <file.json> -> appends ratings [{id, rating 1-10, comment}]; the rest comes from saved shortlists
const fs = require('fs');
const path = require('path');
const data = path.join(__dirname, '..', 'data');
const seenFile = path.join(data, 'seen.json');
const fbFile = path.join(data, 'feedback.jsonl');
const scanDir = path.join(data, 'scans');
fs.mkdirSync(scanDir, { recursive: true });

// Local date: toISOString alone gives yesterday's date during early-morning scans.
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
const readJson = (f, empty) => (fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : empty);
const readSeen = () => readJson(seenFile, {});
const readFeedback = () => (fs.existsSync(fbFile) ? fs.readFileSync(fbFile, 'utf8') : '').split('\n').filter(Boolean).map(l => JSON.parse(l));
const scanFiles = () => fs.readdirSync(scanDir).sort();
const norm = t => (t || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

function addSeen(ids) {
  const seen = readSeen();
  for (const id of ids) seen[id] = today();
  fs.writeFileSync(seenFile, JSON.stringify(seen) + '\n');
}

function addFeedback(rows) {
  if (!Array.isArray(rows) || rows.some(r => !r.id || !(r.rating >= 1 && r.rating <= 10)))
    throw new Error('feedback-add expects [{id, rating 1-10, ...}]');
  const saved = new Map(scanFiles().flatMap(f => readJson(path.join(scanDir, f))).map(j => [j.id, j]));
  const full = rows.map(r => ({ ...saved.get(r.id), scale: 10, date: today(), source: 'scan', ...r }));
  const unknown = full.find(r => !r.title);
  if (unknown) throw new Error(`job ${unknown.id} is in no saved shortlist: add its title`);
  fs.appendFileSync(fbFile, full.map(r => JSON.stringify(r)).join('\n') + '\n');
  return full.length;
}

// New signals from his proposals and work history: applied 8, client replied 9, hired 10.
function historyRows(feedback, proposals, history) {
  const own = feedback.filter(r => r.source !== 'scan');
  const best = (id, t) => Math.max(0, ...own.filter(r => r.id === id || norm(r.title) === norm(t)).map(r => r.rating));
  const rows = [];
  for (const p of proposals) {
    const rating = /^Active/.test(p.group) ? 9 : /^Submitted/.test(p.group) ? 8 : 0;
    const id = 'proposal-' + p.link.split('/').pop();
    if (!rating || !p.title || best(id, p.title) >= rating) continue;
    rows.push({ id, title: p.title, url: p.link, source: 'applied', rating,
      comment: `${rating === 9 ? 'Client replied' : 'Submitted proposal'} (${p.date})` });
  }
  for (const h of history) {
    if (own.some(r => r.rating === 10 && norm(h).startsWith(norm(r.title)))) continue;
    const title = h.split(/Rating is|[A-Z][a-z]{2} \d{1,2}, \d{4}/)[0].trim();
    if (title) rows.push({ id: 'hire-' + norm(title).replace(/ /g, '-').slice(0, 60), title, source: 'hired', rating: 10, comment: 'hired' });
  }
  return rows;
}

function calibration(feedback) {
  const r = feedback.filter(x => x.source === 'scan' && x.score).slice(-40);
  if (r.length < 10) return '';
  const bias = r.reduce((s, x) => s + x.rating - x.score, 0) / r.length;
  const misses = r.filter(x => Math.abs(x.rating - x.score) >= 1).slice(-6)
    .map(x => `  scored ${x.score}, he gave ${x.rating}: ${x.title}${x.comment ? ` | "${x.comment}"` : ''}`);
  return [`CALIBRATION, last ${r.length} ratings: he rates ${bias >= 0 ? '+' : ''}${bias.toFixed(2)} against your score. Add that to every score. Biggest recent misses:`, ...misses].join('\n');
}

function examples(feedback, n = 12) {
  // The latest row per job wins, whether it was logged by job id or by proposal. Newest first.
  const latest = new Map();
  for (const r of feedback) latest.set(norm(r.title), r);
  const rows = [...latest.values()].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
  const line = r => `  ${r.rating} [${r.source}] ${r.title}${r.budget ? ' | ' + r.budget : ''}${r.proposals ? ' | P:' + r.proposals : ''}${r.comment ? ` | "${r.comment}"` : ''}`;
  const take = (label, f) => [label, ...rows.filter(f).slice(0, n / 2).map(line)].join('\n');
  return [`${rows.length} jobs rated.`, calibration(feedback),
    take('HIRED OR CLIENT REPLIED', r => r.rating >= 9),
    take('APPLIED', r => r.source === 'applied' && r.rating < 9),
    take('RATED 6 OR MORE', r => r.source === 'scan' && r.rating >= 6),
    take('RATED 4 OR LESS', r => r.rating <= 4)].filter(Boolean).join('\n');
}

function saveScan(jobs, slot = 'manual') {
  if (!Array.isArray(jobs) || jobs.some(j => !j.id || !j.title || !j.score)) throw new Error('save-scan expects [{n,id,title,score,...}]');
  const time = new Date().toTimeString().slice(0, 5).replace(':', '');
  const name = `${today()}-${time}-${slot.replace(/\W/g, '')}.json`;
  fs.writeFileSync(path.join(scanDir, name), JSON.stringify(jobs, null, 1) + '\n');
  return name;
}

if (require.main === module) {
  const [cmd, arg, slot] = process.argv.slice(2);
  if (cmd === 'examples') console.log(examples(readFeedback(), Number(arg) || 12));
  else if (cmd === 'scans') console.log(scanFiles().join('\n'));
  else if (cmd === 'save-scan') console.log(`saved data/scans/${saveScan(readJson(arg), slot)}`);
  else if (cmd === 'feedback-add') console.log(`feedback +${addFeedback(readJson(arg))}`);
  else { console.error('usage: store.js examples [n] | save-scan <file.json> [slot] | scans | feedback-add <file.json>'); process.exit(1); }
}
module.exports = { today, readSeen, addSeen, readFeedback, addFeedback, historyRows, calibration, examples };
