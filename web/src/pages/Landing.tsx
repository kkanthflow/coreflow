import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, Check } from 'lucide-react';
import { BRAND } from '../brand';
import { useAuth } from '../hooks/useAuth';
import { PublicHeader, PublicFooter } from '../components/landing/PublicChrome';
import HeroStage from '../components/landing/HeroStage';
import WorkflowDemo from '../components/landing/WorkflowDemo';
import ClientPortalPreview from '../components/landing/ClientPortalPreview';
import OrgStructure from '../components/landing/OrgStructure';
import EverydayBento from '../components/landing/EverydayBento';
import UseCases from '../components/landing/UseCases';
import Faq from '../components/landing/Faq';
import { ORGANIZATION_PLANS, FREELANCER_PLANS, type PlanDetail } from '../lib/plans';
import { formatCurrency } from '../lib/currency';
import { usePageMeta } from '../lib/usePageMeta';
import { FOX_PRESENTING } from '../lib/mascot';

const LEAKS = [
  {
    usually: 'Extra work gets agreed in a chat thread, and nobody prices it.',
    record: 'Change requests',
    detail: 'Each change carries its cost, schedule and scope impact. The client approves or declines it in their portal, and the project value and delivery date update with the reason attached.',
  },
  {
    usually: 'A deadline slips and it’s unclear whether you or the client held it up.',
    record: 'Responsibility clock',
    detail: 'The project always shows who it is waiting on — your team or the client — what for, and for how long.',
  },
  {
    usually: 'Proof of what was delivered is spread across email, drives and memory.',
    record: 'Evidence and receipts',
    detail: 'Completed tasks, milestones, evidence files and receipts sit on the project. At handover the client signs final acceptance and the record is sealed.',
  },
  {
    usually: 'Payment confirmations arrive as screenshots, and invoices drift from the real scope.',
    record: 'Invoices and payment proofs',
    detail: 'Invoices are raised in the same workspace. Clients upload a payment receipt, and your team verifies it before the invoice is marked paid.',
  },
];

const CLIENT_CAN = [
  'Follow milestones and progress against the agreed deliverables',
  'Propose change requests, and approve or decline yours',
  'See their invoices and upload payment proof',
  'Sign final acceptance at handover',
];

const ORG_POINTS = [
  ['Leadership', 'More than one owner can lead. Leadership sees across every department and project.'],
  ['Roles and permissions', 'Job titles are separate from access, so a title never grants more than its role allows.'],
  ['Project oversight', 'One view of every project with its department, owner and progress.'],
  ['Audit log', 'A record of who changed what across the organisation.'],
] as const;

const H2 = 'font-display text-3xl sm:text-4xl font-semibold tracking-[-0.01em] leading-tight';
/** Wide, edge-aware container: content uses the screen up to 1600px, with generous but not wasteful gutters. */
const WRAP = 'max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16';
/** Puts the ledger's margin line just left of the content column. */
const RULED = 'ledger-ruled absolute inset-0 [--margin-x:max(0.75rem,calc(50%-49rem))]';

function PlanLine({ plan }: { plan: PlanDetail }) {
  return (
    <li className="flex items-baseline justify-between gap-4 py-3 border-t border-line first:border-t-0">
      <span className="min-w-0">
        <span className="text-sm font-medium text-main">{plan.name}</span>
        <span className="block text-xs text-muted truncate">
          {plan.limits.seats.replace(/^Maximum /i, 'Up to ')} · {plan.limits.projects.replace(/^Maximum /i, 'up to ')}
        </span>
      </span>
      <span className="text-sm text-main tabular-nums whitespace-nowrap">
        {plan.priceMonthly === 0 ? 'Free' : <>{formatCurrency(plan.priceMonthly, 'INR').replace(/\.00$/, '')}<span className="text-muted"> / mo</span></>}
      </span>
    </li>
  );
}

/** Below-the-fold blocks ease in once as they enter the viewport. Nothing already on screen is hidden. */
function useReveal() {
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) {
          if (!en.isIntersecting) continue;
          (en.target as HTMLElement).dataset.reveal = 'shown';
          io.unobserve(en.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px' }
    );
    for (const el of Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'))) {
      if (el.getBoundingClientRect().top > window.innerHeight) {
        el.dataset.reveal = 'pending';
        io.observe(el);
      }
    }
    return () => io.disconnect();
  }, []);
}

export default function Landing() {
  // Keep in step with the <title> and description in index.html, which crawlers read before this runs.
  usePageMeta({ title: 'Auvryn — client portal, change requests and GST invoices', description: 'Auvryn keeps every client project on the record: agreed scope, approved changes, proof of delivery and GST invoices, with a client portal. Free to start.', path: '/' });
  const { session } = useAuth();
  const signedIn = Boolean(session?.user?.id);
  const { hash } = useLocation();
  useReveal();

  // Section links ("/#record") can arrive after a route change, when the browser's own anchor jump has already passed.
  useEffect(() => {
    if (!hash) return;
    const el = document.getElementById(hash.slice(1));
    if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
  }, [hash]);

  return (
    <div className="min-h-screen bg-bg text-main">
      <PublicHeader />

      <main>
        {/* Hero: the claim, then the record that backs it, laid on ruled ledger paper */}
        <section className="relative overflow-hidden">
          <div aria-hidden className={RULED} />
          {/* A warm beige wash behind the fox and the record: brand warmth, not decoration */}
          <div aria-hidden className="pointer-events-none absolute -right-[12rem] -top-24 w-[52rem] h-[52rem] max-w-[100vw] rounded-full bg-beige/45 dark:bg-ember/[0.07] blur-3xl" />
          <div className={`relative ${WRAP} pt-10 sm:pt-14 xl:pt-20 2xl:pt-24 pb-16 xl:pb-20 grid grid-cols-1 xl:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] gap-10 xl:gap-12 items-center`}>
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-sand shrink-0" aria-hidden />
                <span>
                  <span className="font-medium text-accent-text">{BRAND.tagline}</span> For agencies, studios and freelancers who deliver client work.
                </span>
              </p>
              <h1 className="mt-5 font-display text-5xl/[1.06] sm:text-6xl/[1.06] lg:text-[4.5rem]/[1.04] 2xl:text-[5.25rem]/[1.04] font-semibold tracking-[-0.025em]">
                Client work, kept <em className="italic text-accent-text">on the record.</em>
              </h1>
              <p className="mt-6 text-base sm:text-lg text-muted leading-relaxed max-w-xl">
                Auvryn holds the agreed scope, every change the client approves, who the project is waiting on,
                proof of what you delivered and the invoice that follows — in the same workspace your team plans
                and talks in.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                {signedIn ? (
                  <Link to="/dashboard" className="btn btn-primary btn-lg">
                    Open your workspace <ArrowRight size={16} aria-hidden />
                  </Link>
                ) : (
                  <>
                    <Link to="/register" className="btn btn-primary btn-lg">
                      Create a free account <ArrowRight size={16} aria-hidden />
                    </Link>
                    <a href="#record" className="btn btn-secondary btn-lg">See how it works</a>
                  </>
                )}
              </div>
              <p className="mt-4 text-sm text-muted">Free plans for freelancers and for teams of up to three.</p>

              <dl className="mt-10 grid grid-cols-3 max-w-md border-t-2 border-ember text-sm">
                {[
                  ['Scope', 'agreed and versioned'],
                  ['Changes', 'priced, then approved'],
                  ['Handover', 'signed and sealed'],
                ].map(([k, v]) => (
                  <div key={k} className="pt-3 pr-3">
                    <dt className="font-semibold">{k}</dt>
                    <dd className="text-muted text-xs mt-0.5">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <HeroStage />
          </div>
        </section>

        {/* Where client work leaks */}
        <section id="record" className="border-t border-line bg-surface scroll-mt-16">
          <div className={`${WRAP} py-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] gap-10 lg:gap-16`}>
            <div className="lg:sticky lg:top-24 self-start" data-reveal>
              <p className="text-xs text-muted">How it works</p>
              <h2 className={`mt-2 ${H2}`}>Most disagreements with clients start with a missing record.</h2>
              <p className="mt-4 text-muted leading-relaxed">
                Auvryn keeps one for every project, written as the work happens rather than pieced together afterwards.
              </p>
            </div>

            <ol className="border-t border-ink">
              {LEAKS.map((l, i) => (
                <li key={l.record} data-reveal className="grid grid-cols-[2.5rem_minmax(0,1fr)] sm:grid-cols-[3.5rem_minmax(0,1fr)] gap-x-3 py-7 border-b border-line">
                  <span aria-hidden className="font-display text-2xl sm:text-3xl text-faint tabular-nums leading-none pt-0.5">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div>
                    <p className="font-display text-lg sm:text-xl leading-snug text-muted">
                      <span className="sr-only">What usually happens: </span>
                      {l.usually}
                    </p>
                    <h3 className="mt-4 text-base font-semibold flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden />
                      <span><span className="sr-only">What Auvryn records: </span>{l.record}</span>
                    </h3>
                    <p className="mt-1 text-sm text-muted leading-relaxed">{l.detail}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* The client's side: a dark band, so the change of viewpoint reads as a change of place */}
        <section id="clients" className="dark bg-bg text-main border-y border-line scroll-mt-16">
          <div className={`${WRAP} py-20 sm:py-24 grid grid-cols-1 lg:grid-cols-2 gap-14 lg:gap-16 items-center`}>
            <div className="lg:order-2" data-reveal>
              <p className="text-xs text-muted flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-ledger" aria-hidden /> The client portal
              </p>
              <h2 className={`mt-2 ${H2}`}>Your client sees the same record you do.</h2>
              <p className="mt-4 text-muted leading-relaxed">
                Invite a client to a project with a single-use link that expires after seven days. They get a portal
                for that project and nothing else in your workspace.
              </p>
              <ul className="mt-6 border-t border-line">
                {CLIENT_CAN.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3 border-b border-line text-sm">
                    <Check size={16} className="mt-0.5 text-ledger shrink-0" aria-hidden />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
            <div className="lg:order-1 max-w-md xl:max-w-lg w-full mx-auto lg:mx-0 relative" data-reveal>
              <div aria-hidden className="absolute -inset-4 sm:-inset-8 rounded-2xl border border-line bg-surface/60" />
              <div className="relative">
                <ClientPortalPreview />
              </div>
            </div>
          </div>
        </section>

        {/* Inside the organisation */}
        <section id="teams" className="scroll-mt-16">
          <div className={`${WRAP} py-20 grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center`}>
            <div data-reveal>
              <p className="text-xs text-muted">Teams</p>
              <h2 className={`mt-2 ${H2}`}>Structured the way your organisation is.</h2>
              <p className="mt-4 text-muted leading-relaxed">
                Create the departments you actually have. Each gets its own workspace of projects, tasks and modules,
                and people work inside the departments they belong to.
              </p>
              <dl className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                {ORG_POINTS.map(([t, d]) => (
                  <div key={t} className="border-l-2 border-line pl-4">
                    <dt className="text-sm font-semibold">{t}</dt>
                    <dd className="mt-1 text-sm text-muted leading-relaxed">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div data-reveal>
              <OrgStructure />
            </div>
          </div>
        </section>

        {/* Rule-based automation, shown running */}
        <section id="automation" className="border-t border-line bg-surface scroll-mt-16 overflow-hidden">
          <div className={`${WRAP} py-20 grid grid-cols-1 xl:grid-cols-[minmax(0,0.75fr)_minmax(0,1.25fr)] gap-12 xl:gap-16 items-center`}>
            <div data-reveal>
              <p className="text-xs text-muted">Workflow automation</p>
              <h2 className={`mt-2 ${H2}`}>Rules that run the routine work. No AI model, no API keys.</h2>
              <p className="mt-4 text-muted leading-relaxed max-w-xl">
                A workflow is a trigger, conditions and actions. When something happens, Auvryn checks your conditions
                and carries out the actions in order — the same way every time, and every run is in the run history.
                A step can pause for someone’s approval and carry on once it’s given.
              </p>
              <dl className="mt-8 grid grid-cols-3 gap-4 max-w-lg border-t border-ink pt-4">
                {[
                  ['11', 'triggers', 'Tasks, projects, forms, schedules and webhooks'],
                  ['8', 'condition checks', 'equals, contains, greater than, is empty…'],
                  ['11', 'actions', 'Tasks, approvals, notifications, email, webhooks'],
                ].map(([n, k, d]) => (
                  <div key={k}>
                    <dt className="text-xs text-muted">{k}</dt>
                    <dd className="font-display text-4xl leading-none mt-1 tabular-nums">{n}</dd>
                    <dd className="mt-2 text-xs text-muted leading-snug">{d}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div data-reveal>
              <WorkflowDemo />
            </div>
          </div>
        </section>

        {/* Who it is for */}
        <section id="use-cases" className="border-t border-line bg-surface scroll-mt-16">
          <div className={`${WRAP} py-20`} data-reveal>
            <p className="text-xs text-muted">Who it is for</p>
            <h2 className={`mt-2 mb-8 max-w-2xl ${H2}`}>From one freelancer to an agency with departments.</h2>
            <UseCases />
          </div>
        </section>

        {/* Everyday work */}
        <section className="border-t border-line">
          <div className={`${WRAP} py-20`}>
            <div className="max-w-2xl" data-reveal>
              <p className="text-xs text-muted">Everyday work</p>
              <h2 className={`mt-2 ${H2}`}>And the work that fills the week.</h2>
              <p className="mt-4 text-muted leading-relaxed">
                The same people, permissions and projects run through every module, so a task, its meeting and its
                invoice stay connected.
              </p>
            </div>
            <div className="mt-10" data-reveal>
              <EverydayBento />
              <p className="mt-3 text-xs text-muted">Interface fragments with sample content.</p>
            </div>
          </div>
        </section>

        {/* Pricing summary */}
        <section className="bg-surface border-y border-line">
          <div className={`${WRAP} py-20`} data-reveal>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="max-w-xl">
                <p className="text-xs text-muted">Pricing</p>
                <h2 className={`mt-2 ${H2}`}>Two ways to start, priced in rupees.</h2>
                <p className="mt-4 text-muted">Work alone as a freelancer, or set up an organisation for your team. Both start free.</p>
              </div>
              <Link to="/pricing" className="btn btn-secondary self-start sm:self-auto">
                Compare all plans <ArrowRight size={14} aria-hidden />
              </Link>
            </div>
            <div className="mt-10 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-xl border border-line bg-bg/40 p-6">
                <h3 className="text-sm font-semibold">Freelancer</h3>
                <p className="text-xs text-muted mt-0.5">One person, your own clients, the full client portal</p>
                <ul className="mt-4">{FREELANCER_PLANS.map((p) => <PlanLine key={p.tier} plan={p} />)}</ul>
              </div>
              <div className="rounded-xl border border-line bg-bg/40 p-6">
                <h3 className="text-sm font-semibold">Organisation</h3>
                <p className="text-xs text-muted mt-0.5">Departments, leadership and roles for a team</p>
                <ul className="mt-4">{ORGANIZATION_PLANS.map((p) => <PlanLine key={p.tier} plan={p} />)}</ul>
              </div>
            </div>
          </div>
        </section>

        {/* Questions */}
        <section id="faq" className="scroll-mt-16">
          <div className={`${WRAP} py-20 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.7fr)] gap-10 lg:gap-16`} data-reveal>
            <div>
              <p className="text-xs text-muted">Questions</p>
              <h2 className={`mt-2 ${H2}`}>Before you invite your first client.</h2>
              <p className="mt-4 text-sm text-muted">
                Something else?{' '}
                <Link to="/contact" className="text-accent-text hover:underline underline-offset-2">Ask us directly</Link>.
              </p>
            </div>
            <Faq />
          </div>
        </section>

        {/* Closing call to action, back on ledger paper */}
        {!signedIn && (
          <section className="relative overflow-hidden border-t border-line">
            <div aria-hidden className={RULED} />
            <div className={`relative ${WRAP} pt-16 sm:pt-20 pb-0 flex flex-col md:flex-row md:items-end justify-between gap-8`}>
              <div className="max-w-xl pb-16 sm:pb-20">
                <h2 className="font-display text-4xl/[1.08] sm:text-5xl/[1.06] font-semibold tracking-[-0.02em]">
                  Start the record on your <em className="italic text-accent-text">next project.</em>
                </h2>
                <p className="mt-4 text-muted">Create an account, choose freelancer or organisation, and invite your first client.</p>
              </div>
              <div className="flex items-end gap-6 lg:gap-10">
                <div className="flex flex-wrap gap-3 pb-16 sm:pb-20">
                  <Link to="/register" className="btn btn-primary btn-lg">Create a free account</Link>
                  <Link to="/contact" className="btn btn-secondary btn-lg">Talk to us</Link>
                </div>
                <img
                  src={FOX_PRESENTING.src}
                  alt=""
                  width={FOX_PRESENTING.width}
                  height={FOX_PRESENTING.height}
                  loading="lazy"
                  className="hidden lg:block w-56 2xl:w-64 h-auto object-contain -mb-2 select-none"
                  draggable={false}
                />
              </div>
            </div>
          </section>
        )}
      </main>

      <PublicFooter />
    </div>
  );
}
