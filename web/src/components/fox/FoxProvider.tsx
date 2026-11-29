import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';
import { useSettings } from '../../contexts/SettingsContext';
import { hasPermission } from '../../lib/permissions';
import { DISMISSED, loadFoxPrefs, saveFoxPrefs, type FoxPrefs, type TourStatus } from '../../lib/foxPrefs';

/**
 * The fox companion's shared state: tour progress, and reminders built only from real data the user
 * can already read (their notifications, workflow approvals assigned to them, their own due tasks).
 * Reminders never create notifications or act on the user's behalf.
 */
export interface FoxReminder {
  key: string;
  kind: 'approval' | 'task' | 'notification' | 'setup';
  title: string;
  detail: string;
  to: string;
  actionLabel: string;
  priority: number;
}

interface FoxContextValue {
  ready: boolean;
  prefs: FoxPrefs;
  tourOpen: boolean;
  startTour: (fromStep?: number) => void;
  setTourProgress: (status: TourStatus, step: number) => void;
  closeTour: (status: TourStatus, step: number) => void;
  reminders: FoxReminder[];
  /** Reminders that may be raised as a nudge right now (quiet hours, preferences and snoozes applied). */
  nudgeable: FoxReminder[];
  quietReminder: (key: string, untilMs: number) => void;
  refreshReminders: () => void;
  helpOpen: boolean;
  setHelpOpen: (open: boolean) => void;
  hideSetup: (hidden: boolean) => void;
}

const FoxContext = createContext<FoxContextValue | null>(null);

function inQuietHours(enabled: boolean, start: string, end: string): boolean {
  if (!enabled) return false;
  const toMin = (s: string) => {
    const [h, m] = s.split(':').map(Number);
    return (h || 0) * 60 + (m || 0);
  };
  const now = new Date();
  const cur = now.getHours() * 60 + now.getMinutes();
  const a = toMin(start);
  const b = toMin(end);
  return a <= b ? cur >= a && cur < b : cur >= a || cur < b;
}

const todayISO = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export function FoxProvider({ children }: { children: ReactNode }) {
  const { user, role } = useAuth();
  const { userSettings } = useSettings();
  const location = useLocation();
  const userId = user?.id;

  const [ready, setReady] = useState(false);
  const [prefs, setPrefs] = useState<FoxPrefs>({ tourStatus: 'not_started', tourStep: 0, reminderQuietUntil: {} });
  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;
  const [tourOpen, setTourOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [reminders, setReminders] = useState<FoxReminder[]>([]);
  const lastFetch = useRef(0);

  useEffect(() => {
    if (!userId) return;
    let alive = true;
    loadFoxPrefs(userId).then((p) => {
      if (!alive) return;
      setPrefs(p);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [userId]);

  const update = useCallback(
    (patch: Partial<FoxPrefs>) => {
      if (!userId) return;
      setPrefs(saveFoxPrefs(userId, prefsRef.current, patch));
    },
    [userId]
  );

  // ── Tour ────────────────────────────────────────────────────────────
  const startTour = useCallback(
    (fromStep = 0) => {
      update({ tourStatus: 'in_progress', tourStep: fromStep });
      setTourOpen(true);
    },
    [update]
  );
  const setTourProgress = useCallback((status: TourStatus, step: number) => update({ tourStatus: status, tourStep: step }), [update]);
  const closeTour = useCallback(
    (status: TourStatus, step: number) => {
      update({ tourStatus: status, tourStep: step });
      setTourOpen(false);
    },
    [update]
  );

  // First visit to the overview after sign-up: offer the tour once. Returning users are never re-toured.
  useEffect(() => {
    if (!ready || tourOpen || prefs.tourStatus !== 'not_started' || location.pathname !== '/dashboard') return;
    const t = window.setTimeout(() => startTour(0), 1200);
    return () => window.clearTimeout(t);
  }, [ready, tourOpen, prefs.tourStatus, location.pathname, startTour]);

  // Other parts of the app (e.g. the command palette or older buttons) can still ask for the tour.
  useEffect(() => {
    const open = () => startTour(0);
    window.addEventListener('auvryn:open-fox-tour', open);
    return () => window.removeEventListener('auvryn:open-fox-tour', open);
  }, [startTour]);

  // ── Reminders ───────────────────────────────────────────────────────
  const fetchReminders = useCallback(async () => {
    if (!userId) return;
    lastFetch.current = Date.now();
    const today = todayISO();
    const canCreateProjects = hasPermission(role, 'create_projects');
    const [notifs, approvals, tasks, projects] = await Promise.all([
      supabase
        .from('notifications')
        .select('id, title, created_at, is_read')
        .eq('user_id', userId)
        .eq('is_read', false)
        .order('created_at', { ascending: false })
        .limit(20),
      supabase
        .from('workflow_approvals')
        .select('id, title, created_at')
        .eq('assigned_approver_id', userId)
        .eq('status', 'pending')
        .order('created_at', { ascending: false })
        .limit(5),
      supabase
        .from('tasks')
        .select('id, title, due_date, status')
        .eq('assignee_id', userId)
        .not('status', 'in', '(done,cancelled)')
        .lte('due_date', today)
        .order('due_date', { ascending: true })
        .limit(5),
      // Setup: does this person's workspace have a project yet? (Only asked of people who can create one.)
      canCreateProjects
        ? supabase.from('projects').select('id', { count: 'exact', head: true }).is('deleted_at', null)
        : Promise.resolve({ count: null, error: null }),
    ]);

    const out: FoxReminder[] = [];
    if (!approvals.error) {
      for (const a of approvals.data || []) {
        out.push({
          key: `approval:${a.id}`,
          kind: 'approval',
          title: 'A workflow is waiting for your approval',
          detail: a.title,
          to: '/workflows/approvals',
          actionLabel: 'Review it',
          priority: 3,
        });
      }
    }
    if (!tasks.error) {
      for (const t of tasks.data || []) {
        const overdue = t.due_date < today;
        out.push({
          key: `task:${t.id}:${t.due_date}`,
          kind: 'task',
          title: overdue ? 'One of your tasks is overdue' : 'One of your tasks is due today',
          detail: t.title,
          to: '/tasks',
          actionLabel: 'Open tasks',
          priority: overdue ? 2 : 1,
        });
      }
    }
    if (!notifs.error && notifs.data && notifs.data.length > 0) {
      const n = notifs.data.length;
      out.push({
        // Keyed to the newest unread one, so a new notification can be raised again but the same one isn't.
        key: `notification:${notifs.data[0].id}`,
        kind: 'notification',
        title: n === 1 ? 'You have an unread notification' : `You have ${n >= 20 ? '20+' : n} unread notifications`,
        detail: notifs.data[0].title,
        to: '/notifications',
        actionLabel: n === 1 ? 'Read it' : 'Read them',
        priority: 1,
      });
    }
    if (!projects.error && projects.count === 0) {
      out.push({
        key: 'setup:first-project',
        kind: 'setup',
        title: 'Your workspace doesn’t have a project yet',
        detail: 'Projects hold the tasks, milestones and files for a piece of work.',
        to: '/projects/new',
        actionLabel: 'Create one',
        priority: 0,
      });
    }
    out.sort((x, y) => y.priority - x.priority);
    setReminders(out);
  }, [userId, role]);

  useEffect(() => {
    if (!userId) return;
    fetchReminders();
    const onFocus = () => {
      if (Date.now() - lastFetch.current > 30_000) fetchReminders();
    };
    window.addEventListener('focus', onFocus);
    const poll = window.setInterval(fetchReminders, 5 * 60_000);
    // Same table the bell listens to; a separate channel name so the two don't interfere.
    const channel = supabase
      .channel(`fox-notifications-${userId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` }, () => fetchReminders())
      .subscribe();
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(poll);
      supabase.removeChannel(channel);
    };
  }, [userId, fetchReminders]);

  // Pick up changes the user just made elsewhere (e.g. finishing a task) when they move between pages.
  useEffect(() => {
    if (Date.now() - lastFetch.current > 30_000) fetchReminders();
  }, [location.pathname, fetchReminders]);

  const quietReminder = useCallback(
    (key: string, untilMs: number) => update({ reminderQuietUntil: { ...prefsRef.current.reminderQuietUntil, [key]: untilMs } }),
    [update]
  );

  const hideSetup = useCallback((hidden: boolean) => update({ setupHidden: hidden }), [update]);

  const n = userSettings.notifications;
  const nudgeable = useMemo(() => {
    if (!n.inApp || inQuietHours(n.quietHoursEnabled, n.quietHoursStart, n.quietHoursEnd)) return [];
    const now = Date.now();
    return reminders.filter((r) => {
      if (r.kind === 'approval' && !n.approvals) return false;
      if (r.kind === 'task' && !n.taskDue) return false;
      if (r.kind === 'setup' && prefs.setupHidden) return false;
      return !(prefs.reminderQuietUntil[r.key] > now);
    });
  }, [reminders, prefs.reminderQuietUntil, prefs.setupHidden, n.inApp, n.quietHoursEnabled, n.quietHoursStart, n.quietHoursEnd, n.approvals, n.taskDue]);

  const value: FoxContextValue = {
    ready,
    prefs,
    tourOpen,
    startTour,
    setTourProgress,
    closeTour,
    reminders,
    nudgeable,
    quietReminder,
    refreshReminders: fetchReminders,
    helpOpen,
    setHelpOpen,
    hideSetup,
  };
  return <FoxContext.Provider value={value}>{children}</FoxContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useFox(): FoxContextValue {
  const ctx = useContext(FoxContext);
  if (!ctx) throw new Error('useFox must be used inside FoxProvider');
  return ctx;
}

// eslint-disable-next-line react-refresh/only-export-components
export { DISMISSED };
