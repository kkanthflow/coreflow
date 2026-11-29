import { useState, useEffect, useCallback, useMemo } from 'react';
import { motion } from 'motion/react';
import { useChartColors } from '../lib/useChartColors';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import {
  Briefcase, CheckSquare, RefreshCw, Banknote
} from 'lucide-react';
import {
  PageHeader, MetricStrip, TrajectoryProgress, SkeletonRow, type MetricItem
} from '../components/ui/ObsidianPrimitives';

type Period = 'week' | 'month' | 'all';

function fmt(n: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n);
}

export default function Analytics() {
  const chart = useChartColors();
  const { user, role } = useAuth();
  const { orgId } = useWorkspace();

  const isManagement = ['owner', 'administrator', 'manager'].includes(role || '');

  const [loading,    setLoading]    = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period,     setPeriod]     = useState<Period>('month');
  const [currency,   setCurrency]   = useState('USD');

  const [orgStats, setOrgStats] = useState({
    totalProjects: 0, completedProjects: 0,
    totalTasks: 0, doneTasks: 0, inProgressTasks: 0,
    totalInvoices: 0, paidValue: 0, pendingValue: 0,
  });
  const [personalStats, setPersonalStats] = useState({
    total: 0, done: 0, inProgress: 0, review: 0, todo: 0,
  });

  const [analyticsTier, setAnalyticsTier] = useState<'basic' | 'standard' | 'unlimited'>('basic');
  const [canViewExecutive, setCanViewExecutive] = useState(true);

  const apiUrl = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
    ? '/api'
    : (import.meta.env.VITE_API_URL || 'http://localhost:3000/api');

  const fetchAnalytics = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      // 1. Check server-enforced analytics entitlement
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const token = sessionData.session?.access_token;
        if (token) {
          const res = await fetch(`${apiUrl}/subscriptions/analytics`, {
            headers: {
              Authorization: `Bearer ${token}`,
              ...(orgId ? { 'x-organization-id': orgId } : {}),
            },
          });
          if (res.ok) {
            const data = await res.json();
            setAnalyticsTier(data.level || 'basic');
            setCanViewExecutive(data.features?.executiveVelocity ?? true);
          }
        }
      } catch (err) {
        console.warn('Analytics entitlement check non-fatal error:', err);
      }

      if (orgId) {
        const { data: orgData } = await supabase
          .from('organizations').select('default_currency').eq('id', orgId).single();
        if (orgData?.default_currency) setCurrency(orgData.default_currency);
      }

      if (isManagement) {
        const [projRes, taskRes, invRes] = await Promise.all([
          orgId
            ? supabase.from('projects').select('id, status').eq('org_id', orgId).is('deleted_at', null)
            : supabase.from('projects').select('id, status').eq('owner_id', user.id).is('deleted_at', null),
          orgId
            ? supabase.from('tasks').select('id, status').eq('org_id', orgId)
            : supabase.from('tasks').select('id, status').eq('created_by', user.id),
          orgId
            ? supabase.from('invoices').select('id, status, total_amount, paid_amount, balance_due').or(`organization_id.eq.${orgId},and(organization_id.is.null,owner_id.eq.${user.id})`).eq('is_deleted', false)
            : supabase.from('invoices').select('id, status, total_amount, paid_amount, balance_due').eq('owner_id', user.id).eq('is_deleted', false),
        ]);

        const projects = projRes.data || [];
        const tasks = taskRes.data || [];
        const invoices = invRes.data || [];

        const totalProjects = projects.length;
        const completedProjects = projects.filter(p => p.status === 'completed').length;
        const totalTasks = tasks.length;
        const doneTasks = tasks.filter(t => t.status === 'done').length;
        const inProgressTasks = tasks.filter(t => t.status === 'in_progress').length;
        const totalInvoices = invoices.length;

        let paidValue = 0;
        let pendingValue = 0;

        invoices.forEach(inv => {
          if (inv.status === 'cancelled') return;
          const tot = Number(inv.total_amount) || 0;
          const paid = Number(inv.paid_amount) || 0;
          const due = Number(inv.balance_due != null ? inv.balance_due : Math.max(0, tot - paid));
          paidValue += paid;
          if (inv.status !== 'draft' && due > 0) {
            pendingValue += due;
          }
        });

        setOrgStats({
          totalProjects, completedProjects,
          totalTasks, doneTasks, inProgressTasks,
          totalInvoices, paidValue, pendingValue,
        });
      } else {
        const { data } = await supabase.from('tasks').select('id, status').eq('assignee_id', user.id);
        const tasks = data || [];
        setPersonalStats({
          total: tasks.length,
          done: tasks.filter(t => t.status === 'done').length,
          inProgress: tasks.filter(t => t.status === 'in_progress').length,
          review: tasks.filter(t => t.status === 'review').length,
          todo: tasks.filter(t => t.status === 'todo').length,
        });
      }
    } catch (e) {
      console.error('Analytics fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, orgId, isManagement]);

  useEffect(() => { fetchAnalytics(); }, [fetchAnalytics]);

  const handleRefresh = () => { setRefreshing(true); fetchAnalytics(); };

  const PERIODS: { key: Period; label: string }[] = [
    { key: 'week', label: '7 Days' },
    { key: 'month', label: '30 Days' },
    { key: 'all', label: 'All Time' },
  ];

  const metrics: MetricItem[] = useMemo(() => {
    const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 100)}%` : '—');
    if (isManagement) {
      return [
        { label: 'Projects', value: orgStats.totalProjects },
        { label: 'Tasks', value: orgStats.totalTasks },
        { label: 'Tasks completed', value: orgStats.doneTasks },
        { label: 'Completion rate', value: pct(orgStats.doneTasks, orgStats.totalTasks) },
        { label: 'Revenue collected', value: fmt(orgStats.paidValue, currency), isOrange: orgStats.paidValue > 0 },
        { label: 'Receivables', value: fmt(orgStats.pendingValue, currency) },
      ];
    }
    return [
      { label: 'Assigned to you', value: personalStats.total },
      { label: 'Done', value: personalStats.done },
      { label: 'In progress', value: personalStats.inProgress, isOrange: personalStats.inProgress > 0 },
      { label: 'In review', value: personalStats.review },
      { label: 'To do', value: personalStats.todo },
      { label: 'Completion rate', value: pct(personalStats.done, personalStats.total) },
    ];
  }, [isManagement, orgStats, personalStats, currency]);

  return (
    <div className="flex-1 space-y-6 pb-12 font-sans select-none text-muted">
      
      {/* ── Page Header Standard ── */}
      <PageHeader
        title="Analytics"
        description={isManagement ? "Delivery and revenue across your organisation, from the projects, tasks and invoices in Auvryn." : "Progress on the tasks assigned to you."}
        actions={
          <div className="flex items-center gap-2">
            <div className="flex bg-card-bg border border-divider rounded p-0.5 relative">
              {PERIODS.map(p => {
                const isActive = period === p.key;
                return (
                  <button
                    key={p.key}
                    onClick={() => setPeriod(p.key)}
                    className={`relative px-2.5 py-1 rounded text-2xs font-medium transition-colors z-10 ${
 isActive
                        ? 'text-main font-semibold'
                        : 'text-muted hover:text-main'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="activePeriodPill"
                        className="absolute inset-0 bg-hover rounded -z-10 shadow-sm border border-divider"
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      />
                    )}
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className={`px-2 py-1 rounded text-2xs font-medium border ${
 analyticsTier === 'unlimited'
                ? 'bg-success/10 border-success/20 text-success'
                : analyticsTier === 'standard'
                ? 'bg-info/10 border-info/20 text-info'
                : 'bg-surface-2 border-line text-muted'
            }`}>
              {analyticsTier === 'unlimited' ? 'Advanced Analytics (Pro)' : analyticsTier === 'standard' ? 'Standard Analytics' : 'Basic'}
            </div>

            <button
              onClick={handleRefresh}
              disabled={refreshing}
              className="p-2 rounded bg-hover hover:bg-hover text-muted hover:text-main border border-divider transition-colors"
              title="Refresh"
            >
              <RefreshCw size={13} className={refreshing ? 'animate-spin text-accent' : ''} />
            </button>
          </div>
        }
      />

      {/* ── Metric Strip ── */}
      <MetricStrip metrics={metrics} />

      {!canViewExecutive && (
        <div className="p-4 rounded-lg bg-card-bg border border-accent/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="font-semibold text-main">Delivery and revenue</span>
            <p className="text-muted text-2xs mt-0.5">
              Advanced initiative trajectories and sprint velocity curves are included in Business Starter and Auvryn Pro plans.
            </p>
          </div>
          <a
            href="/pricing"
            className="btn btn-primary btn-sm shrink-0"
          >
            Upgrade Plan at /pricing →
          </a>
        </div>
      )}

      {loading ? (
        <SkeletonRow count={4} />
      ) : isManagement ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          
          {/* Workstream Completion Trajectory */}
          <div className="bg-card-bg border border-divider rounded-lg p-5 space-y-4 animate-fade-up stagger-1">
            <div className="flex items-center justify-between pb-3 border-b border-divider">
              <span className="text-xs font-medium text-main flex items-center gap-2">
                <Briefcase size={14} className="text-accent" />
                <span>Project completion</span>
              </span>
              <span className="text-2xs tabular-nums text-muted">
                {orgStats.completedProjects} / {orgStats.totalProjects} Completed
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs">
                  <span>Completed projects</span>
                  <span className="text-main tabular-nums">{orgStats.completedProjects}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.totalProjects > 0 ? (orgStats.completedProjects / orgStats.totalProjects) * 100 : 0}
                  color={chart.success}
                />
              </div>

              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs">
                  <span>Active projects</span>
                  <span className="text-main tabular-nums">{orgStats.totalProjects - orgStats.completedProjects}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.totalProjects > 0 ? ((orgStats.totalProjects - orgStats.completedProjects) / orgStats.totalProjects) * 100 : 0}
                  color={chart.accent}
                />
              </div>
            </div>
          </div>

          {/* Task Throughput */}
          <div className="bg-card-bg border border-divider rounded-lg p-5 space-y-4 animate-fade-up stagger-2">
            <div className="flex items-center justify-between pb-3 border-b border-divider">
              <span className="text-xs font-medium text-main flex items-center gap-2">
                <CheckSquare size={14} className="text-accent" />
                <span>Task completion</span>
              </span>
              <span className="text-2xs tabular-nums text-muted">
                {orgStats.doneTasks} / {orgStats.totalTasks} Done
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs">
                  <span>Completed tasks</span>
                  <span className="text-main tabular-nums">{orgStats.doneTasks}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.totalTasks > 0 ? (orgStats.doneTasks / orgStats.totalTasks) * 100 : 0}
                  color={chart.success}
                />
              </div>

              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs">
                  <span>Tasks in progress</span>
                  <span className="text-main tabular-nums">{orgStats.inProgressTasks}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.totalTasks > 0 ? (orgStats.inProgressTasks / orgStats.totalTasks) * 100 : 0}
                  color={chart.series[3]}
                />
              </div>
            </div>
          </div>

          {/* Revenue Realization */}
          <div className="bg-card-bg border border-divider rounded-lg p-5 space-y-4 animate-fade-up stagger-3">
            <div className="flex items-center justify-between pb-3 border-b border-divider">
              <span className="text-xs font-medium text-main flex items-center gap-2">
                <Banknote size={14} className="text-accent" />
                <span>Revenue collected</span>
              </span>
              <span className="text-2xs tabular-nums text-success">
                {orgStats.paidValue + orgStats.pendingValue > 0
                  ? Math.round((orgStats.paidValue / (orgStats.paidValue + orgStats.pendingValue)) * 100)
                  : '—'}{orgStats.paidValue + orgStats.pendingValue > 0 ? '% collected' : ''}
              </span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs tabular-nums">
                  <span>Collected ({currency})</span>
                  <span className="text-main font-semibold">{fmt(orgStats.paidValue, currency)}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.paidValue + orgStats.pendingValue > 0 ? (orgStats.paidValue / (orgStats.paidValue + orgStats.pendingValue)) * 100 : 100}
                  color={chart.success}
                />
              </div>

              <div>
                <div className="flex justify-between text-muted mb-1 text-2xs tabular-nums">
                  <span>Outstanding ({currency})</span>
                  <span className="text-warning font-semibold">{fmt(orgStats.pendingValue, currency)}</span>
                </div>
                <TrajectoryProgress
                  value={orgStats.paidValue + orgStats.pendingValue > 0 ? (orgStats.pendingValue / (orgStats.paidValue + orgStats.pendingValue)) * 100 : 0}
                  color={chart.series[2]}
                />
              </div>
            </div>
          </div>

        </div>
      ) : (
        <div className="bg-card-bg border border-divider rounded-lg p-5 space-y-4 max-w-xl animate-fade-up stagger-1">
          <div className="flex items-center justify-between pb-3 border-b border-divider">
            <span className="text-xs font-medium text-main">Your task progress</span>
            <span className="text-xs tabular-nums text-muted">{personalStats.done} of {personalStats.total} done</span>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <div className="flex justify-between text-muted mb-1 text-2xs">
                <span>Completed</span>
                <span className="text-main tabular-nums">{personalStats.done}</span>
              </div>
              <TrajectoryProgress value={personalStats.total > 0 ? (personalStats.done / personalStats.total) * 100 : 0} color={chart.success} />
            </div>

            <div>
              <div className="flex justify-between text-muted mb-1 text-2xs">
                <span>In Progress</span>
                <span className="text-main tabular-nums">{personalStats.inProgress}</span>
              </div>
              <TrajectoryProgress value={personalStats.total > 0 ? (personalStats.inProgress / personalStats.total) * 100 : 0} color={chart.accent} />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
