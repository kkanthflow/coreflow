import type {
  Checklist,
  Release,
  TestSuite,
} from '../types/dashboard';

export const SEED_TEST_SUITES: TestSuite[] = [
  {
    id: 'seed-suite-1',
    name: 'Core API & RLS Regression Suite',
    total: 142,
    passed: 142,
    failed: 0,
    lastRun: '2026-11-10T09:15:00Z',
    status: 'passed',
    environment: 'Staging',
  },
  {
    id: 'seed-suite-2',
    name: 'Auth, SSO & RBAC Permission Matrix',
    total: 86,
    passed: 84,
    failed: 2,
    lastRun: '2026-11-10T08:40:00Z',
    status: 'failed',
    environment: 'Staging',
  },
  {
    id: 'seed-suite-3',
    name: 'Department Workspaces E2E Smoke',
    total: 64,
    passed: 64,
    failed: 0,
    lastRun: '2026-11-09T21:30:00Z',
    status: 'passed',
    environment: 'Production',
  },
  {
    id: 'seed-suite-4',
    name: 'Payment Webhook & Ledger Reconciliation',
    total: 48,
    passed: 32,
    failed: 0,
    lastRun: '2026-11-10T10:05:00Z',
    status: 'running',
    environment: 'Test',
  },
];

export const SEED_CHECKLISTS: Checklist[] = [
  {
    id: 'seed-chk-1',
    title: 'Pre-Deployment Regression Sign-off (v2.6.0)',
    description: 'Mandatory verification items before promoting staging artifacts to production.',
    updatedAt: '2026-11-10T09:00:00Z',
    items: [
      { id: 'chk-1-1', label: 'Verify Supabase RLS tenant isolation across org boundaries', completed: true },
      { id: 'chk-1-2', label: 'Validate zero TypeScript and Vite production bundle warnings', completed: true },
      { id: 'chk-1-3', label: 'Verify Razorpay webhook signature & idempotency handling', completed: true },
      { id: 'chk-1-4', label: 'Smoke-test department creation wizard across light/dark modes', completed: false },
    ],
  },
  {
    id: 'seed-chk-2',
    title: 'Cross-Browser & Responsive Viewport Audit',
    description: 'Layout, table overflow, and modal backdrop integrity check across form factors.',
    updatedAt: '2026-11-09T17:45:00Z',
    items: [
      { id: 'chk-2-1', label: 'Desktop (1440px) & Tablet (768px) Kanban & table layouts', completed: true },
      { id: 'chk-2-2', label: 'Mobile (375px) tab bar horizontal scrolling & touch targets', completed: true },
      { id: 'chk-2-3', label: 'Lighthouse performance & accessibility score >= 95', completed: false },
    ],
  },
  {
    id: 'seed-chk-3',
    title: 'Database Migration Rollback & Backup Check',
    description: 'Schema index safety and zero-downtime migration verification.',
    updatedAt: '2026-11-08T14:20:00Z',
    items: [
      { id: 'chk-3-1', label: 'Snapshot taken prior to DDL execution', completed: true },
      { id: 'chk-3-2', label: 'Confirm zero lock contention on department_records indexes', completed: false },
    ],
  },
];

export const SEED_RELEASES: Release[] = [
  {
    id: 'seed-rel-1',
    versionTag: 'v2.6.0-rc.2',
    environment: 'Staging',
    status: 'In progress',
    date: '2026-11-10T09:45:00Z',
    owner: 'Karthik Subramanian',
    currentStage: 'Staging',
    notes: 'Dynamic workspace capability tabs & QA regression automation rollout.',
  },
  {
    id: 'seed-rel-2',
    versionTag: 'v2.5.4',
    environment: 'Production',
    status: 'Success',
    date: '2026-11-08T18:20:00Z',
    owner: 'Neha Kulkarni',
    currentStage: 'Production',
    notes: 'Hardened multi-owner RBAC checks and modal opaque surfaces.',
  },
  {
    id: 'seed-rel-3',
    versionTag: 'v2.6.0-alpha.4',
    environment: 'Test',
    status: 'Failed',
    date: '2026-11-09T15:10:00Z',
    owner: 'Siddharth Rao',
    currentStage: 'Test',
    notes: 'Failed integration check on auth-rbac-matrix#24 (token expiry edge case).',
  },
  {
    id: 'seed-rel-4',
    versionTag: 'v2.5.3',
    environment: 'Production',
    status: 'Success',
    date: '2026-11-03T12:00:00Z',
    owner: 'Priya Menon',
    currentStage: 'Production',
    notes: 'Resilient PostgREST queries across department domain engines.',
  },
];


