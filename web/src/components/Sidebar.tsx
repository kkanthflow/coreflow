import UserAvatar from './UserAvatar';
import { useSettings } from '../contexts/SettingsContext';
import { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Briefcase, CheckSquare, Calendar, Video,
  MessageSquare, Users, Building2, Building, FileText,
  CreditCard, BarChart3, Settings, ShieldCheck, Zap,
  Inbox, History, Award, Activity, FolderKanban, Tags,
  PanelLeftClose, PanelLeftOpen, LogOut, X, Wallet, Eye,
  type LucideIcon,
} from 'lucide-react';
import { BRAND } from '../brand';
import { useAuth } from '../hooks/useAuth';
import { useRole } from '../hooks/useRole';
import { useWorkspace } from '../hooks/useWorkspace';
import { supabase } from '../lib/supabase';
import AuvrynLogo from './AuvrynLogo';

function cn(...classes: (string | false | null | undefined)[]) {
  return classes.filter(Boolean).join(' ');
}

interface NavItem {
  name: string;
  to: string;
  icon: LucideIcon;
  permission: any;
  /** Department colour swatch shown instead of an icon */
  color?: string;
}

interface NavGroup {
  label: string;
  items: NavItem[];
}

const COLLAPSE_KEY = 'auvryn.sidebar.collapsed';

/** Score how well a nav target matches the current URL; the single best match is active. */
function matchScore(to: string, pathname: string, search: string): number {
  const [path, query] = to.split('?');
  const exact = pathname === path;
  const nested = path !== '/' && pathname.startsWith(path + '/');
  if (!exact && !nested) return 0;
  if (query) {
    const want = new URLSearchParams(query);
    const have = new URLSearchParams(search);
    for (const [k, v] of want) if (have.get(k) !== v) return 0;
    return path.length + 1000;
  }
  return exact ? path.length + 500 : path.length;
}

interface SidebarProps {
  mobileOpen: boolean;
  onMobileClose: () => void;
}

export default function Sidebar({ mobileOpen, onMobileClose }: SidebarProps) {
  const [collapsed, setCollapsed] = useState(() => {
    try { return localStorage.getItem(COLLAPSE_KEY) === '1'; } catch { return false; }
  });
  const { user, accountType, fullName, signOut } = useAuth();
  const { userSettings } = useSettings();
  const { role, can } = useRole();
  const {
    orgName,
    orgId,
    isOwner,
    leadershipVisibility,
    hasOrgOversight,
    assignedDepartmentId,
    assignedDepartment,
  } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();

  const [departments, setDepartments] = useState<{ id: string; name: string; color: string | null }[]>([]);

  const isFreelancer = accountType === 'freelancer';
  const isClient = role === 'client';
  const isOrgAccount = accountType === 'organization' || (!!orgId && !isFreelancer && !isClient);

  useEffect(() => {
    try { localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0'); } catch { /* storage unavailable */ }
  }, [collapsed]);

  // Close the mobile drawer whenever the route changes
  useEffect(() => {
    onMobileClose();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  useEffect(() => {
    if (!orgId || isFreelancer || isClient) {
      setDepartments([]);
      return;
    }

    async function loadAuthorizedDepts() {
      try {
        if (isOwner || leadershipVisibility === 'full_organization' || leadershipVisibility === 'all_departments') {
          const { data } = await supabase
            .from('departments')
            .select('id, name, color')
            .eq('org_id', orgId)
            .eq('is_deleted', false)
            .eq('status', 'active')
            .eq('is_archived', false)
            .order('name');
          setDepartments(data || []);
        } else {
          const { data: dm } = await supabase
            .from('department_members')
            .select('departments:department_id(id, name, color, is_deleted, status, is_archived)')
            .eq('org_id', orgId)
            .eq('user_id', user?.id);

          const list = (dm || [])
            .map((item: any) => item.departments)
            .filter((d: any) => d && !d.is_deleted && d.status !== 'archived' && !d.is_archived);
          setDepartments(list);
        }
      } catch (e) {
        console.error('Failed to load sidebar departments:', e);
      }
    }
    loadAuthorizedDepts();
  }, [orgId, isOwner, leadershipVisibility, user?.id, isFreelancer, isClient]);

  const groups: NavGroup[] = useMemo(() => {
    if (isClient) {
      return [{
        label: 'Client portal',
        items: [
          { name: 'My projects', to: '/projects', icon: Briefcase, permission: 'view_projects' },
          { name: 'My invoices', to: '/invoices', icon: FileText, permission: 'view_invoices' },
        ],
      }];
    }

    if (isOrgAccount && !hasOrgOversight) {
      const deptPath = assignedDepartmentId ? `/departments/${assignedDepartmentId}` : null;
      return [{
        label: assignedDepartment?.name || 'My department',
        items: [
          { name: 'Overview', to: deptPath || '/dashboard', icon: Building2, permission: null },
          ...(deptPath ? [
            { name: 'Activity', to: `${deptPath}?tab=collaboration`, icon: Activity, permission: null },
            { name: 'Modules', to: `${deptPath}?tab=modules`, icon: FolderKanban, permission: null },
          ] : []),
          { name: 'Projects', to: '/projects', icon: Briefcase, permission: 'view_projects' },
          { name: 'My tasks', to: '/tasks', icon: CheckSquare, permission: 'manage_tasks' },
        ],
      }, {
        label: 'Communication',
        items: [
          { name: 'Chat', to: '/chat', icon: MessageSquare, permission: 'send_messages' },
          { name: 'Meetings', to: '/meetings', icon: Video, permission: 'schedule_meetings' },
          { name: 'Notifications', to: '/notifications', icon: Inbox, permission: null },
        ],
      }];
    }

    if (isOrgAccount) {
      return [
        {
          label: 'Organisation',
          items: [
            { name: 'Overview', to: '/dashboard', icon: LayoutDashboard, permission: null },
            { name: 'Departments', to: '/departments', icon: Building2, permission: null },
            { name: 'Projects', to: '/projects', icon: Briefcase, permission: 'view_projects' },
            { name: 'Project oversight', to: '/project-oversight', icon: Eye, permission: null },
            { name: 'Leadership & members', to: '/leadership', icon: Award, permission: null },
            { name: 'Analytics', to: '/analytics', icon: BarChart3, permission: 'view_reports' },
            { name: 'Audit log', to: '/audit-logs', icon: ShieldCheck, permission: 'view_audit_logs' },
          ],
        },
        ...(departments.length > 0 ? [{
          label: 'Departments',
          items: departments.map((d) => ({
            name: d.name,
            to: `/departments/${d.id}`,
            icon: Building2,
            permission: null,
            color: d.color || '#6B716C',
          })),
        }] : []),
        {
          label: 'Communication',
          items: [
            { name: 'Chat', to: '/chat', icon: MessageSquare, permission: 'send_messages' },
            { name: 'Meetings', to: '/meetings', icon: Video, permission: 'schedule_meetings' },
          ],
        },
        {
          label: 'Operations',
          items: [
            { name: 'Employees', to: '/employees', icon: Users, permission: 'view_team_directory' },
            { name: 'Roles & permissions', to: '/roles-permissions', icon: Tags, permission: 'manage_roles' },
            { name: 'Workflows', to: '/workflows', icon: Zap, permission: null },
            { name: 'Invoices', to: '/invoices', icon: FileText, permission: 'view_invoices' },
            { name: 'Payments', to: '/payments', icon: Wallet, permission: 'record_payments' },
            { name: 'Billing', to: '/settings/billing', icon: CreditCard, permission: null },
          ],
        },
      ];
    }

    // Freelancer / solo workspace
    return [
      {
        label: 'Workspace',
        items: [
          { name: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, permission: null },
          { name: 'Projects', to: '/projects', icon: Briefcase, permission: 'view_projects' },
          { name: 'Tasks', to: '/tasks', icon: CheckSquare, permission: 'manage_tasks' },
          { name: 'Calendar', to: '/calendar', icon: Calendar, permission: null },
          { name: 'Clients', to: '/clients', icon: Building, permission: 'manage_clients' },
        ],
      },
      {
        label: 'Communication',
        items: [
          { name: 'Meetings', to: '/meetings', icon: Video, permission: 'schedule_meetings' },
          { name: 'Chat', to: '/chat', icon: MessageSquare, permission: 'send_messages' },
        ],
      },
      {
        label: 'Automation',
        items: [
          { name: 'Workflows', to: '/workflows', icon: Zap, permission: null },
          { name: 'Approvals', to: '/workflows/approvals', icon: Inbox, permission: null },
          { name: 'Run history', to: '/workflows/history', icon: History, permission: null },
        ],
      },
      {
        label: 'Finance',
        items: [
          { name: 'Invoices', to: '/invoices', icon: FileText, permission: 'view_invoices' },
          { name: 'Payments', to: '/payments', icon: Wallet, permission: 'record_payments' },
          { name: 'Analytics', to: '/analytics', icon: BarChart3, permission: 'view_reports' },
          { name: 'Billing', to: '/settings/billing', icon: CreditCard, permission: null },
        ],
      },
    ];
  }, [isClient, isOrgAccount, hasOrgOversight, assignedDepartmentId, assignedDepartment?.name, departments]);

  const visibleGroups = groups
    .map((g) => ({ ...g, items: g.items.filter((i) => !i.permission || can(i.permission)) }))
    .filter((g) => g.items.length > 0);

  // One active item: the most specific match for the current URL
  const settingsItem: NavItem = { name: 'Settings', to: '/settings', icon: Settings, permission: null };
  const allItems = [...visibleGroups.flatMap((g) => g.items), settingsItem];
  let activeTo: string | null = null;
  let best = 0;
  for (const item of allItems) {
    const s = matchScore(item.to, location.pathname, location.search);
    if (s > best) { best = s; activeTo = item.to; }
  }

  const workspaceName = orgName || (isFreelancer ? 'Personal workspace' : BRAND.productName);
  const workspaceKind = isClient ? 'Client access' : isFreelancer ? 'Freelancer' : hasOrgOversight ? 'Organisation' : (assignedDepartment?.name || 'Member');
  const displayName = fullName || user?.email?.split('@')[0] || 'Account';

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  // The drawer is never collapsed; the rail only collapses on large screens
  const railCollapsed = collapsed && !mobileOpen;

  const renderItem = (item: NavItem) => {
    const isActive = item.to === activeTo;
    const Icon = item.icon;
    return (
      <li key={item.to + item.name}>
        <Link
          to={item.to}
          title={railCollapsed ? item.name : undefined}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'relative flex items-center gap-2.5 rounded-md text-sm',
            railCollapsed ? 'lg:h-9 lg:w-9 lg:justify-center lg:mx-auto h-8 px-2' : 'h-8 px-2',
            isActive
              ? 'bg-brand-soft text-main font-semibold'
              : 'text-muted hover:text-main hover:bg-surface-3/60'
          )}
        >
          {item.color ? (
            <span className="w-4 h-4 shrink-0 flex items-center justify-center" aria-hidden>
              <span className="w-2 h-2 rounded-sm" style={{ backgroundColor: item.color }} />
            </span>
          ) : (
            <Icon size={16} strokeWidth={1.75} aria-hidden className={cn('shrink-0', isActive ? 'text-accent' : '')} />
          )}
          <span className={cn('truncate', railCollapsed && 'lg:sr-only')}>{item.name}</span>
        </Link>
      </li>
    );
  };

  return (
    <>
      {/* Mobile scrim */}
      <div
        aria-hidden
        onClick={onMobileClose}
        className={cn(
          'fixed inset-0 z-40 bg-scrim/45 lg:hidden transition-opacity duration-200',
          mobileOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        )}
      />

      <aside
        id="app-sidebar"
        aria-label="Primary"
        className={cn(
          'nav-spine flex flex-col border-r border-line select-none',
          // mobile: off-canvas drawer
          'fixed inset-y-0 left-0 z-50 w-[272px] transition-transform duration-200 ease-out',
          mobileOpen ? 'translate-x-0 shadow-lg' : '-translate-x-full',
          // desktop: static rail
          'lg:static lg:z-auto lg:translate-x-0 lg:shadow-none lg:transition-[width]',
          railCollapsed ? 'lg:w-[60px]' : 'lg:w-[240px]'
        )}
      >
        {/* Workspace identity */}
        <div className={cn('flex h-14 shrink-0 items-center gap-2.5 border-b border-line', railCollapsed ? 'lg:justify-center px-3' : 'px-3')}>
          <Link
            to={isClient ? '/projects' : '/dashboard'}
            className={cn('flex items-center gap-2.5 min-w-0 flex-1 rounded-md', railCollapsed && 'lg:flex-none')}
            title={workspaceName}
          >
            <span className="w-8 h-8 rounded-md bg-ink/[0.06] ring-1 ring-inset ring-line flex items-center justify-center shrink-0">
              <AuvrynLogo size={16} color="rgb(var(--c-sand))" />
            </span>
            <span className={cn('min-w-0 leading-tight', railCollapsed && 'lg:hidden')}>
              <span className="block truncate text-sm font-semibold text-main">{workspaceName}</span>
              <span className="block truncate text-2xs text-muted">{workspaceKind}</span>
            </span>
          </Link>
          <button
            type="button"
            onClick={onMobileClose}
            className="btn btn-ghost btn-icon lg:hidden"
            aria-label="Close navigation"
          >
            <X size={16} />
          </button>
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className={cn('btn btn-ghost btn-icon hidden', !railCollapsed && 'lg:inline-flex')}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
          >
            <PanelLeftClose size={16} strokeWidth={1.75} />
          </button>
        </div>

        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-3 py-3" aria-label="Main navigation">
          {railCollapsed && (
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="btn btn-ghost btn-icon hidden lg:flex mx-auto mb-2"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <PanelLeftOpen size={16} strokeWidth={1.75} />
            </button>
          )}
          {visibleGroups.map((group, i) => (
            <div key={group.label} className={cn(i > 0 && 'mt-5')}>
              <h2 className={cn('px-2 mb-1.5 text-2xs font-semibold uppercase tracking-[0.08em] text-faint truncate', railCollapsed && 'lg:sr-only')}>
                {group.label}
              </h2>
              {railCollapsed && i > 0 && <div aria-hidden className="hidden lg:block mx-2 mb-2 border-t border-line" />}
              <ul className="space-y-px">{group.items.map(renderItem)}</ul>
            </div>
          ))}
        </nav>

        {/* Account */}
        <div className="shrink-0 border-t border-line p-3 space-y-1">
          <ul>{renderItem(settingsItem)}</ul>
          <div className={cn('flex items-center gap-1 rounded-md', railCollapsed && 'lg:flex-col')}>
            <Link
              to="/profile"
              onClick={onMobileClose}
              className={cn('flex items-center gap-2.5 min-w-0 flex-1 rounded-md px-2 py-1.5 hover:bg-surface-3/60 transition-colors', railCollapsed && 'lg:px-0 lg:justify-center')}
              aria-label={`Your profile: ${displayName}`}
              title="Your profile"
            >
              <UserAvatar url={userSettings.avatarUrl} name={displayName} size={28} />
              <span className={cn('min-w-0 flex-1 leading-tight', railCollapsed && 'lg:hidden')}>
                <span className="block truncate text-sm font-medium text-main">{displayName}</span>
                {user?.email && <span className="block truncate text-2xs text-muted">{user.email}</span>}
              </span>
            </Link>
            <button
              type="button"
              onClick={handleSignOut}
              className="btn btn-ghost btn-icon hover:!text-danger"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut size={15} strokeWidth={1.75} />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
