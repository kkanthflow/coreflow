import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  Search, LayoutDashboard, Briefcase, CheckSquare, Video,
  MessageSquare, Building, FileText, BarChart3, Building2, Users,
  Settings as SettingsIcon, Plus, Sun, Moon, Bell, Zap, CreditCard, Clock, Loader2, CornerDownLeft, FolderKanban, User,
  type LucideIcon,
} from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';
import { useRole } from '../hooks/useRole';
import { useAuth } from '../hooks/useAuth';
import { useWorkspace } from '../hooks/useWorkspace';
import { supabase } from '../lib/supabase';
import { getPageHelp } from './fox/pageHelp';
import FoxAvatar from './fox/FoxAvatar';
import { fmtDate } from '../lib/dates';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

type Section = 'Recent' | 'Projects' | 'Tasks' | 'Clients' | 'People' | 'Go to' | 'Create' | 'Preferences';

interface Item {
  id: string;
  section: Section;
  title: string;
  subtitle?: string;
  icon?: LucideIcon;
  path?: string;
  onSelect?: () => void;
  permission?: any;
  keywords?: string;
  /** Shown in the preview pane. */
  meta?: { label: string; value: string }[];
}

const SECTION_ORDER: Section[] = ['Recent', 'Projects', 'Tasks', 'Clients', 'People', 'Go to', 'Create', 'Preferences'];
const RECORD_SECTIONS: Section[] = ['Projects', 'Tasks', 'Clients', 'People'];

/** Makes user text safe inside a PostgREST ilike/or filter. */
function likeTerm(q: string) {
  return `%${q.replace(/[\\%_]/g, (c) => `\\${c}`).replace(/[,()]/g, ' ')}%`;
}
const human = (s?: string | null) => (s ? s.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '');

const recentKey = (userId?: string) => `auvryn_search_recent_${userId || 'anon'}`;
function readRecent(userId?: string): Item[] {
  try {
    return (JSON.parse(localStorage.getItem(recentKey(userId)) || '[]') as Item[]).slice(0, 5);
  } catch {
    return [];
  }
}

export default function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const navigate = useNavigate();
  const reduce = useReducedMotion();
  const { resolvedTheme, toggleTheme } = useTheme();
  const { can } = useRole();
  const { user, role } = useAuth();
  const { orgId } = useWorkspace();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [records, setRecords] = useState<Item[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [members, setMembers] = useState<any[] | null>(null);
  const [recent, setRecent] = useState<Item[]>([]);
  const listRef = useRef<HTMLUListElement>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);
  const seq = useRef(0);

  const actions: Item[] = useMemo(() => [
    { id: 'go-dashboard', section: 'Go to', title: 'Overview', icon: LayoutDashboard, path: '/dashboard', keywords: 'dashboard home' },
    { id: 'go-projects', section: 'Go to', title: 'Projects', icon: Briefcase, path: '/projects', permission: 'view_projects' },
    { id: 'go-tasks', section: 'Go to', title: 'Tasks', icon: CheckSquare, path: '/tasks', permission: 'manage_tasks', keywords: 'kanban todo' },
    { id: 'go-departments', section: 'Go to', title: 'Departments', icon: Building2, path: '/departments', permission: 'manage_departments' },
    { id: 'go-employees', section: 'Go to', title: 'Employees', icon: Users, path: '/employees', permission: 'view_team_directory', keywords: 'people team' },
    { id: 'go-chat', section: 'Go to', title: 'Chat', icon: MessageSquare, path: '/chat', permission: 'send_messages', keywords: 'messages' },
    { id: 'go-meetings', section: 'Go to', title: 'Meetings', icon: Video, path: '/meetings', permission: 'schedule_meetings', keywords: 'video call' },
    { id: 'go-clients', section: 'Go to', title: 'Clients', icon: Building, path: '/clients', permission: 'manage_clients', keywords: 'crm customers' },
    { id: 'go-invoices', section: 'Go to', title: 'Invoices', icon: FileText, path: '/invoices', permission: 'view_invoices', keywords: 'billing' },
    { id: 'go-workflows', section: 'Go to', title: 'Workflows', icon: Zap, path: '/workflows', keywords: 'automation rules' },
    { id: 'go-analytics', section: 'Go to', title: 'Analytics', icon: BarChart3, path: '/analytics', permission: 'view_reports', keywords: 'reports' },
    { id: 'go-notifications', section: 'Go to', title: 'Notifications', icon: Bell, path: '/notifications' },
    { id: 'go-billing', section: 'Go to', title: 'Plans & billing', icon: CreditCard, path: '/settings/billing', keywords: 'subscription pricing' },
    { id: 'go-profile', section: 'Go to', title: 'Your profile', icon: User, path: '/profile', keywords: 'avatar picture photo name bio account me' },
    { id: 'go-settings', section: 'Go to', title: 'Settings', icon: SettingsIcon, path: '/settings', keywords: 'profile preferences' },
    { id: 'new-project', section: 'Create', title: 'New project', icon: Plus, path: '/projects/new', permission: 'create_projects' },
    { id: 'new-meeting', section: 'Create', title: 'Schedule a meeting', icon: Plus, path: '/meetings/new', permission: 'schedule_meetings' },
    { id: 'new-invoice', section: 'Create', title: 'New invoice', icon: Plus, path: '/invoices/new', permission: 'create_invoices' },
    {
      id: 'pref-theme',
      section: 'Preferences',
      title: `Switch to ${resolvedTheme === 'dark' ? 'light' : 'dark'} theme`,
      icon: resolvedTheme === 'dark' ? Sun : Moon,
      onSelect: toggleTheme,
      keywords: 'theme dark light mode',
    },
  ], [resolvedTheme, toggleTheme]);

  // Open / close: reset, remember where focus was, load recent picks.
  useEffect(() => {
    if (isOpen) {
      returnFocusRef.current = document.activeElement as HTMLElement | null;
      setQuery('');
      setSelectedIndex(0);
      setRecords([]);
      setRecent(readRecent(user?.id));
    } else {
      returnFocusRef.current?.focus?.();
    }
  }, [isOpen, user?.id]);

  // People are searched from the organisation's member list, loaded the first time search opens.
  useEffect(() => {
    if (!isOpen || !orgId || !can('view_team_directory') || members) return;
    supabase
      .from('user_organizations')
      .select('user_id, role, job_title, users:user_id(id, full_name, email)')
      .eq('org_id', orgId)
      .then(({ data }) => setMembers(data || []));
  }, [isOpen, orgId, can, members]);

  // Records: projects, tasks and clients, searched in the database under the same filters and RLS as their pages.
  useEffect(() => {
    if (!isOpen || !user) return;
    const q = query.trim();
    if (q.length < 2) {
      setRecords([]);
      setSearching(false);
      return;
    }
    const mine = ++seq.current;
    setSearching(true);
    const t = window.setTimeout(async () => {
      const term = likeTerm(q);
      const jobs: Promise<Item[]>[] = [];
      if (can('view_projects')) {
        let pq = supabase.from('projects').select('id, title, status, due_date').is('deleted_at', null).ilike('title', term).limit(5);
        if (role !== 'client') pq = orgId ? pq.eq('org_id', orgId) : pq.eq('owner_id', user.id);
        jobs.push(
          Promise.resolve(pq).then(({ data, error }) => {
            if (error) throw error;
            return (data || []).map((p: any) => ({
              id: `project:${p.id}`,
              section: 'Projects' as const,
              title: p.title,
              subtitle: human(p.status),
              icon: FolderKanban,
              path: `/projects/${p.id}`,
              meta: [
                { label: 'Status', value: human(p.status) || '—' },
                { label: 'Due', value: p.due_date ? fmtDate(p.due_date) : 'No date' },
              ],
            }));
          })
        );
      }
      if (can('manage_tasks')) {
        let tq = supabase.from('tasks').select('id, title, status, priority, due_date, project:project_id(title)').neq('status', 'cancelled').ilike('title', term).limit(5);
        tq = orgId ? tq.eq('org_id', orgId) : tq.eq('created_by', user.id);
        jobs.push(
          Promise.resolve(tq).then(({ data, error }) => {
            if (error) throw error;
            return (data || []).map((t: any) => ({
              id: `task:${t.id}`,
              section: 'Tasks' as const,
              title: t.title,
              subtitle: t.project?.title || 'No project',
              icon: CheckSquare,
              path: `/tasks/${t.id}`,
              meta: [
                { label: 'Status', value: human(t.status) || '—' },
                { label: 'Priority', value: human(t.priority) || 'Normal' },
                { label: 'Due', value: t.due_date ? fmtDate(t.due_date) : 'No date' },
                { label: 'Project', value: t.project?.title || 'No project' },
              ],
            }));
          })
        );
      }
      if (can('manage_clients')) {
        let cq = supabase.from('clients').select('id, name, company_name, email').eq('is_deleted', false).or(`name.ilike.${term},company_name.ilike.${term}`).limit(5);
        cq = orgId ? cq.or(`organization_id.eq.${orgId},and(organization_id.is.null,owner_id.eq.${user.id})`) : cq.eq('owner_id', user.id);
        jobs.push(
          Promise.resolve(cq).then(({ data, error }) => {
            if (error) throw error;
            return (data || []).map((c: any) => ({
              id: `client:${c.id}`,
              section: 'Clients' as const,
              title: c.name || c.company_name,
              subtitle: c.company_name && c.company_name !== c.name ? c.company_name : c.email || undefined,
              icon: Building,
              path: '/clients',
              meta: [
                { label: 'Company', value: c.company_name || '—' },
                { label: 'Email', value: c.email || '—' },
              ],
            }));
          })
        );
      }
      const results = await Promise.allSettled(jobs);
      if (mine !== seq.current) return;
      setSearchError(results.some((r) => r.status === 'rejected'));
      setRecords(results.flatMap((r) => (r.status === 'fulfilled' ? r.value : [])));
      setSearching(false);
    }, 200);
    return () => window.clearTimeout(t);
  }, [query, isOpen, user, orgId, role, can]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allowed = actions.filter((a) => !a.permission || can(a.permission));
    const matched = allowed.filter((a) => !q || `${a.title} ${a.section} ${a.keywords ?? ''}`.toLowerCase().includes(q));
    const people: Item[] =
      q.length >= 2 && members
        ? members
            .filter((m) => `${m.users?.full_name || ''} ${m.users?.email || ''} ${m.job_title || ''}`.toLowerCase().includes(q))
            .slice(0, 5)
            .map((m) => ({
              id: `person:${m.user_id}`,
              section: 'People' as const,
              title: m.users?.full_name || m.users?.email || 'Member',
              subtitle: m.job_title || human(m.role),
              icon: User,
              path: `/employees/${m.user_id}`,
              meta: [
                { label: 'Role', value: human(m.role) || '—' },
                { label: 'Email', value: m.users?.email || '—' },
              ],
            }))
        : [];
    const list = [...(q ? [] : recent), ...records, ...people, ...matched];
    // Group by section in a fixed order; records come before navigation once someone types.
    return SECTION_ORDER.flatMap((sec) => list.filter((i) => i.section === sec));
  }, [actions, query, can, records, members, recent]);

  useEffect(() => {
    setSelectedIndex((i) => Math.min(i, Math.max(0, filtered.length - 1)));
  }, [filtered.length]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${selectedIndex}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  if (!isOpen) return null;

  const remember = (item: Item) => {
    if (!item.path || !RECORD_SECTIONS.includes(item.section)) return;
    const slim = { ...item, section: 'Recent' as const, icon: undefined };
    const next = [slim, ...readRecent(user?.id).filter((r) => r.id !== item.id)].slice(0, 5);
    try {
      localStorage.setItem(recentKey(user?.id), JSON.stringify(next));
    } catch {
      /* storage unavailable */
    }
  };

  const executeAction = (item: Item) => {
    remember(item);
    if (item.onSelect) item.onSelect();
    else if (item.path) navigate(item.path);
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const n = filtered.length || 1;
    if (e.key === 'Escape') { e.preventDefault(); onClose(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex((i) => (i + 1) % n); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex((i) => (i - 1 + n) % n); }
    else if (e.key === 'Enter' && filtered[selectedIndex]) { e.preventDefault(); executeAction(filtered[selectedIndex]); }
  };

  const selected = filtered[selectedIndex];
  const help = selected && !selected.meta && selected.path ? getPageHelp(selected.path) : null;
  const q = query.trim();
  let lastSection = '';

  return (
    <div
      className="fixed inset-0 z-50 bg-scrim/45 flex items-start justify-center pt-[10vh] px-4 animate-fade-in"
      onMouseDown={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-3xl bg-elevated border border-line rounded-xl shadow-lg overflow-hidden animate-scale-in"
        onMouseDown={(e) => e.stopPropagation()}
        onKeyDown={onKeyDown}
      >
        <div className="flex items-center gap-2.5 px-4 h-14 border-b border-line">
          {searching ? (
            <Loader2 size={16} className="text-accent shrink-0 animate-spin" aria-hidden />
          ) : (
            <Search size={16} className="text-muted shrink-0" aria-hidden />
          )}
          <input
            type="text"
            autoFocus
            role="combobox"
            aria-expanded="true"
            aria-controls="command-list"
            aria-activedescendant={selected ? `cmd-${selectedIndex}` : undefined}
            aria-label="Search projects, tasks, people and pages"
            placeholder="Search projects, tasks, clients, people or pages…"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
            className="w-full bg-transparent text-[15px] text-main focus:outline-none !shadow-none !border-0"
          />
          <kbd className="kbd">Esc</kbd>
        </div>

        <div className="grid sm:grid-cols-[minmax(0,1fr)_260px]">
          <ul id="command-list" role="listbox" aria-label="Results" ref={listRef} className="max-h-[min(60vh,420px)] overflow-y-auto p-1.5">
            {filtered.length === 0 && !searching && (
              <li className="px-3 py-10 flex flex-col items-center text-center gap-2">
                <FoxAvatar size={40} />
                <span className="text-sm text-main">Nothing called “{q}” that you can see.</span>
                <span className="text-xs text-muted">Try part of a name, or a page like “invoices”.</span>
              </li>
            )}
            {filtered.length === 0 && searching && (
              <li className="px-3 py-10 text-center text-sm text-muted">Searching…</li>
            )}
            {filtered.map((item, idx) => {
              const isSelected = idx === selectedIndex;
              const Icon = item.icon || Clock;
              const header = item.section !== lastSection ? item.section : null;
              lastSection = item.section;
              return (
                <li key={item.id} role="presentation">
                  {header && (
                    <div className="px-2.5 pt-2.5 pb-1 text-2xs font-medium text-faint flex items-center gap-1.5">
                      {header}
                    </div>
                  )}
                  <div
                    id={`cmd-${idx}`}
                    data-index={idx}
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => executeAction(item)}
                    onMouseMove={() => setSelectedIndex(idx)}
                    className={`relative flex items-center gap-2.5 min-h-9 py-1.5 px-2.5 rounded-md cursor-pointer text-sm transition-colors ${
 isSelected ? 'bg-surface-2 text-main' : 'text-muted'
                    }`}
                  >
                    {isSelected && !reduce && (
                      <motion.span layoutId="cmd-active" className="absolute left-0 top-1.5 bottom-1.5 w-0.5 rounded-full bg-accent" transition={{ duration: 0.16 }} />
                    )}
                    <Icon size={15} strokeWidth={1.75} className={`shrink-0 ${isSelected ? 'text-accent' : ''}`} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate ${isSelected ? 'font-medium' : ''}`}>{item.title}</span>
                      {item.subtitle && <span className="block truncate text-2xs text-muted">{item.subtitle}</span>}
                    </span>
                    {isSelected && <CornerDownLeft size={13} className="text-faint shrink-0" aria-hidden />}
                  </div>
                </li>
              );
            })}
            {searchError && (
              <li className="px-3 py-2 text-2xs text-muted">Some results couldn’t be loaded. Pages are still listed.</li>
            )}
          </ul>

          {/* Preview of the highlighted result */}
          <aside className="hidden sm:block border-l border-line bg-surface-2/50 p-4 min-h-[240px]" aria-live="polite">
            <AnimatePresence mode="wait" initial={false}>
              {selected ? (
                <motion.div
                  key={selected.id}
                  initial={reduce ? false : { opacity: 0, x: 6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reduce ? undefined : { opacity: 0 }}
                  transition={{ duration: 0.14 }}
                >
                  <p className="text-2xs font-medium text-faint">{selected.section === 'Recent' ? 'Recently opened' : selected.section}</p>
                  <p className="mt-1 text-sm font-semibold text-main break-words">{help ? help.title : selected.title}</p>
                  {selected.meta ? (
                    <dl className="mt-3 space-y-2">
                      {selected.meta.map((m) => (
                        <div key={m.label}>
                          <dt className="text-2xs text-muted">{m.label}</dt>
                          <dd className="text-sm text-main break-words">{m.value}</dd>
                        </div>
                      ))}
                    </dl>
                  ) : help ? (
                    <p className="mt-2 text-xs text-muted leading-relaxed">{help.summary}</p>
                  ) : (
                    <p className="mt-2 text-xs text-muted">Runs straight away.</p>
                  )}
                  <p className="mt-4 text-2xs text-muted flex items-center gap-1.5">
                    <kbd className="kbd">↵</kbd> {selected.path ? 'to open' : 'to run'}
                  </p>
                </motion.div>
              ) : (
                <p className="text-xs text-muted">Type at least two letters to search records.</p>
              )}
            </AnimatePresence>
          </aside>
        </div>

        <div className="hidden sm:flex items-center gap-4 px-4 h-9 border-t border-line text-2xs text-muted">
          <span className="flex items-center gap-1.5"><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> to move</span>
          <span className="flex items-center gap-1.5"><kbd className="kbd">↵</kbd> to open</span>
          <span className="ml-auto">Only shows what your role can open.</span>
        </div>
      </div>
    </div>
  );
}
