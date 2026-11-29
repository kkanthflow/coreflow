import { useState, useEffect, useCallback } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import Sidebar from './Sidebar';
import Topbar from './Topbar';
import CommandPalette from './CommandPalette';
import { getRouteTitle } from '../lib/routeTitles';
import { BRAND } from '../brand';
import { FoxProvider } from './fox/FoxProvider';
import { FoxNudge } from './fox/FoxHelp';
import FoxProductTour from './onboarding/FoxProductTour';

export default function AppShell() {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();
  const reduce = useReducedMotion();
  const title = getRouteTitle(location.pathname);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    document.title = title === BRAND.productName ? BRAND.productName : `${title} · ${BRAND.productName}`;
  }, [title]);

  // Signed-in screens are private: keep them out of search results.
  useEffect(() => {
    let el = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!el) {
      el = document.createElement('meta');
      el.name = 'robots';
      document.head.appendChild(el);
    }
    el.content = 'noindex, nofollow';
  }, []);

  const closeMobileNav = useCallback(() => setMobileNavOpen(false), []);

  const isInvoiceStudio =
    location.pathname.startsWith('/invoices/new') ||
    (location.pathname.startsWith('/invoices/') && location.pathname.endsWith('/edit'));
  // Split-pane screens manage their own padding and scrolling
  const isFullBleed =
    isInvoiceStudio || location.pathname === '/chat' || location.pathname.startsWith('/chat/') || location.pathname === '/employees';

  return (
    <FoxProvider>
    <div className="flex h-[100dvh] w-full bg-bg text-main overflow-hidden">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[60] btn btn-secondary"
      >
        Skip to content
      </a>

      <Sidebar mobileOpen={mobileNavOpen} onMobileClose={closeMobileNav} />

      <div className="flex-1 min-w-0 flex flex-col h-full">
        <Topbar
          title={title}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          mobileNavOpen={mobileNavOpen}
        />
        <main
          id="main"
          tabIndex={-1}
          className={`relative flex-1 min-h-0 focus:outline-none ${isFullBleed ? 'overflow-hidden' : 'overflow-y-auto overflow-x-hidden'}`}
        >
          {/* A short sweep along the top edge marks the move to a new screen */}
          {!reduce && <span key={`sweep-${location.pathname}`} aria-hidden className="route-sweep" />}
          <motion.div
            key={location.pathname}
            initial={reduce ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
            className={`w-full h-full flex flex-col [&>*]:w-full [&>*]:min-w-0 ${
 isFullBleed ? '' : 'max-w-[1440px] mx-auto px-4 py-5 sm:px-6 sm:py-6 lg:px-8 lg:py-7'
            }`}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
      <FoxNudge />
      <FoxProductTour />
    </div>
    </FoxProvider>
  );
}
