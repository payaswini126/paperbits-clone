import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Footer, Nav } from '../components/Nav';
import { BlockView, themeVars } from '../components/BlockView';
import { api } from '../lib/api';
import { tilt, untilt, useReveal, withTransition } from '../lib/motion';
import type { Design, Kind, Template } from '../lib/types';

const KIND_META: Record<Kind, { emoji: string; label: string; color: string }> = {
  page: { emoji: '🗞', label: 'Web page', color: 'var(--blue)' },
  form: { emoji: '📝', label: 'Form', color: 'var(--butter)' },
  email: { emoji: '💌', label: 'Email', color: 'var(--lilac)' },
};

export default function Projects() {
  const [designs, setDesigns] = useState<Design[] | null>(null);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [filter, setFilter] = useState<'all' | Kind>('all');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  useReveal([designs?.length, filter]);

  useEffect(() => {
    api.list().then(setDesigns).catch((e) => { setError(e.message); setDesigns([]); });
    api.templates().then(setTemplates).catch(() => {});
  }, []);

  async function create(body: { kind?: Kind; template?: string }) {
    setBusy(true);
    try { const d = await api.create(body); withTransition(() => navigate(`/studio/${d.id}`)); }
    catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  }
  async function remove(d: Design) {
    if (!confirm(`Delete “${d.name}”? This cannot be undone.`)) return;
    await api.remove(d.id).catch(() => {});
    setDesigns((x) => x?.filter((y) => y.id !== d.id) ?? null);
  }
  const shown = (designs ?? []).filter((d) => filter === 'all' || d.kind === filter);
  const filters: ('all' | Kind)[] = ['all', 'page', 'form', 'email'];

  return (
    <div className="projects-page">
      <Nav />
      <main className="projects" id="main">
        <header className="projects__head">
          <div>
            <p className="mono label" data-reveal>// YOUR WORKSPACE · PRIVATE TO THIS BROWSER</p>
            <h1 className="section-title" data-reveal>Your <span className="serif">designs</span></h1>
          </div>
          <div className="new-row" data-reveal>
            {(Object.keys(KIND_META) as Kind[]).map((k) => (
              <button key={k} className="new-btn" style={{ background: KIND_META[k].color }} disabled={busy} onClick={() => create({ kind: k })}>
                <span aria-hidden="true">{KIND_META[k].emoji}</span> New {KIND_META[k].label.toLowerCase()}
              </button>
            ))}
          </div>
        </header>

        <div className="pill-tabs pill-tabs--light" role="tablist" aria-label="Filter designs" style={{ ['--i' as string]: filters.indexOf(filter), ['--n' as string]: filters.length }}>
          <span className="pill-tabs__ind" aria-hidden="true" />
          {filters.map((f) => <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => withTransition(() => setFilter(f))}>{f === 'all' ? 'All' : KIND_META[f].label}</button>)}
        </div>

        {error && <p className="error" role="alert">{error}</p>}
        <div className="pgrid">
          {designs === null && [0, 1, 2].map((i) => <div key={i} className="pcard pcard--skeleton" aria-hidden="true" />)}
          {shown.map((d) => (
            <article key={d.id} className="pcard" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
              <button className="pcard__preview" style={themeVars(d.theme)} onClick={() => withTransition(() => navigate(`/studio/${d.id}`))} aria-label={`Edit ${d.name}`}>
                <div className="pcard__doc">{d.blocks.slice(0, 4).map((b) => <BlockView key={b.id} block={b} editing />)}</div>
              </button>
              <div className="pcard__meta">
                <span className="tag mono" style={{ background: KIND_META[d.kind].color }}>{KIND_META[d.kind].emoji} {d.kind.toUpperCase()}</span>
                <h2>{d.name}</h2>
                <p className="mono muted">{d.blocks.length} blocks · edited {new Date(d.updatedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}{d.kind === 'form' ? ` · ${d.submissionCount ?? 0} responses` : ''}</p>
                <div className="pcard__actions">
                  <button className="btn btn--ink btn--sm" onClick={() => withTransition(() => navigate(`/studio/${d.id}`))}>Edit</button>
                  {d.slug && <a className="btn btn--ghost btn--sm" href={`/p/${d.slug}`} target="_blank" rel="noreferrer">View live ↗</a>}
                  <button className="btn btn--ghost btn--sm danger" onClick={() => remove(d)} aria-label={`Delete ${d.name}`}>Delete</button>
                </div>
              </div>
            </article>
          ))}
          {designs && !shown.length && <p className="empty">Nothing here yet. Start one above or pick a template below.</p>}
        </div>

        <section className="templates">
          <p className="mono label" data-reveal>// START FROM A TEMPLATE</p>
          <div className="tgrid">
            {templates.map((t) => (
              <button key={t.key} className="tcard" data-reveal disabled={busy} onClick={() => create({ template: t.key })}>
                <span className="tag mono" style={{ background: KIND_META[t.kind].color }}>{t.kind.toUpperCase()}</span>
                <strong>{t.title}</strong><span>{t.blurb}</span><span className="tcard__go mono">USE TEMPLATE →</span>
              </button>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}
