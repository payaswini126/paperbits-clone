import { PALETTES, type Block, type Design } from './types.js';

export const esc = (v: unknown) =>
  String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const safeHref = (h: unknown) => { const s = String(h ?? '#').trim(); return /^(https?:|mailto:|#|\/)/i.test(s) ? s : '#'; };
const FONTS = { grotesk: "'Space Grotesk', Arial, sans-serif", serif: "'Instrument Serif', Georgia, serif", mono: "'JetBrains Mono', Menlo, monospace" };

export function parseFeatures(items: unknown) {
  return String(items ?? '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((p) => p.length >= 2 && p[1]).map(([icon, title, body]) => ({ icon, title, body: body ?? '' }));
}

/** Email: nested tables + inline styles only, which is what email clients understand. */
function emailBlock(bl: Block, d: Design): string {
  const p = PALETTES[d.theme.palette] ?? PALETTES.paper; const pr = bl.props; const r = d.theme.radius;
  const align = esc(pr.align || 'left'); const font = FONTS[d.theme.font] ?? FONTS.grotesk;
  const td = (inner: string, style = '') => `<tr><td style="padding:12px 32px;font-family:${font};color:${p.ink};${style}">${inner}</td></tr>`;
  switch (bl.type) {
    case 'hero': return td(`<p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;opacity:.7">${esc(pr.eyebrow)}</p><h1 style="margin:0 0 12px;font-size:34px;line-height:1.1">${esc(pr.title)}</h1><p style="margin:0 0 20px;font-size:16px;line-height:1.5">${esc(pr.subtitle)}</p><a href="${esc(safeHref(pr.href))}" style="display:inline-block;padding:12px 22px;border-radius:999px;background:${p.accent};color:${p.accentInk};text-decoration:none;font-weight:700">${esc(pr.cta)}</a>`);
    case 'heading': { const size = { 1: 30, 2: 24, 3: 19 }[Number(pr.level) as 1 | 2 | 3] ?? 24; return td(`<h${Number(pr.level) || 2} style="margin:0;font-size:${size}px;line-height:1.2;text-align:${align}">${esc(pr.text)}</h${Number(pr.level) || 2}>`); }
    case 'text': return td(`<p style="margin:0;font-size:16px;line-height:1.6;text-align:${align}">${esc(pr.text)}</p>`);
    case 'button': return td(`<a href="${esc(safeHref(pr.href))}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:${pr.tone === 'soft' ? p.soft : p.accent};color:${pr.tone === 'soft' ? '#111' : p.accentInk};text-decoration:none;font-weight:700">${esc(pr.label)}</a>`, 'text-align:center');
    case 'image': return td(`<div style="background:${pr.tone === 'accent' ? p.accent : p.soft};border-radius:${r}px;padding:48px 0;text-align:center;font-size:56px">${esc(pr.emoji)}</div><p style="margin:8px 0 0;font-size:13px;opacity:.7;text-align:center">${esc(pr.caption)}</p>`);
    case 'features': return td(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${parseFeatures(pr.items).map((f) => `<tr><td style="padding:10px 0;font-size:24px;width:40px;vertical-align:top">${esc(f.icon)}</td><td style="padding:10px 0;font-family:${font};color:${p.ink}"><strong>${esc(f.title)}</strong><br><span style="font-size:14px;opacity:.8">${esc(f.body)}</span></td></tr>`).join('')}</table>`);
    case 'quote': return td(`<blockquote style="margin:0;padding:16px 20px;border-left:4px solid ${p.accent};font-size:18px;font-style:italic">“${esc(pr.text)}”<br><span style="font-size:13px;font-style:normal;opacity:.7">${esc(pr.author)}</span></blockquote>`);
    case 'divider': return td(`<hr style="border:0;border-top:1px solid ${p.ink};opacity:.2;margin:0">`);
    case 'spacer': return `<tr><td style="height:${Number(pr.size) || 24}px;line-height:0;font-size:0">&nbsp;</td></tr>`;
    default: return ''; // form fields are not supported in email
  }
}

function webBlock(bl: Block): string {
  const pr = bl.props; const align = esc(pr.align || 'left');
  const req = pr.required ? ' required' : '';
  const id = `f_${esc(pr.name)}`;
  switch (bl.type) {
    case 'hero': return `<header class="hero"><p class="eyebrow">${esc(pr.eyebrow)}</p><h1>${esc(pr.title)}</h1><p class="lead">${esc(pr.subtitle)}</p><a class="btn" href="${esc(safeHref(pr.href))}">${esc(pr.cta)}</a></header>`;
    case 'heading': { const l = Math.min(3, Math.max(1, Number(pr.level) || 2)); return `<h${l} style="text-align:${align}">${esc(pr.text)}</h${l}>`; }
    case 'text': return `<p style="text-align:${align}">${esc(pr.text)}</p>`;
    case 'button': return `<p><a class="btn ${pr.tone === 'soft' ? 'soft' : ''}" href="${esc(safeHref(pr.href))}">${esc(pr.label)}</a></p>`;
    case 'image': return `<figure><div class="art ${pr.tone === 'accent' ? 'accent' : ''}" role="img" aria-label="${esc(pr.caption)}">${esc(pr.emoji)}</div><figcaption>${esc(pr.caption)}</figcaption></figure>`;
    case 'features': return `<ul class="features">${parseFeatures(pr.items).map((f) => `<li><span aria-hidden="true">${esc(f.icon)}</span><strong>${esc(f.title)}</strong><p>${esc(f.body)}</p></li>`).join('')}</ul>`;
    case 'quote': return `<blockquote>“${esc(pr.text)}”<cite>${esc(pr.author)}</cite></blockquote>`;
    case 'divider': return '<hr>';
    case 'spacer': return `<div style="height:${Number(pr.size) || 24}px"></div>`;
    case 'input': return `<label for="${id}">${esc(pr.label)}</label><input id="${id}" name="${esc(pr.name)}" type="${esc(pr.inputType || 'text')}" placeholder="${esc(pr.placeholder)}"${req}>`;
    case 'textarea': return `<label for="${id}">${esc(pr.label)}</label><textarea id="${id}" name="${esc(pr.name)}" rows="4" placeholder="${esc(pr.placeholder)}"${req}></textarea>`;
    case 'checkbox': return `<label class="check"><input type="checkbox" name="${esc(pr.name)}" value="yes"> ${esc(pr.label)}</label>`;
    case 'select': return `<label for="${id}">${esc(pr.label)}</label><select id="${id}" name="${esc(pr.name)}"${req}>${String(pr.options ?? '').split(',').map((o) => o.trim()).filter(Boolean).map((o) => `<option>${esc(o)}</option>`).join('')}</select>`;
    case 'submit': return `<button class="btn" type="submit">${esc(pr.label || 'Submit')}</button>`;
    default: return '';
  }
}

/** Standalone HTML a developer could host anywhere. Forms post to the clone's API when a base URL is given. */
export function renderHtml(d: Design, apiBase = ''): string {
  const p = PALETTES[d.theme.palette] ?? PALETTES.paper; const font = FONTS[d.theme.font] ?? FONTS.grotesk;
  if (d.kind === 'email') {
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(d.name)}</title></head>
<body style="margin:0;padding:24px 0;background:${p.bg}"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;background:${p.surface};border-radius:${d.theme.radius}px">
<tr><td style="height:20px"></td></tr>${d.blocks.map((bl) => emailBlock(bl, d)).join('\n')}<tr><td style="height:20px"></td></tr>
</table></td></tr></table></body></html>`;
  }
  const body = d.blocks.map(webBlock).join('\n');
  const hasForm = d.blocks.some((bl) => ['input', 'textarea', 'checkbox', 'select', 'submit'].includes(bl.type));
  const wrapped = hasForm && d.slug ? `<form method="post" action="${esc(apiBase)}/api/public/${esc(d.slug)}/submissions">${body}</form>` : body;
  const r = d.theme.radius;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(d.name)}</title>
<style>
*{box-sizing:border-box}body{margin:0;background:${p.bg};color:${p.ink};font:17px/1.6 ${font}}main{max-width:760px;margin:0 auto;padding:48px 20px}
h1{font-size:clamp(36px,6vw,64px);line-height:1.05;margin:.2em 0}h2{font-size:32px}.eyebrow{text-transform:uppercase;letter-spacing:.12em;font-size:13px;opacity:.75}
.lead{font-size:20px}.btn{display:inline-block;padding:14px 26px;border-radius:999px;background:${p.accent};color:${p.accentInk};text-decoration:none;font-weight:700;border:0;font:inherit;font-weight:700;cursor:pointer}
.btn.soft{background:${p.soft};color:#111}.art{background:${p.soft};border-radius:${r}px;padding:64px 0;text-align:center;font-size:72px}.art.accent{background:${p.accent}}
figure{margin:24px 0}figcaption{font-size:14px;opacity:.75;text-align:center}.features{list-style:none;padding:0;display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))}
.features li{background:${p.surface};border-radius:${r}px;padding:20px}.features span{font-size:28px;display:block}blockquote{margin:24px 0;padding:20px 24px;border-left:5px solid ${p.accent};font-size:22px;font-style:italic}
cite{display:block;font-size:14px;font-style:normal;opacity:.75;margin-top:8px}label{display:block;font-weight:600;margin:16px 0 6px}
input,select,textarea{width:100%;padding:12px 14px;border-radius:${Math.min(r, 14)}px;border:2px solid ${p.ink}33;font:inherit;background:${p.surface};color:${p.ink}}
.check{display:flex;gap:10px;align-items:center;font-weight:500}.check input{width:auto}form .btn{margin-top:20px}hr{border:0;border-top:1px solid ${p.ink}33}
</style></head><body><main>${wrapped}</main></body></html>`;
}
