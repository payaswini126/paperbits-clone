import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { HeroCanvas } from '../components/HeroCanvas';
import { Footer, Marquee, Nav } from '../components/Nav';
import { BlockView, themeVars } from '../components/BlockView';
import { api } from '../lib/api';
import { magnetic, tilt, unmagnet, untilt, useCountUp, useLenis, useReveal, withTransition } from '../lib/motion';
import type { Design } from '../lib/types';

const SNIPPETS: Record<string, string> = {
  React: `import { Paperbloc } from "@paperbloc/react";

export function EmailEditor() {
  return <Paperbloc kind="email" theme="paper"
    onSave={(design) => api.save(design)} />;
}`,
  'Vanilla JS': `<div id="builder"></div>
<script type="module">
  import { mount } from "https://cdn.example/paperbloc.js";
  mount("#builder", { kind: "form",
    onPublish: (d) => fetch("/designs", { method: "POST", body: JSON.stringify(d) }) });
</script>`,
  'REST API': `# every design is plain JSON you own
curl -X PUT /api/designs/:id -d '{"blocks":[...]}'
curl -X POST /api/designs/:id/publish      # → /p/your-page
curl /api/designs/:id/export > email.html  # table HTML for inboxes`,
};

function Stat({ n, label, suffix = '' }: { n: number; label: string; suffix?: string }) {
  const { ref, val } = useCountUp(n);
  return <div className="stat"><span ref={ref} className="stat__n">{val}{suffix}</span><span className="mono">{label}</span></div>;
}

function Words({ text, accent }: { text: string; accent?: string }) {
  return <>{text.split(' ').map((w, i) => <span key={i} className={`word ${w === accent ? 'word--serif' : ''}`} style={{ transitionDelay: `${i * 45}ms` }}>{w}</span>)}</>;
}

export default function Landing() {
  useLenis();
  const [designs, setDesigns] = useState<Design[]>([]);
  const [tab, setTab] = useState('React');
  const navigate = useNavigate();
  useReveal([designs.length]);
  useEffect(() => { api.list().then(setDesigns).catch(() => setDesigns([])); }, []);

  const hud = useRef<{ x: HTMLSpanElement | null; y: HTMLSpanElement | null; pct: HTMLSpanElement | null; bar: HTMLSpanElement | null; mode: HTMLSpanElement | null }>({ x: null, y: null, pct: null, bar: null, mode: null });
  const onStats = useCallback((s: { x: number; y: number; pct: number; dragging: boolean }) => {
    const h = hud.current; const pad = (v: number) => String(Math.max(0, Math.round(v))).padStart(4, '0');
    if (h.x) h.x.textContent = s.x < -1000 ? '----' : pad(s.x);
    if (h.y) h.y.textContent = s.y < -1000 ? '----' : pad(s.y);
    if (h.pct) h.pct.textContent = `${s.pct}%`;
    if (h.bar) h.bar.style.transform = `scaleX(${s.pct / 100})`;
    if (h.mode) h.mode.textContent = s.dragging ? 'HOLDING BLOCK' : 'IDLE';
  }, []);

  const open = (id: string) => withTransition(() => navigate(`/studio/${id}`));
  const tabs = Object.keys(SNIPPETS);

  return (
    <div className="landing">
      <Nav />
      <section className="hero" aria-labelledby="hero-title">
        <HeroCanvas onStats={onStats} />
        <div className="hud hud--tl mono" aria-hidden="true">
          <span>BUILDER VIEWPORT · CANVAS_01</span><span>2026 EDITION · CLONE NO.001</span>
        </div>
        <div className="hud hud--tr mono" aria-hidden="true">
          <span>X <b ref={(el) => { hud.current.x = el; }}>----</b> · Y <b ref={(el) => { hud.current.y = el; }}>----</b> · STATE <b ref={(el) => { hud.current.mode = el; }}>IDLE</b></span>
        </div>
        <div className="hero__copy">
          <p className="chip mono" data-reveal>Open-source style · embeddable · no-code for your users</p>
          <h1 id="hero-title" className="hero__title" data-reveal>
            Give your users a <span className="serif">builder</span>, not a ticket queue.
          </h1>
          <p className="hero__lead" data-reveal>
            Paperbloc is a drag-and-drop content builder you drop into your own app, so people with zero code can make
            web pages, forms and email templates themselves.
          </p>
          <div className="hero__cta" data-reveal>
            <Link to="/projects" className="btn btn--accent btn--lg magnet" onPointerMove={magnetic} onPointerLeave={unmagnet}>Try the studio <span aria-hidden="true">→</span></Link>
            <button className="btn btn--ghost btn--lg" onClick={() => window.dispatchEvent(new Event('paperbloc:assemble'))}>Assemble the page</button>
          </div>
          <ol className="directions mono" aria-label="How to play with the hero">
            <li>01 · DRAG + THROW A BLOCK</li><li>02 · SCROLL TO ASSEMBLE</li><li>03 · DOUBLE-CLICK TO TOGGLE</li>
          </ol>
        </div>
        <div className="hud hud--bl mono" aria-hidden="true">
          <span>LAYOUT MATCH <b ref={(el) => { hud.current.pct = el; }}>0%</b></span>
          <span className="hud__bar"><span ref={(el) => { hud.current.bar = el; }} /></span>
        </div>
        <a href="#story" className="scroll-cue mono"><span className="scroll-cue__dot" aria-hidden="true" />Scroll to continue</a>
      </section>

      <Marquee items={['HEADINGS', 'BUTTONS', 'FORM FIELDS', 'EMAIL TEMPLATES', 'THEMES', 'PUBLISH IN ONE CLICK', 'EXPORT HTML', 'JSON YOU OWN']} />

      <section id="story" className="story">
        <p className="mono label" data-reveal>// 01 · THE PROBLEM</p>
        <h2 className="story__big" >
          <span data-reveal className="words"><Words text="Your users want to build things. You do not want to build a builder." accent="builder." /></span>
        </h2>
        <div className="story__cols">
          <p data-reveal>Every SaaS ends up with the same backlog: “can marketing edit the welcome email?”, “can customers make their own booking form?”, “can we get a landing page without a deploy?”.</p>
          <p data-reveal>A content builder solves it, but writing one (drag and drop, undo, themes, responsive preview, email-safe HTML) is months of work. Paperbloc is that layer, ready to embed.</p>
        </div>
        <div className="stats" data-reveal>
          <Stat n={14} label="BLOCK TYPES" /><Stat n={3} label="OUTPUTS · PAGE / FORM / EMAIL" /><Stat n={4} label="THEMES" /><Stat n={0} label="LINES OF CODE FOR USERS" />
        </div>
      </section>

      <section id="features" className="bento-wrap">
        <p className="mono label" data-reveal>// 02 · WHAT YOUR USERS GET</p>
        <h2 className="section-title" data-reveal>One builder, <span className="serif">three</span> kinds of output</h2>
        <div className="bento">
          <article className="tile tile--blue tile--wide" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker mono">PAGES</span>
            <h3>Landing pages that publish to a real URL</h3>
            <p>Heroes, feature grids, quotes and buttons. One click gives you a shareable /p/ link.</p>
            <div className="mini-page" aria-hidden="true"><i /><i /><i /><b /><b /><b /></div>
          </article>
          <article className="tile tile--yellow" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker mono">FORMS</span>
            <h3>Forms that collect answers</h3>
            <p>Required fields, email checks and a responses table.</p>
            <div className="mini-form" aria-hidden="true"><i /><i /><b>SEND →</b></div>
          </article>
          <article className="tile tile--ink" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker sticker--lime mono">EMAIL</span>
            <h3>Email templates that survive Outlook</h3>
            <p>Exported as nested tables with inline styles.</p>
          </article>
          <article className="tile tile--lilac" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker mono">THEMES</span>
            <h3>Re-skin in one tap</h3>
            <div className="swatches" aria-hidden="true"><i style={{ background: '#2E5BFF' }} /><i style={{ background: '#FF5A36' }} /><i style={{ background: '#D7FF3A' }} /><i style={{ background: '#137A5A' }} /></div>
          </article>
          <article className="tile tile--mint" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker mono">UNDO</span>
            <h3>Undo, redo, autosave</h3>
            <p>Nobody loses work. Ever.</p>
          </article>
          <article className="tile tile--tomato tile--wide" data-reveal onPointerMove={tilt} onPointerLeave={untilt}>
            <span className="sticker mono">YOURS</span>
            <h3>Designs are plain JSON you store</h3>
            <p>Each workspace keeps its own designs. Render them anywhere, or export clean HTML.</p>
            <pre className="mini-json mono" aria-hidden="true">{'{ "type": "button", "props": { "label": "Book now" } }'}</pre>
          </article>
        </div>
      </section>

      <section id="embed" className="embed">
        <div className="embed__copy">
          <p className="mono label label--light" data-reveal>// 03 · FOR DEVELOPERS</p>
          <h2 className="section-title section-title--light" data-reveal>Embed it in an <span className="serif">afternoon</span></h2>
          <p data-reveal>Mount the editor, listen for save and publish, store the JSON. This clone ships the REST side for real; the SDK snippets show the integration shape.</p>
        </div>
        <div className="wipe" data-reveal><div className="code-card">
          <div className="pill-tabs" role="tablist" aria-label="Integration examples" style={{ ['--i' as string]: tabs.indexOf(tab), ['--n' as string]: tabs.length }}>
            <span className="pill-tabs__ind" aria-hidden="true" />
            {tabs.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => withTransition(() => setTab(t))}>{t}</button>)}
          </div>
          <pre className="code mono" role="tabpanel" aria-label={`${tab} example`}><code>{SNIPPETS[tab]}</code></pre>
          <p className="mono code-card__foot">STATUS · 200 OK · /api/health</p>
        </div></div>
      </section>

      <section className="steps">
        <div className="steps__sticky">
          <p className="mono label">// 04 · HOW IT FLOWS</p>
          <h2 className="section-title">Drag. Tweak. <span className="serif">Ship.</span></h2>
        </div>
        <ol className="steps__list">
          {[
            ['Drag blocks in', 'Pick from 14 blocks: hero, features, quote, fields and more. Drop them anywhere, reorder by dragging.', '#FFD84D'],
            ['Tweak in the inspector', 'Edit text, links, sizes and required fields; switch themes, fonts and corner radius live.', '#B9A7FF'],
            ['Preview on any device', 'Desktop, mobile and a 600px email frame, with undo/redo and autosave.', '#9FE6C3'],
            ['Publish or export', 'Pages and forms get a live /p/ URL; emails export as inbox-safe HTML.', '#FF8A6B'],
          ].map(([t, d, c], i) => (
            <li key={t} className="step" data-reveal style={{ background: c }}>
              <span className="mono step__n">STEP 0{i + 1}</span><h3>{t}</h3><p>{d}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="gallery">
        <p className="mono label" data-reveal>// 05 · LIVE FROM YOUR WORKSPACE</p>
        <h2 className="section-title" data-reveal>Open a design and <span className="serif">play</span></h2>
        <div className="gallery__grid">
          {designs.slice(0, 3).map((d) => (
            <button key={d.id} className="gcard" data-reveal onClick={() => open(d.id)} aria-label={`Open ${d.name} in the studio`}>
              <div className="gcard__preview" style={themeVars(d.theme)}>
                <div className="gcard__doc">{d.blocks.slice(0, 4).map((b) => <BlockView key={b.id} block={b} editing />)}</div>
              </div>
              <div className="gcard__meta"><span className="mono tag">{d.kind.toUpperCase()}</span><strong>{d.name}</strong><span className="gcard__go" aria-hidden="true">Open →</span></div>
            </button>
          ))}
          {!designs.length && <p className="mono muted">Loading demo designs…</p>}
        </div>
      </section>

      <Marquee tone="ink" items={['NO SIGN-UP NEEDED', 'YOUR OWN PRIVATE WORKSPACE', 'DRAG · DROP · PUBLISH', 'EDUCATIONAL CLONE']} />

      <section className="cta">
        <h2 data-reveal>Ready to <span className="serif">build</span>?</h2>
        <p data-reveal>You get your own workspace with three demo designs. No account needed.</p>
        <Link to="/projects" className="btn btn--accent btn--lg magnet" data-reveal onPointerMove={magnetic} onPointerLeave={unmagnet}>Open the studio →</Link>
      </section>
      <Footer />
    </div>
  );
}
