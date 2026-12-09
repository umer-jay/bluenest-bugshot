import { handleSettingsMessage, settingsSender } from '../src/settings-background';
import { settingsMessageSchema } from '../src/settings-contract';
import { FOUNDATION_PING } from '@chirp/shared';
import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { connect, disconnect } from '../src/auth';
import { parseEditorMessage } from '../src/editor-contract';
import { handleEditorMessage, isEditorSender } from '../src/editor-background';
import {
  captureProof,
  proofAvailable,
  proofStatus,
  sendProof,
  openProofEditor,
} from '../src/proof';

export default defineBackground(() => {
  browser.runtime.onMessage.addListener((message: unknown, sender, reply) => {
    if (
      sender.id !== browser.runtime.id ||
      typeof message !== 'object' ||
      message === null ||
      !('type' in message)
    )
      return false;
    if (message.type === FOUNDATION_PING) {
      reply({ ready: true });
      return false;
    }
    if(settingsMessageSchema.safeParse(message).success&&settingsSender(sender)){
      if(!navigator.locks){reply({ok:false,message:'Could not open Settings in this Chrome build.'});return false;}
      void navigator.locks.request('chirp-proof-flow',async()=>reply(await handleSettingsMessage(message)));return true;
    }
    const editorMessage = parseEditorMessage(message);
    if (editorMessage && isEditorSender(sender, editorMessage)) {
      if (!proofAvailable() || !navigator.locks) {
        reply({ ok: false, message: 'Chirp cannot open the saved editor in this Chrome build.' });
        return false;
      }
      void navigator.locks.request('chirp-proof-flow', async () => reply(await handleEditorMessage(editorMessage)));
      return true;
    }
    // Content-script messages cannot start auth/capture or receive session credentials.
    if (
      sender.tab ||
      sender.url !== browser.runtime.getURL('/proof.html') ||
      Object.keys(message).length !== 1
    )
      return false;
    if (
      ![
        'PROOF_CONNECT',
        'PROOF_DISCONNECT',
        'PROOF_CAPTURE',
        'PROOF_SEND',
        'PROOF_STATUS',
        'PROOF_OPEN_EDITOR',
      ].includes(String(message.type))
    )
      return false;
    if (!proofAvailable()) {
      reply({
        ok: false,
        message: 'The Phase 0 proof permissions are not enabled.',
      });
      return false;
    }
    if (!navigator.locks) {
      reply({
        ok: false,
        message: 'This Chrome build cannot run the proof flow.',
      });
      return false;
    }
    void navigator.locks.request('chirp-proof-flow', async () => {
      try {
        if (message.type === 'PROOF_CONNECT') await connect();
        if (message.type === 'PROOF_DISCONNECT') await disconnect();
        if (message.type === 'PROOF_CAPTURE') await captureProof();
        if (message.type === 'PROOF_SEND') await sendProof();
        if (message.type === 'PROOF_OPEN_EDITOR') {
          await openProofEditor();
          reply({ ok: true });
          return;
        }
        reply({ ok: true, status: await proofStatus() });
      } catch {
        reply({
          ok: false,
          message:
            'Could not complete this step. Your saved screenshot is kept. Reconnect or retry.',
        });
      }
    });
    return true;
  });
});
