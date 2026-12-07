import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BlockView, themeVars } from '../components/BlockView';
import { api, local } from '../lib/api';
import { prefersReduced } from '../lib/motion';
import { FORM_TYPES, type Design } from '../lib/types';

function Burst() {
  if (prefersReduced()) return null;
  const colors = ['#2E5BFF', '#FF5A36', '#FFD84D', '#9FE6C3', '#B9A7FF', '#FF9AC8'];
  return <div className="burst" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ background: colors[i % 6], ['--a' as string]: `${(i / 22) * 360}deg`, ['--d' as string]: `${90 + (i % 5) * 28}px` }} />)}</div>;
}

export default function Published() {
  const { slug = '' } = useParams();
  const [d, setD] = useState<Design | null>(null);
  const [err, setErr] = useState('');
  const [values, setValues] = useState<Record<string, string>>({});
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  const [formErr, setFormErr] = useState('');

  useEffect(() => {
    api.publicGet(slug).then(setD).catch(async (e) => {
      // A cold serverless instance may not know this page yet; if this browser made it, re-publish it.
      const mine = local.bySlug(slug);
      if (mine) { try { await api.publish(mine); setD(await api.publicGet(slug)); return; } catch { setD(mine); return; } }
      setErr(e.message);
    });
  }, [slug]);
  useEffect(() => { if (d) document.title = d.name; }, [d]);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setFormErr(''); setState('sending');
    try { await api.submit(slug, values); setState('done'); }
    catch (er) {
      const mine = local.bySlug(slug);
      if ((er as { status?: number }).status === 404 && mine) {
        try { await api.publish(mine); await api.submit(slug, values); setState('done'); return; } catch { /* fall through */ }
      }
      setFormErr((er as Error).message); setState('idle');
    }
  }

  if (err) return <div className="pub-missing"><h1>This page isn’t published</h1><p>The link may be old, or the owner unpublished it.</p><Link className="btn btn--ink" to="/">Go to Paperbloc</Link></div>;
  if (!d) return <div className="studio-loading" aria-busy="true"><div className="loader" /></div>;

  const hasForm = d.blocks.some((b) => FORM_TYPES.has(b.type));
  const content = d.blocks.map((b, i) => <div key={b.id} className="pub-blk" style={{ animationDelay: `${i * 70}ms` }}><BlockView block={b} values={values} onChange={(n, v) => setValues((x) => ({ ...x, [n]: v }))} /></div>);
  return (
    <div className="pub" style={themeVars(d.theme)}>
      <main className="pub__doc">
        {hasForm ? (
          state === 'done' ? (
            <div className="pub-done" role="status"><Burst /><span className="pub-done__emoji" aria-hidden="true">🎉</span><h1>Thanks! You’re in.</h1><p>Your response was recorded.</p><button className="d-btn" onClick={() => { setValues({}); setState('idle'); }}>Send another</button></div>
          ) : (
            <form onSubmit={submit} noValidate={false}>{content}{formErr && <p className="d-err" role="alert">{formErr}</p>}{state === 'sending' && <p className="mono" role="status">Sending…</p>}</form>
          )
        ) : content}
      </main>
      <a className="pub__badge mono" href="/" aria-label="Made with Paperbloc">MADE WITH PAPERBLOC ✦</a>
    </div>
  );
}
