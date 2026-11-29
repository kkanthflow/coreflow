import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarClock, GitPullRequestArrow } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { fmtDate } from '../../lib/dates';

/**
 * The right-hand column of the overview: what's due in the next two weeks, approvals waiting on
 * you, and your latest activity. All real rows the person can read; nothing is computed or faked.
 */
interface Deadline {
  id: string;
  title: string;
  due: string;
  kind: 'task' | 'project';
  context?: string;
  to: string;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function ago(value: string) {
  const s = (Date.now() - new Date(value).getTime()) / 1000;
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 172800) return 'yesterday';
  return fmtDate(value, undefined, { day: 'numeric', month: 'short' });
}

export default function ComingUp({ userId, orgId }: { userId: string; orgId: string | null }) {
  const [loading, setLoading] = useState(true);
  const [deadlines, setDeadlines] = useState<Deadline[]>([]);
  const [approvals, setApprovals] = useState<{ id: string; title: string; created_at: string }[]>([]);
  const [activity, setActivity] = useState<{ id: string; title: string; created_at: string; is_read: boolean; action_url?: string | null }[]>([]);

  useEffect(() => {
    let alive = true;
    const today = new Date();
    const end = new Date();
    end.setDate(today.getDate() + 14);
    let projects = supabase
      .from('projects')
      .select('id, title, due_date, status')
      .is('deleted_at', null)
      .not('status', 'in', '(completed,cancelled)')
      .gte('due_date', iso(today))
      .lte('due_date', iso(end))
      .order('due_date', { ascending: true })
      .limit(5);
    projects = orgId ? projects.eq('org_id', orgId) : projects.eq('owner_id', userId);

    Promise.all([
      supabase
        .from('tasks')
        .select('id, title, due_date, status, project:project_id(title)')
        .eq('assignee_id', userId)
        .not('status', 'in', '(done,cancelled)')
        .gte('due_date', iso(today))
        .lte('due_date', iso(end))
        .order('due_date', { ascending: true })
        .limit(6),
      projects,
      supabase
        .from('workflow_approvals')
        .select('id, title, created_at')
        .eq('assigned_approver_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(4),
      supabase
        .from('notifications')
        .select('id, title, created_at, is_read, action_url')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5),
    ]).then(([t, p, a, n]) => {
      if (!alive) return;
      const list: Deadline[] = [
        ...((t.data || []) as any[]).map((r) => ({ id: `t${r.id}`, title: r.title, due: r.due_date, kind: 'task' as const, context: r.project?.title, to: `/tasks/${r.id}` })),
        ...((p.data || []) as any[]).map((r) => ({ id: `p${r.id}`, title: r.title, due: r.due_date, kind: 'project' as const, context: 'Project due', to: `/projects/${r.id}` })),
      ].sort((x, y) => String(x.due).localeCompare(String(y.due)));
      setDeadlines(list.slice(0, 7));
      setApprovals((a.data as any[]) || []);
      setActivity((n.data as any[]) || []);
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [userId, orgId]);

  // Group deadlines by day so the list reads like a short calendar.
  const days: { key: string; items: Deadline[] }[] = [];
  for (const d of deadlines) {
    const key = String(d.due).slice(0, 10);
    const g = days.find((x) => x.key === key);
    if (g) g.items.push(d);
    else days.push({ key, items: [d] });
  }
  const todayKey = iso(new Date());

  return (
    <section aria-labelledby="coming-up-h" className="card">
      <div className="card-header">
        <h2 id="coming-up-h" className="card-title flex items-center gap-2">
          <CalendarClock size={15} className="text-accent" aria-hidden /> Next two weeks
        </h2>
        <Link to="/calendar" className="text-xs font-medium text-muted hover:text-main">Calendar</Link>
      </div>

      {loading ? (
        <div className="p-5 space-y-3" aria-hidden>
          <div className="h-10 skeleton" />
          <div className="h-10 skeleton" />
        </div>
      ) : days.length === 0 ? (
        <p className="px-5 py-6 text-sm text-muted">Nothing of yours is due in the next two weeks.</p>
      ) : (
        <ol className="px-5 py-3 space-y-3">
          {days.map(({ key, items }) => {
            const date = new Date(`${key}T00:00:00`);
            const isToday = key === todayKey;
            return (
              <li key={key} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-3">
                <span className={`flex flex-col items-center justify-center h-11 rounded-lg border tabular-nums ${isToday ? 'border-accent/40 bg-brand-soft' : 'border-line bg-surface-2/60'}`}>
                  <span className={`text-2xs uppercase ${isToday ? 'text-accent' : 'text-muted'}`}>
                    {isToday ? 'Today' : date.toLocaleDateString(undefined, { weekday: 'short' })}
                  </span>
                  <span className="text-sm font-semibold text-main leading-none">{date.getDate()}</span>
                </span>
                <ul className="min-w-0 space-y-1.5 self-center">
                  {items.map((d) => (
                    <li key={d.id}>
                      <Link to={d.to} className="group block min-w-0">
                        <span className="block text-sm text-main truncate group-hover:underline underline-offset-2">{d.title}</span>
                        <span className="block text-2xs text-muted truncate">
                          {d.kind === 'project' ? 'Project due' : d.context || 'Task'}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ol>
      )}

      {approvals.length > 0 && (
        <div className="border-t border-line px-5 py-3">
          <h3 className="eyebrow flex items-center gap-1.5 mb-2">
            <GitPullRequestArrow size={12} aria-hidden /> Waiting for your approval
          </h3>
          <ul className="space-y-1.5">
            {approvals.map((a) => (
              <li key={a.id}>
                <Link to="/workflows/approvals" className="flex items-center justify-between gap-3 text-sm group">
                  <span className="truncate text-main group-hover:underline underline-offset-2">{a.title}</span>
                  <span className="text-2xs text-muted shrink-0">{ago(a.created_at)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="border-t border-line px-5 py-3">
        <h3 className="eyebrow flex items-center gap-1.5 mb-2">
          <Bell size={12} aria-hidden /> Recent activity
        </h3>
        {loading ? (
          <div className="h-8 skeleton" aria-hidden />
        ) : activity.length === 0 ? (
          <p className="text-sm text-muted">No activity yet.</p>
        ) : (
          <ul className="space-y-1.5">
            {activity.map((n) => (
              <li key={n.id} className="flex items-start gap-2 text-sm">
                <span className={`mt-1.5 w-1.5 h-1.5 rounded-full shrink-0 ${n.is_read ? 'bg-line-strong' : 'bg-ember'}`} aria-hidden />
                {n.action_url && n.action_url.startsWith('/') ? (
                  <Link to={n.action_url} className="min-w-0 flex-1 truncate text-main hover:underline underline-offset-2">{n.title}</Link>
                ) : (
                  <span className="min-w-0 flex-1 truncate text-main">{n.title}</span>
                )}
                <span className="text-2xs text-muted shrink-0">{ago(n.created_at)}</span>
                <span className="sr-only">{n.is_read ? '' : '(unread)'}</span>
              </li>
            ))}
          </ul>
        )}
        <Link to="/notifications" className="mt-2 inline-block text-xs font-medium text-muted hover:text-main">All notifications</Link>
      </div>
    </section>
  );
}
