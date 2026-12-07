import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BlockView, themeVars } from '../components/BlockView';
import { Logo } from '../components/Nav';
import { api } from '../lib/api';
import { withTransition } from '../lib/motion';
import { BLOCKS, BLOCK_BY_TYPE, FORM_TYPES, PALETTES, uid, type Block, type BlockType, type Design, type PaletteKey, type Submission } from '../lib/types';

type Device = 'desktop' | 'mobile' | 'email';
type Tab = 'design' | 'responses' | 'share';
type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export default function Studio() {
  const { id = '' } = useParams();
  const [design, setDesign] = useState<Design | null>(null);
  const [loadErr, setLoadErr] = useState('');
  const [past, setPast] = useState<Design[]>([]);
  const [future, setFuture] = useState<Design[]>([]);
  const [sel, setSel] = useState<string | null>(null);
  const [device, setDevice] = useState<Device>('desktop');
  const [tab, setTab] = useState<Tab>('design');
  const [preview, setPreview] = useState(false);
  const [save, setSave] = useState<SaveState>('idle');
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [toast, setToast] = useState('');
  const [subs, setSubs] = useState<Submission[] | null>(null);
  const [previewValues, setPreviewValues] = useState<Record<string, string>>({});
  const dragRef = useRef<{ kind: 'new'; type: BlockType } | { kind: 'move'; id: string } | null>(null);
  const lastGroup = useRef<{ key: string; at: number } | null>(null);
  const dirty = useRef(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    api.get(id).then((d) => { setDesign(d); setDevice(d.kind === 'email' ? 'email' : 'desktop'); }).catch((e) => setLoadErr(e.message));
  }, [id]);

  const say = (m: string) => { setToast(m); window.setTimeout(() => setToast((t) => (t === m ? '' : t)), 2600); };

  /** Every edit goes through here so undo/redo and autosave stay consistent. Rapid typing in one field is grouped. */
  const designRef = useRef<Design | null>(null);
  designRef.current = design;
  const commit = useCallback((next: Design, group?: string) => {
    const cur = designRef.current;
    const now = Date.now();
    const grouped = group && lastGroup.current?.key === group && now - lastGroup.current.at < 900;
    lastGroup.current = group ? { key: group, at: now } : null;
    if (cur && !grouped) setPast((p) => [...p.slice(-59), cur]);
    setFuture([]);
    designRef.current = next;
    setDesign(next);
    dirty.current = true;
  }, []);

  // debounced autosave
  useEffect(() => {
    if (!design || !dirty.current) return;
    setSave('saving');
    const t = window.setTimeout(() => {
      api.save(design).then(() => { setSave('saved'); dirty.current = false; }).catch(() => setSave('error'));
    }, 700);
    return () => window.clearTimeout(t);
  }, [design]);

  const undo = () => {
    if (!past.length || !design) return;
    setFuture([design, ...future]); setDesign(past[past.length - 1]); setPast(past.slice(0, -1));
    dirty.current = true; lastGroup.current = null;
  };
  const redo = () => {
    if (!future.length || !design) return;
    setPast([...past, design]); setDesign(future[0]); setFuture(future.slice(1));
    dirty.current = true; lastGroup.current = null;
  };

  const blocks = design?.blocks ?? [];
  const selected = blocks.find((b) => b.id === sel) ?? null;
  const setBlocks = (next: Block[], group?: string) => design && commit({ ...design, blocks: next }, group);

  function addBlock(type: BlockType, at?: number) {
    const def = BLOCK_BY_TYPE[type];
    const props = { ...def.defaults };
    if (FORM_TYPES.has(type) && 'name' in props) {
      // keep field keys unique so responses do not overwrite each other
      let base = String(props.name), n = 1; const used = new Set(blocks.map((b) => String(b.props.name ?? '')));
      while (used.has(n === 1 ? base : `${base}${n}`)) n++; props.name = n === 1 ? base : `${base}${n}`;
    }
    const b: Block = { id: uid(type), type, props };
    const idx = at ?? (selected ? blocks.indexOf(selected) + 1 : blocks.length);
    setBlocks([...blocks.slice(0, idx), b, ...blocks.slice(idx)]);
    setSel(b.id);
    say(`${def.label} added`);
    requestAnimationFrame(() => document.querySelector(`[data-block="${b.id}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  }
  function moveTo(bid: string, to: number) {
    const from = blocks.findIndex((b) => b.id === bid); if (from < 0) return;
    const next = [...blocks]; const [b] = next.splice(from, 1); next.splice(to > from ? to - 1 : to, 0, b);
    if (next.some((x, i) => x !== blocks[i])) setBlocks(next);
  }
  const moveBy = (bid: string, d: number) => { const i = blocks.findIndex((b) => b.id === bid); const j = i + d; if (i < 0 || j < 0 || j >= blocks.length) return; const next = [...blocks]; [next[i], next[j]] = [next[j], next[i]]; setBlocks(next); };
  const duplicate = (bid: string) => { const i = blocks.findIndex((b) => b.id === bid); const c = { ...blocks[i], id: uid(blocks[i].type), props: { ...blocks[i].props } }; setBlocks([...blocks.slice(0, i + 1), c, ...blocks.slice(i + 1)]); setSel(c.id); };
  const remove = (bid: string) => { const i = blocks.findIndex((b) => b.id === bid); setBlocks(blocks.filter((b) => b.id !== bid)); setSel(blocks[i + 1]?.id ?? blocks[i - 1]?.id ?? null); say('Block removed · ⌘Z to undo'); };
  const setProp = (bid: string, key: string, v: Block['props'][string]) => setBlocks(blocks.map((b) => (b.id === bid ? { ...b, props: { ...b.props, [key]: v } } : b)), `${bid}:${key}`);

  // keyboard shortcuts
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName);
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === 'z' && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
      else if (mod && e.key.toLowerCase() === 'y' && !typing) { e.preventDefault(); redo(); }
      else if ((e.key === 'Delete' || e.key === 'Backspace') && sel && !typing) { e.preventDefault(); remove(sel); }
      else if (e.key === 'Escape') setSel(null);
      else if (sel && !typing && e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); moveBy(sel, e.key === 'ArrowUp' ? -1 : 1); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // drag and drop
  function indexFromY(y: number) {
    const els = Array.from(canvasRef.current?.querySelectorAll<HTMLElement>('[data-block]') ?? []);
    for (let i = 0; i < els.length; i++) { const r = els[i].getBoundingClientRect(); if (y < r.top + r.height / 2) return i; }
    return els.length;
  }
  const onDragOver = (e: React.DragEvent) => { if (!dragRef.current) return; e.preventDefault(); e.dataTransfer.dropEffect = dragRef.current.kind === 'new' ? 'copy' : 'move'; setDropAt(indexFromY(e.clientY)); };
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault(); const at = indexFromY(e.clientY); const d = dragRef.current; dragRef.current = null; setDropAt(null);
    if (!d) return; if (d.kind === 'new') addBlock(d.type, at); else moveTo(d.id, at);
  };

  async function publish() {
    if (!design) return;
    try {
      await api.save(design);
      const r = await api.publish(design);
      const next = { ...design, slug: r.slug }; setDesign(next); await api.save(next).catch(() => {});
      withTransition(() => setTab('share')); say('Published! Your page is live.');
    } catch (e) { say((e as Error).message); }
  }
  async function exportHtml() {
    if (!design) return;
    try {
      await api.save(design);
      const html = await api.exportHtml(design.id);
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' }));
      a.download = `${design.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.html`; a.click(); URL.revokeObjectURL(a.href);
      say('HTML downloaded');
    } catch (e) { say((e as Error).message); }
  }
  useEffect(() => {
    if (tab === 'responses' && design) { setSubs(null); api.submissions(design.id).then(setSubs).catch(() => setSubs([])); }
  }, [tab, design?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const palette = useMemo(() => BLOCKS.filter((b) => design?.kind !== 'email' || !FORM_TYPES.has(b.type)), [design?.kind]);
  const liveUrl = design?.slug ? `${location.origin}/p/${design.slug}` : '';

  if (loadErr) return <div className="studio-error"><Logo /><h1>Could not open this design</h1><p>{loadErr}</p><Link className="btn btn--ink" to="/projects">Back to projects</Link></div>;
  if (!design) return <div className="studio-loading" aria-busy="true"><div className="loader" /><p className="mono">LOADING CANVAS…</p></div>;

  const groups = ['Layout', 'Content', 'Form'] as const;
  return (
    <div className="studio" style={{ viewTransitionName: 'studio' } as React.CSSProperties}>
      <header className="studio__bar">
        <Link to="/projects" className="icon-btn" aria-label="Back to projects">←</Link>
        <input className="studio__name" aria-label="Design name" value={design.name} maxLength={80} onChange={(e) => commit({ ...design, name: e.target.value }, 'name')} />
        <span className="tag mono kind-tag">{design.kind.toUpperCase()}</span>
        <span className={`save mono save--${save}`} role="status">{save === 'saving' ? 'SAVING…' : save === 'saved' ? 'SAVED ✓' : save === 'error' ? 'OFFLINE · KEPT LOCALLY' : 'READY'}</span>
        <div className="studio__spacer" />
        <div className="pill-tabs pill-tabs--light pill-tabs--sm" role="tablist" aria-label="Studio views" style={{ ['--i' as string]: ['design', 'responses', 'share'].indexOf(tab), ['--n' as string]: 3 }}>
          <span className="pill-tabs__ind" aria-hidden="true" />
          {(['design', 'responses', 'share'] as Tab[]).map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => withTransition(() => setTab(t))}>{t === 'design' ? 'Design' : t === 'responses' ? 'Responses' : 'Share'}</button>)}
        </div>
        <button className="icon-btn" onClick={undo} disabled={!past.length} aria-label="Undo" title="Undo (⌘Z)">↶</button>
        <button className="icon-btn" onClick={redo} disabled={!future.length} aria-label="Redo" title="Redo (⇧⌘Z)">↷</button>
        <button className="btn btn--ghost btn--sm" onClick={exportHtml}>Export HTML</button>
        {design.kind !== 'email' && <button className="btn btn--accent btn--sm" onClick={publish}>{design.slug ? 'Republish' : 'Publish'}</button>}
      </header>

      {tab === 'design' && (
        <div className="studio__body">
          <aside className="palette" aria-label="Blocks">
            <p className="mono label">BLOCKS · DRAG OR TAP</p>
            {groups.map((g) => {
              const items = palette.filter((b) => b.group === g); if (!items.length) return null;
              return (
                <div key={g} className="palette__group">
                  <p className="palette__g mono">{g.toUpperCase()}</p>
                  <div className="palette__items">
                    {items.map((b) => (
                      <button key={b.type} className="pal" draggable style={{ ['--c' as string]: b.color }}
                        onDragStart={(e) => { dragRef.current = { kind: 'new', type: b.type }; e.dataTransfer.setData('text/plain', b.type); e.dataTransfer.effectAllowed = 'copy'; }}
                        onDragEnd={() => { dragRef.current = null; setDropAt(null); }}
                        onClick={() => addBlock(b.type)} aria-label={`Add ${b.label}`}>
                        <span className="pal__icon" aria-hidden="true">{b.icon}</span>{b.label}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </aside>

          <section className="stage" aria-label="Canvas">
            <div className="stage__tools">
              <div className="pill-tabs pill-tabs--light pill-tabs--sm" role="tablist" aria-label="Preview width" style={{ ['--i' as string]: (design.kind === 'email' ? ['email', 'mobile'] : ['desktop', 'mobile']).indexOf(device), ['--n' as string]: 2 }}>
                <span className="pill-tabs__ind" aria-hidden="true" />
                {(design.kind === 'email' ? ['email', 'mobile'] : ['desktop', 'mobile']).map((d) => <button key={d} role="tab" aria-selected={device === d} className={device === d ? 'on' : ''} onClick={() => withTransition(() => setDevice(d as Device))}>{d === 'desktop' ? '🖥 Desktop' : d === 'mobile' ? '📱 Mobile' : '✉️ 600px'}</button>)}
              </div>
              <label className="switch mono"><input type="checkbox" checked={preview} onChange={(e) => { setPreview(e.target.checked); setSel(null); }} /> <span>PREVIEW</span></label>
            </div>
            <div className={`frame frame--${device} ${preview ? 'frame--preview' : ''}`} style={themeVars(design.theme)}>
              <div className="frame__chrome mono" aria-hidden="true"><i /><i /><i /><span>{design.slug ? `/p/${design.slug}` : 'unpublished draft'}</span></div>
              <div ref={canvasRef} className="doc" onDragOver={onDragOver} onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDropAt(null); }} onDrop={onDrop}
                onClick={(e) => { if (e.target === e.currentTarget) setSel(null); }}>
                {blocks.length === 0 && <div className="doc__empty">Drag a block here, or tap one on the left ✦</div>}
                {blocks.map((b, i) => (
                  <div key={b.id} data-block={b.id}
                    className={`blk ${sel === b.id ? 'blk--sel' : ''} ${dropAt === i ? 'blk--drop-before' : ''} ${dropAt === blocks.length && i === blocks.length - 1 ? 'blk--drop-after' : ''}`}
                    draggable={!preview}
                    onDragStart={(e) => { dragRef.current = { kind: 'move', id: b.id }; e.dataTransfer.setData('text/plain', b.id); e.dataTransfer.effectAllowed = 'move'; }}
                    onDragEnd={() => { dragRef.current = null; setDropAt(null); }}
                    onClick={() => !preview && setSel(b.id)}
                    tabIndex={preview ? undefined : 0}
                    role={preview ? undefined : 'button'}
                    aria-label={preview ? undefined : `${BLOCK_BY_TYPE[b.type].label} block${sel === b.id ? ', selected' : ''}`}
                    onKeyDown={(e) => { if (!preview && (e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) { e.preventDefault(); setSel(b.id); } }}>
                    {!preview && <span className="blk__tag mono" aria-hidden="true">{BLOCK_BY_TYPE[b.type].label}</span>}
                    <BlockView block={b} editing={!preview} values={previewValues} onChange={(n, v) => setPreviewValues((x) => ({ ...x, [n]: v }))} />
                  </div>
                ))}
              </div>
            </div>
            <p className="mono muted stage__hint">TIP · ⌘Z UNDO · ⌥↑/↓ MOVE · DEL REMOVE · ESC DESELECT</p>
          </section>

          <aside className="inspector" aria-label="Inspector">
            {selected ? (
              <div key={selected.id} className="insp-anim">
                <div className="insp__head">
                  <span className="pal__icon" style={{ background: BLOCK_BY_TYPE[selected.type].color }} aria-hidden="true">{BLOCK_BY_TYPE[selected.type].icon}</span>
                  <h2>{BLOCK_BY_TYPE[selected.type].label}</h2>
                  <button className="icon-btn" onClick={() => setSel(null)} aria-label="Close inspector">×</button>
                </div>
                <div className="insp__actions">
                  <button className="chip-btn" onClick={() => moveBy(selected.id, -1)} aria-label="Move up">↑ Up</button>
                  <button className="chip-btn" onClick={() => moveBy(selected.id, 1)} aria-label="Move down">↓ Down</button>
                  <button className="chip-btn" onClick={() => duplicate(selected.id)}>⧉ Copy</button>
                  <button className="chip-btn danger" onClick={() => remove(selected.id)}>✕ Delete</button>
                </div>
                {BLOCK_BY_TYPE[selected.type].fields.map((f) => {
                  const v = selected.props[f.key]; const fid = `insp-${f.key}`;
                  return (
                    <div key={f.key} className="insp__field">
                      {f.kind === 'toggle' ? (
                        <label className="switch"><input type="checkbox" checked={!!v} onChange={(e) => setProp(selected.id, f.key, e.target.checked)} /> <span>{f.label}</span></label>
                      ) : (
                        <>
                          <label htmlFor={fid}>{f.label}</label>
                          {f.kind === 'long' ? <textarea id={fid} rows={f.key === 'items' ? 5 : 3} value={String(v ?? '')} onChange={(e) => setProp(selected.id, f.key, e.target.value)} />
                            : f.kind === 'select' ? <div className="seg" role="radiogroup" aria-label={f.label}>{f.options!.map((o) => <button key={o} role="radio" aria-checked={String(v) === o} className={String(v) === o ? 'on' : ''} onClick={() => setProp(selected.id, f.key, f.key === 'level' ? Number(o) : o)}>{o}</button>)}</div>
                              : <input id={fid} type={f.kind === 'number' ? 'number' : 'text'} value={String(v ?? '')} onChange={(e) => setProp(selected.id, f.key, f.kind === 'number' ? Number(e.target.value) : e.target.value)} />}
                        </>
                      )}
                    </div>
                  );
                })}
                {!BLOCK_BY_TYPE[selected.type].fields.length && <p className="muted">Nothing to configure. It just divides things nicely.</p>}
              </div>
            ) : (
              <div className="insp-anim">
                <h2 className="insp__title">Theme</h2>
                <p className="muted">Select a block to edit it, or restyle the whole {design.kind}.</p>
                <p className="mono label">PALETTE</p>
                <div className="themes">
                  {(Object.keys(PALETTES) as PaletteKey[]).map((k) => (
                    <button key={k} className={`theme ${design.theme.palette === k ? 'on' : ''}`} aria-pressed={design.theme.palette === k} onClick={() => commit({ ...design, theme: { ...design.theme, palette: k } })} style={{ background: PALETTES[k].bg, color: PALETTES[k].ink }}>
                      <span className="theme__dots" aria-hidden="true"><i style={{ background: PALETTES[k].accent }} /><i style={{ background: PALETTES[k].soft }} /></span>{PALETTES[k].label}
                    </button>
                  ))}
                </div>
                <p className="mono label">FONT</p>
                <div className="seg" role="radiogroup" aria-label="Font">
                  {(['grotesk', 'serif', 'mono'] as const).map((f) => <button key={f} role="radio" aria-checked={design.theme.font === f} className={design.theme.font === f ? 'on' : ''} onClick={() => commit({ ...design, theme: { ...design.theme, font: f } })}>{f}</button>)}
                </div>
                <label className="mono label" htmlFor="radius">CORNER RADIUS · {design.theme.radius}PX</label>
                <input id="radius" type="range" min={0} max={36} value={design.theme.radius} onChange={(e) => commit({ ...design, theme: { ...design.theme, radius: Number(e.target.value) } }, 'radius')} />
                <div className="outline">
                  <p className="mono label">OUTLINE · {blocks.length} BLOCKS</p>
                  <ol>{blocks.map((b) => <li key={b.id}><button onClick={() => setSel(b.id)}><span aria-hidden="true">{BLOCK_BY_TYPE[b.type].icon}</span> {BLOCK_BY_TYPE[b.type].label}<em>{String(b.props.text ?? b.props.title ?? b.props.label ?? '').slice(0, 26)}</em></button></li>)}</ol>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {tab === 'responses' && (
        <section className="panel">
          <h2 className="section-title">Responses</h2>
          {!blocks.some((b) => FORM_TYPES.has(b.type)) ? <p className="muted">This {design.kind} has no form fields yet. Add a text field and a submit button to collect answers.</p>
            : !design.slug ? <p className="muted">Publish this {design.kind} to start collecting responses.</p>
              : subs === null ? <p className="mono">LOADING…</p>
                : !subs.length ? <p className="muted">No responses yet. Share <a href={liveUrl} target="_blank" rel="noreferrer">{liveUrl}</a> to get some.</p>
                  : <ResponsesTable subs={subs} />}
        </section>
      )}

      {tab === 'share' && (
        <section className="panel share">
          <h2 className="section-title">Share & embed</h2>
          {design.kind === 'email' ? (
            <div className="share-card"><p>Emails are not hosted pages. Export inbox-safe HTML (nested tables, inline styles) and paste it into your email tool.</p><button className="btn btn--accent" onClick={exportHtml}>Download email HTML</button></div>
          ) : design.slug ? (
            <>
              <div className="share-card">
                <p className="mono label">LIVE URL</p>
                <div className="copy-row"><code>{liveUrl}</code><button className="btn btn--ink btn--sm" onClick={() => navigator.clipboard?.writeText(liveUrl).then(() => say('Link copied'))}>Copy</button><a className="btn btn--ghost btn--sm" href={`/p/${design.slug}`} target="_blank" rel="noreferrer">Open ↗</a></div>
              </div>
              <div className="share-card share-card--dark">
                <p className="mono label label--light">EMBED SNIPPET</p>
                <pre className="code mono"><code>{`<iframe src="${liveUrl}"\n  style="width:100%;height:720px;border:0;border-radius:20px"\n  title="${design.name}"></iframe>`}</code></pre>
              </div>
            </>
          ) : (
            <div className="share-card"><p>Not published yet. Publishing gives this {design.kind} a public link that anyone can open{design.kind === 'form' ? ' and submit' : ''}.</p><button className="btn btn--accent" onClick={publish}>Publish now</button></div>
          )}
        </section>
      )}

      <div className={`toast ${toast ? 'toast--on' : ''}`} role="status" aria-live="polite">{toast}</div>
    </div>
  );
}

function ResponsesTable({ subs }: { subs: Submission[] }) {
  const cols = Array.from(new Set(subs.flatMap((s) => Object.keys(s.data))));
  const csv = () => {
    const q = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const rows = [['submitted', ...cols].map(q).join(','), ...subs.map((s) => [s.createdAt, ...cols.map((c) => s.data[c] ?? '')].map(q).join(','))];
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv' })); a.download = 'responses.csv'; a.click();
  };
  return (
    <>
      <div className="resp-head"><span className="big-num">{subs.length}</span><span className="mono">RESPONSES</span><button className="btn btn--ghost btn--sm" onClick={csv}>Download CSV</button></div>
      <div className="table-wrap" tabIndex={0} aria-label="Responses table">
        <table className="resp">
          <thead><tr><th>Submitted</th>{cols.map((c) => <th key={c}>{c}</th>)}</tr></thead>
          <tbody>{subs.map((s) => <tr key={s.id}><td className="mono">{new Date(s.createdAt).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</td>{cols.map((c) => <td key={c}>{s.data[c]}</td>)}</tr>)}</tbody>
        </table>
      </div>
    </>
  );
}
