/**
 * Access guards added in the 2026-11-29 audit. These handlers run with the Supabase service role,
 * so they must check the caller themselves. Uses an in-memory fake of the query builder; no
 * network and no real database.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';

type Row = Record<string, any>;
const db: Record<string, Row[]> = {};
const rpcCalls: string[] = [];

function query(table: string) {
  const filters: [string, any][] = [];
  const api: any = {
    select: () => api,
    eq: (col: string, val: any) => (filters.push([col, val]), api),
    is: (col: string, val: any) => (filters.push([col, val]), api),
    order: () => api,
    update: () => api,
    maybeSingle: async () => ({ data: (db[table] || []).find((r) => filters.every(([c, v]) => r[c] === v)) ?? null, error: null }),
    single: async () => {
      const row = (db[table] || []).find((r) => filters.every(([c, v]) => r[c] === v));
      return { data: row ?? null, error: row ? null : { message: 'not found' } };
    },
  };
  return api;
}

vi.mock('../server/_core/supabase', () => ({
  supabaseAdmin: {
    from: (t: string) => query(t),
    rpc: async (name: string) => (rpcCalls.push(name), { data: { ok: true }, error: null }),
    storage: { from: () => ({ createSignedUrl: async () => ({ data: { signedUrl: 'https://signed.example/r' }, error: null }) }) },
  },
}));
vi.mock('../server/email/email.service', () => ({ EmailService: { sendReminder: async () => undefined } }));

const { projectRole, assertCanView, assertStaff } = await import('../server/causality/project-access');
const { PaymentSubmissionService } = await import('../server/payments/payment-submission.service');

const ORG_A = 'org-a';
const ORG_B = 'org-b';

beforeEach(() => {
  rpcCalls.length = 0;
  db.projects = [{ id: 'p1', owner_id: 'owner-a', org_id: ORG_A }];
  db.user_organizations = [
    { org_id: ORG_A, user_id: 'owner-a', role: 'owner' },
    { org_id: ORG_A, user_id: 'member-a', role: 'team_member' },
    { org_id: ORG_A, user_id: 'guest-a', role: 'guest' },
    { org_id: ORG_B, user_id: 'outsider-b', role: 'owner' },
  ];
  db.project_client_access = [{ project_id: 'p1', user_id: 'client-a', can_view: true, can_approve: true, can_request_changes: false }];
  db.users = [
    { id: 'owner-a', role: 'owner' },
    { id: 'member-a', role: 'team_member' },
    { id: 'outsider-b', role: 'owner' },
    { id: 'client-a', role: 'client' },
  ];
  db.payment_submissions = [{ id: 's1', organization_id: ORG_A, owner_id: 'owner-a', submitted_by: 'client-a', client_id: 'c1', receipt_url: 'payment_receipts/x.png' }];
  db.clients = [{ id: 'c1', user_id: 'client-a' }];
});

describe('project access (causality endpoints)', () => {
  it('treats the owner and organisation members as staff', async () => {
    expect((await projectRole('owner-a', 'p1')).kind).toBe('staff');
    expect((await projectRole('member-a', 'p1')).kind).toBe('staff');
  });
  it('does not treat guests of the organisation as staff', async () => {
    expect((await projectRole('guest-a', 'p1')).kind).toBe('none');
  });
  it('gives a client exactly the rights in project_client_access', async () => {
    const r = await projectRole('client-a', 'p1');
    expect(r).toEqual({ kind: 'client', canView: true, canApprove: true, canRequestChanges: false });
    await expect(assertCanView('client-a', 'p1')).resolves.toBeTruthy();
    await expect(assertStaff('client-a', 'p1')).rejects.toThrow(/team/);
  });
  it('denies another organisation entirely', async () => {
    expect((await projectRole('outsider-b', 'p1')).kind).toBe('none');
    await expect(assertCanView('outsider-b', 'p1')).rejects.toThrow();
    await expect(assertStaff('outsider-b', 'p1')).rejects.toThrow();
  });
  it('denies unknown projects without revealing whether they exist', async () => {
    await expect(assertCanView('owner-a', 'nope')).rejects.toThrow(/access/);
  });
});

describe('payment submissions', () => {
  it('lets staff of the invoice workspace confirm', async () => {
    await expect(PaymentSubmissionService.confirmSubmission('member-a', 's1')).resolves.toMatchObject({ success: true });
    expect(rpcCalls).toContain('confirm_payment_submission');
  });
  it('stops a user from another organisation confirming or rejecting', async () => {
    await expect(PaymentSubmissionService.confirmSubmission('outsider-b', 's1')).rejects.toThrow(/Forbidden/);
    await expect(PaymentSubmissionService.rejectSubmission('outsider-b', 's1', 'no')).rejects.toThrow(/Forbidden/);
    expect(rpcCalls).toHaveLength(0);
  });
  it('lets the submitting client view their receipt but not an outsider', async () => {
    await expect(PaymentSubmissionService.getReceiptSignedUrl('client-a', 's1')).resolves.toMatchObject({ success: true });
    await expect(PaymentSubmissionService.getReceiptSignedUrl('outsider-b', 's1')).rejects.toThrow('Submission not found');
  });
  it('refuses to list another organisation’s submissions via the header', async () => {
    await expect(PaymentSubmissionService.listSubmissions('outsider-b', ORG_A)).rejects.toThrow(/Forbidden/);
  });
});
