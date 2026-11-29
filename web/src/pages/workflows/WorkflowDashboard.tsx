import { useState, useEffect, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Zap,
  Plus,
  Play,
  Pause,
  Search,
  Edit,
  History,
  Sparkles
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useWorkspace } from '../../hooks/useWorkspace';
import { MetricStrip } from '../../components/ui/ObsidianPrimitives';
import { SectionError } from '../../components/ui/SectionError';
import { toast } from '../../components/ui/Toast';
import { supabase } from '../../lib/supabase';

interface WorkflowItem {
  id: string;
  name: string;
  description?: string;
  category: string;
  trigger_type: string;
  status: 'draft' | 'active' | 'paused' | 'archived';
  execution_count: number;
  failure_count: number;
  last_executed_at?: string;
  actions: any[];
  conditions: any[];
  created_at: string;
}

interface WorkflowUsage {
  current: number;
  limit: number | null;
  remaining: number | null;
  unlimited: boolean;
  tier: string;
  allowed: boolean;
  upgradeUrl?: string;
}

export default function WorkflowDashboard() {
  const navigate = useNavigate();
  const { orgId, orgName } = useWorkspace();

  const [workflows, setWorkflows] = useState<WorkflowItem[]>([]);
  const [usage, setUsage] = useState<WorkflowUsage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filters & Search
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [testModalWorkflow, setTestModalWorkflow] = useState<WorkflowItem | null>(null);
  const [testRunning, setTestRunning] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const apiUrl = '/api';

  const fetchWorkflowsAndUsage = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
      };
      if (orgId) headers['x-organization-id'] = orgId;

      const [wfRes, usageRes] = await Promise.all([
        fetch(`${apiUrl}/workflows${orgId ? `?orgId=${orgId}` : ''}`, { headers }),
        fetch(`${apiUrl}/workflows/usage${orgId ? `?orgId=${orgId}` : ''}`, { headers }),
      ]);

      if (!wfRes.ok) throw new Error('Failed to load workflows.');
      const wfJson = await wfRes.json();
      const usageJson = await usageRes.json();

      setWorkflows(wfJson.workflows || []);
      setUsage(usageJson);
    } catch (err: any) {
      console.error('Workflow dashboard error:', err);
      setError(err.message || 'Couldn’t load workflows.');
    } finally {
      setLoading(false);
    }
  }, [apiUrl, orgId]);

  useEffect(() => {
    fetchWorkflowsAndUsage();
  }, [fetchWorkflowsAndUsage]);

  const handleToggleState = async (wf: WorkflowItem) => {
    try {
      const nextStatus = wf.status === 'active' ? 'paused' : 'active';
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const res = await fetch(`${apiUrl}/workflows/${wf.id}/state${orgId ? `?orgId=${orgId}` : ''}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(orgId ? { 'x-organization-id': orgId } : {}),
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      const resJson = await res.json();
      if (!res.ok) {
        throw new Error(resJson.error || 'Failed to change workflow state.');
      }

      setWorkflows((prev) =>
        prev.map((item) => (item.id === wf.id ? { ...item, status: nextStatus } : item))
      );
      // Refresh usage counter
      fetchWorkflowsAndUsage();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleTestRun = async (wf: WorkflowItem) => {
    setTestModalWorkflow(wf);
    setTestRunning(true);
    setTestResult(null);

    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) return;

      const res = await fetch(`${apiUrl}/workflows/${wf.id}/test${orgId ? `?orgId=${orgId}` : ''}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
          ...(orgId ? { 'x-organization-id': orgId } : {}),
        },
        body: JSON.stringify({}),
      });

      const resJson = await res.json();
      setTestResult(resJson.execution);
    } catch (err: any) {
      setTestResult({ status: 'failed', error_message: err.message });
    } finally {
      setTestRunning(false);
    }
  };

  // Filtered workflows list
  const filteredWorkflows = workflows.filter((w) => {
    const matchesStatus = selectedStatus === 'all' || w.status === selectedStatus;
    const matchesCategory = selectedCategory === 'all' || w.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      w.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.trigger_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (w.description && w.description.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesStatus && matchesCategory && matchesSearch;
  });

  const activeCount = workflows.filter((w) => w.status === 'active').length;
  const totalExecutions = workflows.reduce((acc, curr) => acc + (curr.execution_count || 0), 0);

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-semibold text-main tracking-tight">Workflows</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">
            Automations that react to events in {orgName || 'your workspace'}: route tasks, chase deadlines, request approvals.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/workflows/approvals" className="btn btn-secondary btn-sm">Approvals</Link>
          <Link to="/workflows/history" className="btn btn-secondary btn-sm">Run history</Link>
          <Link to="/workflows/templates" className="btn btn-secondary btn-sm">Templates</Link>
          <button
            type="button"
            onClick={() => {
              if (usage && !usage.allowed) {
                toast.warning(`Your plan allows ${usage.limit} workflows. Upgrade to add more.`, 'Workflow limit reached');
                navigate('/pricing');
                return;
              }
              navigate('/workflows/new');
            }}
            className="btn btn-primary btn-sm"
          >
            <Plus size={14} aria-hidden />
            New workflow
          </button>
        </div>
      </div>

      {error ? (
        <SectionError
          title="Workflows couldn’t be loaded"
          message="We couldn’t reach the workflow service. Your workflows are unaffected — try again in a moment."
          onRetry={fetchWorkflowsAndUsage}
        />
      ) : (
        <MetricStrip
          metrics={[
            { label: 'Workflows', value: workflows.length },
            { label: 'Active', value: activeCount },
            { label: 'Runs', value: totalExecutions },
            {
              label: 'Plan allowance',
              value: usage ? (usage.unlimited ? 'Unlimited' : `${usage.current} of ${usage.limit}`) : '—',
              indicator: usage && !usage.unlimited && usage.remaining !== null ? `${usage.remaining} remaining` : undefined,
            },
          ]}
        />
      )}

      {/* ── Search & Filter Bar ── */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 p-3 rounded-2xl bg-card-bg border border-divider">
        <div className="relative flex-1">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label="Search workflows by title, trigger, or actions"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search workflows by title, trigger, or actions..."
            className="w-full bg-hover/50 border border-divider rounded-xl pl-9 pr-4 py-2 text-xs text-main placeholder-muted focus:outline-none focus:border-accent/50 transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Status filter */}
          <select aria-label="Filter by status"
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="bg-hover/50 border border-divider rounded-xl px-3 py-2 text-xs text-main focus:outline-none focus:border-accent/50"
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="draft">Drafts</option>
          </select>

          {/* Category filter */}
          <select aria-label="Filter by category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="bg-hover/50 border border-divider rounded-xl px-3 py-2 text-xs text-main focus:outline-none focus:border-accent/50"
          >
            <option value="all">All categories</option>
            <option value="project_task">Project & Tasks</option>
            <option value="deadline_reminder">Deadlines & Escalations</option>
            <option value="team_notifications">Notifications</option>
            <option value="approval">Approvals</option>
            <option value="recurring_task">Recurring tasks</option>
            <option value="project_status">Project status</option>
            <option value="client_onboarding">Client onboarding</option>
            <option value="form_request">Form requests</option>
            <option value="webhook">Webhooks</option>
            <option value="exception_escalation">Exceptions</option>
          </select>
        </div>
      </div>

      {/* ── Workflow Card Grid ── */}
      {loading ? (
        <div className="py-16 text-center space-y-3">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm text-muted">Loading workflows…</p>
        </div>
      ) : error ? null : filteredWorkflows.length === 0 ? (
        <div className="py-16 px-4 text-center rounded-2xl bg-card-bg/40 border border-dashed border-divider space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-accent/10 border border-accent/30 flex items-center justify-center text-accent mx-auto">
            <Zap size={28} />
          </div>
          <div>
            <h3 className="text-base font-semibold text-main">{workflows.length === 0 ? 'No workflows yet' : 'No workflows match these filters'}</h3>
            <p className="text-xs text-muted max-w-md mx-auto mt-1">
              {workflows.length === 0
                ? 'Start from a template or build one: choose what triggers it, add conditions, then the actions to run.'
                : 'No workflows matched your current filter criteria.'}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              to="/workflows/templates"
              className="px-4 py-2 rounded-xl bg-hover border border-divider text-xs font-semibold text-main hover:border-accent/40 transition-colors flex items-center gap-1.5"
            >
              <Sparkles size={14} className="text-accent" />
              <span>Browse templates</span>
            </Link>
            <Link
              to="/workflows/new"
              className="btn btn-primary"
            >
              <Plus size={14} />
              <span>Create from Scratch</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredWorkflows.map((wf) => (
            <div
              key={wf.id}
              className="p-5 rounded-2xl bg-card-bg border border-divider hover:border-divider-strong transition-all flex flex-col justify-between group relative overflow-hidden"
            >
              {/* Top Row: Category & Status */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2.5 py-0.5 rounded-full text-2xs font-medium uppercase tracking-wide bg-hover border border-divider text-muted">
                    {wf.category.replace('_', ' ')}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-full text-2xs font-mono font-semibold uppercase ${
 wf.status === 'active'
                        ? 'bg-success/10 text-success border border-success/20'
                        : wf.status === 'paused'
                        ? 'bg-warning/10 text-warning border border-warning/20'
                        : 'bg-surface-2 text-muted border border-line-strong'
                    }`}
                  >
                    {wf.status}
                  </span>
                </div>

                <h3 className="text-base font-semibold text-main line-clamp-1 group-hover:text-accent transition-colors">
                  {wf.name}
                </h3>
                <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                  {wf.description || 'Custom rule.'}
                </p>

                {/* Pipeline overview */}
                <div className="mt-4 pt-3 border-t border-divider space-y-2 text-xs">
                  <div className="flex items-center gap-2 text-muted">
                    <span className="text-2xs font-medium text-main/80">Trigger:</span>
                    <span className="tabular-nums text-2xs text-accent">{wf.trigger_type.replace('_', ' ')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-muted">
                    <span className="text-2xs font-medium text-main/80">Pipeline:</span>
                    <span className="text-2xs">
                      {wf.conditions.length} condition{wf.conditions.length === 1 ? '' : 's'} · {wf.actions.length} action{wf.actions.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Bottom Row: Telemetry & Actions */}
              <div className="mt-5 pt-3 border-t border-divider flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3 text-2xs text-muted tabular-nums">
                  <span>{wf.execution_count} runs</span>
                  {wf.failure_count > 0 && <span className="text-danger">{wf.failure_count} errs</span>}
                </div>

                <div className="flex items-center gap-1.5">
                  {/* Manual Test Run Button */}
                  <button
                    onClick={() => handleTestRun(wf)}
                    title="Manual Test Run"
                    className="p-1.5 rounded-lg bg-hover border border-divider text-muted hover:text-main transition-colors"
                  >
                    <Play size={13} />
                  </button>

                  {/* Toggle Active / Pause */}
                  <button
                    onClick={() => handleToggleState(wf)}
                    title={wf.status === 'active' ? 'Pause' : 'Activate'}
                    className={`p-1.5 rounded-lg border transition-colors ${
 wf.status === 'active'
                        ? 'bg-warning/10 border-warning/30 text-warning hover:bg-warning/20'
                        : 'bg-success/10 border-success/30 text-success hover:bg-success/20'
                    }`}
                  >
                    {wf.status === 'active' ? <Pause size={13} /> : <Play size={13} />}
                  </button>

                  {/* Edit Builder */}
                  <Link
                    to={`/workflows/${wf.id}/edit`}
                    title="Edit Workflow Pipeline"
                    className="p-1.5 rounded-lg bg-hover border border-divider text-muted hover:text-main transition-colors"
                  >
                    <Edit size={13} />
                  </Link>

                  {/* View History */}
                  <Link
                    to={`/workflows/${wf.id}/history`}
                    title="View Execution History"
                    className="p-1.5 rounded-lg bg-hover border border-divider text-muted hover:text-main transition-colors"
                  >
                    <History size={13} />
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Test Run Result Modal ── */}
      <AnimatePresence>
        {testModalWorkflow && (
          <div className="fixed inset-0 z-50 bg-scrim/75 backdrop-blur-sm flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-lg rounded-2xl bg-card-bg border border-divider p-6 space-y-4 shadow-2xl font-sans"
            >
              <div className="flex items-center justify-between border-b border-divider pb-3">
                <div className="flex items-center gap-2">
                  <Play size={16} className="text-accent" />
                  <h3 className="text-base font-semibold text-main">Test run</h3>
                </div>
                <button
                  onClick={() => setTestModalWorkflow(null)}
                  className="text-muted hover:text-main text-xs tabular-nums"
                >
                  ✕ Close
                </button>
              </div>

              <div>
                <p className="text-xs text-muted">
                  Simulating workflow: <strong className="text-main">{testModalWorkflow.name}</strong>
                </p>
                <p className="text-2xs tabular-nums text-accent mt-0.5">
                  Trigger: {testModalWorkflow.trigger_type}
                </p>
              </div>

              <div className="p-4 rounded-xl bg-hover/40 border border-divider space-y-2">
                {testRunning ? (
                  <div className="py-6 text-center space-y-2">
                    <div className="w-6 h-6 border-2 border-accent border-t-transparent rounded-full animate-spin mx-auto" />
                    <span className="text-xs tabular-nums text-muted">Evaluating pipeline & executing actions…</span>
                  </div>
                ) : testResult ? (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted">Execution Outcome:</span>
                      <span
                        className={`px-2 py-0.5 rounded text-2xs font-mono font-semibold uppercase ${
 testResult.status === 'completed'
                            ? 'bg-success/10 text-success border border-success/20'
                            : testResult.status === 'waiting_approval'
                            ? 'bg-info/10 text-info border border-info/20'
                            : 'bg-danger/10 text-danger border border-danger/20'
                        }`}
                      >
                        {testResult.status}
                      </span>
                    </div>

                    {testResult.error_message && (
                      <div className="p-2.5 rounded bg-danger/10 border border-danger/20 text-danger text-xs">
                        {testResult.error_message}
                      </div>
                    )}

                    <div className="space-y-1.5 pt-2 border-t border-divider/60">
                      <span className="text-2xs text-muted font-medium">Action Steps Run:</span>
                      {testResult.actions_attempted?.map((act: any, idx: number) => (
                        <div key={idx} className="flex items-center justify-between text-xs tabular-nums p-1.5 rounded bg-card-bg/60 border border-divider">
                          <span className="text-main">{act.type}</span>
                          <span className={act.status === 'completed' ? 'text-success' : 'text-danger'}>
                            {act.status}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end pt-2">
                <button
                  onClick={() => setTestModalWorkflow(null)}
                  className="px-4 py-2 rounded-xl bg-hover border border-divider text-xs font-semibold text-main hover:bg-hover/80"
                >
                  Done
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
