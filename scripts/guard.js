// PreToolUse hook: keeps the project read-only on Upwork and lets Gmail send only to himself.
// Reads the hook JSON on stdin; exit 2 = block (stderr is shown to Claude).
const fs = require('fs');
const path = require('path');
const ALLOWED = new Set([
  'open', 'attach', 'close', 'detach', 'goto', 'reload', 'go-back', 'go-forward',
  'tab-list', 'tab-new', 'tab-close', 'tab-select', 'list', 'snapshot', 'find', 'run-code',
]);
const FORBIDDEN_URL = /upwork\.com\S*(\/apply|\/proposals\/\S*edit|\/messages|\/settings|\/billing|\/payments|\/withdraw)/i;

function check(command) {
  // Split chained commands, then inspect every playwright-cli invocation.
  for (const part of command.split(/&&|\|\||[;|\n]/)) {
    const tokens = (part.match(/"[^"]*"|'[^']*'|\S+/g) || []).map(t => t.replace(/^["']|["']$/g, ''));
    const i = tokens.findIndex(t => /(^|[\\/])playwright-cli(\.cmd|\.js)?$/.test(t));
    if (i === -1) continue;
    const rest = tokens.slice(i + 1);
    const sub = rest.find(t => !t.startsWith('-'));
    if (!sub) continue;
    if (!ALLOWED.has(sub)) return `playwright-cli "${sub}" is blocked: this project is read-only.`;
    if (rest.some(t => FORBIDDEN_URL.test(t))) return 'That Upwork page is off limits (apply, messages, settings, billing).';
    if (sub === 'run-code' && !rest.some(t => /^--filename=["']?scripts[\\/]extract-[\w-]+\.js$/.test(t)))
      return 'run-code is only allowed as --filename=scripts/extract-*.js.';
  }
  return null;
}

function checkMail(mail, owner) {
  const to = mail.to || [];
  const ok = owner.trim() && to.length === 1 && to[0].trim().toLowerCase() === owner.trim().toLowerCase()
    && !mail.cc?.length && !mail.bcc?.length && !mail.draftId && !mail.attachments?.length;
  return ok ? null : 'Email may only go to the one address in data/email.txt, with no cc, bcc, draft or attachments.';
}

if (require.main === module) {
  let input = '';
  process.stdin.on('data', d => (input += d));
  process.stdin.on('end', () => {
    let reason;
    try {
      const { tool_name = '', tool_input = {} } = JSON.parse(input);
      reason = tool_name.endsWith('Gmail__send_message')
        ? checkMail(tool_input, fs.readFileSync(path.join(__dirname, '..', 'data', 'email.txt'), 'utf8'))
        : check(tool_input.command || '');
    } catch (e) { reason = `guard could not check this call: ${e.message}`; }
    if (reason) { process.stderr.write(reason); process.exit(2); }
  });
}

module.exports = { check, checkMail };
