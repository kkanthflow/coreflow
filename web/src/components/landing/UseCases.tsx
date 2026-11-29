import { useRef, useState, type KeyboardEvent } from 'react';
import { Check } from 'lucide-react';
import { FREELANCER_PLANS, ORGANIZATION_PLANS, type PlanDetail } from '../../lib/plans';

/** Who Auvryn is set up for, with the plans that fit each case (read from the real plan list). */
const CASES: { id: string; label: string; heading: string; body: string; points: string[]; plans: PlanDetail[] }[] = [
  {
    id: 'freelancer',
    label: 'Freelancer',
    heading: 'One person, several clients, no disputes about scope.',
    body: 'Each client gets a portal for their project. Changes are priced before you do them, and invoices follow the approved scope.',
    points: ['A client portal for every project', 'Change requests with cost and schedule impact', 'Invoices with your GST details', 'Payment proofs you confirm before marking paid'],
    plans: FREELANCER_PLANS,
  },
  {
    id: 'studio',
    label: 'Studio',
    heading: 'A small team sharing projects, tasks and meetings.',
    body: 'Invite your team, give each person a role, and keep client work, internal tasks and calls in one place.',
    points: ['Roles and permissions per member', 'Shared task boards and meetings', 'Encrypted team chat', 'The same client portal on every project'],
    plans: ORGANIZATION_PLANS.slice(0, 2),
  },
  {
    id: 'agency',
    label: 'Agency',
    heading: 'Departments, leadership and oversight across every project.',
    body: 'Create the departments you actually have. Leadership sees across all of them; everyone else works inside their own.',
    points: ['Departments you define yourself', 'More than one owner in leadership', 'Project oversight across departments', 'An audit log of changes'],
    plans: ORGANIZATION_PLANS.slice(1),
  },
];

export default function UseCases() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKey = (e: KeyboardEvent) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (active + dir + CASES.length) % CASES.length;
    setActive(next);
    tabs.current[next]?.focus();
  };

  return (
    <div>
      <div role="tablist" aria-label="Who Auvryn is for" className="inline-flex p-1 rounded-lg border border-line bg-surface-2" onKeyDown={onKey}>
        {CASES.map((c, i) => (
          <button
            key={c.id}
            ref={(el) => { tabs.current[i] = el; }}
            type="button"
            role="tab"
            id={`case-tab-${c.id}`}
            aria-selected={i === active}
            aria-controls={`case-panel-${c.id}`}
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            className={`h-9 px-4 rounded-md text-sm transition-colors ${i === active ? 'bg-surface text-main font-medium shadow-xs' : 'text-muted hover:text-main'}`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {CASES.map((c, i) => (
        <div
          key={c.id}
          role="tabpanel"
          id={`case-panel-${c.id}`}
          aria-labelledby={`case-tab-${c.id}`}
          hidden={i !== active}
          className={i === active ? 'mt-8 grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-8 lg:gap-12' : 'hidden'}
        >
          <div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold tracking-[-0.01em] leading-snug">{c.heading}</h3>
            <p className="mt-3 text-muted leading-relaxed max-w-xl">{c.body}</p>
            <ul className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
              {c.points.map((p) => (
                <li key={p} className="flex items-start gap-2.5 text-sm">
                  <Check size={16} className="mt-0.5 text-accent shrink-0" aria-hidden /> {p}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-xl border border-line bg-surface p-5">
            <p className="text-xs text-muted">Plans that fit</p>
            <ul className="mt-2">
              {c.plans.map((p) => (
                <li key={p.tier} className="py-3 border-t border-line first:border-t-0 flex items-baseline justify-between gap-4">
                  <span className="min-w-0">
                    <span className="block text-sm font-medium">{p.name}</span>
                    <span className="block text-xs text-muted">{p.tagline}</span>
                  </span>
                  <span className="text-sm tabular-nums whitespace-nowrap">
                    {p.priceMonthly === 0 ? 'Free' : <>₹{p.priceMonthly}<span className="text-muted"> / mo</span></>}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      ))}
    </div>
  );
}
