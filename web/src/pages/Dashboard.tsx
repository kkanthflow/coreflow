import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { useSettings } from '../contexts/SettingsContext';
import { hasPermission } from '../lib/permissions';
import { MetricStrip, StatusSignal, TrajectoryProgress, type MetricItem } from '../components/ui/ObsidianPrimitives';
import { ArrowRight, CheckCircle2, Plus, RefreshCw, Video, ChevronRight, FolderKanban, CheckSquare, Building, ReceiptIndianRupee, Users } from 'lucide-react';
import ConnectedMap, { type MapNode } from '../components/ui/ConnectedMap';
import FoxAvatar from '../components/fox/FoxAvatar';
import { FOX_PRESENTING } from '../lib/mascot';
import SetupChecklist, { type SetupItem } from '../components/dashboard/SetupChecklist';
import ComingUp from '../components/dashboard/ComingUp';
import { useFox } from '../components/fox/FoxProvider';
import { fmtDate } from '../lib/dates';

export default function Dashboard() {
  const { user, fullName, role } = useAuth();
  const { orgName, orgId, hasOrgOversight, assignedDepartmentId } = useWorkspace();
  const { formatMoney } = useSettings();
  const navigate = useNavigate();
  const fox = useFox();

  useEffect(() => {
    if (orgId && !hasOrgOversight && assignedDepartmentId) {
      navigate(`/departments/${assignedDepartmentId}`, { replace: true });
    }
  }, [orgId, hasOrgOversight, assignedDepartmentId, navigate]);

  const isIndie = !orgId;
  const isExecutive = ['owner', 'administrator', 'manager'].includes(role || '');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState({
    upcoming: 0,
    teamMembers: 0,
    pending: 0,
    clients: 0,
    projectsCount: 0,
    invoicesCount: 0,
    overdueTasks: 0,
    outstandingRevenue: 0,
    criticalTasks: 0,
    tasksEver: 0,
    meetingsEver: 0,
  });

  const [projects, setProjects] = useState<any[]>([]);
  const [todoTasks, setTodoTasks] = useState<any[]>([]);
  const [upcomingMeetings, setUpcomingMeetings] = useState<any[]>([]);
  const [teamWorkload, setTeamWorkload] = useState<any[]>([]);

  const fetchAll = useCallback(async () => {
    if (!user) { setLoading(false); return; }
    try {
      const now = new Date().toISOString();

      // 1. Pending Deliverables
      const tasksPromise = supabase
        .from('tasks')
        .select(`
          id, title, status, priority, due_date,
          assignee:assignee_id(full_name, avatar_url),
          project:project_id(title)
        `)
        .eq('status', 'todo')
        .order('due_date', { ascending: true, nullsFirst: false });

      // 2. Upcoming Meetings (Chronological without calendar box)
      const meetingsPromise = supabase
        .from('meetings')
        .select(`
          id, title, start_time, end_time, status,
          host:host_id(full_name, email),
          participants:meeting_participants(user_id)
        `)
        .gt('end_time', now)
        .neq('status', 'cancelled')
        .order('start_time', { ascending: true })
        .limit(3);

      // 3. Projects
      let projectsPromise;
      if (isIndie) {
        projectsPromise = supabase
          .from('projects')
          .select('id, title, status, cover_color, tasks(id, status)')
          .eq('owner_id', user.id)
          .limit(5);
      } else {
        projectsPromise = supabase
          .from('projects')
          .select('id, title, status, cover_color, tasks(id, status)')
          .eq('org_id', orgId)
          .is('deleted_at', null)
          .limit(5);
      }

      // 4. Invoices / Financials
      let invoicesQuery = supabase
        .from('invoices')
        .select('id, invoice_number, total_amount, paid_amount, balance_due, status, due_date')
        .eq('is_deleted', false);

      if (orgId) {
        invoicesQuery = invoicesQuery.or(`organization_id.eq.${orgId},and(organization_id.is.null,owner_id.eq.${user.id})`);
      } else {
        invoicesQuery = invoicesQuery.eq('owner_id', user.id);
      }
      const invoicesPromise = invoicesQuery;

      // 5. Team / Members
      const membersPromise = orgId
        ? supabase.from('user_organizations').select('user_id, role, users:user_id(id, full_name, email)').eq('org_id', orgId)
        : Promise.resolve({ data: [] as any[] });

      // 6. Clients Count from Database
      let clientsQuery = supabase
        .from('clients')
        .select('id', { count: 'exact', head: true })
        .eq('is_deleted', false);

      if (orgId) {
        clientsQuery = clientsQuery.or(`organization_id.eq.${orgId},and(organization_id.is.null,owner_id.eq.${user.id})`);
      } else {
        clientsQuery = clientsQuery.eq('owner_id', user.id);
      }
      const clientsPromise = clientsQuery;

      // Counts for the getting-started checklist (whatever the person can see under RLS)
      const tasksEverPromise = supabase.from('tasks').select('id', { count: 'exact', head: true });
      const meetingsEverPromise = supabase.from('meetings').select('id', { count: 'exact', head: true });

      const [tasksRes, meetingsRes, projectsRes, invoicesRes, membersRes, clientsRes, tasksEverRes, meetingsEverRes] = await Promise.all([
        tasksPromise,
        meetingsPromise,
        projectsPromise,
        invoicesPromise,
        membersPromise,
        clientsPromise,
        tasksEverPromise,
        meetingsEverPromise,
      ]);

      const tasksList = tasksRes.data || [];
      const overdue = tasksList.filter(t => t.due_date && new Date(t.due_date) < new Date()).length;
      const critical = tasksList.filter(t => t.priority === 'critical' || t.priority === 'high').length;

      const invoicesList = invoicesRes.data || [];
      const outstandingSum = invoicesList
        .filter(inv => inv.status !== 'cancelled' && inv.status !== 'draft')
        .reduce((sum, inv) => {
          const bal = Number(inv.balance_due != null ? inv.balance_due : Math.max(0, Number(inv.total_amount || 0) - Number(inv.paid_amount || 0)));
          return sum + (bal > 0 ? bal : 0);
        }, 0);

      const projectsData = (projectsRes.data || []).map((p: any) => {
        const pTasks = Array.isArray(p.tasks) ? p.tasks : (p.tasks ? [p.tasks] : []);
        const done = pTasks.filter((t: any) => t.status === 'done').length;
        return {
          ...p,
          progress: pTasks.length > 0 ? Math.round((done / pTasks.length) * 100) : 0,
          deliverablesCount: pTasks.length,
          doneCount: done,
          health: done === pTasks.length && pTasks.length > 0 ? 'Stable' : pTasks.some((t: any) => t.status !== 'done') ? 'Active' : 'Planning'
        };
      });

      // Workload: count open tasks per assignee from the tasks already loaded
      const byAssignee = new Map<string, number>();
      for (const t of tasksList as any[]) {
        const name = t.assignee?.full_name;
        if (name) byAssignee.set(name, (byAssignee.get(name) || 0) + 1);
      }
      const membersList = [...byAssignee.entries()]
        .sort((x, y) => y[1] - x[1])
        .slice(0, 6)
        .map(([name, count]) => ({ name, activeTasks: count }));

      setStats({
        upcoming: (meetingsRes.data || []).length,
        pending: overdue,
        teamMembers: (membersRes.data || []).length,
        clients: clientsRes.count || 0,
        projectsCount: projectsData.length,
        invoicesCount: invoicesList.length,
        overdueTasks: overdue,
        outstandingRevenue: outstandingSum,
        criticalTasks: critical,
        tasksEver: tasksEverRes.count || 0,
        meetingsEver: meetingsEverRes.count || 0,
      });

      setProjects(projectsData);
      setTodoTasks(tasksList);
      setUpcomingMeetings(meetingsRes.data || []);
      setTeamWorkload(membersList);

    } catch (e) {
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user, orgId, isIndie, isExecutive]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleRefresh = () => { setRefreshing(true); fetchAll(); };

  const maxWorkload = Math.max(1, ...teamWorkload.map((m) => m.activeTasks));

  const firstName = fullName?.split(' ')[0] || user?.email?.split('@')[0] || 'there';

  const timeGreeting = useMemo(() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }, []);

  const metrics: MetricItem[] = useMemo(() => {
    const base: MetricItem[] = [
      { label: 'Active projects', value: stats.projectsCount },
      { label: 'Open tasks', value: todoTasks.length, indicator: stats.overdueTasks > 0 ? `${stats.overdueTasks} overdue` : undefined },
      { label: 'Upcoming meetings', value: stats.upcoming },
      { label: 'Clients', value: stats.clients },
      { label: 'Invoices', value: stats.invoicesCount },
      { label: 'Outstanding', value: formatMoney(stats.outstandingRevenue), isOrange: stats.outstandingRevenue > 0 },
    ];
    if (!isIndie) base.splice(3, 0, { label: 'Members', value: stats.teamMembers });
    return base.slice(0, 6);
  }, [isIndie, stats, todoTasks.length, formatMoney]);

  const attentionItems = useMemo(() => {
    const list: { tone: 'danger' | 'info' | 'neutral'; title: string; subtitle: string; link: string }[] = [];
    if (stats.overdueTasks > 0) {
      list.push({
        tone: 'danger',
        title: `${stats.overdueTasks} overdue task${stats.overdueTasks > 1 ? 's' : ''}`,
        subtitle: 'Past their due date and still open',
        link: '/tasks',
      });
    }
    if (upcomingMeetings.length > 0) {
      const m = upcomingMeetings[0];
      list.push({
        tone: 'info',
        title: m.title || 'Upcoming meeting',
        subtitle: `${formatWhen(m.start_time)} · ${m.participants?.length || 1} participant${(m.participants?.length || 1) === 1 ? '' : 's'}`,
        link: `/meetings/${m.id}`,
      });
    }
    if (stats.outstandingRevenue > 0) {
      list.push({
        tone: 'neutral',
        title: `${formatMoney(stats.outstandingRevenue)} outstanding`,
        subtitle: 'Unpaid balance across sent invoices',
        link: '/invoices',
      });
    }
    return list;
  }, [stats, upcomingMeetings, formatMoney]);

  const TONE_BAR = { danger: 'bg-danger', info: 'bg-info', neutral: 'bg-line-strong' } as const;
  const canSchedule = hasPermission(role, 'schedule_meetings');

  const mapNodes: MapNode[] = [
    { key: 'projects', label: 'Active projects', icon: FolderKanban, x: 20, y: 22, value: stats.projectsCount, to: hasPermission(role, 'view_projects') ? '/projects' : undefined },
    {
      key: 'tasks',
      label: 'Open tasks',
      icon: CheckSquare,
      x: 80,
      y: 20,
      value: todoTasks.length,
      hint: stats.overdueTasks > 0 ? `${stats.overdueTasks} overdue` : undefined,
      alert: stats.overdueTasks > 0,
      to: '/tasks',
    },
    {
      key: 'meetings',
      label: 'Upcoming meetings',
      icon: Video,
      x: 86,
      y: 64,
      value: stats.upcoming,
      hint: upcomingMeetings[0] ? formatWhen(upcomingMeetings[0].start_time) : undefined,
      to: '/meetings',
    },
    { key: 'clients', label: 'Clients', icon: Building, x: 14, y: 66, value: stats.clients, to: hasPermission(role, 'manage_clients') ? '/clients' : undefined },
    {
      key: 'invoices',
      label: stats.outstandingRevenue > 0 ? 'Outstanding' : 'Invoices',
      icon: ReceiptIndianRupee,
      x: isIndie ? 50 : 64,
      y: 88,
      value: stats.outstandingRevenue > 0 ? formatMoney(stats.outstandingRevenue) : stats.invoicesCount,
      to: hasPermission(role, 'view_invoices') ? '/invoices' : undefined,
    },
    ...(!isIndie
      ? [{ key: 'members', label: 'Members', icon: Users, x: 34, y: 88, value: stats.teamMembers, to: hasPermission(role, 'view_team_directory') ? '/employees' : undefined }]
      : []),
  ];

  // One plain sentence about today, from the same data.
  const todaySummary = (() => {
    if (loading) return 'Gathering your day…';
    const parts: string[] = [];
    if (todoTasks.length > 0) {
      parts.push(`${todoTasks.length} open task${todoTasks.length === 1 ? '' : 's'}${stats.overdueTasks > 0 ? ` (${stats.overdueTasks} overdue)` : ''}`);
    }
    if (upcomingMeetings[0]) parts.push(`your next meeting is ${formatWhen(upcomingMeetings[0].start_time).replace(/^(Today|Tomorrow)/, (m) => m.toLowerCase())}`);
    if (parts.length === 0) return 'Nothing is waiting on you right now.';
    const first = parts[0].charAt(0).toUpperCase() + parts[0].slice(1);
    return parts.length === 1 ? `${first}.` : `${first}, and ${parts[1]}.`;
  })();

  const setupItems: SetupItem[] = loading
    ? []
    : [
        ...(hasPermission(role, 'create_projects')
          ? [{ key: 'project', title: 'Create a project', body: 'Somewhere to keep the scope, tasks and files for a piece of work.', done: stats.projectsCount > 0, to: '/projects/new', action: 'New project' }]
          : []),
        { key: 'task', title: 'Add a task', body: 'Give it an owner and a due date — I’ll remind them when it’s due.', done: stats.tasksEver > 0, to: '/tasks', action: 'Open tasks' },
        ...(!isIndie && hasPermission(role, 'view_team_directory') && isExecutive
          ? [{ key: 'team', title: 'Bring in your team', body: 'Invite people so work can be assigned to them.', done: stats.teamMembers > 1, to: '/employees', action: 'Open people' }]
          : []),
        ...(canSchedule
          ? [{ key: 'meeting', title: 'Schedule a meeting', body: 'Video meetings that run in the browser.', done: stats.meetingsEver > 0, to: '/meetings/new', action: 'Schedule one' }]
          : []),
        ...(hasPermission(role, 'manage_clients')
          ? [{ key: 'client', title: 'Add a client', body: 'Clients can follow their projects in their own portal.', done: stats.clients > 0, to: '/clients', action: 'Open clients' }]
          : []),
        {
          key: 'tour',
          title: 'Take the tour',
          body: 'A one-minute look at where everything lives.',
          done: fox.prefs.tourStatus === 'completed' || fox.prefs.tourStatus === 'skipped',
          onClick: () => fox.startTour(fox.prefs.tourStatus === 'paused' || fox.prefs.tourStatus === 'in_progress' ? fox.prefs.tourStep : 0),
          action: fox.prefs.tourStatus === 'paused' ? 'Resume the tour' : 'Start the tour',
        },
      ];

  return (
    <div className="flex-1 space-y-6 pb-12">
      {/* Today: who, when, what's waiting, beside a live map of the workspace */}
      <section aria-labelledby="today-h" className="card overflow-hidden border-t-[3px] border-t-ember">
        <div className="grid xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="p-5 sm:p-6 lg:p-8 flex flex-col min-w-0">
            <div className="flex items-start gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm text-muted">
                  {new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}
                  {orgName ? <span className="text-accent-text"> · {orgName}</span> : ''}
                </p>
                <h1 id="today-h" className="mt-1 font-display text-3xl/[1.1] sm:text-4xl/[1.1] font-semibold tracking-[-0.02em] text-main">
                  {timeGreeting}, {firstName}
                </h1>
                <p className="mt-2 text-sm sm:text-base text-muted" aria-live="polite">{todaySummary}</p>
              </div>
              {/* The presenting fox welcomes the person to their day; its own colours, whatever the theme */}
              <div className="hidden sm:block relative shrink-0 w-24 lg:w-28 -mt-2 -mr-1" aria-hidden>
                <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-20 h-2.5 rounded-[50%] bg-umber/15 blur-[3px]" />
                <img
                  src={FOX_PRESENTING.src}
                  srcSet={FOX_PRESENTING.srcSet}
                  sizes="112px"
                  width={FOX_PRESENTING.width}
                  height={FOX_PRESENTING.height}
                  alt=""
                  draggable={false}
                  className="relative w-full h-auto object-contain select-none"
                />
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-2">
              {canSchedule && (
                <button type="button" onClick={() => navigate('/meetings/new')} className="btn btn-primary btn-sm">
                  <Video size={14} aria-hidden /> New meeting
                </button>
              )}
              {hasPermission(role, 'create_projects') && (
                <Link to="/projects/new" className="btn btn-secondary btn-sm">
                  <Plus size={14} aria-hidden /> New project
                </Link>
              )}
              <button type="button" onClick={handleRefresh} disabled={refreshing} className="btn btn-ghost btn-sm" aria-label="Refresh overview">
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} aria-hidden />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>

            {!loading && attentionItems.length > 0 && (
              <div className="mt-6 pt-5 border-t border-line">
                <h2 className="text-xs font-medium text-muted mb-2">Needs attention</h2>
                <ul className="-mx-2">
                  {attentionItems.map((item, i) => (
                    <li key={item.title} className="dash-rise" style={{ animationDelay: `${120 + i * 60}ms` }}>
                      <Link to={item.link} className="relative flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-surface-2/70 group">
                        <span className={`w-1 self-stretch rounded-full ${TONE_BAR[item.tone]}`} aria-hidden />
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm font-medium text-main truncate">{item.title}</span>
                          <span className="block text-xs text-muted truncate">{item.subtitle}</span>
                        </span>
                        <ArrowRight size={14} className="text-faint group-hover:text-main group-hover:translate-x-0.5 transition-transform shrink-0" aria-hidden />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div className="hidden md:block relative border-t xl:border-t-0 xl:border-l border-line bg-surface-2/50 min-h-[340px]">
            <div aria-hidden className="absolute inset-0 auth-grid pointer-events-none" />
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center" aria-hidden>
                <FoxAvatar size={56} className="animate-pulse" />
              </div>
            ) : (
              <div className="absolute inset-x-16 inset-y-10 lg:inset-x-20">
              <ConnectedMap
                nodes={mapNodes}
                ariaLabel="Your workspace at a glance"
                className="w-full h-full"
                center={
                  <span className="flex flex-col items-center gap-1.5">
                    {/* The centre is the organisation itself: its monogram, not a second fox beside the greeting's */}
                    <span
                      aria-hidden
                      className="w-14 h-14 rounded-lg bg-umber text-[rgb(242_240_233)] ring-4 ring-surface shadow-md flex items-center justify-center text-lg font-semibold tracking-tight"
                    >
                      {(orgName || 'Workspace')
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((w) => w[0]?.toUpperCase())
                        .join('')}
                    </span>
                    <span className="max-w-[10rem] truncate text-2xs font-medium text-muted bg-surface/90 rounded-full px-2 py-0.5 border border-line">
                      {orgName || 'Your work'}
                    </span>
                  </span>
                }
              />
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Small screens: the same figures as a strip */}
      <div className="md:hidden">
        {loading ? <div className="h-[86px] skeleton rounded-xl" aria-hidden /> : <MetricStrip metrics={metrics} />}
      </div>

      <SetupChecklist items={setupItems} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-8 space-y-6 min-w-0">
          {/* Projects */}
          <section aria-labelledby="projects-h" className="card">
            <div className="card-header">
              <h2 id="projects-h" className="card-title">Projects</h2>
              <Link to="/projects" className="text-xs font-medium text-muted hover:text-main inline-flex items-center gap-1">
                View all <ChevronRight size={13} aria-hidden />
              </Link>
            </div>
            {loading ? (
              <div className="p-5 space-y-3" aria-hidden>
                <div className="h-9 skeleton" /><div className="h-9 skeleton" /><div className="h-9 skeleton" />
              </div>
            ) : projects.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <FolderKanban size={20} className="mx-auto text-faint" aria-hidden />
                <p className="mt-2 text-sm font-medium text-main">No projects yet</p>
                <p className="text-sm text-muted">Create a project to start tracking tasks and progress.</p>
                <Link to="/projects/new" className="btn btn-primary btn-sm mt-4">New project</Link>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {projects.map((p) => (
                  <li key={p.id}>
                    <Link to={`/projects/${p.id}`} className="grid grid-cols-[minmax(0,1fr)_auto] sm:grid-cols-[minmax(0,1fr)_160px_90px] items-center gap-4 px-5 py-3 hover:bg-surface-2/60">
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2 h-2 rounded-sm shrink-0" style={{ backgroundColor: p.cover_color || 'rgb(var(--c-faint))' }} aria-hidden />
                        <span className="text-sm font-medium text-main truncate">{p.title}</span>
                      </span>
                      <span className="hidden sm:block">
                        <TrajectoryProgress value={p.progress} />
                      </span>
                      <span className="text-xs text-muted tabular-nums text-right whitespace-nowrap">
                        {p.deliverablesCount === 0 ? 'No tasks' : `${p.doneCount} / ${p.deliverablesCount} done`}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Open tasks */}
          <section aria-labelledby="tasks-h" className="card">
            <div className="card-header">
              <h2 id="tasks-h" className="card-title">Open tasks</h2>
              <Link to="/tasks" className="text-xs font-medium text-muted hover:text-main inline-flex items-center gap-1">
                Open board <ChevronRight size={13} aria-hidden />
              </Link>
            </div>
            {loading ? (
              <div className="p-5 space-y-3" aria-hidden>
                <div className="h-8 skeleton" /><div className="h-8 skeleton" />
              </div>
            ) : todoTasks.length === 0 ? (
              <div className="px-5 py-10 text-center">
                <CheckCircle2 size={20} className="mx-auto text-faint" aria-hidden />
                <p className="mt-2 text-sm font-medium text-main">Nothing waiting on you</p>
                <p className="text-sm text-muted">Tasks that are still to do will appear here.</p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {todoTasks.slice(0, 8).map((t) => {
                  const overdue = t.due_date && new Date(t.due_date) < new Date();
                  const pr = (t.priority || 'normal') as string;
                  return (
                    <li key={t.id}>
                      <Link to="/tasks" className="flex items-center gap-3 px-5 py-2.5 hover:bg-surface-2/60">
                        <span className="flex-1 min-w-0">
                          <span className="block text-sm text-main truncate">{t.title}</span>
                          <span className="block text-xs text-muted truncate">
                            {t.project?.title || 'No project'}
                            {t.due_date && (
                              <span className={overdue ? 'text-danger' : ''}> · {overdue ? 'Overdue, ' : 'Due '}{fmtDate(t.due_date, undefined, { day: 'numeric', month: 'short' })}</span>
                            )}
                          </span>
                        </span>
                        {(pr === 'critical' || pr === 'high') && (
                          <StatusSignal status={pr === 'critical' ? 'critical' : 'pending'} label={pr === 'critical' ? 'Critical' : 'High'} />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
            {!loading && todoTasks.length > 8 && (
              <div className="px-5 py-2.5 border-t border-line text-xs text-muted">
                {todoTasks.length - 8} more on the <Link to="/tasks" className="text-main underline underline-offset-2">task board</Link>
              </div>
            )}
          </section>
        </div>

        <div className="xl:col-span-4 space-y-6 min-w-0">
          {user && <ComingUp userId={user.id} orgId={orgId} />}

          {/* Meetings */}
          <section aria-labelledby="meetings-h" className="card">
            <div className="card-header">
              <h2 id="meetings-h" className="card-title">Upcoming meetings</h2>
              <Link to="/meetings" className="text-xs font-medium text-muted hover:text-main">All meetings</Link>
            </div>
            {loading ? (
              <div className="p-5" aria-hidden><div className="h-16 skeleton" /></div>
            ) : upcomingMeetings.length === 0 ? (
              <div className="px-5 py-8 text-center">
                <p className="text-sm text-muted">No meetings scheduled.</p>
                {canSchedule && (
                  <Link to="/meetings/new" className="mt-2 inline-block text-sm font-medium text-accent hover:underline underline-offset-2">
                    Schedule one
                  </Link>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {upcomingMeetings.map((m, i) => (
                  <li key={m.id} className="px-5 py-3 flex items-center gap-3">
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-medium text-main truncate">{m.title || 'Untitled meeting'}</span>
                      <span className="block text-xs text-muted">{formatWhen(m.start_time)}</span>
                    </span>
                    <Link to={`/meetings/${m.id}`} className={`btn btn-sm ${i === 0 ? 'btn-primary' : 'btn-secondary'}`}>
                      Join
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Workload from real open-task assignments */}
          {!isIndie && teamWorkload.length > 0 && (
            <section aria-labelledby="workload-h" className="card">
              <div className="card-header">
                <h2 id="workload-h" className="card-title">Open tasks by person</h2>
              </div>
              <ul className="px-5 py-4 space-y-3">
                {teamWorkload.map((member) => (
                  <li key={member.name}>
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-main truncate">{member.name}</span>
                      <span className="text-xs text-muted tabular-nums">{member.activeTasks}</span>
                    </div>
                    <TrajectoryProgress value={(member.activeTasks / maxWorkload) * 100} />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

function formatWhen(iso?: string | null) {
  if (!iso) return 'Time not set';
  const d = new Date(iso);
  const today = new Date();
  const tomorrow = new Date(); tomorrow.setDate(today.getDate() + 1);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === tomorrow.toDateString()) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}, ${time}`;
}
