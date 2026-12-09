import { openInPage,handleInPage,authorizedFrame,inpageMessageSchema,cancelInPageCapture } from '../src/inpage';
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
    if(message.type==='INPAGE_OPEN'&&sender.url===browser.runtime.getURL('/launch.html')&&!sender.tab){
      void navigator.locks.request('chirp-proof-flow',async()=>{try{await openInPage();reply({ok:true});}catch{reply({ok:false,message:'Could not open Chirp. Check Notion connection in Settings; your saved reports are kept.'});}});return true;
    }
    if(message.type==='INPAGE_CANCEL_CAPTURE'){
      void cancelInPageCapture(message,sender).then(reply).catch(()=>reply({ok:false,message:'The capture session changed. Your saved reports are kept.'}));return true;
    }
    if(inpageMessageSchema.safeParse(message).success){
      void navigator.locks.request('chirp-proof-flow',async()=>{try{reply(await handleInPage(message,sender));}catch(error){const captureError=message.type==='INPAGE_CAPTURE'&&error instanceof Error&&/^(This capture|This page|This screenshot|The page size|The page moved|The page zoom|The capture scale|Capture stopped|The active tab|The source page|Could not measure|Could not prepare|The full-page)/.test(error.message);reply({ok:false,message:captureError?(error as Error).message:'Could not complete this step. The page or destination may have changed. Your report is saved; reopen Chirp or retry without remembering the mapping.'});}});return true;
    }
    if(sender.url?.startsWith(browser.runtime.getURL('/inpage.html')+'?nonce=')){
      const editor=parseEditorMessage(message);if(!editor)return false;
      void navigator.locks.request('chirp-proof-flow',async()=>{try{const bound=await authorizedFrame(sender);if(!bound||bound.tabId!==editor.tabId)throw Error();reply(await handleEditorMessage(editor));}catch{reply({ok:false,message:'The page session changed. Your saved report is kept. Open Chirp again.'});}});return true;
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
