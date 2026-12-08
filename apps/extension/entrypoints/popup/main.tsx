import { render } from 'preact';
import { useState } from 'preact/hooks';
import { APP_NAME, FOUNDATION_PING } from '@chirp/shared';
import { browser } from 'wxt/browser';
import './style.css';

function App() {
  const [state, setState] = useState<'idle' | 'checking' | 'ready' | 'error'>('idle');
  async function check() {
    setState('checking');
    try {
      const response: unknown = await browser.runtime.sendMessage({ type: FOUNDATION_PING });
      setState(typeof response === 'object' && response !== null && 'ready' in response && response.ready === true ? 'ready' : 'error');
    } catch {
      setState('error');
    }
  }
  return (
    <main>
      <p class="eyebrow">Development preview</p>
      <h1>{APP_NAME}</h1>
      <p>Capture a bug. Help your team fix it.</p>
      <p class="muted">Capture tools are coming next.</p>
      <button onClick={check} disabled={state === 'checking'}>Check Chirp</button>
      <p role="status" aria-live="polite">
        {state === 'checking' ? 'Checking…' : state === 'ready' ? 'Chirp is ready.' : state === 'error' ? 'Chirp couldn’t start. Reload the extension and try again.' : ''}
      </p>
    </main>
  );
}

const root = document.getElementById('app');
if (!root) throw new Error('[chirp] Missing app root');
render(<App />, root);
