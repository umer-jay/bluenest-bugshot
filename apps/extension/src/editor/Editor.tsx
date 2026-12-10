import type { ComponentChildren } from 'preact';
import { useEffect, useRef, useState } from 'preact/hooks';
import { icons,nativeIconSources } from './assets';
import {imageThumbnail} from './thumbnail';

export interface Person { id: string; name: string }
export interface Destination {
  id: string;
  name: string;
  projects: { id: string; name: string }[];
  people: Person[];
  editable: ('priority' | 'deadline' | 'assignee')[];
  slackChannel?: string;
  issues?:string[];
}
export interface Attachment {
  id: string;
  name: string;
  type: string;
  file?: File;
  previewUrl?: string;
}
export interface EditorDraft {
  destinationId: string;
  title: string;
  description: string;
  projectId: string;
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  deadline: string;
  assigneeId: string;
  postToSlack: boolean;
  attachments: Attachment[];
}
export const tools = ['cursor', 'pencil', 'rectangle', 'circle', 'arrow', 'line', 'text', 'pixelate'] as const;
export type Tool = typeof tools[number];
const toolNames: Record<Tool, string> = { cursor: 'Move', pencil: 'Pencil', rectangle: 'Rectangle', circle: 'Circle', arrow: 'Arrow', line: 'Line', text: 'Text', pixelate: 'Pixelate' };

export interface EditorProps {
  draft: EditorDraft;
  destinations: Destination[];
  reporter: Person;
  media: ComponentChildren;
  mediaActions?: ComponentChildren;
  onChange: (draft: EditorDraft) => void;
  onClose: () => void;
  onSubmit: (draft: EditorDraft) => Promise<void>;
  onDestinationOpen?: () => void;
  readOnly?: boolean;
  slackNotice?:string|undefined;
  allowAttachments?: boolean;
  preserveAssigneeOnDestinationChange?:boolean;
  attachmentLimits?:{count:number;bytes:number};
  submitDisabled?: boolean;
  submitLabel?: string;
  limits?: { title: number; description: number };
  annotation?: {
    active: Tool | 'crop';
    color: string;
    onSelect: (tool: Tool) => void;
    onColor: () => void;
    onUndo: () => void;
    onRedo: () => void;
    canUndo: boolean;
    canRedo: boolean;
  };
}

function DesignIcon({src}:{src:string}){return <img src={src} {...nativeIconSources[src]} alt=""/>;}

function AttachmentTile({ attachment, onRemove, disabled }: { attachment: Attachment; onRemove: () => void; disabled: boolean }) {
  const preview=useRef<HTMLImageElement>(null);
  const [url, setUrl] = useState(attachment.previewUrl);
  const [previewReady,setPreviewReady]=useState(false);
  useEffect(() => {
    const imageFile=attachment.file?.type.startsWith('image/');
    const original=imageFile?URL.createObjectURL(attachment.file!):attachment.previewUrl;
    setUrl(original);setPreviewReady(false);
    if(!original){setPreviewReady(true);return;}
    let active=true,thumbnail:string|undefined;
    const image=new Image();image.src=original;
    void image.decode().then(()=>imageThumbnail(image)).then(blob=>{
      if(!active)return;
      thumbnail=URL.createObjectURL(blob);setUrl(thumbnail);setPreviewReady(true);
    }).catch(()=>{if(active)setPreviewReady(true);/* Keep the original preview if this image cannot be sampled. */});
    return()=>{
      active=false;image.removeAttribute('src');
      // A failed send can replace File objects while the same tile stays mounted. Detach the
      // displayed old source before releasing it; the next effect supplies the replacement.
      const owned=[...(imageFile?[original]:[]),...(thumbnail?[thumbnail]:[])];
      const displayed=preview.current?.getAttribute('src');
      if(displayed&&owned.includes(displayed))preview.current?.removeAttribute('src');
      for(const source of owned)if(source)URL.revokeObjectURL(source);
    };
  }, [attachment.file,attachment.previewUrl]);
  return <li class="attachment" title={attachment.name}>
    {url ? <img ref={preview} class="attachment-image" data-preview-ready={String(previewReady)} src={url} alt={attachment.name} /> : <span class="file-tile">{attachment.type === 'application/pdf' ? <DesignIcon src={icons.pdf}/> : <span class="file-extension">{attachment.name.includes('.') ? attachment.name.split('.').at(-1)?.slice(0, 4).toUpperCase() : 'FILE'}</span>}<span class="sr-only">{attachment.name}</span></span>}
    <button type="button" class="remove-attachment" aria-label={`Remove ${attachment.name}`} disabled={disabled} onClick={onRemove}><DesignIcon src={icons.remove}/></button>
  </li>;
}

export function Editor(props: EditorProps) {
  const { draft, onChange } = props;
  const destination = props.destinations.find((item) => item.id === draft.destinationId);
  const project = destination?.projects.find((item) => item.id === draft.projectId);
  const form = useRef<HTMLFormElement>(null);
  const dialog = useRef<HTMLDivElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const submitting = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [choosingDestination, setChoosingDestination] = useState(false);
  const [dragging, setDragging] = useState(false);
  const dragDepth = useRef(0);
  const patch = (next: Partial<EditorDraft>) => onChange({ ...draft, ...next });
  const fieldsDisabled = pending || Boolean(props.readOnly);

  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.focus();
    return () => { if (previous instanceof HTMLElement) previous.focus(); };
  }, []);

  const addFiles = (files: File[]) => {
    if (!files.length || submitting.current || props.readOnly) return;
    if (props.allowAttachments === false) { setNotice('This report supports the captured screenshot only. Extra files were not added.'); return; }
    if(props.attachmentLimits&&(draft.attachments.length+files.length>props.attachmentLimits.count||files.some(file=>file.size>props.attachmentLimits!.bytes))){setNotice(`Choose up to ${props.attachmentLimits.count} files, each within the file size limit. Your existing files are kept.`);return;}
    patch({ attachments: [...draft.attachments, ...files.map((file) => ({ id: crypto.randomUUID(), file, name: file.name, type: file.type }))] });
  };
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (submitting.current || props.submitDisabled) return;
    if (!destination || !project || !draft.title.trim()) {
      setNotice('Add a title and choose a project before creating a card.');
      return;
    }
    submitting.current = true;
    setPending(true);
    setError('');
    setNotice('');
    try {
      // The parent owns the draft throughout sending; a failed send never clears it.
      await props.onSubmit({ ...draft, title: draft.title.trim() });
    } catch {
      setError('Your report is saved here. Try creating the card again.');
    } finally {
      submitting.current = false;
      setPending(false);
    }
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault(); event.stopPropagation();
      if (choosingDestination) setChoosingDestination(false); else props.onClose();
    } else if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
      event.preventDefault(); event.stopPropagation(); form.current?.requestSubmit();
    } else if (event.key === 'Tab') {
      const focusable = [...(dialog.current?.querySelectorAll<HTMLElement>('button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])') ?? [])].filter((item) => item.tabIndex >= 0 && item.getClientRects().length);
      const current = (dialog.current?.getRootNode() as ShadowRoot | undefined)?.activeElement;
      const first = focusable[0]; const last = focusable.at(-1);
      if (event.shiftKey && (current === first || current === dialog.current)) { event.preventDefault(); last?.focus(); }
      else if (!event.shiftKey && (current === last || current === dialog.current)) { event.preventDefault(); first?.focus(); }
    }
  };
  const isFiles = (event: DragEvent) => Array.from(event.dataTransfer?.types ?? []).includes('Files');
  return <div class="overlay" onKeyDown={onKeyDown}>
    <div class="editor-dialog" role="dialog" aria-modal="true" aria-label="Report a bug" tabIndex={-1} ref={dialog}>
      <section class="media-panel" aria-label="Screenshot editor">
        <button type="button" class="close-editor" aria-label="Close editor" onClick={props.onClose}><DesignIcon src={icons.close}/></button>
        <div class="media-viewport">{props.media}</div>{props.mediaActions}
        <div class={`annotation-toolbar${props.annotation ? ' live-tools' : ''}`} role="toolbar" aria-label="Annotation tools">
          <button class="color-tool" type="button" aria-label="Annotation color" disabled={!props.annotation || fieldsDisabled} onClick={props.annotation?.onColor}>{props.annotation && props.annotation.color!=='#d319e6' ? <span class="color-swatch" style={{background:props.annotation.color}} /> : <DesignIcon src={icons.color}/>}</button>
          <div class="tool-group">{tools.map((tool) => <button type="button" key={tool} class={tool === (props.annotation?.active ?? 'pencil') ? 'selected-tool' : ''} aria-label={toolNames[tool]} aria-pressed={tool === (props.annotation?.active ?? 'pencil')} disabled={!props.annotation || fieldsDisabled} onClick={() => props.annotation?.onSelect(tool)}><DesignIcon src={tool==='pencil' && props.annotation && props.annotation.active!=='pencil' ? icons.pencilIdle : icons[tool]}/></button>)}</div>
          <span class="toolbar-separator"><img src={icons.separator} alt="" /></span>
          <div class="tool-group"><button type="button" aria-label="Undo" disabled={!props.annotation?.canUndo || fieldsDisabled} onClick={props.annotation?.onUndo}><DesignIcon src={icons.undo}/></button><button type="button" aria-label="Redo" disabled={!props.annotation?.canRedo || fieldsDisabled} onClick={props.annotation?.onRedo}><DesignIcon src={icons.redo}/></button></div>
        </div>
      </section>
      <form class={`composer${dragging ? ' drag-active' : ''}`} ref={form} onSubmit={submit}
        onDragEnter={(event) => { if (isFiles(event)) { event.preventDefault(); dragDepth.current++; setDragging(true); } }}
        onDragLeave={(event) => { if (dragDepth.current > 0) { event.preventDefault(); if (--dragDepth.current <= 0) setDragging(false); } }}
        onDragOver={(event) => { if (isFiles(event)) event.preventDefault(); }}
        onDrop={(event) => { if (isFiles(event)) { event.preventDefault(); addFiles(Array.from(event.dataTransfer?.files ?? [])); dragDepth.current = 0; setDragging(false); } }}>
        <header class="destination-header"><p>Files to <strong>{destination?.name ?? 'Choose database'}</strong> · {project?.name ?? 'Choose project'}</p><button type="button" class="change-destination" disabled={fieldsDisabled || (props.destinations.length < 2 && !props.onDestinationOpen)} onClick={() => { if(!choosingDestination)props.onDestinationOpen?.(); setChoosingDestination(!choosingDestination); }} aria-expanded={choosingDestination}>Change</button></header>
        <img class="header-divider" src={icons.divider} alt="" />
        {choosingDestination && <div class="destination-picker"><label>Database<select aria-label="Database" value={draft.destinationId} onChange={(event) => {
          const next = props.destinations.find((item) => item.id === event.currentTarget.value);
          if (!next) return;
          patch({ destinationId: next.id, projectId: next.projects[0]?.id ?? '', ...(props.preserveAssigneeOnDestinationChange?{}:{assigneeId:''}), postToSlack: Boolean(next.slackChannel) });
          setChoosingDestination(false);
        }}>{props.destinations.map((item) => <option value={item.id} key={item.id} disabled={Boolean(item.issues?.length)}>{item.name}{item.issues?.length?` — ${item.issues.join(' ')}`:''}</option>)}</select></label></div>}
        <div class="writing-area">
          <label class="sr-only" for="chirp-title">Title</label><input id="chirp-title" class="report-title" placeholder="Title" required maxLength={props.limits?.title ?? 2000} value={draft.title} onInput={(event) => patch({ title: event.currentTarget.value })} disabled={pending} readOnly={props.readOnly} />
          <label class="sr-only" for="chirp-description">Description</label><textarea id="chirp-description" class="report-description" maxLength={props.limits?.description ?? 2000} placeholder="Write a description or paste files" value={draft.description} onInput={(event) => patch({ description: event.currentTarget.value })} onPaste={(event) => { const files = Array.from(event.clipboardData?.files ?? []); if (files.length) { event.preventDefault(); addFiles(files); } }} disabled={pending} readOnly={props.readOnly} />
        </div>
        {props.allowAttachments !== false && <div class="attachment-area">
          <ul class="attachments" aria-label="Attachments">{draft.attachments.map((attachment) => <AttachmentTile key={attachment.id} attachment={attachment} disabled={fieldsDisabled} onRemove={() => patch({ attachments: draft.attachments.filter((item) => item.id !== attachment.id) })} />)}</ul>
          <button type="button" class={draft.attachments.length ? 'add-attachment' : 'empty-attachments'} aria-label="Add attachments" onClick={() => fileInput.current?.click()} disabled={fieldsDisabled}>{draft.attachments.length ? '+' : 'Drop files or add attachments'}</button>
          <input ref={fileInput} class="sr-only" type="file" multiple aria-label="Choose attachments" tabIndex={-1} onChange={(event) => { addFiles(Array.from(event.currentTarget.files ?? [])); event.currentTarget.value = ''; }} disabled={fieldsDisabled} />
        </div>}
        <div class="composer-bottom">
          <img class="properties-divider" src={icons.propertiesDivider} alt="" />
          <div class="properties">
            <label class="property"><span>Project<span class="required">*</span></span><select aria-label="Project" required value={draft.projectId} onChange={(event) => patch({ projectId: event.currentTarget.value })} disabled={fieldsDisabled || ((destination?.projects.length ?? 0) < 2&&Boolean(project))}><option value="" disabled>Choose project</option>{draft.projectId&&!project&&<option value={draft.projectId} disabled>Unavailable project</option>}{destination?.projects.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><img src={icons.caret} alt="" /></label>
            {destination?.editable.includes('priority') && <label class="property"><span>Priority</span><select aria-label="Priority" value={draft.priority} onChange={(event) => patch({ priority: event.currentTarget.value as EditorDraft['priority'] })} disabled={fieldsDisabled}>{['Low', 'Medium', 'High', 'Critical'].map((value) => <option key={value}>{value}</option>)}</select><img src={icons.caret} alt="" /></label>}
            {destination?.editable.includes('deadline') && <label class="property"><span>Deadline</span><span class="date-field"><input type="date" class={draft.deadline ? '' : 'empty-date'} aria-label="Deadline" value={draft.deadline} onChange={(event) => patch({ deadline: event.currentTarget.value })} disabled={fieldsDisabled} />{!draft.deadline&&<span class="date-placeholder" aria-hidden="true">dd/mm/yyyy</span>}</span><img src={icons.calendar} alt="" /></label>}
            <div class="property reporter"><span>Reported by</span><span>{props.reporter.name}</span></div>
            {destination?.editable.includes('assignee') && <label class="property"><span>Assignee</span><select aria-label="Assignee" value={draft.assigneeId} onChange={(event) => patch({ assigneeId: event.currentTarget.value })} disabled={fieldsDisabled}><option value="">Select user</option>{draft.assigneeId&&!destination.people.some(person=>person.id===draft.assigneeId)&&<option value={draft.assigneeId} disabled>Unavailable person</option>}{destination.people.map((person) => <option key={person.id} value={person.id}>{person.name}</option>)}</select><img src={icons.caret} alt="" /></label>}
          </div>
          {destination?.slackChannel && <label class="slack-toggle"><input type="checkbox" checked={draft.postToSlack} onChange={(event) => patch({ postToSlack: event.currentTarget.checked })} disabled={fieldsDisabled} /> Post to #{destination.slackChannel}</label>}
          {destination?.slackChannel&&props.slackNotice&&<p class="slack-notice">{props.slackNotice}</p>}
          {(error || notice) && <p class="send-error" role="alert">{error || notice}</p>}
          <button type="submit" class="create-card" disabled={pending || props.submitDisabled} aria-busy={pending} aria-keyshortcuts="Meta+Enter Control+Enter"><span>{pending ? 'Creating card…' : error ? 'Retry' : props.submitLabel ?? 'Create card'}</span><kbd aria-hidden="true">⌘↵</kbd></button>
        </div>
        {dragging && <div class="drop-indicator">Drop files to attach them</div>}
      </form>
    </div>
  </div>;
}
