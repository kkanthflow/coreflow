/**
 * What the fox says about each screen. Written from what the screens actually do; keep it that way.
 * Matched by longest prefix first.
 */
export interface PageHelp {
  title: string;
  summary: string;
  tips: string[];
  links?: { to: string; label: string }[];
}

const HELP: [prefix: string, help: PageHelp][] = [
  ['/projects/new', {
    title: 'New project',
    summary: 'Set up a project with its scope, dates and value. That first version becomes the baseline later changes are measured against.',
    tips: ['You can add milestones and tasks after the project is created.', 'Invite the client from the project page once it exists.'],
  }],
  ['/projects/', {
    title: 'Project page',
    summary: 'Everything about one project: progress, milestones, tasks, change requests and the client view.',
    tips: [
      '“Why did this change?” explains the current date, value or scope from the recorded changes.',
      '“Invite client” sends a single-use link that expires after seven days.',
      '“Event history” lists everything that happened on the project in order.',
    ],
  }],
  ['/projects', {
    title: 'Projects',
    summary: 'All the projects you can see, with their status and progress.',
    tips: ['Open a project to manage its milestones, tasks and client.', 'What you see depends on your department and role.'],
    links: [{ to: '/projects/new', label: 'Create a project' }],
  }],
  ['/project-oversight', {
    title: 'Project oversight',
    summary: 'One table of every project across departments, with owner and progress. Meant for leadership.',
    tips: ['On a phone, the table scrolls sideways.'],
  }],
  ['/tasks', {
    title: 'Tasks',
    summary: 'Your tasks as a board or a list, with assignees, priorities and due dates.',
    tips: ['Open a task to change its status, assignee or due date.', 'Overdue tasks can start a workflow if your organisation has set one up.'],
  }],
  ['/calendar', {
    title: 'Calendar',
    summary: 'Meetings and task due dates on a monthly calendar.',
    tips: ['Use the arrows to move between months.'],
    links: [{ to: '/meetings/new', label: 'Schedule a meeting' }],
  }],
  ['/meetings', {
    title: 'Meetings',
    summary: 'Schedule video meetings and join them in the browser — nothing to install.',
    tips: ['You can check your camera and microphone before joining.'],
    links: [{ to: '/meetings/new', label: 'Schedule a meeting' }],
  }],
  ['/chat', {
    title: 'Chat',
    summary: 'Channels and direct messages with your team. Messages are end-to-end encrypted.',
    tips: ['Start a direct message from a colleague’s name.'],
  }],
  ['/departments', {
    title: 'Departments',
    summary: 'The departments your organisation has, each with its own projects, tasks and modules.',
    tips: ['People work inside the departments they belong to; leadership sees all of them.'],
  }],
  ['/leadership', {
    title: 'Leadership and members',
    summary: 'Who leads the organisation and who belongs to it. More than one owner can lead.',
    tips: ['Job titles are separate from roles, so a title never grants extra access.'],
  }],
  ['/roles-permissions', {
    title: 'Roles and permissions',
    summary: 'Decide what each role can see and do across the workspace.',
    tips: ['Changes apply to everyone with that role.'],
  }],
  ['/employees', {
    title: 'Employees',
    summary: 'The people in your organisation, with their departments and job titles.',
    tips: [],
  }],
  ['/workflows/approvals', {
    title: 'Approvals',
    summary: 'Workflow steps that are paused until someone approves or rejects them.',
    tips: ['Approving lets the workflow carry on from the step where it paused.'],
  }],
  ['/workflows/history', {
    title: 'Run history',
    summary: 'Every time a workflow ran: what started it, whether its conditions matched, and what each action did.',
    tips: ['Open a run to see the result of each step.'],
  }],
  ['/workflows/templates', {
    title: 'Workflow templates',
    summary: 'Ready-made rules you can start from and adjust.',
    tips: [],
  }],
  ['/workflows', {
    title: 'Workflows',
    summary: 'Rules that run on their own: when something happens, check conditions, then act. They are rule-based — no AI model and no API keys.',
    tips: [
      'Triggers include a task being created, updated or overdue, project changes, a schedule or an incoming webhook.',
      'Actions include creating or assigning tasks, requesting an approval and sending notifications or emails.',
    ],
    links: [{ to: '/workflows/templates', label: 'Start from a template' }],
  }],
  ['/invoices', {
    title: 'Invoices',
    summary: 'Create invoices with your branding and GST details, send them, and track what’s paid.',
    tips: ['Clients can upload a payment receipt; you confirm it before the invoice is marked paid.'],
    links: [{ to: '/invoices/new', label: 'Create an invoice' }],
  }],
  ['/payments', {
    title: 'Payments',
    summary: 'Payments recorded against invoices, including payment proofs your clients uploaded.',
    tips: ['Check a proof before confirming it.'],
  }],
  ['/clients', {
    title: 'Clients',
    summary: 'The clients you work with and the projects they can see in their portal.',
    tips: [],
  }],
  ['/analytics', {
    title: 'Analytics',
    summary: 'Delivery and revenue figures, calculated from the work already in Auvryn.',
    tips: [],
  }],
  ['/profile', {
    title: 'Your profile',
    summary: 'How you appear to your workspace: your picture, name, job title and a short bio. Your role and organisation are set by your admins.',
    tips: ['Pick a picture, check the preview, then Save — nothing uploads until you do.', 'Pictures can be JPG, PNG, WebP or GIF, up to 5 MB.', 'Your theme choice is saved to your account and follows you to other devices.'],
    links: [{ to: '/settings?tab=notifications', label: 'Notification settings' }],
  }],
  ['/notifications', {
    title: 'Notifications',
    summary: 'Everything Auvryn has told you about, read and unread.',
    tips: ['Select a notification to go to what it’s about.', 'Choose what you’re notified about, and quiet hours, in Settings.'],
    links: [{ to: '/settings', label: 'Notification settings' }],
  }],
  ['/audit-logs', {
    title: 'Audit log',
    summary: 'A record of who changed what across the organisation.',
    tips: [],
  }],
  ['/settings', {
    title: 'Settings',
    summary: 'Your profile, appearance and notifications, plus workspace settings if you manage them.',
    tips: ['Quiet hours here also keep my reminders quiet.'],
  }],
  ['/dashboard', {
    title: 'Overview',
    summary: 'Where things stand: your projects, tasks and what needs attention.',
    tips: ['Press Ctrl K (⌘ K on a Mac) anywhere to search or jump to a page.'],
  }],
];

export function getPageHelp(pathname: string): PageHelp {
  for (const [prefix, help] of HELP) {
    if (prefix.endsWith('/') ? pathname.startsWith(prefix) : pathname === prefix || pathname.startsWith(prefix + '/')) return help;
  }
  return { title: 'This page', summary: 'I don’t have notes for this page yet.', tips: ['The guided tour covers the main areas of Auvryn.'] };
}
