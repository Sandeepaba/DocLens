'use client';
import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';
type Doc = { id: string; name: string; version: number; pages: number };
type Src = { n: number; doc: string; version: number; page: number; snippet: string };
type Msg = { role: 'user' | 'assistant'; text: string; sources?: Src[]; error?: boolean };
type ConfirmAction = { title: string; message: string; confirmLabel: string; danger?: boolean; run: () => void };

async function api(path: string, token: string | null, opts: RequestInit = {}) {
  const isForm = opts.body instanceof FormData;
  const r = await fetch(API + path, {
    ...opts,
    headers: { ...(opts.body && !isForm ? { 'Content-Type': 'application/json' } : {}), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
  }).catch(() => { throw Object.assign(new Error('Cannot reach the server. Is it running?'), { status: 0 }); });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong.'), { status: r.status });
  return j;
}

function Icon({ name, className = '' }: { name: 'file' | 'upload' | 'trash' | 'logout' | 'close' | 'send' | 'menu' | 'spark'; className?: string }) {
  const paths: Record<typeof name, React.ReactNode> = {
    file: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M8 13h8M8 17h8" /></>,
    upload: <><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><path d="m17 8-5-5-5 5M12 3v12" /></>,
    trash: <><path d="M3 6h18M8 6V4h8v2m3 0-1 14H6L5 6m4 4v6m6-6v6" /></>,
    logout: <><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5m5 5H9" /></>,
    close: <><path d="m18 6-12 12M6 6l12 12" /></>,
    send: <><path d="m22 2-7 20-4-9-9-4Z" /><path d="M22 2 11 13" /></>,
    menu: <><path d="M4 6h16M4 12h16M4 18h16" /></>,
    spark: <><path d="m12 3 1.9 5.8L20 11l-6.1 2.2L12 19l-1.9-5.8L4 11l6.1-2.2L12 3Z" /><path d="m19 14 1.2 2.8L23 18l-2.8 1.2L19 22l-1.2-2.8L15 18l2.8-1.2L19 14Z" /></>,
  };
  return <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

export default function Home() {
  const [token, setToken] = useState<string | null | undefined>(undefined);
  const [email, setEmail] = useState('');
  useEffect(() => { setToken(localStorage.getItem('token')); setEmail(localStorage.getItem('email') || ''); }, []);
  const signIn = (t: string, e: string) => { localStorage.setItem('token', t); localStorage.setItem('email', e); setToken(t); setEmail(e); };
  const signOut = () => { localStorage.removeItem('token'); localStorage.removeItem('email'); setToken(null); setEmail(''); };
  if (token === undefined) return <main className="min-h-dvh bg-[#080808]" />;
  return token ? <Workspace token={token} email={email} signOut={signOut} /> : <Auth onDone={signIn} />;
}

function Auth({ onDone }: { onDone: (t: string, e: string) => void }) {
  const [mode, setMode] = useState<'login' | 'signup'>('signup');
  const [email, setEmail] = useState(''); const [pw, setPw] = useState('');
  const [err, setErr] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setErr('');
    try { const r = await api('/api/' + mode, null, { method: 'POST', body: JSON.stringify({ email, password: pw }) }); onDone(r.token, r.email); }
    catch (x: any) { setErr(x.message); } finally { setBusy(false); }
  }
  return (
    <main className="auth-shell">
      <div className="auth-card">
        <section className="auth-intro">
          <div className="brand-mark"><Icon name="file" className="h-5 w-5" /></div>
          <span className="eyebrow">YOUR PRIVATE READING SPACE</span>
          <h1>Make sense<br />of every document.</h1>
          <p>Ask questions. Get clear answers grounded in your own files, with sources you can verify.</p>
          <div className="auth-proof"><span className="proof-dot" /> Private by design <span className="proof-separator">·</span> Citations included</div>
        </section>
        <form onSubmit={submit} className="auth-form">
          <div>
            <p className="eyebrow">{mode === 'signup' ? 'GET STARTED' : 'WELCOME BACK'}</p>
            <h2>{mode === 'signup' ? 'Create your account' : 'Sign in to DocLens'}</h2>
            <p className="auth-subtitle">{mode === 'signup' ? 'Your documents, easier to understand.' : 'Pick up where you left off.'}</p>
          </div>
          <div className="mode-switch" role="tablist" aria-label="Account access">
            <button type="button" role="tab" aria-selected={mode === 'signup'} className={mode === 'signup' ? 'active' : ''} onClick={() => { setMode('signup'); setErr(''); }}>Create account</button>
            <button type="button" role="tab" aria-selected={mode === 'login'} className={mode === 'login' ? 'active' : ''} onClick={() => { setMode('login'); setErr(''); }}>Sign in</button>
          </div>
          <label className="field-label">Email address
            <input className="glass-input" type="email" required placeholder="you@example.com" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
          </label>
          <label className="field-label">Password
            <input className="glass-input" type="password" required minLength={8} placeholder={mode === 'login' ? 'Enter your password' : 'At least 8 characters'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pw} onChange={e => setPw(e.target.value)} />
          </label>
          {err && <p role="alert" className="form-error">{err}</p>}
          <button disabled={busy} className="primary-button w-full">{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : 'Sign in'}<span aria-hidden="true">→</span></button>
          <p className="auth-footnote">{mode === 'signup' ? 'Already have an account?' : 'New to DocLens?'} <button type="button" onClick={() => { setMode(mode === 'login' ? 'signup' : 'login'); setErr(''); }}>{mode === 'signup' ? 'Sign in' : 'Create one'}</button></p>
        </form>
      </div>
    </main>
  );
}

function Workspace({ token, email, signOut }: { token: string; email: string; signOut: () => void }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [q, setQ] = useState(''); const [asking, setAsking] = useState(false);
  const [status, setStatus] = useState(''); const [uploading, setUploading] = useState(false);
  const [mobileDocsOpen, setMobileDocsOpen] = useState(false);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [uploadError, setUploadError] = useState('');
  const [dragActive, setDragActive] = useState(false);
  const [confirmation, setConfirmation] = useState<ConfirmAction | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const guard = (x: any) => { if (x.status === 401) signOut(); return x.message as string; };
  const load = () => api('/api/docs', token).then(setDocs).catch(x => setStatus(guard(x)));
  useEffect(() => { load(); }, []);
  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [msgs, asking]);
  useEffect(() => {
    if (!confirmation) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setConfirmation(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [confirmation]);

  function openUpload() {
    setMobileDocsOpen(false);
    setUploadError('');
    setUploadOpen(true);
  }
  function addUploadFiles(incoming: FileList | File[]) {
    const accepted: File[] = [];
    const rejected: string[] = [];
    for (const file of Array.from(incoming)) {
      if (!/\.(pdf|txt|md)$/i.test(file.name)) rejected.push(`${file.name}: unsupported format.`);
      else if (file.size > 20 * 1024 * 1024) rejected.push(`${file.name}: larger than 20 MB.`);
      else accepted.push(file);
    }
    if (rejected.length) setUploadError(rejected.join(' '));
    else setUploadError('');
    setSelectedFiles(current => {
      const merged = [...current, ...accepted];
      return merged.filter((file, index) => merged.findIndex(other => other.name === file.name && other.size === file.size && other.lastModified === file.lastModified) === index);
    });
  }
  async function onFiles(files: File[]) {
    if (!files?.length) return;
    setUploading(true); const notes: string[] = []; const failedFiles: File[] = []; const failures: string[] = [];
    for (const f of Array.from(files)) {
      setStatus(`Reading ${f.name}…`);
      const fd = new FormData(); fd.append('file', f);
      try { const r = await api('/api/docs', token, { method: 'POST', body: fd }); notes.push(r.replaced ? `${f.name}: replaced the old version (now v${r.version}).` : `${f.name}: added.`); }
      catch (x: any) { const error = `${f.name}: ${guard(x)}`; notes.push(error); failures.push(error); failedFiles.push(f); }
    }
    setStatus(notes.join(' ')); setUploading(false); setSelectedFiles(failedFiles); setUploadError(failures.join(' ')); load();
    if (!failedFiles.length) setUploadOpen(false);
  }
  async function remove(d: Doc) {
    setConfirmation({
      title: 'Delete this document?',
      message: `"${d.name}" and its searchable content will be permanently removed.`,
      confirmLabel: 'Delete document',
      danger: true,
      run: () => {
        setConfirmation(null);
        api('/api/docs/' + d.id, token, { method: 'DELETE' })
          .then(() => { setStatus(`Deleted ${d.name}.`); load(); })
          .catch(x => setStatus(guard(x)));
      },
    });
  }
  async function ask(e: React.FormEvent) {
    e.preventDefault(); const question = q.trim(); if (!question || asking) return;
    const history = msgs.filter(m => !m.error).map(({ role, text }) => ({ role, text }));
    setMsgs(m => [...m, { role: 'user', text: question }]); setQ(''); setAsking(true);
    try { const r = await api('/api/chat', token, { method: 'POST', body: JSON.stringify({ question, history }) }); setMsgs(m => [...m, { role: 'assistant', text: r.answer, sources: r.sources }]); }
    catch (x: any) { setMsgs(m => [...m, { role: 'assistant', text: guard(x), error: true }]); } finally { setAsking(false); inputRef.current?.focus(); }
  }
  function requestSignOut() {
    setConfirmation({ title: 'Sign out of DocLens?', message: 'Your documents will stay safe. You can sign in again anytime.', confirmLabel: 'Sign out', run: () => { setConfirmation(null); signOut(); } });
  }
  function requestDeleteAccount() {
    setConfirmation({
      title: 'Delete your account?',
      message: 'This permanently deletes your account and every document you uploaded. This action cannot be undone.',
      confirmLabel: 'Delete account',
      danger: true,
      run: () => {
        setConfirmation(null);
        api('/api/account', token, { method: 'DELETE' })
          .then(signOut)
          .catch(x => setStatus(guard(x)));
      },
    });
  }

  const documentPanel = (
    <>
      <div className="sidebar-brand">
        <div className="brand-mark small"><Icon name="file" className="h-4 w-4" /></div>
        <div><strong>DocLens</strong><span>DOCUMENT LIBRARY</span></div>
        <button className="icon-button mobile-only" aria-label="Close documents" onClick={() => setMobileDocsOpen(false)}><Icon name="close" className="h-5 w-5" /></button>
      </div>
      <button type="button" className={`upload-tile ${uploading ? 'is-disabled' : ''}`} disabled={uploading} onClick={openUpload}>
        <span className="upload-icon"><Icon name="upload" className="h-5 w-5" /></span>
        <span><strong>{uploading ? 'Uploading…' : 'Add documents'}</strong><small>PDF, TXT or Markdown</small></span>
      </button>
      <p className="sidebar-hint">Same filename replaces the previous version.</p>
      <div className="library-heading"><span>Your library</span><span className="count-pill">{docs.length}</span></div>
      <ul className="document-list">
        {docs.length === 0 && <li className="empty-library"><Icon name="file" className="h-5 w-5" /><span>No documents yet</span></li>}
        {docs.map(d => (
          <li key={d.id} className="document-item">
            <span className="doc-icon"><Icon name="file" className="h-4 w-4" /></span>
            <span className="doc-meta"><strong title={d.name}>{d.name}</strong><small>v{d.version} · {d.pages} {d.pages === 1 ? 'page' : 'pages'}</small></span>
            <button onClick={() => remove(d)} className="doc-delete" aria-label={`Delete ${d.name}`} title="Delete document"><Icon name="trash" className="h-4 w-4" /></button>
          </li>
        ))}
      </ul>
      {status && <p role="status" className="sidebar-status">{status}</p>}
      <div className="sidebar-account">
        <div className="avatar">{(email[0] || 'U').toUpperCase()}</div>
        <span className="account-email" title={email}>{email}</span>
        <div className="account-actions">
          <button onClick={requestSignOut} title="Sign out" aria-label="Sign out"><Icon name="logout" className="h-4 w-4" /></button>
          <button onClick={requestDeleteAccount} className="delete-account-button">Delete account</button>
        </div>
      </div>
    </>
  );

  return (
    <main className="workspace">
      <aside className="desktop-sidebar glass-panel">{documentPanel}</aside>
      {mobileDocsOpen && <div className="mobile-drawer-backdrop" onMouseDown={e => { if (e.target === e.currentTarget) setMobileDocsOpen(false); }}><aside className="mobile-drawer glass-panel">{documentPanel}</aside></div>}
      <section className="chat-shell">
        <header className="chat-header glass-panel">
          <button className="icon-button mobile-only" aria-label="Open documents" onClick={() => setMobileDocsOpen(true)}><Icon name="menu" className="h-5 w-5" /></button>
          <div className="mobile-brand"><div className="brand-mark small"><Icon name="file" className="h-4 w-4" /></div><strong>DocLens</strong></div>
          <div className="chat-context"><span className="live-dot" /> Private workspace <span className="context-divider">/</span> {docs.length} {docs.length === 1 ? 'document' : 'documents'}</div>
          <button className="header-account" onClick={requestSignOut} title="Sign out"><span className="avatar small-avatar">{(email[0] || 'U').toUpperCase()}</span><span className="header-email">{email}</span><Icon name="logout" className="h-4 w-4" /></button>
        </header>

        <div className="conversation-scroll">
          <div className={`conversation ${msgs.length === 0 ? 'is-empty' : ''}`}>
            {msgs.length === 0 ? (
              <div className="welcome-card">
                <div className="welcome-icon"><Icon name="spark" className="h-6 w-6" /></div>
                <p className="eyebrow">YOUR DOCUMENTS, IN CONTEXT</p>
                <h1>{docs.length ? <>What would you like<br className="desktop-break" /> to understand?</> : <>A clearer way<br className="desktop-break" /> to read.</>}</h1>
                <p className="welcome-copy">{docs.length ? 'Ask a question and DocLens will find the answer in your files, with page citations.' : 'Add a PDF, text file or Markdown document to start asking questions.'}</p>
                {docs.length === 0 && <button className="welcome-upload" onClick={openUpload}><Icon name="upload" className="h-4 w-4" /> Add your first document</button>}
              </div>
            ) : msgs.map((m, i) => (
              <article key={i} className={`message-row ${m.role === 'user' ? 'user-row' : 'assistant-row'}`}>
                {m.role === 'assistant' && <div className="assistant-avatar"><Icon name="spark" className="h-4 w-4" /></div>}
                <div className={`message-content ${m.role === 'user' ? 'user-message' : `assistant-message ${m.error ? 'message-error' : ''}`}`}>
                  {m.role === 'assistant' ? (
                    <ReactMarkdown remarkPlugins={[remarkGfm]} components={{
                      p: ({ children }) => <p className="mb-2 leading-7 last:mb-0">{children}</p>,
                      strong: ({ children }) => <strong className="font-semibold text-white">{children}</strong>,
                      ul: ({ children }) => <ul className="mb-3 list-disc space-y-1.5 pl-5 last:mb-0">{children}</ul>,
                      ol: ({ children }) => <ol className="mb-3 list-decimal space-y-1.5 pl-5 last:mb-0">{children}</ol>,
                      li: ({ children }) => <li className="leading-7">{children}</li>,
                      h1: ({ children }) => <h1 className="mb-2 mt-4 text-xl font-semibold first:mt-0">{children}</h1>,
                      h2: ({ children }) => <h2 className="mb-2 mt-4 text-lg font-semibold first:mt-0">{children}</h2>,
                      h3: ({ children }) => <h3 className="mb-2 mt-4 font-semibold first:mt-0">{children}</h3>,
                      a: ({ children, href }) => <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">{children}</a>,
                    }}>{m.text}</ReactMarkdown>
                  ) : <p className="whitespace-pre-wrap leading-7">{m.text}</p>}
                  {!!m.sources?.length && <div className="source-list">
                    {m.sources.map(s => <details key={s.n} className="source-card"><summary><span className="source-number">[{s.n}]</span><span>{s.doc}</span><span className="source-page">Page {s.page}</span></summary><p>{s.snippet}</p></details>)}
                  </div>}
                </div>
              </article>
            ))}
            {asking && <div className="message-row assistant-row"><div className="assistant-avatar"><Icon name="spark" className="h-4 w-4" /></div><div className="thinking-pill"><span /><span /><span /> Searching your documents…</div></div>}
            <div ref={end} />
          </div>
        </div>
        <div className="composer-wrap">
          <form onSubmit={ask} className="composer glass-panel">
            <input ref={inputRef} value={q} onChange={e => setQ(e.target.value)} maxLength={2000} placeholder={docs.length ? 'Ask anything about your documents…' : 'Add a document to start chatting'} disabled={!docs.length || asking} aria-label="Ask your documents" />
            <span className="composer-hint">↵</span>
            <button disabled={!docs.length || asking || !q.trim()} aria-label="Send question" className="send-button"><Icon name="send" className="h-4 w-4" /></button>
          </form>
          <p className="composer-note">Answers are based on your documents and include source citations.</p>
        </div>
      </section>
      {uploadOpen && <div className="modal-backdrop upload-backdrop" role="presentation" onMouseDown={e => { if (!uploading && e.target === e.currentTarget) { setUploadOpen(false); setSelectedFiles([]); setUploadError(''); } }}>
        <section className="upload-modal glass-panel" role="dialog" aria-modal="true" aria-labelledby="upload-title">
          <div className="upload-modal-header">
            <div><p className="eyebrow">PDF · TXT · MARKDOWN</p><h2 id="upload-title">Add documents</h2><p>Your files stay private and searchable in your workspace.</p></div>
            <button type="button" className="icon-button" disabled={uploading} aria-label="Close upload window" onClick={() => { setUploadOpen(false); setSelectedFiles([]); setUploadError(''); }}><Icon name="close" className="h-5 w-5" /></button>
          </div>
          <input ref={uploadInputRef} type="file" multiple hidden accept=".pdf,.txt,.md" disabled={uploading} onChange={e => { if (e.target.files) addUploadFiles(e.target.files); e.target.value = ''; }} />
          <button type="button" className={`drop-zone ${dragActive ? 'drag-active' : ''} ${uploading ? 'drop-disabled' : ''}`} disabled={uploading}
            onClick={() => uploadInputRef.current?.click()}
            onDragEnter={e => { e.preventDefault(); setDragActive(true); }}
            onDragOver={e => e.preventDefault()}
            onDragLeave={e => { e.preventDefault(); if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDragActive(false); }}
            onDrop={e => { e.preventDefault(); setDragActive(false); if (e.dataTransfer.files) addUploadFiles(e.dataTransfer.files); }}>
            <span className="drop-icon"><Icon name="upload" className="h-6 w-6" /></span>
            <strong>{dragActive ? 'Drop your files here' : 'Drag files here to upload'}</strong>
            <span>or <span className="browse-link">browse files</span> on your device</span>
            <small>PDF, TXT or MD · up to 20 MB per file</small>
          </button>
          {uploadError && <p role="alert" className="upload-error">{uploadError}</p>}
          {selectedFiles.length > 0 && <div className="selected-files">
            <div className="selected-heading"><strong>Selected files</strong><span>{selectedFiles.length}</span></div>
            <ul>{selectedFiles.map((file, i) => <li key={`${file.name}-${file.lastModified}-${i}`}>
              <span className="selected-file-icon"><Icon name="file" className="h-4 w-4" /></span>
              <span className="selected-file-meta"><strong title={file.name}>{file.name}</strong><small>{file.size < 1024 * 1024 ? `${Math.max(1, Math.round(file.size / 1024))} KB` : `${(file.size / (1024 * 1024)).toFixed(1)} MB`}</small></span>
              {uploading && <span className="file-progress" aria-label="Uploading" />}
              {!uploading && <button type="button" className="remove-file" aria-label={`Remove ${file.name}`} onClick={() => setSelectedFiles(current => current.filter((_, index) => index !== i))}><Icon name="close" className="h-4 w-4" /></button>}
            </li>)}</ul>
          </div>}
          {uploading && <p className="upload-progress-message" role="status">{status || 'Preparing uploads…'} Files are processed one at a time.</p>}
          <div className="upload-modal-footer">
            <span>Same filename replaces the existing version.</span>
            <button type="button" className="primary-button" disabled={!selectedFiles.length || uploading} onClick={() => onFiles(selectedFiles)}>
              <Icon name="upload" className="h-4 w-4" />{uploading ? 'Uploading…' : `Upload ${selectedFiles.length ? `${selectedFiles.length} file${selectedFiles.length === 1 ? '' : 's'}` : 'files'}`}
            </button>
          </div>
        </section>
      </div>}
      {confirmation && <div className="modal-backdrop" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setConfirmation(null); }}>
        <section className="confirm-modal glass-panel" role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-message">
          <div className={`confirm-icon ${confirmation.danger ? 'danger' : ''}`}><Icon name={confirmation.danger ? 'trash' : 'logout'} className="h-5 w-5" /></div>
          <h2 id="confirm-title">{confirmation.title}</h2><p id="confirm-message">{confirmation.message}</p>
          <div className="confirm-actions"><button className="secondary-button" onClick={() => setConfirmation(null)}>Cancel</button><button className={`primary-button ${confirmation.danger ? 'danger-button' : ''}`} onClick={confirmation.run}>{confirmation.confirmLabel}</button></div>
        </section>
      </div>}
    </main>
  );
}
