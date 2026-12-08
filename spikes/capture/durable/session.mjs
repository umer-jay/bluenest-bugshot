import { connect, until } from './cdp.mjs';
// Caller must launch and own this disposable profile. Never pass a user's debugger port.
export async function researchSession(build, port = 18744) {
  const client = await connect(port), pages = [];
  const extension = await client.send('Extensions.loadUnpacked', { path: build });
  async function page(url) {
    const { targetId } = await client.send('Target.createTarget', { url });
    const { sessionId } = await client.send('Target.attachToTarget', { targetId, flatten: true });
    const p = { targetId, sessionId };
    p.evaluate = async expression => {
      const r = await client.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId);
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    p.ready = () => until(async () => { try { return await p.evaluate(`(${JSON.stringify(url)}==='about:blank'||location.href!=='about:blank')&&document.readyState === 'complete'`); } catch { return false; } }, 'page ready', 30000);
    p.show = () => client.send('Page.bringToFront', {}, sessionId);
    p.navigate = async next => {
      const navigation = await client.send('Page.navigate', { url: next }, sessionId);
      await until(async () => { try {
        const { frameTree } = await client.send('Page.getFrameTree', {}, sessionId);
        if (navigation.loaderId && frameTree.frame.loaderId !== navigation.loaderId) return false;
        return await p.evaluate(`location.href === ${JSON.stringify(next)} && document.readyState === 'complete'`);
      } catch { return false; } }, 'navigation ready', 30000);
    };
    await client.send('Page.enable', {}, sessionId);
    pages.push(p); await p.ready(); return p;
  }
  const control = await page(`chrome-extension://${extension.id}/control.html`);
  const message = payload => control.evaluate(`chrome.runtime.sendMessage(${JSON.stringify(payload)})`);
  const report = () => message({ type: 'chirpResearch:report' });
  const tabId = async p => {
    const url = await p.evaluate('location.href');
    return control.evaluate(`chrome.tabs.query({}).then(tabs=>tabs.find(t=>t.url===${JSON.stringify(url)})?.id)`);
  };
  const start = async p => {
    await p.show();
    const url = await p.evaluate('location.href');
    const { targetInfos } = await client.send('Target.getTargets', { filter: [{ type: 'tab', exclude: false }] });
    const target = targetInfos.find(t => t.url === url);
    if (!target) throw new Error('Owned tab target missing');
    await client.send('Extensions.triggerAction', { id: extension.id, targetId: target.targetId });
    await until(() => p.evaluate('!!window.__chirpSpike?.status().active'), 'collector active');
  };
  return { client, extension, page, control, report, start,
    stop: async p => message({ type: 'chirpResearch:stop', tabId: await tabId(p) }),
    async close() {
      await client.send('Extensions.uninstall', { id: extension.id }).catch(() => {});
      for (const p of pages) await client.send('Target.closeTarget', { targetId: p.targetId }).catch(() => {});
      client.close();
    },
  };
}
