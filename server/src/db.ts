import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';
import type { Design, Submission } from './types.js';
import { seedDesigns } from './seed.js';

/**
 * Tiny persistence layer. Uses Node's built-in SQLite (node:sqlite, no native build step)
 * at DB_PATH (default /tmp/paperbloc.db so it is writable on Vercel). If SQLite is not
 * available the API falls back to an in-memory store instead of crashing.
 */
export interface Store {
  driver: 'sqlite' | 'memory';
  listDesigns(workspace: string): Design[];
  getDesign(workspace: string, id: string): Design | undefined;
  saveDesign(d: Design): Design;
  deleteDesign(workspace: string, id: string): boolean;
  getBySlug(slug: string): Design | undefined;
  addSubmission(s: Submission): Submission;
  listSubmissions(slug: string): Submission[];
  workspaceSeeded(workspace: string): boolean;
  markSeeded(workspace: string): void;
}

function memoryStore(): Store {
  const designs = new Map<string, Design>();
  const subs: Submission[] = [];
  const seeded = new Set<string>();
  return {
    driver: 'memory',
    listDesigns: (w) => [...designs.values()].filter((d) => d.workspace === w).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
    getDesign: (w, id) => { const d = designs.get(id); return d && d.workspace === w ? d : undefined; },
    saveDesign: (d) => { designs.set(d.id, d); return d; },
    deleteDesign: (w, id) => { const d = designs.get(id); if (!d || d.workspace !== w) return false; designs.delete(id); return true; },
    getBySlug: (slug) => [...designs.values()].find((d) => d.slug === slug),
    addSubmission: (s) => { subs.push(s); return s; },
    listSubmissions: (slug) => subs.filter((s) => s.slug === slug).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    workspaceSeeded: (w) => seeded.has(w),
    markSeeded: (w) => { seeded.add(w); },
  };
}

/** Raw SQLite handle (null when the in-memory fallback is used); wsync snapshots read it. */
let sqliteDb: unknown = null;
export function rawDb(): unknown { getStore(); return sqliteDb; }

function sqliteStore(path: string): Store {
  const require = createRequire(import.meta.url);
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { DatabaseSync } = require('node:sqlite') as typeof import('node:sqlite');
  const db = new DatabaseSync(path);
  sqliteDb = db;
  db.exec(`
    CREATE TABLE IF NOT EXISTS designs (
      id TEXT PRIMARY KEY, workspace TEXT NOT NULL, slug TEXT UNIQUE, updated_at TEXT NOT NULL, doc TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS designs_ws ON designs(workspace, updated_at);
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, slug TEXT NOT NULL, created_at TEXT NOT NULL, data TEXT NOT NULL);
    CREATE INDEX IF NOT EXISTS subs_slug ON submissions(slug, created_at);
    CREATE TABLE IF NOT EXISTS workspaces (id TEXT PRIMARY KEY, seeded_at TEXT NOT NULL);
  `);
  const parse = (row: unknown) => (row ? (JSON.parse((row as { doc: string }).doc) as Design) : undefined);
  return {
    driver: 'sqlite',
    listDesigns: (w) => db.prepare('SELECT doc FROM designs WHERE workspace = ? ORDER BY updated_at DESC').all(w).map((r) => parse(r)!),
    getDesign: (w, id) => parse(db.prepare('SELECT doc FROM designs WHERE id = ? AND workspace = ?').get(id, w)),
    saveDesign: (d) => {
      db.prepare(`INSERT INTO designs (id, workspace, slug, updated_at, doc) VALUES (?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET slug = excluded.slug, updated_at = excluded.updated_at, doc = excluded.doc`)
        .run(d.id, d.workspace, d.slug, d.updatedAt, JSON.stringify(d));
      return d;
    },
    deleteDesign: (w, id) => Number(db.prepare('DELETE FROM designs WHERE id = ? AND workspace = ?').run(id, w).changes) > 0,
    getBySlug: (slug) => parse(db.prepare('SELECT doc FROM designs WHERE slug = ?').get(slug)),
    addSubmission: (s) => {
      db.prepare('INSERT INTO submissions (id, slug, created_at, data) VALUES (?, ?, ?, ?)').run(s.id, s.slug, s.createdAt, JSON.stringify(s.data));
      return s;
    },
    listSubmissions: (slug) => db.prepare('SELECT id, slug, created_at, data FROM submissions WHERE slug = ? ORDER BY created_at DESC LIMIT 200').all(slug)
      .map((r) => { const x = r as { id: string; slug: string; created_at: string; data: string }; return { id: x.id, slug: x.slug, createdAt: x.created_at, data: JSON.parse(x.data) }; }),
    workspaceSeeded: (w) => !!db.prepare('SELECT 1 FROM workspaces WHERE id = ?').get(w),
    markSeeded: (w) => { db.prepare('INSERT OR IGNORE INTO workspaces (id, seeded_at) VALUES (?, ?)').run(w, new Date().toISOString()); },
  };
}

let store: Store | undefined;
export function getStore(): Store {
  if (store) return store;
  const path = process.env.DB_PATH || '/tmp/paperbloc.db';
  try {
    store = sqliteStore(path);
  } catch (err) {
    console.warn('[paperbloc] SQLite unavailable, using in-memory store:', (err as Error).message);
    store = memoryStore();
  }
  return store;
}

/** Give a new workspace its own copies of the demo designs (so visitors never edit each other's work). */
export function ensureSeeded(workspace: string) {
  const s = getStore();
  if (s.workspaceSeeded(workspace)) return;
  const now = Date.now();
  seedDesigns().forEach((tpl, i) => {
    const id = randomUUID();
    const ts = new Date(now - i * 60_000).toISOString();
    const slug = tpl.kind === 'form' || tpl.kind === 'page' ? `${tpl.slugBase}-${id.slice(0, 6)}` : null;
    s.saveDesign({ ...tpl.design, id, workspace, slug, createdAt: ts, updatedAt: ts });
    if (slug && tpl.sampleSubmissions) {
      tpl.sampleSubmissions.forEach((data, j) => s.addSubmission({ id: randomUUID(), slug, data, createdAt: new Date(now - (j + 1) * 3_600_000).toISOString() }));
    }
  });
  s.markSeeded(workspace);
}
