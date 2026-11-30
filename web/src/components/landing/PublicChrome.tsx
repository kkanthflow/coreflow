import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import AuvrynLogo from '../AuvrynLogo';
import ThemeToggle from '../ThemeToggle';
import { useAuth } from '../../hooks/useAuth';
import { BRAND } from '../../brand';

const LINKS = [
  { to: '/#record', label: 'How it works' },
  { to: '/#clients', label: 'Client portal' },
  { to: '/#automation', label: 'Automation' },
  { to: '/#teams', label: 'Teams' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/contact', label: 'Contact' },
];

export function PublicHeader() {
  const { session } = useAuth();
  const signedIn = Boolean(session?.user?.id);
  const [open, setOpen] = useState(false);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.pathname, location.hash]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-bg/90 backdrop-blur-sm">
      <div className="max-w-[1600px] mx-auto h-16 px-5 sm:px-8 lg:px-12 2xl:px-16 flex items-center gap-8">
        <Link to="/" className="flex items-center gap-2.5 shrink-0" aria-label={`${BRAND.productName} home`}>
          <AuvrynLogo size={22} />
          <span className="text-base font-semibold tracking-tight">{BRAND.productName}</span>
        </Link>

        <nav aria-label="Site" className="hidden lg:flex items-center gap-6 text-sm whitespace-nowrap">
          {LINKS.map((l) =>
            l.to.startsWith('/#') ? (
              <a key={l.to} href={l.to} className="text-muted hover:text-main transition-colors">{l.label}</a>
            ) : (
              <NavLink
                key={l.to}
                to={l.to}
                className={({ isActive }) => `transition-colors ${isActive ? 'text-main font-medium' : 'text-muted hover:text-main'}`}
              >
                {l.label}
              </NavLink>
            )
          )}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {/* 44px touch targets on phones and tablets; the compact size returns with the desktop nav */}
          <ThemeToggle className="max-lg:h-11 max-lg:w-11" />
          {signedIn ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">Open workspace</Link>
          ) : (
            <>
              <Link to="/login" className="hidden sm:inline-flex btn btn-ghost btn-sm text-main">Sign in</Link>
              <Link to="/register" className="hidden sm:inline-flex btn btn-primary btn-sm">Get started</Link>
            </>
          )}
          <button
            type="button"
            className="btn btn-ghost btn-icon h-11 w-11 lg:hidden"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="public-mobile-nav"
            aria-label={open ? 'Close menu' : 'Open menu'}
          >
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="public-mobile-nav" aria-label="Site" className="lg:hidden border-t border-line bg-bg px-5 py-3">
          <ul className="space-y-1">
            {LINKS.map((l) => (
              <li key={l.to}>
                <a href={l.to} className="block py-2 text-sm text-main">{l.label}</a>
              </li>
            ))}
          </ul>
          {!signedIn && (
            <div className="grid grid-cols-2 gap-2 pt-3 mt-2 border-t border-line">
              <Link to="/login" className="btn btn-secondary">Sign in</Link>
              <Link to="/register" className="btn btn-primary">Get started</Link>
            </div>
          )}
        </nav>
      )}
    </header>
  );
}

const FOOTER_GROUPS: { title: string; links: { to: string; label: string }[] }[] = [
  {
    title: 'Product',
    links: [
      { to: '/#record', label: 'How it works' },
      { to: '/#clients', label: 'Client portal' },
      { to: '/#automation', label: 'Workflow automation' },
      { to: '/#teams', label: 'Teams' },
      { to: '/#use-cases', label: 'Who it is for' },
      { to: '/pricing', label: 'Pricing' },
    ],
  },
  {
    title: 'Get started',
    links: [
      { to: '/register', label: 'Create an account' },
      { to: '/login', label: 'Sign in' },
      { to: '/#faq', label: 'Questions' },
      { to: '/contact', label: 'Contact' },
    ],
  },
  {
    title: 'Legal',
    links: [
      { to: '/privacy', label: 'Privacy' },
      { to: '/terms', label: 'Terms' },
    ],
  },
];

export function PublicFooter() {
  return (
    <footer className="border-t border-line bg-surface">
      <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 pt-14 pb-8">
        <div className="grid grid-cols-2 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))] gap-x-8 gap-y-10">
          <div className="col-span-2 md:col-span-1 max-w-xs">
            <Link to="/" className="inline-flex items-center gap-2.5" aria-label={`${BRAND.productName} home`}>
              <AuvrynLogo size={20} />
              <span className="text-base font-semibold tracking-tight">{BRAND.productName}</span>
            </Link>
            <p className="mt-4 font-display text-xl leading-snug">Client work, kept on the record.</p>
            <p className="mt-2 text-sm text-muted">{BRAND.tagline}</p>
          </div>
          {FOOTER_GROUPS.map((g) => (
            <nav key={g.title} aria-label={g.title}>
              <p className="text-xs text-muted">{g.title}</p>
              <ul className="mt-3 space-y-2 text-sm">
                {g.links.map((l) => (
                  <li key={l.to}>
                    {l.to.startsWith('/#') ? (
                      <a href={l.to} className="text-main hover:text-accent-text transition-colors">{l.label}</a>
                    ) : (
                      <Link to={l.to} className="text-main hover:text-accent-text transition-colors">{l.label}</Link>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="mt-12 pt-6 border-t border-line flex flex-col sm:flex-row gap-2 justify-between text-xs text-muted">
          <span>{BRAND.productName} by {BRAND.company} · © {new Date().getFullYear()}</span>
          <span>Prices in Indian rupees</span>
        </div>
      </div>
    </footer>
  );
}
