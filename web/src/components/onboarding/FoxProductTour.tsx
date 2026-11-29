import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ArrowLeft, ArrowRight, X } from 'lucide-react';
import { useFox } from '../fox/FoxProvider';
import { FOX_THINKING } from '../../lib/mascot';
import { useAuth } from '../../hooks/useAuth';

/** Kept for older callers; the tour now lives in FoxProvider and stores its state in user preferences. */
export const FOX_TOUR_STORAGE_KEY = 'auvryn_fox_tour_v1_completed';
export function openFoxTour() {
  window.dispatchEvent(new CustomEvent('auvryn:open-fox-tour'));
}

interface TourStep {
  id: string;
  title: string;
  body: string;
  /** Steps whose target isn't on the page (e.g. the role can't open that area) are left out. */
  target?: string;
}

const STEPS: TourStep[] = [
  { id: 'welcome', title: 'Hi, I’m the Auvryn fox', body: 'I’ll show you around in under a minute. You can go back, skip, or pick this up later from my button in the top bar.' },
  { id: 'nav', target: '#app-sidebar nav[aria-label="Main navigation"]', title: 'Everything starts in the sidebar', body: 'It lists the areas your role can open, grouped by what they’re for. If something’s missing, your role doesn’t include it.' },
  { id: 'projects', target: '#app-sidebar a[href="/projects"]', title: 'Projects', body: 'Each project keeps its scope, milestones, tasks and change requests together — and the client can follow it in their own portal.' },
  { id: 'tasks', target: '#app-sidebar a[href="/tasks"]', title: 'Tasks', body: 'Your work as a board or a list, with assignees, priorities and due dates. I’ll remind you when one of yours is due.' },
  { id: 'chat', target: '#app-sidebar a[href="/chat"]', title: 'Chat and meetings', body: 'Encrypted channels and direct messages, plus video meetings you join in the browser.' },
  { id: 'workflows', target: '#app-sidebar a[href="/workflows"]', title: 'Workflows', body: 'Rules that run on their own: when something happens, check conditions, then act — assign a task, ask for approval, send a notification. No AI model, no API keys.' },
  { id: 'invoices', target: '#app-sidebar a[href="/invoices"]', title: 'Invoices', body: 'Branded invoices with your GST details. Clients can upload payment proof for you to confirm.' },
  { id: 'search', target: '[data-tour="search-trigger"]', title: 'Search or jump anywhere', body: 'Press Ctrl K (⌘ K on a Mac) from any page to find a project or go straight to a screen.' },
  { id: 'fox', target: '[data-tour="fox-help"]', title: 'I live up here', body: 'Open me for help with the page you’re on, things waiting for you, or to replay this tour.' },
  { id: 'done', title: 'That’s the tour', body: 'You’re set. If you miss a notification or a task falls due, I’ll mention it — quietly, and only once.' },
];

/** Card widths: compact beside a highlighted element, wider for the welcome and closing steps. */
const CARD_W = 380;
const CARD_W_WIDE = 540;

function visibleRect(el: Element | null): DOMRect | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0 || r.right <= 0 || r.left >= window.innerWidth || r.bottom <= 0 || r.top >= window.innerHeight) return null;
  return r;
}

export default function FoxProductTour() {
  const { tourOpen, prefs, setTourProgress, closeTour } = useFox();
  const { fullName } = useAuth() as { fullName?: string | null };
  const reduce = useReducedMotion();
  const cardRef = useRef<HTMLDivElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [vw, setVw] = useState(() => window.innerWidth);
  const [vh, setVh] = useState(() => window.innerHeight);

  // Decide which steps apply once, when the tour opens.
  const steps = useMemo(
    () => (tourOpen ? STEPS.filter((s) => !s.target || document.querySelector(s.target)) : STEPS),
    [tourOpen]
  );
  const [idx, setIdx] = useState(0);
  useEffect(() => {
    if (tourOpen) setIdx(Math.min(prefs.tourStep, steps.length - 1));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tourOpen]);

  const step = steps[idx] || steps[0];
  const last = idx === steps.length - 1;

  const measure = useCallback(() => {
    setVw(window.innerWidth);
    setVh(window.innerHeight);
    setRect(step.target ? visibleRect(document.querySelector(step.target)) : null);
  }, [step.target]);

  useLayoutEffect(() => {
    if (!tourOpen) return;
    const el = step.target ? document.querySelector(step.target) : null;
    if (el && !visibleRect(el)) el.scrollIntoView({ block: 'center' });
    measure();
  }, [tourOpen, step, measure]);

  useEffect(() => {
    if (!tourOpen) return;
    window.addEventListener('resize', measure);
    window.addEventListener('scroll', measure, true);
    return () => {
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', measure, true);
    };
  }, [tourOpen, measure]);

  // Keyboard: Escape pauses (resume later), arrows move between steps. Focus stays inside the card.
  const go = useCallback(
    (next: number) => {
      setIdx(next);
      setTourProgress('in_progress', next);
    },
    [setTourProgress]
  );
  useEffect(() => {
    if (!tourOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeTour('paused', idx);
      else if (e.key === 'ArrowRight' && !last) go(idx + 1);
      else if (e.key === 'ArrowLeft' && idx > 0) go(idx - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourOpen, idx, last, go, closeTour]);

  useEffect(() => {
    // Focus the main action so Enter moves on; the dialog is labelled by its title.
    if (tourOpen) cardRef.current?.querySelector<HTMLElement>('[data-tour-primary]')?.focus();
  }, [tourOpen, idx]);

  if (!tourOpen) return null;

  // The welcome and closing steps point at nothing: they get a wider card with the fox on a stage.
  const wide = !step.target;
  const cardW = wide ? CARD_W_WIDE : CARD_W;

  // Place the card beside the highlighted element, or as a bottom sheet on small screens.
  const mobile = vw < 640;
  const pos: { left: number; top: number } | null = (() => {
    if (mobile) return null;
    const cardH = cardRef.current?.offsetHeight || 280;
    const clampY = (y: number) => Math.max(16, Math.min(y, vh - cardH - 16));
    const clampX = (x: number) => Math.max(16, Math.min(x, vw - cardW - 16));
    if (!rect) return { left: clampX(vw / 2 - cardW / 2), top: clampY(vh / 2 - cardH / 2) };
    if (rect.right + cardW + 32 < vw && rect.left < vw / 3) return { left: rect.right + 20, top: clampY(rect.top - 24) };
    return { left: clampX(rect.right - cardW), top: clampY(rect.bottom + 14) };
  })();

  const firstName = (fullName || '').trim().split(/\s+/)[0];
  const title = step.id === 'welcome' && firstName ? `Hi ${firstName}, I’m the Auvryn fox` : step.title;
  const t = reduce ? { duration: 0 } : { duration: 0.32, ease: [0.2, 0.8, 0.2, 1] as const };
  const pct = Math.round(((idx + 1) / steps.length) * 100);

  const fox = (
    <motion.img
      key={`fox-${step.id}`}
      src={FOX_THINKING.src}
      srcSet={FOX_THINKING.srcSet}
      sizes={wide ? '200px' : '80px'}
      width={FOX_THINKING.width}
      height={FOX_THINKING.height}
      alt=""
      draggable={false}
      initial={reduce ? false : { opacity: 0, y: 10, rotate: -4 }}
      animate={{ opacity: 1, y: 0, rotate: 0 }}
      transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 20 }}
      className="block w-full h-full object-contain object-bottom select-none pointer-events-none"
    />
  );

  return (
    <div className="fixed inset-0 z-[100]" role="presentation">
      {/* Dim everything except the highlighted element */}
      {rect ? (
        <motion.div
          aria-hidden
          initial={false}
          animate={{ left: rect.left - 6, top: rect.top - 6, width: rect.width + 12, height: rect.height + 12 }}
          transition={t}
          className="absolute rounded-xl ring-2 ring-ember ring-offset-2 ring-offset-transparent shadow-[0_0_0_9999px_rgba(16,20,18,0.58)] pointer-events-none"
        />
      ) : (
        <div aria-hidden className="absolute inset-0 bg-scrim/60 backdrop-blur-[2px]" />
      )}

      <motion.div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="fox-tour-title"
        aria-describedby="fox-tour-body"
        initial={reduce ? false : { opacity: 0, y: 12 }}
        animate={pos ? { opacity: 1, y: 0, left: pos.left, top: pos.top } : { opacity: 1, y: 0 }}
        transition={t}
        style={pos ? { width: cardW } : undefined}
        className={`absolute overflow-x-hidden rounded-2xl border border-line bg-elevated text-main shadow-lg max-h-[calc(100dvh-1.5rem)] overflow-y-auto ${
          mobile ? 'left-3 right-3 bottom-3' : ''
        }`}
      >
        {/* Progress: a thin green rule across the top of the card */}
        <div className="h-1 bg-surface-3" aria-hidden>
          <motion.div className="h-full bg-ember" initial={false} animate={{ width: `${pct}%` }} transition={t} />
        </div>

        <div className={wide && !mobile ? 'grid grid-cols-[11rem_minmax(0,1fr)]' : ''}>
          {/* Wide steps: the fox sits on a beige stage beside the words */}
          {wide && !mobile && (
            <div className="relative bg-beige/70 dark:bg-surface-3 border-r border-line flex items-end justify-center px-3 pt-6">
              <span aria-hidden className="absolute bottom-3 left-1/2 -translate-x-1/2 w-28 h-3 rounded-[50%] bg-umber/15 blur-sm" />
              <div className="relative w-full h-48">{fox}</div>
            </div>
          )}

          <div className="min-w-0">
            <div className="flex items-start gap-3 p-5 pb-3">
              {(!wide || mobile) && (
                <span className="shrink-0 w-14 h-14 rounded-xl bg-beige ring-1 ring-sand/50 overflow-hidden flex items-end justify-center pt-1" aria-hidden>
                  {fox}
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="eyebrow text-accent-text tabular-nums">
                  {step.id === 'welcome' ? 'Welcome tour' : step.id === 'done' ? 'All set' : `Step ${idx + 1} of ${steps.length}`}
                </p>
                <h2 id="fox-tour-title" className={`mt-1 font-semibold leading-snug tracking-tight ${wide ? 'text-xl font-display' : 'text-base'}`}>
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => closeTour('paused', idx)}
                className="btn btn-ghost btn-icon -mr-1.5 -mt-1"
                aria-label="Pause the tour"
                title="Pause — resume later from the fox button"
              >
                <X size={16} />
              </button>
            </div>

            <p id="fox-tour-body" className="px-5 text-sm text-muted leading-relaxed">
              {step.body}
              {step.target?.startsWith('#app-sidebar') && !rect && (
                <span className="block mt-2 rounded-lg bg-brand-soft px-3 py-2 text-main">
                  On this screen size the sidebar is tucked away — open it with the menu button at the top left.
                </span>
              )}
            </p>

            <div className="px-5 pt-4 flex items-center gap-1" aria-hidden>
              {steps.map((s, i) => (
                <span
                  key={s.id}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === idx ? 'w-6 bg-accent' : i < idx ? 'w-1.5 bg-ember/60' : 'w-1.5 bg-line-strong'
                  }`}
                />
              ))}
              <span className="ml-auto text-2xs text-faint tabular-nums">
                {idx + 1}/{steps.length}
              </span>
            </div>

            <div className="mt-4 px-5 py-3.5 border-t border-line bg-surface-2/50 flex items-center justify-between gap-2">
              {last ? (
                <span />
              ) : (
                <button type="button" onClick={() => closeTour('skipped', idx)} className="btn btn-ghost btn-sm text-muted">
                  Skip tour
                </button>
              )}
              <div className="flex items-center gap-2">
                {idx > 0 && (
                  <button type="button" onClick={() => go(idx - 1)} className="btn btn-secondary btn-sm">
                    <ArrowLeft size={14} aria-hidden /> Back
                  </button>
                )}
                <button
                  type="button"
                  data-tour-primary
                  onClick={() => (last ? closeTour('completed', 0) : go(idx + 1))}
                  className="btn btn-primary btn-sm"
                >
                  {last ? 'Finish' : idx === 0 ? 'Show me around' : 'Next'}
                  {!last && <ArrowRight size={14} aria-hidden />}
                </button>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
