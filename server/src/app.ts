import express, { type Request, type Response, type NextFunction } from 'express';
import { randomUUID } from 'node:crypto';
import { getStore, ensureSeeded, rawDb } from './db.js';
import { createSync, type SyncDb } from './wsync.js';
import { blankDesign, templates } from './seed.js';
import { renderHtml } from './render.js';
import { BLOCK_TYPES, FORM_BLOCKS, PALETTES, type Block, type Design, type Kind } from './types.js';

const app = express();
app.disable('x-powered-by');
// Keeps each visitor's workspace consistent across serverless instances (see wsync.ts).
const sync = createSync({
  db: () => rawDb() as SyncDb,
  wsOf: (req) => ws(req),
  tables: [
    { name: 'workspaces', where: 'id = ?' },
    { name: 'designs', where: 'workspace = ?' },
    { name: 'submissions', where: 'slug IN (SELECT slug FROM designs WHERE workspace = ?)' },
  ],
});
app.use((req, res, next) => (rawDb() ? sync.middleware(req, res, next) : next()));
app.use(express.json({ limit: '200kb' }));
app.use(express.urlencoded({ extended: false, limit: '50kb' }));
app.use((_req, res, next) => { res.setHeader('X-Content-Type-Options', 'nosniff'); next(); });

const KINDS: Kind[] = ['page', 'form', 'email'];
const ID_RE = /^[a-zA-Z0-9-]{8,64}$/;
const ws = (req: Request) => { const w = String(req.header('x-workspace') ?? ''); return ID_RE.test(w) ? w : 'public-demo'; };
const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'design';
const str = (v: unknown, max = 2000) => String(v ?? '').slice(0, max);

/** Accept only known block types and primitive props, so stored designs are always renderable. */
function cleanBlocks(input: unknown): Block[] {
  if (!Array.isArray(input)) return [];
  return input.slice(0, 80).flatMap((raw): Block[] => {
    if (!raw || typeof raw !== 'object') return [];
    const r = raw as Record<string, unknown>;
    if (!(BLOCK_TYPES as readonly string[]).includes(String(r.type))) return [];
    const props: Block['props'] = {};
    for (const [k, v] of Object.entries((r.props as Record<string, unknown>) ?? {}).slice(0, 20)) {
      if (!/^[a-zA-Z]{1,24}$/.test(k)) continue;
      if (typeof v === 'string') props[k] = v.slice(0, 2000);
      else if (typeof v === 'number' && Number.isFinite(v)) props[k] = v;
      else if (typeof v === 'boolean') props[k] = v;
    }
    return [{ id: ID_RE.test(String(r.id ?? '')) || /^[a-z0-9]{3,40}$/i.test(String(r.id ?? '')) ? String(r.id) : randomUUID(), type: String(r.type), props }];
  });
}
function cleanTheme(t: unknown, fallback: Design['theme']): Design['theme'] {
  const x = (t ?? {}) as Record<string, unknown>;
  return {
    palette: typeof x.palette === 'string' && PALETTES[x.palette] ? x.palette : fallback.palette,
    font: x.font === 'serif' || x.font === 'mono' || x.font === 'grotesk' ? x.font : fallback.font,
    radius: Math.max(0, Math.min(40, Number(x.radius ?? fallback.radius) || 0)),
  };
}

app.get('/api/health', (_req, res) => { res.json({ ok: true, service: 'paperbloc-api', store: getStore().driver, time: new Date().toISOString() }); });

app.get('/api/templates', (_req, res) => { res.json(templates()); });

app.get('/api/designs', (req, res) => {
  const w = ws(req); ensureSeeded(w);
  const store = getStore();
  res.json(store.listDesigns(w).map((d) => ({ ...d, submissionCount: d.slug ? store.listSubmissions(d.slug).length : 0 })));
});

app.post('/api/designs', (req, res) => {
  const w = ws(req);
  const kind: Kind = KINDS.includes(req.body?.kind) ? req.body.kind : 'page';
  const tpl = templates().find((t) => t.key === req.body?.template);
  const base = tpl ? tpl.design : blankDesign(kind);
  const now = new Date().toISOString();
  const id = randomUUID();
  const d: Design = {
    ...base, id, workspace: w, name: str(req.body?.name, 80) || base.name, kind: tpl ? tpl.kind : kind,
    blocks: base.blocks.map((bl) => ({ ...bl, id: `${bl.type}-${randomUUID().slice(0, 8)}` })), slug: null, createdAt: now, updatedAt: now,
  };
  res.status(201).json(getStore().saveDesign(d));
});

app.get('/api/designs/:id', (req, res) => {
  const w = ws(req); ensureSeeded(w);
  const d = getStore().getDesign(w, req.params.id);
  if (!d) return res.status(404).json({ error: 'Design not found' });
  res.json(d);
});

/** Upsert: serverless instances do not share /tmp, so the client may re-send a design the instance has never seen. */
function upsert(req: Request, id: string): Design {
  const w = ws(req); const store = getStore();
  const existing = store.getDesign(w, id);
  const body = req.body ?? {};
  const kind: Kind = KINDS.includes(body.kind) ? body.kind : existing?.kind ?? 'page';
  const fallbackTheme = existing?.theme ?? blankDesign(kind).theme;
  const now = new Date().toISOString();
  const d: Design = {
    id, workspace: w, kind,
    name: str(body.name, 80) || existing?.name || 'Untitled',
    theme: body.theme ? cleanTheme(body.theme, fallbackTheme) : fallbackTheme,
    blocks: body.blocks ? cleanBlocks(body.blocks) : existing?.blocks ?? [],
    slug: existing?.slug ?? (typeof body.slug === 'string' && /^[a-z0-9-]{3,60}$/.test(body.slug) ? body.slug : null),
    createdAt: existing?.createdAt ?? now, updatedAt: now,
  };
  return store.saveDesign(d);
}

app.put('/api/designs/:id', (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  res.json(upsert(req, req.params.id));
});

app.delete('/api/designs/:id', (req, res) => {
  const ok = getStore().deleteDesign(ws(req), req.params.id);
  res.status(ok ? 204 : 404).end();
});

app.post('/api/designs/:id/publish', (req, res) => {
  if (!ID_RE.test(req.params.id)) return res.status(400).json({ error: 'Bad id' });
  const d = upsert(req, req.params.id);
  if (d.kind === 'email') return res.status(400).json({ error: 'Emails are exported as HTML, not published as pages' });
  if (!d.slug) { d.slug = `${slugify(d.name)}-${d.id.slice(0, 6)}`; getStore().saveDesign(d); }
  res.json({ slug: d.slug, url: `/p/${d.slug}` });
});

app.get('/api/designs/:id/export', (req, res) => {
  const d = getStore().getDesign(ws(req), req.params.id);
  if (!d) return res.status(404).json({ error: 'Design not found' });
  const origin = `${req.protocol}://${req.get('host')}`;
  res.type('text/html').setHeader('Content-Disposition', `attachment; filename="${slugify(d.name)}.html"`);
  res.send(renderHtml(d, origin));
});

app.get('/api/designs/:id/submissions', (req, res) => {
  const d = getStore().getDesign(ws(req), req.params.id);
  if (!d) return res.status(404).json({ error: 'Design not found' });
  res.json(d.slug ? getStore().listSubmissions(d.slug) : []);
});

app.get('/api/public/:slug', (req, res) => {
  const d = getStore().getBySlug(req.params.slug);
  if (!d) return res.status(404).json({ error: 'Not published' });
  const { workspace: _w, ...pub } = d;
  res.json(pub);
});

app.post('/api/public/:slug/submissions', (req, res) => {
  const d = getStore().getBySlug(req.params.slug);
  if (!d) return res.status(404).json({ error: 'Not published' });
  const fields = d.blocks.filter((bl) => FORM_BLOCKS.has(bl.type) && bl.type !== 'submit');
  if (!fields.length) return res.status(400).json({ error: 'This page has no form' });
  const data: Record<string, string> = {};
  const missing: string[] = [];
  for (const f of fields) {
    const name = String(f.props.name || '');
    if (!name) continue;
    let v = str(req.body?.[name], 2000).trim();
    if (f.type === 'checkbox') v = v ? 'yes' : 'no';
    if (f.props.required && !v) missing.push(String(f.props.label || name));
    if (f.props.inputType === 'email' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) missing.push(`${f.props.label || name} (valid email)`);
    data[name] = v;
  }
  if (missing.length) return res.status(422).json({ error: `Please fill in: ${missing.join(', ')}` });
  const sub = getStore().addSubmission({ id: randomUUID(), slug: d.slug!, data, createdAt: new Date().toISOString() });
  if (req.is('application/x-www-form-urlencoded')) return res.type('text/html').send('<p style="font-family:sans-serif">Thanks, your response was recorded.</p>');
  res.status(201).json(sub);
});

app.use('/api', (_req, res) => { res.status(404).json({ error: 'Not found' }); });
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[paperbloc]', err.message);
  res.status(err.status && err.status < 500 ? err.status : 500).json({ error: err.status && err.status < 500 ? err.message : 'Something went wrong' });
});

export default app;
