import { Search, Menu, ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { getRouteTrail } from '../lib/routeTitles';
import NotificationDropdown from './NotificationDropdown';
import ThemeToggle from './ThemeToggle';
import { FoxHelpButton } from './fox/FoxHelp';

interface TopbarProps {
  title: string;
  onOpenCommandPalette: () => void;
  onOpenMobileNav: () => void;
  mobileNavOpen: boolean;
}

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

export default function Topbar({ title, onOpenCommandPalette, onOpenMobileNav, mobileNavOpen }: TopbarProps) {
  return (
    <header className="h-14 shrink-0 border-b border-line bg-bg px-3 sm:px-5 lg:px-8 flex items-center gap-3 z-30">
      <button
        type="button"
        onClick={onOpenMobileNav}
        className="btn btn-ghost btn-icon lg:hidden -ml-1"
        aria-label="Open navigation"
        aria-controls="app-sidebar"
        aria-expanded={mobileNavOpen}
      >
        <Menu size={18} />
      </button>

      <Breadcrumbs fallback={title} />

      <div className="flex-1" />

      <button
        type="button"
        data-tour="search-trigger"
        onClick={onOpenCommandPalette}
        className="hidden md:flex items-center gap-2 h-9 w-64 lg:w-80 rounded-lg border border-line bg-elevated px-3 text-sm text-muted shadow-xs hover:border-line-strong hover:text-main transition-colors"
      >
        <Search size={14} aria-hidden />
        <span className="flex-1 text-left">Search or jump to…</span>
        <kbd className="kbd">{isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>

      <div className="flex items-center gap-0.5 pl-1 md:pl-2 md:ml-1 md:border-l md:border-line">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="btn btn-ghost btn-icon md:hidden"
          aria-label="Search"
        >
          <Search size={16} />
        </button>
        <ThemeToggle />
        <NotificationDropdown />
        <FoxHelpButton />
      </div>
    </header>
  );
}

/** Where you are: section links, then the current page. Phones show only the current page. */
function Breadcrumbs({ fallback }: { fallback: string }) {
  const { pathname } = useLocation();
  const trail = getRouteTrail(pathname);
  const items = trail.length ? trail : [{ title: fallback, to: pathname }];
  return (
    <nav aria-label="Breadcrumb" className="min-w-0">
      <ol className="flex items-center gap-1 text-sm min-w-0">
        {items.map((t, i) => {
          const last = i === items.length - 1;
          return (
            <li key={t.to + i} className={`flex items-center gap-1 min-w-0 ${last ? '' : 'hidden sm:flex'}`}>
              {i > 0 && <ChevronRight size={13} className={`text-faint shrink-0 ${last ? "hidden sm:block" : ""}`} aria-hidden />}
              {last ? (
                <span aria-current="page" className="font-medium text-main truncate">{t.title}</span>
              ) : (
                <Link to={t.to} className="text-muted hover:text-main truncate transition-colors">{t.title}</Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
