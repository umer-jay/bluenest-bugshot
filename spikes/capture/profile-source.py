"""Emit a diagnostic-only capture build on stdout. No inputs or raw events are exported."""
from pathlib import Path
import sys

source = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).with_name('capture.js')).read_text()
helpers = r'''
  const profileStages = Object.create(null), profileStack = [];
  function profileStage(name, fn) {
    const frame = { started: performance.now(), childMs: 0 };
    profileStack.push(frame);
    try { return fn(); } finally {
      const elapsed = performance.now() - frame.started;
      profileStack.pop();
      if (profileStack.length) profileStack.at(-1).childMs += elapsed;
      const s = profileStages[name] ||= { calls: 0, exclusiveUs: 0, inclusiveUs: 0 };
      s.calls++; s.exclusiveUs += Math.max(0, elapsed - frame.childMs) * 1000; s.inclusiveUs += elapsed * 1000;
    }
  }
  window.__chirpProfile = { snapshot: () => JSON.parse(JSON.stringify(profileStages)) };
'''
for name in ['url', 'body', 'requestInfo', 'safeMessage', 'text', 'queryValue', 'value']:
    source = source.replace(f'function {name}(', f'function {name}Unprofiled(', 1)
    helpers += f'\n  function {name}(...args) {{ return profileStage("{name}", () => {name}Unprofiled(...args)); }}\n'
source = source.replace('  const native =', helpers + '\n  const native =', 1)
source = source.replace('const clone = measure(state, makeClone);', "const clone = measure(state, () => profileStage('clone', makeClone));")
print(source)
