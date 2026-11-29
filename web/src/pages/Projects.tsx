import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { hasPermission } from '../lib/permissions';
import {
  Search, Plus, Briefcase, X,
  LayoutGrid, List, RefreshCw, BarChart3, Tag, Clock
} from 'lucide-react';
import {
  PageHeader, MetricStrip, StatusSignal, TrajectoryProgress,
  ContextInspector, EmptyState, SkeletonRow, type MetricItem
} from '../components/ui/ObsidianPrimitives';
import { fmtDate } from '../lib/dates';

const STATUS_FILTERS = [
  { key: 'all',       label: 'All' },
  { key: 'active',    label: 'Active' },
  { key: 'planning',  label: 'Planning' },
  { key: 'review',    label: 'In Review' },
  { key: 'completed', label: 'Completed' },
];

export default function Projects() {
  const navigate = useNavigate();
  const { user, role } = useAuth();
  const { orgId, hasOrgOversight, assignedDepartmentId, assignedDepartment } = useWorkspace();

  const isIndie = !orgId;
  const canCreate = hasPermission(role, 'create_projects');

  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading]   = useState(true);
  const [filter, setFilter]     = useState('all');
  const [search, setSearch]     = useState('');
  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [inspectingProject, setInspectingProject] = useState<any | null>(null);

  const fetchProjects = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    setLoading(true);
    try {
      let query = supabase
        .from('projects')
        .select(`
          id, title, description, status, priority, due_date, cover_color,
          project_type, workflow_stage, department_metadata,
          owner:owner_id(full_name, email, avatar_url),
          department:department_id(id, name, color, module_configurations),
          tasks(id, status, title)
        `)
        .is('deleted_at', null)
        .neq('status', 'cancelled')
        .order('created_at', { ascending: false });

      if (role === 'client') {
        // Supabase RLS enforces can_view_project(auth.uid(), id) via project_client_access
      } else if (isIndie) {
        query = query.eq('owner_id', user.id);
      } else if (orgId) {
        query = query.eq('org_id', orgId);
      }

      const { data, error } = await query;
      if (error) throw error;

      setProjects((data || []).map((p: any) => {
        const tasks = p.tasks || [];
        const done  = tasks.filter((t: any) => t.status === 'done').length;
        return { 
          ...p, 
          progress: tasks.length > 0 ? (done / tasks.length) * 100 : 0,
          totalTasks: tasks.length,
          doneTasks: done
        };
      }));
    } catch (e) {
      console.error('Projects fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [user, orgId, isIndie, role]);


  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  // Realtime subscription
  useEffect(() => {
    if (!user) return;
    const projChannel = supabase
      .channel('realtime:projects_sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'projects' }, fetchProjects)
      .subscribe();

    return () => { supabase.removeChannel(projChannel); };
  }, [user, fetchProjects]);

  const filtered = projects.filter(p => {
    const matchFilter = filter === 'all' || p.status === filter;
    const matchSearch = !search || p.title.toLowerCase().includes(search.toLowerCase()) || p.description?.toLowerCase().includes(search.toLowerCase());
    return matchFilter && matchSearch;
  });

  const activeCount = projects.filter(p => p.status === 'active').length;
  const completedCount = projects.filter(p => p.status === 'completed').length;
  const inReviewCount = projects.filter(p => p.status === 'review').length;
  const totalTasksCount = projects.reduce((acc, p) => acc + (p.totalTasks || 0), 0);

  const doneTasksCount = projects.reduce((acc, p) => acc + (p.doneTasks || 0), 0);
  const metrics: MetricItem[] = useMemo(() => [
    { label: 'Projects', value: projects.length },
    { label: 'Active', value: activeCount, isOrange: activeCount > 0 },
    { label: 'In review', value: inReviewCount },
    { label: 'Completed', value: completedCount },
    { label: 'Tasks', value: totalTasksCount },
    { label: 'Tasks done', value: totalTasksCount ? `${Math.round((doneTasksCount / totalTasksCount) * 100)}%` : '—', indicator: totalTasksCount ? `${doneTasksCount} of ${totalTasksCount}` : 'No tasks yet' },
  ], [projects, activeCount, inReviewCount, completedCount, totalTasksCount, doneTasksCount]);

  return (
    <div className="flex-1 space-y-6 pb-12 font-sans select-none text-muted">
      
      {/* ── Page Header Standard ── */}
      <PageHeader
        title={
          orgId && !hasOrgOversight && assignedDepartment
            ? `${assignedDepartment.name} Projects`
            : "Projects"
        }
        description={
          orgId && !hasOrgOversight && assignedDepartment
            ? `Projects in ${assignedDepartment.name}.`
            : "Every project across your departments, with status and task progress."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={fetchProjects}
              className="p-2 rounded bg-hover hover:bg-hover text-muted hover:text-main border border-divider transition-colors cursor-pointer"
              title="Sync projects"
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} />
            </button>
            {hasOrgOversight && (
              <button
                onClick={() => navigate('/project-oversight')}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-surface hover:bg-hover text-muted hover:text-main border border-divider text-xs transition-colors cursor-pointer"
                title="Cross-department leadership view"
              >
                <BarChart3 size={13} />
                <span>Project oversight</span>
              </button>
            )}
            {canCreate && (
              <button
                onClick={() => navigate('/projects/new')}
                className="btn btn-primary btn-sm"
              >
                <Plus size={14} />
                <span>New project</span>
              </button>
            )}
          </div>
        }
      />

      {/* ── Continuous Telemetry Metric Strip ── */}
      <MetricStrip metrics={metrics} />

      {/* ── Filter Bar & Search ── */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card-bg border border-divider rounded-xl shadow-sm p-3">
        <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-sm">
          <div className="relative w-full">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <input aria-label="Search projects by name or owner"
              type="text"
              placeholder="Search projects or owners…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-8 pr-7 py-1.5 bg-surface-2 border border-line focus:border-accent/40 rounded-lg text-xs text-text placeholder-muted/60 focus:outline-none transition-colors"
            />
            {search && (
              <button onClick={() => setSearch('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-text">
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 min-w-0 max-w-full">
          {/* Status Filter Tabs */}
          <div className="flex min-w-0 overflow-x-auto bg-surface-2 border border-line rounded-lg p-0.5">
            {STATUS_FILTERS.map(f => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key)}
                className={`px-2.5 py-1 rounded-md text-2xs font-medium transition-colors ${
 filter === f.key
                    ? 'bg-card-bg text-text font-semibold shadow-xs'
                    : 'text-muted hover:text-text'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          {/* View Mode Toggle */}
          <div className="flex bg-surface-2 border border-line rounded-lg p-0.5">
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md text-xs transition-colors ${
 viewMode === 'table' ? 'bg-card-bg text-text shadow-xs' : 'text-muted hover:text-text'
              }`}
              title="Table view"
            >
              <List size={13} />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md text-xs transition-colors ${
 viewMode === 'grid' ? 'bg-card-bg text-text shadow-xs' : 'text-muted hover:text-text'
              }`}
              title="Grid cards"
            >
              <LayoutGrid size={13} />
            </button>
          </div>
        </div>
      </div>

      {/* ── Main View: Data Table / Structured List ── */}
      {loading ? (
        <SkeletonRow count={6} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title={search ? "No projects match your search" : "No projects yet"}
          description={search ? "Try a different search, or clear the filters." : "A project keeps the agreed scope, tasks, changes and invoices for one piece of client work."}
          action={canCreate && !search ? { label: "New project", onClick: () => navigate('/projects/new') } : undefined}
          showFox={!search}
        />
      ) : viewMode === 'table' ? (
        <div className="bg-card-bg border border-divider rounded-xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-12 gap-4 px-4 py-2.5 border-b border-divider text-2xs font-medium text-muted uppercase tracking-wide bg-surface-2/50">
            <div className="col-span-4">Project & Scope</div>
            <div className="col-span-2">Department</div>
            <div className="col-span-2">Status</div>
            <div className="col-span-3">Task progress</div>
            <div className="col-span-1 text-right">Target</div>
          </div>

          <div className="divide-y divide-divider">
            {filtered.map((project, idx) => {
              const progress = Math.round(project.progress);
              return (
                <motion.div
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                  key={project.id}
                  onClick={() => setInspectingProject(project)}
                  className="grid grid-cols-12 gap-4 px-4 py-3 hover:bg-hover/60 transition-colors items-center text-xs cursor-pointer group"
                >
                  <div className="col-span-4 min-w-0 pr-3">
                    <div className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-[2px] shrink-0" style={{ backgroundColor: project.cover_color || 'rgb(var(--c-accent))' }} />
                      <span className="font-semibold text-main group-hover:text-accent transition-colors truncate">
                        {project.title}
                      </span>
                      {project.project_type && (
                        <span className="shrink-0 text-2xs uppercase tracking-wide px-1.5 py-0.5 rounded bg-surface border border-divider text-muted">
                          {project.project_type.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                    {project.description && (
                      <p className="text-2xs text-muted truncate mt-0.5 pl-4">{project.description}</p>
                    )}
                  </div>

                  <div className="col-span-2 text-muted truncate">
                    <span 
                      className="px-2 py-0.5 border rounded text-2xs font-medium inline-flex items-center gap-1.5"
                      style={{
                        backgroundColor: project.department?.color ? `${project.department.color}15` : undefined,
                        borderColor: project.department?.color ? `${project.department.color}35` : undefined,
                        color: project.department?.color || undefined
                      }}
                    >
                      {project.department?.color && (
                        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: project.department.color }} />
                      )}
                      {project.department?.name || 'No department'}
                    </span>
                  </div>

                  <div className="col-span-2">
                    <div className="flex flex-col items-start gap-0.5">
                      <StatusSignal status={project.status} />
                      {project.workflow_stage && project.workflow_stage !== project.status && (
                        <span className="text-2xs text-muted capitalize font-medium">
                          {project.workflow_stage.replace(/_/g, ' ')}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="col-span-3 pr-4">
                    <div className="flex items-center justify-between text-2xs tabular-nums text-muted mb-1">
                      <span>{project.doneTasks}/{project.totalTasks} Done</span>
                      <span className="text-main font-semibold">{progress}%</span>
                    </div>
                    <TrajectoryProgress value={progress} />
                  </div>

                  <div className="col-span-1 text-right tabular-nums text-2xs text-muted">
                    <span className="tabular-nums text-muted">{project.due_date ? fmtDate(project.due_date, undefined, { month: 'short', day: 'numeric' }) : 'Sprint Queue'}</span>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((project, idx) => {
            const progress = Math.round(project.progress);
            return (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.24, delay: Math.min(idx * 0.04, 0.4), ease: [0.16, 1, 0.3, 1] }}
                onClick={() => setInspectingProject(project)}
                className="bg-card-bg border border-divider hover:border-accent/40 rounded-xl shadow-sm hover:shadow-md p-4 transition-all cursor-pointer flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <StatusSignal status={project.status} />
                      {project.department?.name && (
                        <span 
                          className="px-1.5 py-0.5 rounded text-2xs font-medium border"
                          style={{
                            backgroundColor: project.department.color ? `${project.department.color}15` : undefined,
                            borderColor: project.department.color ? `${project.department.color}35` : undefined,
                            color: project.department.color || undefined
                          }}
                        >
                          {project.department.name}
                        </span>
                      )}
                    </div>
                    <span className="text-2xs tabular-nums text-muted">
                      {project.due_date ? fmtDate(project.due_date, undefined, { month: 'short', day: 'numeric' }) : 'No deadline'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-1">
                    <h3 className="text-sm font-semibold text-main group-hover:text-accent transition-colors truncate">
                      {project.title}
                    </h3>
                    {project.project_type && (
                      <span className="shrink-0 text-2xs uppercase tracking-wide px-1.5 py-0.5 rounded bg-surface-2 border border-divider text-muted">
                        {project.project_type.replace(/_/g, ' ')}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted line-clamp-2 min-h-[32px] font-normal leading-relaxed">
                    {project.description || 'No detailed specifications provided.'}
                  </p>
                </div>

                <div className="pt-4 border-t border-divider mt-4 space-y-2">
                  <div className="flex items-center justify-between text-2xs tabular-nums">
                    <span className="text-muted">{project.doneTasks}/{project.totalTasks} Deliverables</span>
                    <span className="text-main font-semibold">{progress}%</span>
                  </div>
                  <TrajectoryProgress value={progress} />
                </div>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* ── Context Inspector Drawer ── */}
      {inspectingProject && (
        <ContextInspector
          title={inspectingProject.title}
          subtitle={inspectingProject.department?.name || 'Workspace Project'}
          badge={inspectingProject.status.toUpperCase()}
          onClose={() => setInspectingProject(null)}
          footer={
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
              <Link
                to={`/projects/${inspectingProject.id}/client-room`}
                className="w-full sm:flex-1 py-2 px-3 bg-accent-soft hover:bg-accent/15 text-accent border border-accent/25 text-xs font-semibold rounded-lg text-center transition-colors flex items-center justify-center gap-1.5"
              >
                <span>Client Project Room</span>
              </Link>
              <Link
                to={role === 'client' ? `/projects/${inspectingProject.id}/client-room` : `/projects/${inspectingProject.id}`}
                className="btn btn-primary w-full sm:flex-1 text-center"
              >
                {role === 'client' ? 'Enter Client Project Room' : 'Open Project Center'}
              </Link>
            </div>
          }

        >
          {/* Inspector Content */}
          <div className="space-y-4 text-xs">
            <div>
              <span className="text-2xs text-muted block mb-1">Scope & Specifications</span>
              <p className="text-muted bg-card-bg p-3 rounded border border-divider leading-relaxed">
                {inspectingProject.description || 'No detailed scope documented.'}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 bg-card-bg p-3 rounded border border-divider">
              <div>
                <span className="text-2xs tabular-nums text-muted block mb-0.5">Status</span>
                <StatusSignal status={inspectingProject.status} />
              </div>
              <div>
                <span className="text-2xs tabular-nums text-muted block mb-0.5">Deadline</span>
                <span className="text-main tabular-nums text-2xs">
                  {inspectingProject.due_date ? fmtDate(inspectingProject.due_date) : 'Unscheduled'}
                </span>
              </div>
              <div>
                <span className="text-2xs tabular-nums text-muted block mb-0.5">Owner</span>
                <span className="text-main font-medium">{inspectingProject.owner?.full_name || 'Organization'}</span>
              </div>
              <div>
                <span className="text-2xs tabular-nums text-muted block mb-0.5">Tasks Done</span>
                <span className="text-main tabular-nums">{inspectingProject.doneTasks} / {inspectingProject.totalTasks}</span>
              </div>
            </div>

            <div>
              <span className="text-2xs text-muted block mb-2">Recent tasks</span>
              <div className="space-y-1.5">
                {(inspectingProject.tasks || []).slice(0, 5).map((t: any) => (
                  <div key={t.id} className="flex items-center justify-between p-2 rounded bg-card-bg border border-divider">
                    <span className="text-main truncate pr-2">{t.title}</span>
                    <StatusSignal status={t.status || 'todo'} />
                  </div>
                ))}
                {(inspectingProject.tasks || []).length === 0 && (
                  <div className="text-muted text-2xs italic py-2">No tasks created yet.</div>
                )}
              </div>
            </div>
          </div>
        </ContextInspector>
      )}

    </div>
  );
}
