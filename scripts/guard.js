// PreToolUse hook: blocks any playwright-cli command that could write to Upwork.
// Reads the hook JSON on stdin; exit 2 = block (stderr is shown to Claude).
const ALLOWED = new Set([
  'open', 'attach', 'close', 'detach', 'goto', 'reload', 'go-back', 'go-forward',
  'tab-list', 'tab-new', 'tab-close', 'tab-select', 'list', 'close-all', 'kill-all',
  'snapshot', 'find', 'run-code', 'console', 'requests', 'resize',
  'state-save', 'cookie-list', 'cookie-get', 'install', 'install-browser',
]);

function check(command) {
  // Split chained commands, then inspect every playwright-cli invocation.
  for (const part of command.split(/&&|\|\||[;|\n]/)) {
    const tokens = part.match(/"[^"]*"|'[^']*'|\S+/g) || [];
    const i = tokens.findIndex(t => /(^|[\\/])playwright-cli(\.cmd)?$/.test(t));
    if (i === -1) continue;
    const rest = tokens.slice(i + 1);
    const sub = rest.find(t => !t.startsWith('-'));
    if (!sub || sub === '--help') continue;
    if (!ALLOWED.has(sub)) return `playwright-cli "${sub}" is blocked: this project is read-only.`;
    if (sub === 'run-code' && !rest.some(t => /^--filename=["']?scripts[\\/]extract-[\w-]+\.js["']?$/.test(t)))
      return 'run-code is only allowed as --filename=scripts/extract-*.js.';
  }
  return null;
}

if (require.main === module) {
  let input = '';
  process.stdin.on('data', d => (input += d));
  process.stdin.on('end', () => {
    let cmd = '';
    try { cmd = JSON.parse(input).tool_input?.command || ''; } catch { process.exit(0); }
    const reason = check(cmd);
    if (reason) { process.stderr.write(reason); process.exit(2); }
    process.exit(0);
  });
}

module.exports = { check };
