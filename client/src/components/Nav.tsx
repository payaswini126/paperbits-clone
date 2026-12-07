import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { magnetic, unmagnet } from '../lib/motion';

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Paperbloc home">
      <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden="true"><rect x="6" y="10" width="34" height="22" rx="7" fill="#2E5BFF" /><rect x="24" y="26" width="34" height="28" rx="7" fill="#FF5A36" /><rect x="12" y="38" width="18" height="16" rx="5" fill="#FFD84D" /></svg>
      <span>Paper<em>bloc</em></span>
    </Link>
  );
}

/** Frosted glass nav that shrinks once you scroll. */
export function Nav() {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const on = () => setSmall(window.scrollY > 40);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <nav className={`nav ${small ? 'nav--small' : ''}`} aria-label="Main">
      <Logo />
      <div className="nav__links">
        <a href="/#features" className="sweep">Features</a>
        <a href="/#embed" className="sweep">Embed</a>
        <NavLink to="/projects" className="sweep">Projects</NavLink>
      </div>
      <Link to="/projects" className="btn btn--ink btn--sm magnet" onPointerMove={magnetic} onPointerLeave={unmagnet}>Open studio <span aria-hidden="true">→</span></Link>
    </nav>
  );
}

export function Marquee({ items, tone = 'lime' }: { items: string[]; tone?: 'lime' | 'ink' | 'tomato' }) {
  const row = [...items, ...items];
  return (
    <div className={`marquee marquee--${tone}`} aria-hidden="true">
      <div className="marquee__track">{row.map((t, i) => <span key={i}>{t}<i>✦</i></span>)}</div>
    </div>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="footer__inner">
        <Logo />
        <p className="mono">Inspired by <a href="https://paperbits.io" target="_blank" rel="noreferrer">Paperbits</a> · educational clone, not affiliated · found on <a href="https://betalist.com/startups/paperbits" target="_blank" rel="noreferrer">BetaList</a></p>
        <p className="mono">Built by Payaswini N · <a href="https://github.com/payaswini126/paperbits-clone" target="_blank" rel="noreferrer">source on GitHub</a></p>
      </div>
    </footer>
  );
}
