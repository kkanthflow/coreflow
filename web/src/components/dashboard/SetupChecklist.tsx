import { Link } from 'react-router-dom';
import { motion, useReducedMotion } from 'motion/react';
import { Check, ArrowRight, X } from 'lucide-react';
import FoxAvatar from '../fox/FoxAvatar';
import { useFox } from '../fox/FoxProvider';

export interface SetupItem {
  key: string;
  title: string;
  body: string;
  done: boolean;
  to?: string;
  onClick?: () => void;
  action: string;
}

/**
 * Getting started, worked out from what the workspace already contains — nothing is ticked by hand.
 * Hidden once everything's done, or when the person hides it (kept in their fox preferences).
 */
export default function SetupChecklist({ items }: { items: SetupItem[] }) {
  const { prefs, ready, hideSetup } = useFox();
  const reduce = useReducedMotion();
  const done = items.filter((i) => i.done).length;
  if (!ready || prefs.setupHidden || items.length === 0 || done === items.length) return null;

  const pct = done / items.length;
  const R = 22;
  const C = 2 * Math.PI * R;
  const next = items.find((i) => !i.done);

  return (
    <section aria-labelledby="setup-h" className="card overflow-hidden">
      <div className="grid lg:grid-cols-[minmax(0,280px)_minmax(0,1fr)]">
        <div className="relative p-5 lg:p-6 bg-surface-2/60 border-b lg:border-b-0 lg:border-r border-line">
          <button
            type="button"
            onClick={() => hideSetup(true)}
            className="btn btn-ghost btn-icon btn-sm absolute top-2 right-2 lg:hidden"
            aria-label="Hide the getting-started checklist"
          >
            <X size={14} />
          </button>
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 shrink-0">
              <svg viewBox="0 0 56 56" className="w-14 h-14 -rotate-90" aria-hidden>
                <circle cx="28" cy="28" r={R} fill="none" strokeWidth="4" className="stroke-line" />
                <motion.circle
                  cx="28"
                  cy="28"
                  r={R}
                  fill="none"
                  strokeWidth="4"
                  strokeLinecap="round"
                  className="stroke-accent"
                  strokeDasharray={C}
                  initial={reduce ? false : { strokeDashoffset: C }}
                  animate={{ strokeDashoffset: C * (1 - pct) }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center">
                <FoxAvatar size={36} className="ring-0" />
              </span>
            </div>
            <div className="min-w-0">
              <h2 id="setup-h" className="text-sm font-semibold text-main">Getting started</h2>
              <p className="text-xs text-muted tabular-nums">
                {done} of {items.length} done
              </p>
            </div>
          </div>
          {next && (
            <p className="mt-4 text-sm text-main leading-snug">
              <span className="text-muted">Next up: </span>
              {next.title.toLowerCase()}.
            </p>
          )}
          <button
            type="button"
            onClick={() => hideSetup(true)}
            className="hidden lg:inline-flex mt-4 text-xs text-muted hover:text-main underline underline-offset-2"
          >
            Hide this checklist
          </button>
        </div>

        <ol className="grid sm:grid-cols-2 2xl:grid-cols-3">
          {items.map((it, i) => {
            const content = (
              <>
                <motion.span
                  initial={reduce ? false : { scale: 0.6, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1 + i * 0.05, type: 'spring', stiffness: 400, damping: 22 }}
                  className={`mt-0.5 w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
 it.done ? 'bg-accent text-accent-fg' : 'border border-line-strong text-transparent'
                  }`}
                  aria-hidden
                >
                  <Check size={12} strokeWidth={3} />
                </motion.span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-medium ${it.done ? 'text-muted line-through decoration-line-strong' : 'text-main'}`}>
                    {it.title}
                    <span className="sr-only">{it.done ? ' — done' : ' — not done yet'}</span>
                  </span>
                  <span className="block text-xs text-muted mt-0.5">{it.body}</span>
                  {!it.done && (
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-accent">
                      {it.action}
                      <ArrowRight size={12} className="transition-transform group-hover:translate-x-0.5" aria-hidden />
                    </span>
                  )}
                </span>
              </>
            );
            const cls = 'group flex gap-3 h-full p-4 lg:p-5 border-b sm:border-r border-line text-left w-full';
            return (
              <li key={it.key} className="contents">
                {it.done ? (
                  <div className={cls}>{content}</div>
                ) : it.to ? (
                  <Link to={it.to} className={`${cls} hover:bg-surface-2/60 transition-colors`}>
                    {content}
                  </Link>
                ) : (
                  <button type="button" onClick={it.onClick} className={`${cls} hover:bg-surface-2/60 transition-colors`}>
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
