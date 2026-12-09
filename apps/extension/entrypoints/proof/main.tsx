import { render } from 'preact';
import { useState } from 'preact/hooks';
import { browser } from 'wxt/browser';
import { proofAvailable } from '../../src/proof';
import '../popup/style.css';
function App() {
  const enabled = proofAvailable();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [pageUrl, setPageUrl] = useState('');
  async function run(type: string) {
    setBusy(true);
    try {
      const result = (await browser.runtime.sendMessage({ type })) as {
        ok: boolean;
        message?: string;
        status?: {
          connected: boolean;
          draft: { state: string; pageUrl: string; message: string } | null;
        };
      };
      const savedUrl = result.status?.draft?.pageUrl;
      if (savedUrl) {
        const url = new URL(savedUrl);
        if (
          url.protocol === 'https:' &&
          ['app.notion.com', 'www.notion.so', 'notion.so'].includes(
            url.hostname,
          )
        )
          setPageUrl(url.href);
      }
      setMessage(
        result.ok
          ? `${result.status?.connected ? 'Connected.' : 'Not connected.'} ${result.status?.draft?.state || 'No saved screenshot.'} ${result.status?.draft?.message || ''}`
          : result.message || 'Could not complete the step.',
      );
    } catch {
      setMessage('Could not reach Chirp. Reload and retry.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <main>
      <p class="eyebrow">Phase 0 developer proof</p>
      <h1>Chirp</h1>
      <p>
        Capture the owned test page, then open the saved editor. Sending uses
        the approved staging destination.
      </p>
      {!enabled && (
        <p role="status">
          Test permissions and staging access are pending approval. Capture and
          sign-in are disabled.
        </p>
      )}
      {['CONNECT', 'DISCONNECT', 'CAPTURE', 'SEND', 'STATUS'].map((action) => (
        <button
          disabled={!enabled || busy}
          onClick={() => run('PROOF_' + action)}
        >
          {action === 'SEND' ? 'Send / Retry' : action.toLowerCase()}
        </button>
      ))}
      <button disabled={!enabled || busy} onClick={() => run('PROOF_OPEN_EDITOR')}>Open saved editor</button>
      <button disabled={busy} onClick={()=>void browser.runtime.openOptionsPage()}>Settings</button>
      {pageUrl && (
        <p>
          <a href={pageUrl} target="_blank" rel="noreferrer">
            Open in Notion
          </a>
        </p>
      )}
      <p role="status" aria-live="polite">
        {message}
      </p>
    </main>
  );
}
const root = document.getElementById('app');
if (!root) throw Error('Missing proof root');
render(<App />, root);
