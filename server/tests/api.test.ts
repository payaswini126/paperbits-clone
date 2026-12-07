import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../src/app.js';
import { renderHtml } from '../src/render.js';

const W = { 'x-workspace': 'test-workspace-0001' };

describe('Paperbloc API', () => {
  it('reports health', async () => {
    const r = await request(app).get('/api/health');
    expect(r.status).toBe(200);
    expect(r.body.ok).toBe(true);
  });

  it('seeds a workspace with three demo designs', async () => {
    const r = await request(app).get('/api/designs').set(W);
    expect(r.body).toHaveLength(3);
    expect(r.body.map((d: { kind: string }) => d.kind).sort()).toEqual(['email', 'form', 'page']);
    const form = r.body.find((d: { kind: string }) => d.kind === 'form');
    expect(form.submissionCount).toBe(3);
  });

  it('keeps workspaces separate', async () => {
    const r = await request(app).get('/api/designs').set({ 'x-workspace': 'other-workspace-02' });
    const mine = await request(app).get('/api/designs').set(W);
    expect(r.body.map((d: { id: string }) => d.id)).not.toContain(mine.body[0].id);
  });

  it('creates, edits, publishes a form and accepts a valid submission', async () => {
    const c = await request(app).post('/api/designs').set(W).send({ kind: 'form', name: 'Waitlist' });
    expect(c.status).toBe(201);
    const id = c.body.id;
    const blocks = [
      { id: 'h1abc', type: 'heading', props: { text: 'Join', level: 1 } },
      { id: 'in1abc', type: 'input', props: { label: 'Email', name: 'email', inputType: 'email', required: true } },
      { id: 'evil1', type: 'script', props: { src: 'x' } },
      { id: 'sub1abc', type: 'submit', props: { label: 'Go' } },
    ];
    const u = await request(app).put(`/api/designs/${id}`).set(W).send({ blocks });
    expect(u.body.blocks).toHaveLength(3); // unknown block type dropped
    const p = await request(app).post(`/api/designs/${id}/publish`).set(W).send({});
    expect(p.body.slug).toMatch(/^waitlist-/);
    const bad = await request(app).post(`/api/public/${p.body.slug}/submissions`).send({ email: 'nope' });
    expect(bad.status).toBe(422);
    const ok = await request(app).post(`/api/public/${p.body.slug}/submissions`).send({ email: 'a@b.co' });
    expect(ok.status).toBe(201);
    const list = await request(app).get(`/api/designs/${id}/submissions`).set(W);
    expect(list.body[0].data.email).toBe('a@b.co');
    const pub = await request(app).get(`/api/public/${p.body.slug}`);
    expect(pub.body.workspace).toBeUndefined();
  });

  it('upserts an unknown id (cold serverless instance)', async () => {
    const id = '11111111-2222-3333-4444-555555555555';
    const r = await request(app).put(`/api/designs/${id}`).set(W).send({ name: 'Recovered', kind: 'page', blocks: [{ id: 'abc12', type: 'text', props: { text: 'hi' } }] });
    expect(r.body.name).toBe('Recovered');
  });

  it('refuses to publish emails but exports them as table HTML', async () => {
    const list = await request(app).get('/api/designs').set(W);
    const email = list.body.find((d: { kind: string }) => d.kind === 'email');
    expect((await request(app).post(`/api/designs/${email.id}/publish`).set(W).send({})).status).toBe(400);
    const ex = await request(app).get(`/api/designs/${email.id}/export`).set(W);
    expect(ex.text).toContain('role="presentation"');
  });
});

describe('renderHtml', () => {
  it('escapes user text and blocks javascript: links', () => {
    const html = renderHtml({
      id: 'x', workspace: 'w', name: '<b>x</b>', kind: 'page', slug: null, createdAt: '', updatedAt: '',
      theme: { palette: 'paper', font: 'grotesk', radius: 16 },
      blocks: [{ id: 'a', type: 'text', props: { text: '<script>alert(1)</script>' } }, { id: 'b', type: 'button', props: { label: 'x', href: 'javascript:alert(1)' } }],
    });
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('javascript:');
  });
});
