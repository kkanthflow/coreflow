import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { ArrowRight, BellOff, Check, Clock, ExternalLink, Play, RotateCcw, X } from 'lucide-react';
import { useFox, DISMISSED, type FoxReminder } from './FoxProvider';
import FoxAvatar from './FoxAvatar';
import { FOX_THINKING } from '../../lib/mascot';
import { getPageHelp } from './pageHelp';

const HOUR = 60 * 60 * 1000;
const LAST_NUDGE_KEY = 'auvryn_fox_last_nudge';

function ReminderRow({ r, onDone }: { r: FoxReminder; onDone?: () => void }) {
  const { quietReminder } = useFox();
  const navigate = useNavigate();
  return (
    <li className="py-3 border-t border-line first:border-t-0">
      <p className="text-sm font-medium">{r.title}</p>
      <p className="text-xs text-muted truncate">{r.detail}</p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => {
            quietReminder(r.key, DISMISSED);
            navigate(r.to);
            onDone?.();
          }}
        >
          {r.actionLabel} <ArrowRight size={13} aria-hidden />
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => quietReminder(r.key, Date.now() + 3 * HOUR)}>
          <Clock size={13} aria-hidden /> Later
        </button>
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => quietReminder(r.key, DISMISSED)}>
          <BellOff size={13} aria-hidden /> Don’t remind me
        </button>
      </div>
    </li>
  );
}

/**
 * The fox's button in the top bar. Opens a panel with help for the current page, anything genuinely
 * waiting for the user, and the guided tour controls.
 */
export function FoxHelpButton() {
  const { prefs, reminders, nudgeable, startTour, helpOpen: open, setHelpOpen: setOpen } = useFox();
  const panelRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const help = getPageHelp(pathname);

  useEffect(() => setOpen(false), [pathname, setOpen]);
  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener('auvryn:open-fox-help', onOpen);
    return () => window.removeEventListener('auvryn:open-fox-help', onOpen);
  }, [setOpen]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !btnRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    panelRef.current?.querySelector<HTMLElement>('h2')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);

  const midTour = prefs.tourStatus === 'in_progress' || prefs.tourStatus === 'paused';
  const waiting = reminders.length;
  const fresh = nudgeable.length > 0;

  return (
    <div className="relative">
      <button
        ref={btnRef}
        type="button"
        data-tour="fox-help"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="fox-help-panel"
        aria-label={waiting ? `Help from the Auvryn fox, ${waiting} ${waiting === 1 ? 'thing' : 'things'} waiting for you` : 'Help from the Auvryn fox'}
        title="Help"
        className="relative w-9 h-9 rounded-full flex items-center justify-center hover:bg-surface-2 transition-colors"
      >
        <FoxAvatar size={28} className="transition-transform hover:scale-105" />
        {waiting > 0 && (
          <span
            aria-hidden
            className={`absolute top-0.5 right-0.5 w-2.5 h-2.5 rounded-full bg-accent ring-2 ring-surface ${fresh && !reduce ? 'animate-pulse' : ''}`}
          />
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            id="fox-help-panel"
            role="dialog"
            aria-label="Help"
            initial={reduce ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.18 }}
            style={{ transformOrigin: 'top right' }}
            className="fixed sm:absolute left-2 right-2 top-14 sm:left-auto sm:right-0 sm:top-11 sm:w-[380px] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border border-line bg-elevated text-main shadow-lg z-50"
          >
            <div className="p-4 flex items-start gap-3 border-b border-line bg-surface-2/50">
              <span className="shrink-0 w-12 h-12 rounded-xl bg-beige ring-1 ring-sand/50 overflow-hidden flex items-end justify-center pt-1" aria-hidden>
                <img
                  src={FOX_THINKING.src}
                  srcSet={FOX_THINKING.srcSet}
                  sizes="48px"
                  width={FOX_THINKING.width}
                  height={FOX_THINKING.height}
                  alt=""
                  draggable={false}
                  className="w-full h-full object-contain object-bottom select-none"
                />
              </span>
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-accent-text">Help · {help.title}</p>
                <h2 tabIndex={-1} className="text-sm font-semibold focus:outline-none">What can I help with?</h2>
              </div>
              <button type="button" className="btn btn-ghost btn-icon -mr-1 -mt-1" aria-label="Close help" onClick={() => setOpen(false)}>
                <X size={16} />
              </button>
            </div>

            <section className="p-4 border-b border-line" aria-labelledby="fox-page-help">
              <h3 id="fox-page-help" className="text-xs text-muted">On this page</h3>
              <p className="mt-1 text-sm leading-relaxed">{help.summary}</p>
              {help.tips.length > 0 && (
                <ul className="mt-2 space-y-1.5">
                  {help.tips.map((t) => (
                    <li key={t} className="flex items-start gap-2 text-sm text-muted">
                      <Check size={14} className="mt-0.5 shrink-0 text-accent-text" aria-hidden /> {t}
                    </li>
                  ))}
                </ul>
              )}
              {help.links && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {help.links.map((l) => (
                    <Link key={l.to} to={l.to} className="btn btn-secondary btn-sm">
                      {l.label}
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="p-4 border-b border-line" aria-labelledby="fox-waiting">
              <h3 id="fox-waiting" className="text-xs text-muted">Waiting for you</h3>
              {waiting === 0 ? (
                <p className="mt-1 text-sm text-muted">Nothing needs your attention right now.</p>
              ) : (
                <>
                  <ul className="mt-1">
                    {reminders.slice(0, 3).map((r) => (
                      <ReminderRow key={r.key} r={r} onDone={() => setOpen(false)} />
                    ))}
                  </ul>
                  {reminders.length > 3 && (
                    <p className="pt-2 text-xs text-muted">And {reminders.length - 3} more. The rest will be here when these are done.</p>
                  )}
                </>
              )}
            </section>

            <section className="p-4 flex flex-wrap items-center gap-2" aria-label="Guided tour and support">
              {midTour ? (
                <>
                  <button type="button" className="btn btn-primary btn-sm" onClick={() => { setOpen(false); startTour(prefs.tourStep); }}>
                    <Play size={13} aria-hidden /> Resume the tour
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setOpen(false); startTour(0); }}>
                    <RotateCcw size={13} aria-hidden /> Start over
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => { setOpen(false); startTour(0); }}>
                  {prefs.tourStatus === 'not_started' ? <Play size={13} aria-hidden /> : <RotateCcw size={13} aria-hidden />}
                  {prefs.tourStatus === 'not_started' ? 'Take the tour' : 'Replay the tour'}
                </button>
              )}
              <a href="/contact" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm ml-auto">
                Contact support <ExternalLink size={12} aria-hidden />
              </a>
            </section>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * A single, gentle nudge for the most important waiting item. Shown at most once per item: showing it
 * quiets that item for a day, and it hides itself after a short while. Never during the tour.
 */
export function FoxNudge() {
  const { nudgeable, reminders, quietReminder, tourOpen, ready, helpOpen } = useFox();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const reduce = useReducedMotion();
  const [current, setCurrent] = useState<FoxReminder | null>(null);
  const mountedAt = useRef(Date.now());
  /** One nudge at a time, and at most one every ten minutes. */
  const lastShown = useRef(Number(sessionStorage.getItem(LAST_NUDGE_KEY)) || 0);

  useEffect(() => {
    if (!ready || tourOpen || helpOpen || current) return;
    const next = nudgeable.find((r) => !(r.kind === 'approval' && pathname.startsWith('/workflows/approvals')) && !(r.kind === 'notification' && pathname === '/notifications') && !(r.kind === 'task' && pathname === '/tasks') && !(r.kind === 'setup' && (pathname === '/dashboard' || pathname.startsWith('/projects'))));
    if (!next) return;
    // Wait for the page to settle, and don't greet someone the moment the app opens.
    const now = Date.now();
    const delay = Math.max(0, mountedAt.current + 6000 - now, lastShown.current + 10 * 60_000 - now);
    const t = window.setTimeout(() => {
      lastShown.current = Date.now();
      try {
        sessionStorage.setItem(LAST_NUDGE_KEY, String(lastShown.current));
      } catch {
        /* ignore */
      }
      setCurrent(next);
      quietReminder(next.key, Date.now() + 24 * HOUR);
    }, delay);
    return () => window.clearTimeout(t);
  }, [ready, tourOpen, helpOpen, current, nudgeable, pathname, quietReminder]);

  // The item may stop being pending (e.g. the user read it elsewhere); then the nudge goes away.
  useEffect(() => {
    if (current && !reminders.some((r) => r.key === current.key)) setCurrent(null);
  }, [current, reminders]);

  useEffect(() => {
    if (!current) return;
    const t = window.setTimeout(() => setCurrent(null), 14000);
    return () => window.clearTimeout(t);
  }, [current]);

  // If the tour starts while a nudge is up, hide it without using it up: it can come back later.
  useEffect(() => {
    if (!(tourOpen || helpOpen) || !current) return;
    quietReminder(current.key, 0);
    lastShown.current = 0;
    setCurrent(null);
  }, [tourOpen, helpOpen, current, quietReminder]);

  return (
    <div className="fixed top-16 right-3 sm:right-5 z-40 w-[calc(100vw-1.5rem)] max-w-sm pointer-events-none" aria-live="polite">
      <AnimatePresence>
        {current && (
          <motion.div
            key={current.key}
            role="status"
            initial={reduce ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduce ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.22 }}
            className="pointer-events-auto rounded-xl border border-line bg-elevated text-main shadow-lg p-3.5 flex items-start gap-3"
          >
            <FoxAvatar size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{current.title}</p>
              <p className="text-xs text-muted truncate">{current.detail}</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => {
                    quietReminder(current.key, DISMISSED);
                    setCurrent(null);
                    navigate(current.to);
                  }}
                >
                  {current.actionLabel}
                </button>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  onClick={() => {
                    quietReminder(current.key, Date.now() + HOUR);
                    setCurrent(null);
                  }}
                >
                  In an hour
                </button>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-ghost btn-icon -mr-1 -mt-1"
              aria-label="Dismiss reminder"
              onClick={() => {
                quietReminder(current.key, DISMISSED);
                setCurrent(null);
              }}
            >
              <X size={15} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
