import { render } from 'preact';
import { useState } from 'preact/hooks';
import { Editor, type Destination, type EditorDraft } from '../../src/editor/Editor';
import { loadEditorFonts } from '../../src/editor/assets';
import styles from '../../src/editor/editor.css?inline';
import screenshot from '../../src/editor/assets/capture-layer.png';
import attachment from '../../src/editor/assets/4b6e8.png';
import { SavedEditor, savedEditorTarget } from '../../src/editor/SavedEditor';

// Isolated review entrypoint, intentionally separate from the real capture/send proof.
// The reusable Editor receives its media, destination schema, owner and send controller.
const destinations: Destination[] = [
  { id: 'bugs', name: 'Bugs', projects: [{ id: 'poubel', name: 'Poubel' }, { id: 'chirp', name: 'Chirp' }], people: [{ id: 'axel', name: 'Axel' }, { id: 'qa', name: 'QA teammate' }], editable: ['priority', 'deadline', 'assignee'] },
  { id: 'review', name: 'Review', projects: [{ id: 'chirp', name: 'Chirp' }], people: [{ id: 'qa', name: 'QA teammate' }], editable: ['priority', 'assignee'], slackChannel: 'qa' },
];

function Preview() {
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState<EditorDraft>({
    destinationId: 'bugs', title: '', description: '', projectId: 'poubel', priority: 'Medium', deadline: '', assigneeId: '', postToSlack: false,
    attachments: [
      { id: 'image', name: 'Reference attachment.png', type: 'image/png', previewUrl: attachment },
      { id: 'pdf', name: 'Reference attachment.pdf', type: 'application/pdf' },
    ],
  });
  return open ? <Editor draft={draft} destinations={destinations} reporter={{ id: 'preview-reporter', name: 'Axel' }} onChange={setDraft} onClose={() => setOpen(false)} onSubmit={async () => { throw new Error('Preview has no sender'); }} media={<img class="reference-capture" src={screenshot} alt="Captured website" />} /> : <div class="preview-closed"><p>Editor preview. No report has been sent.</p><button onClick={() => setOpen(true)}>Reopen editor</button></div>;
}

const root = document.getElementById('app');
if (!root) throw new Error('[chirp] Missing editor root');
document.body.style.margin = '0';
document.body.style.background = '#fff';
const shadow = root.attachShadow({ mode: 'open' });
const sheet = document.createElement('style');
sheet.textContent = styles;
shadow.append(sheet);
const mount = document.createElement('div');
shadow.append(mount);
await loadEditorFonts();
render(location.search || location.hash ? <SavedEditor target={savedEditorTarget(location.search, location.hash)} /> : <Preview />, mount);
