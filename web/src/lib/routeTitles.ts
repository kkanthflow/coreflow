/** Human-readable section names for the app shell header and document title. */
const ROUTE_TITLES: [prefix: string, title: string][] = [
  ['/dashboard', 'Overview'],
  ['/workflows/approvals', 'Approvals'],
  ['/workflows/history', 'Workflow history'],
  ['/workflows/templates', 'Workflow templates'],
  ['/workflows', 'Workflows'],
  ['/project-oversight', 'Project oversight'],
  ['/projects/new', 'New project'],
  ['/projects', 'Projects'],
  ['/tasks', 'Tasks'],
  ['/calendar', 'Calendar'],
  ['/meetings/new', 'Schedule meeting'],
  ['/meetings', 'Meetings'],
  ['/chat', 'Chat'],
  ['/employees', 'Employees'],
  ['/leadership', 'Leadership & members'],
  ['/departments', 'Departments'],
  ['/clients', 'Clients'],
  ['/roles-permissions', 'Roles & permissions'],
  ['/invoices/new', 'New invoice'],
  ['/invoices', 'Invoices'],
  ['/payments', 'Payments'],
  ['/analytics', 'Analytics'],
  ['/settings', 'Settings'],
  ['/audit-logs', 'Audit log'],
  ['/notifications', 'Notifications'],
  ['/profile', 'Your profile'],
  ['/pricing', 'Plans & pricing'],
];

export function getRouteTitle(pathname: string): string {
  for (const [prefix, title] of ROUTE_TITLES) {
    if (pathname === prefix || pathname.startsWith(prefix + '/')) return title;
  }
  return 'Auvryn';
}

/** What to call a single record under a section, when the URL goes one level deeper. */
const DETAIL_LABELS: [prefix: string, label: string][] = [
  ['/projects/', 'Project'],
  ['/tasks/', 'Task'],
  ['/invoices/', 'Invoice'],
  ['/employees/', 'Profile'],
  ['/departments/', 'Department'],
  ['/chat/', 'Channel'],
  ['/meetings/', 'Meeting'],
  ['/workflows/', 'Workflow'],
  ['/settings/', 'Settings'],
];

/**
 * Breadcrumb trail for the app header, built from the same table as the titles: each section
 * prefix the path passes through, then a record label for an ID-like last segment.
 */
export function getRouteTrail(pathname: string): { title: string; to: string }[] {
  const trail = ROUTE_TITLES.filter(([prefix]) => pathname === prefix || pathname.startsWith(prefix + '/'))
    .sort((a, b) => a[0].length - b[0].length)
    .map(([to, title]) => ({ to, title }))
    .filter((t, i, arr) => arr.findIndex((x) => x.title === t.title) === i);
  const deepest = trail[trail.length - 1]?.to;
  if (deepest && pathname.length > deepest.length + 1) {
    const rest = pathname.slice(deepest.length + 1).split('/').filter(Boolean);
    const detail = DETAIL_LABELS.find(([p]) => p === deepest + '/');
    if (rest.length > 0 && detail && /^[0-9a-f-]{8,}|^\d+$/i.test(rest[0])) {
      trail.push({ to: pathname, title: rest[1] === 'edit' ? `Edit ${detail[1].toLowerCase()}` : detail[1] });
    }
  }
  return trail;
}
