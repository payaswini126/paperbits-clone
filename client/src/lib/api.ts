import type { Design, Submission, Template } from './types';
import { syncFetch } from './wsync';

const WS_KEY = 'paperbloc.ws';
export function workspaceId() {
  let w = localStorage.getItem(WS_KEY);
  if (!w || !/^[a-zA-Z0-9-]{8,64}$/.test(w)) {
    w = (crypto.randomUUID?.() ?? `ws-${Date.now()}-${Math.random().toString(36).slice(2)}`).toString();
    localStorage.setItem(WS_KEY, w);
  }
  return w;
}

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await syncFetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', 'x-workspace': workspaceId(), ...(init.headers ?? {}) },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw Object.assign(new Error(body.error || `Request failed (${res.status})`), { status: res.status });
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

/** Local mirror so a design survives a cold serverless instance (each one has its own /tmp database). */
const LOCAL = 'paperbloc.design.';
export const local = {
  save(d: Design) { try { localStorage.setItem(LOCAL + d.id, JSON.stringify(d)); } catch { /* quota */ } },
  get(id: string): Design | null { try { return JSON.parse(localStorage.getItem(LOCAL + id) || 'null'); } catch { return null; } },
  bySlug(slug: string): Design | null {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith(LOCAL)) { const d = local.get(k.slice(LOCAL.length)); if (d?.slug === slug) return d; }
    }
    return null;
  },
  remove(id: string) { localStorage.removeItem(LOCAL + id); },
};

export const api = {
  health: () => call<{ ok: boolean; store: string }>('/health'),
  templates: () => call<Template[]>('/templates'),
  list: () => call<Design[]>('/designs'),
  create: (body: { kind?: string; template?: string; name?: string }) => call<Design>('/designs', { method: 'POST', body: JSON.stringify(body) }),
  async get(id: string): Promise<Design> {
    try { const d = await call<Design>(`/designs/${id}`); local.save(d); return d; }
    catch (e) {
      const cached = local.get(id);
      if ((e as { status?: number }).status === 404 && cached) return api.save(cached);
      throw e;
    }
  },
  async save(d: Design) { local.save(d); const saved = await call<Design>(`/designs/${d.id}`, { method: 'PUT', body: JSON.stringify(d) }); local.save(saved); return saved; },
  remove: (id: string) => { local.remove(id); return call<void>(`/designs/${id}`, { method: 'DELETE' }); },
  publish: (d: Design) => call<{ slug: string; url: string }>(`/designs/${d.id}/publish`, { method: 'POST', body: JSON.stringify(d) }),
  submissions: (id: string) => call<Submission[]>(`/designs/${id}/submissions`),
  exportUrl: (id: string) => `/api/designs/${id}/export`,
  async exportHtml(id: string) {
    const res = await syncFetch(`/api/designs/${id}/export`, { headers: { 'x-workspace': workspaceId() } });
    if (!res.ok) throw new Error('Export failed');
    return res.text();
  },
  publicGet: (slug: string) => call<Design>(`/public/${slug}`),
  submit: (slug: string, data: Record<string, string>) => call<Submission>(`/public/${slug}/submissions`, { method: 'POST', body: JSON.stringify(data) }),
};
