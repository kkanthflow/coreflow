/**
 * Workflow approvals are decided through the service role, so the route must check that the
 * approval belongs to the caller's account and that the caller may decide it. Runs the real
 * Express router on a local port against an in-memory fake of Supabase.
 */
import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from 'vitest';
import express from 'express';
import type { AddressInfo } from 'net';

type Row = Record<string, any>;
const db: Record<string, Row[]> = {};
const updates: { table: string; filters: [string, any][] }[] = [];
const get = (r: Row, path: string) => path.split('.').reduce((o, k) => (o == null ? o : o[k]), r as any);

function query(table: string) {
  const filters: [string, any][] = [];
  let isUpdate = false;
  const rows = () => (db[table] || []).filter((r) => filters.every(([c, v]) => get(r, c) === v));
  const api: any = {
    select: () => api,
    eq: (c: string, v: any) => (filters.push([c, v]), api),
    order: () => api,
    update: () => ((isUpdate = true), api),
    maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
    then: (resolve: any) => {
      if (isUpdate) updates.push({ table, filters: [...filters] });
      return Promise.resolve({ data: rows(), error: null }).then(resolve);
    },
  };
  return api;
}

vi.mock('../server/_core/supabase', () => ({
  supabaseAdmin: {
    from: (t: string) => query(t),
    auth: { getUser: async (token: string) => ({ data: { user: token ? { id: token } : null }, error: null }) },
  },
}));
const resumed: string[] = [];
vi.mock('../server/workflows/workflow.engine.js', () => ({
  WorkflowEngine: { resumeApprovedExecution: async (id: string) => (resumed.push(id), { success: true }) },
}));
vi.mock('../server/workflows/workflow.scheduler.js', () => ({ WorkflowScheduler: { runScheduledChecks: async () => ({}) } }));
vi.mock('../server/subscriptions/entitlements.service.js', () => ({ EntitlementsService: {} }));

const { workflowsRouter } = await import('../server/workflows/workflows.routes');
let base = '';
let server: any;
beforeAll(async () => {
  const app = express();
  app.use(express.json());
  app.use('/api/workflows', workflowsRouter);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/workflows`;
});
afterAll(() => server?.close());

beforeEach(() => {
  resumed.length = 0;
  updates.length = 0;
  db.user_organizations = [
    { org_id: 'org-a', user_id: 'approver-a', role: 'team_member' },
    { org_id: 'org-a', user_id: 'admin-a', role: 'administrator' },
    { org_id: 'org-a', user_id: 'member-a', role: 'team_member' },
    { org_id: 'org-b', user_id: 'outsider-b', role: 'owner' },
  ];
  db.workflow_approvals = [
    { id: 'ap1', status: 'pending', assigned_approver_id: 'approver-a', workflow: { account_id: 'org-a', name: 'Escalate' } },
    { id: 'apB', status: 'pending', assigned_approver_id: null, workflow: { account_id: 'org-b', name: 'Other org' } },
  ];
});

const decide = (who: string, org: string, id: string, decision: string) =>
  fetch(`${base}/approvals/${id}/decide?orgId=${org}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${who}` },
    body: JSON.stringify({ decision }),
  });

describe('workflow approvals', () => {
  it('lists only the caller’s own organisation’s approvals', async () => {
    const r = await fetch(`${base}/approvals/pending?orgId=org-a`, { headers: { Authorization: 'Bearer member-a' } });
    const body = await r.json();
    expect(body.approvals.map((a: Row) => a.id)).toEqual(['ap1']);
  });
  it('lets the assigned approver approve', async () => {
    const r = await decide('approver-a', 'org-a', 'ap1', 'approved');
    expect(r.status).toBe(200);
    expect(resumed).toEqual(['ap1']);
  });
  it('lets an organisation admin decide', async () => {
    expect((await decide('admin-a', 'org-a', 'ap1', 'rejected')).status).toBe(200);
  });
  it('stops an ordinary member who is not the approver', async () => {
    expect((await decide('member-a', 'org-a', 'ap1', 'approved')).status).toBe(403);
    expect(resumed).toHaveLength(0);
  });
  it('stops another organisation from approving or rejecting, even naming its own org', async () => {
    expect((await decide('outsider-b', 'org-b', 'ap1', 'approved')).status).toBe(404);
    expect((await decide('outsider-b', 'org-b', 'ap1', 'rejected')).status).toBe(404);
    expect(resumed).toHaveLength(0);
    expect(updates.filter((u) => u.table === 'workflow_approvals')).toHaveLength(0);
  });
  it('refuses a decision on an approval that is no longer pending', async () => {
    db.workflow_approvals[0].status = 'approved';
    expect((await decide('approver-a', 'org-a', 'ap1', 'rejected')).status).toBe(409);
  });
});

describe('cron trigger', () => {
  it('is disabled when CRON_SECRET is not set, and checks it when it is', async () => {
    delete process.env.CRON_SECRET;
    expect((await fetch(`${base}/cron`, { method: 'POST', headers: { 'x-cron-secret': 'cf_internal_cron_secret_2026' } })).status).toBe(503);
    process.env.CRON_SECRET = 'a-long-test-secret';
    expect((await fetch(`${base}/cron`, { method: 'POST', headers: { 'x-cron-secret': 'wrong' } })).status).toBe(401);
    expect((await fetch(`${base}/cron`, { method: 'POST', headers: { 'x-cron-secret': 'a-long-test-secret' } })).status).toBe(200);
    delete process.env.CRON_SECRET;
  });
});
