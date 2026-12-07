import type { CSSProperties } from 'react';
import { PALETTES, parseFeatures, type Block, type Theme } from '../lib/types';

export function themeVars(theme: Theme): CSSProperties {
  const p = PALETTES[theme.palette] ?? PALETTES.paper;
  const font = theme.font === 'serif' ? "'Instrument Serif', Georgia, serif" : theme.font === 'mono' ? "'JetBrains Mono', monospace" : "'Space Grotesk', system-ui, sans-serif";
  return { '--d-bg': p.bg, '--d-surface': p.surface, '--d-ink': p.ink, '--d-accent': p.accent, '--d-accent-ink': p.accentInk, '--d-soft': p.soft, '--d-radius': `${theme.radius}px`, '--d-font': font } as CSSProperties;
}

const safeHref = (h: unknown) => { const s = String(h ?? '#').trim(); return /^(https?:|mailto:|#|\/)/i.test(s) ? s : '#'; };

/** Renders one block. In the editor (`editing`) links and fields are inert. */
export function BlockView({ block, editing = false, values, onChange }: {
  block: Block; editing?: boolean; values?: Record<string, string>; onChange?: (name: string, v: string) => void;
}) {
  const p = block.props; const align = (p.align as CSSProperties['textAlign']) || 'left';
  const name = String(p.name || ''); const fid = `f-${block.id}`;
  const linkProps = editing ? { tabIndex: -1, onClick: (e: React.MouseEvent) => e.preventDefault() } : {};
  switch (block.type) {
    case 'hero':
      return (
        <header className="d-hero">
          <p className="d-eyebrow">{String(p.eyebrow ?? '')}</p>
          <h1>{String(p.title ?? '')}</h1>
          <p className="d-lead">{String(p.subtitle ?? '')}</p>
          {p.cta ? <a className="d-btn" href={safeHref(p.href)} {...linkProps}>{String(p.cta)}</a> : null}
        </header>
      );
    case 'heading': {
      const l = Math.min(3, Math.max(1, Number(p.level) || 2));
      const Tag = (`h${l}` as 'h1' | 'h2' | 'h3');
      return <Tag className={`d-h d-h${l}`} style={{ textAlign: align }}>{String(p.text ?? '')}</Tag>;
    }
    case 'text': return <p className="d-p" style={{ textAlign: align }}>{String(p.text ?? '')}</p>;
    case 'button': return <p style={{ margin: '14px 0' }}><a className={`d-btn ${p.tone === 'soft' ? 'soft' : ''}`} href={safeHref(p.href)} {...linkProps}>{String(p.label ?? '')}</a></p>;
    case 'image':
      return (
        <figure className="d-fig">
          <div className={`d-art ${p.tone === 'accent' ? 'accent' : ''}`} role="img" aria-label={String(p.caption ?? 'illustration')}><span>{String(p.emoji ?? '🖼')}</span></div>
          {p.caption ? <figcaption>{String(p.caption)}</figcaption> : null}
        </figure>
      );
    case 'features':
      return <ul className="d-features">{parseFeatures(p.items).map((f, i) => <li key={i}><span aria-hidden="true">{f.icon}</span><strong>{f.title}</strong><p>{f.body}</p></li>)}</ul>;
    case 'quote': return <blockquote className="d-quote">“{String(p.text ?? '')}”<cite>{String(p.author ?? '')}</cite></blockquote>;
    case 'divider': return <hr className="d-hr" />;
    case 'spacer': return <div style={{ height: Math.max(4, Math.min(240, Number(p.size) || 24)) }} aria-hidden="true" />;
    case 'input':
      return (
        <div className="d-field">
          <label htmlFor={fid}>{String(p.label ?? '')}{p.required ? <span aria-hidden="true"> *</span> : null}</label>
          <input id={fid} name={name} type={String(p.inputType || 'text')} placeholder={String(p.placeholder ?? '')} required={!!p.required}
            readOnly={editing} tabIndex={editing ? -1 : undefined} value={values?.[name] ?? ''} onChange={(e) => onChange?.(name, e.target.value)} />
        </div>
      );
    case 'textarea':
      return (
        <div className="d-field">
          <label htmlFor={fid}>{String(p.label ?? '')}{p.required ? <span aria-hidden="true"> *</span> : null}</label>
          <textarea id={fid} name={name} rows={4} placeholder={String(p.placeholder ?? '')} required={!!p.required}
            readOnly={editing} tabIndex={editing ? -1 : undefined} value={values?.[name] ?? ''} onChange={(e) => onChange?.(name, e.target.value)} />
        </div>
      );
    case 'checkbox':
      return (
        <label className="d-check">
          <input type="checkbox" name={name} disabled={editing} checked={values?.[name] === 'yes'} onChange={(e) => onChange?.(name, e.target.checked ? 'yes' : '')} />
          <span>{String(p.label ?? '')}</span>
        </label>
      );
    case 'select': {
      const opts = String(p.options ?? '').split(',').map((o) => o.trim()).filter(Boolean);
      return (
        <div className="d-field">
          <label htmlFor={fid}>{String(p.label ?? '')}{p.required ? <span aria-hidden="true"> *</span> : null}</label>
          <select id={fid} name={name} required={!!p.required} disabled={editing} value={values?.[name] ?? ''} onChange={(e) => onChange?.(name, e.target.value)}>
            <option value="">Choose…</option>
            {opts.map((o) => <option key={o}>{o}</option>)}
          </select>
        </div>
      );
    }
    case 'submit': return <button className="d-btn d-submit" type={editing ? 'button' : 'submit'} tabIndex={editing ? -1 : undefined}>{String(p.label || 'Submit')}</button>;
    default: return null;
  }
}
