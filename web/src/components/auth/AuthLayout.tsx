import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Building2, FolderKanban, CheckSquare, MessageSquare, Zap, ReceiptIndianRupee } from 'lucide-react';
import AuvrynLogo from '../AuvrynLogo';
import ThemeToggle from '../ThemeToggle';
import ConnectedMap, { type MapNode } from '../ui/ConnectedMap';
import FoxStage from '../fox/FoxStage';
import FoxAvatar from '../fox/FoxAvatar';
import { BRAND } from '../../brand';

/** The areas a workspace connects — each one is a real module of the app. */
const AREAS: MapNode[] = [
  { key: 'departments', label: 'Departments', icon: Building2, x: 16, y: 16 },
  { key: 'projects', label: 'Projects', icon: FolderKanban, x: 60, y: 6 },
  { key: 'tasks', label: 'Tasks', icon: CheckSquare, x: 92, y: 32 },
  { key: 'chat', label: 'Chat & meetings', icon: MessageSquare, x: 12, y: 62 },
  { key: 'workflows', label: 'Workflows', icon: Zap, x: 34, y: 92 },
  { key: 'invoices', label: 'Invoices', icon: ReceiptIndianRupee, x: 70, y: 90 },
];

interface AuthLayoutProps {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  /** What the fox says on wide screens. */
  foxSays?: ReactNode;
}

export default function AuthLayout({ title, subtitle, children, footer, foxSays = 'Once you’re in, I’ll show you around.' }: AuthLayoutProps) {
  return (
    <div className="min-h-[100dvh] bg-bg text-main grid lg:grid-cols-[minmax(0,7fr)_minmax(420px,5fr)]">
      {/* Context panel: the workspace you're signing in to, drawn as connected areas */}
      <aside className="relative overflow-hidden hidden lg:flex flex-col bg-surface-2 border-r border-line px-10 py-9 xl:px-14 xl:py-11">
        <div aria-hidden className="absolute inset-0 auth-grid pointer-events-none" />
        <Link to="/" className="relative inline-flex items-center gap-2.5 self-start">
          <AuvrynLogo size={22} />
          <span className="text-base font-semibold tracking-tight">{BRAND.productName}</span>
        </Link>

        <div className="relative mt-10 xl:mt-14 max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">{BRAND.tagline}</p>
          <h2 className="mt-3 font-display text-4xl xl:text-5xl/[1.05] font-semibold tracking-[-0.02em] leading-[1.08]">
            One workspace for every team you work with.
          </h2>
          <p className="mt-4 text-sm xl:text-base text-muted max-w-md">
            Departments, projects, tasks, conversations, automations and invoices — connected, so work moves without being copied between tools.
          </p>
        </div>

        <div className="relative flex-1 min-h-[300px] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-4 mt-6">
          <ConnectedMap
            nodes={AREAS}
            ariaLabel="Areas of an Auvryn workspace"
            className="h-full min-h-[300px] max-h-[440px] self-center"
            center={
              <span className="flex flex-col items-center gap-1.5">
                <FoxAvatar size={56} className="shadow-md ring-2" />
                <span className="text-2xs font-medium text-muted bg-surface/90 rounded-full px-2 py-0.5 border border-line">Your organisation</span>
              </span>
            }
          />
          <FoxStage
            className="hidden xl:block -mr-4 -mb-2"
            imgClassName="w-48 2xl:w-60"
            bubbleClassName="right-[70%] top-2 w-44"
            say={foxSays}
          />
        </div>

        <p className="relative mt-6 text-xs text-muted">
          © {new Date().getFullYear()} {BRAND.company} ·{' '}
          <Link to="/privacy" className="hover:text-main">Privacy</Link> ·{' '}
          <Link to="/terms" className="hover:text-main">Terms</Link>
        </p>
      </aside>

      {/* Form */}
      <main className="flex flex-col">
        <div className="flex items-center justify-between h-16 px-5 sm:px-8">
          <Link to="/" className="inline-flex items-center gap-2 lg:invisible" aria-label={`${BRAND.productName} home`}>
            <AuvrynLogo size={20} />
            <span className="text-sm font-semibold">{BRAND.productName}</span>
          </Link>
          <ThemeToggle />
        </div>

        <div className="flex-1 flex items-center justify-center px-5 sm:px-8 pb-12">
          <div className="w-full max-w-[400px] auth-form-enter">
            <div className="lg:hidden mb-6 flex items-center gap-3">
              <FoxAvatar size={44} />
              <p className="text-xs font-medium uppercase tracking-[0.14em] text-accent">{BRAND.tagline}</p>
            </div>
            <h1 className="text-2xl sm:text-[1.75rem] font-semibold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-8 text-sm text-muted text-center">{footer}</div>}
          </div>
        </div>
      </main>
    </div>
  );
}

export function GoogleButton({ onClick, disabled, label }: { onClick: () => void; disabled?: boolean; label: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="btn btn-secondary btn-lg w-full">
      <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden>
        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
      </svg>
      {label}
    </button>
  );
}

export function OrDivider() {
  return (
    <div className="relative my-6" role="separator">
      <div className="border-t border-line" />
      <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-bg px-3 text-xs text-muted">or</span>
    </div>
  );
}

export function FormError({ message }: { message: string }) {
  return (
    <div role="alert" className="mb-5 rounded-lg border border-danger/25 bg-danger/[0.06] px-3.5 py-2.5 text-sm text-danger">
      {message}
    </div>
  );
}

export function PasswordToggle({ shown, onToggle }: { shown: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      onClick={onToggle}
      className="absolute right-1.5 top-1/2 -translate-y-1/2 h-7 px-2 rounded-md text-xs font-medium text-muted hover:text-main hover:bg-surface-2"
      aria-label={shown ? 'Hide password' : 'Show password'}
    >
      {shown ? 'Hide' : 'Show'}
    </button>
  );
}
