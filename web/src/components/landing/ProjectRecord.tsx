import { useEffect, useRef, useState } from 'react';
import { Pause, Play, FileCheck2, GitPullRequestArrow, Hourglass, PackageCheck, ReceiptIndianRupee, BadgeCheck } from 'lucide-react';

/**
 * Hero stage: a sample project record, built from the same concepts the product stores
 * (commitments, change requests, responsibility periods, evidence, invoices and payment proofs).
 * Every value is example content and the panel is captioned as such.
 */
type Party = 'team' | 'client' | 'both';

interface Entry {
  id: string;
  icon: typeof FileCheck2;
  kind: string;
  title: string;
  when: string;
  party: Party;
  status: string;
  fields: [string, string][];
  note: string;
}

const ENTRIES: Entry[] = [
  {
    id: 'commitment',
    icon: FileCheck2,
    kind: 'Commitment v1',
    title: 'Scope agreed',
    when: '02 Dec',
    party: 'both',
    status: 'Baseline',
    fields: [
      ['Deliverables', '6'],
      ['Value', '₹1,20,000'],
      ['Committed delivery', '20 Jan'],
    ],
    note: 'The baseline both sides agreed to. Later changes are measured against it.',
  },
  {
    id: 'change',
    icon: GitPullRequestArrow,
    kind: 'Change request',
    title: 'Add a store locator page',
    when: '11 Dec',
    party: 'client',
    status: 'Approved by client',
    fields: [
      ['Cost impact', '+₹18,000'],
      ['Schedule impact', '+4 days'],
      ['Scope impact', '+1 deliverable'],
    ],
    note: 'The client approved it in their portal, so the new value and date are on the record with a reason.',
  },
  {
    id: 'waiting',
    icon: Hourglass,
    kind: 'Responsibility',
    title: 'Waiting on product photos',
    when: '14 Dec',
    party: 'client',
    status: 'With client · 2 days',
    fields: [
      ['Held by', 'Client'],
      ['Action item', 'Send catalogue photography'],
      ['Started', '14 Dec, 10:30'],
    ],
    note: 'The responsibility clock shows who the project is waiting on, and for how long.',
  },
  {
    id: 'delivered',
    icon: PackageCheck,
    kind: 'Deliverable',
    title: 'Catalogue pages delivered',
    when: '09 Jan',
    party: 'team',
    status: 'Completed',
    fields: [
      ['Evidence files', '3'],
      ['Tasks done', '14 of 14'],
      ['Milestone', 'Catalogue'],
    ],
    note: 'Evidence is attached to the work it proves, so delivery isn’t a matter of memory.',
  },
  {
    id: 'invoice',
    icon: ReceiptIndianRupee,
    kind: 'Invoice',
    title: 'INV-0042 sent',
    when: '24 Jan',
    party: 'team',
    status: 'Unpaid',
    fields: [
      ['Amount', '₹1,38,000'],
      ['Includes', 'Baseline + 1 change'],
      ['Due', '08 Feb'],
    ],
    note: 'The invoice reflects the approved scope, including the change request.',
  },
  {
    id: 'payment',
    icon: BadgeCheck,
    kind: 'Payment proof',
    title: 'UPI transfer confirmed',
    when: '29 Jan',
    party: 'both',
    status: 'Confirmed',
    fields: [
      ['Submitted by', 'Client, with receipt'],
      ['Reference', 'Attached'],
      ['Verified by', 'Finance'],
    ],
    note: 'The client uploads the receipt; your team verifies it and the invoice is marked paid.',
  },
];

const PARTY_LABEL: Record<Party, string> = { team: 'Your team', client: 'Client', both: 'Both sides' };
const PARTY_DOT: Record<Party, string> = { team: 'bg-accent', client: 'bg-ledger', both: 'bg-ink' };

const STEP_MS = 1700;

/**
 * On load the record "writes itself": entries are added one by one, then it settles on the change
 * request. Any interaction stops the playback; it can be paused or replayed, and reduced motion skips it.
 */
export default function ProjectRecord({ onActiveChange }: { onActiveChange?: (index: number) => void }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [active, setActive] = useState(reduce ? 1 : 0);
  const [written, setWritten] = useState(reduce ? ENTRIES.length : 1);
  const [playing, setPlaying] = useState(!reduce);
  const timer = useRef<number | undefined>(undefined);
  const entry = ENTRIES[active];

  useEffect(() => {
    if (!playing) return;
    timer.current = window.setTimeout(() => {
      if (written < ENTRIES.length) {
        setActive(written);
        setWritten(written + 1);
      } else {
        setActive(1);
        setPlaying(false);
      }
    }, written === 1 ? 900 : STEP_MS);
    return () => window.clearTimeout(timer.current);
  }, [playing, written]);

  useEffect(() => onActiveChange?.(active), [active, onActiveChange]);

  const select = (i: number) => {
    setPlaying(false);
    setWritten(ENTRIES.length);
    setActive(i);
  };
  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setWritten(ENTRIES.length);
    } else {
      setActive(0);
      setWritten(1);
      setPlaying(true);
    }
  };

  return (
    <figure className="m-0">
      <div className="rounded-xl border border-line bg-surface shadow-lg overflow-hidden text-left">
        {/* Record header */}
        <div className="px-4 sm:px-5 py-3 border-b border-line flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
          <div className="min-w-0">
            <p className="text-2xs text-muted">Sample project</p>
            <p className="text-sm font-semibold text-main truncate">Storefront rebuild</p>
          </div>
          <dl className="flex items-center gap-5 text-xs">
            <div>
              <dt className="text-muted">Committed delivery</dt>
              <dd className="font-medium text-main tabular-nums">24 Jan <span className="text-muted font-normal">(was 20 Jan)</span></dd>
            </div>
            <div className="hidden sm:block">
              <dt className="text-muted">Value</dt>
              <dd className="font-medium text-main tabular-nums">₹1,38,000</dd>
            </div>
          </dl>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
          {/* Timeline */}
          <ol className="relative p-2 sm:p-3 md:border-r border-line" aria-label="Project record entries">
            {ENTRIES.map((e, i) => {
              const Icon = e.icon;
              const selected = i === active;
              const pending = i >= written;
              return (
                <li key={e.id} className={`relative transition-opacity duration-500 ${pending ? 'opacity-30' : 'opacity-100'}`}>
                  {i < ENTRIES.length - 1 && (
                    <span aria-hidden className="absolute left-[23px] sm:left-[27px] top-9 bottom-[-6px] w-px bg-line" />
                  )}
                  <button
                    type="button"
                    onClick={() => select(i)}
                    aria-pressed={selected}
                    className={`relative w-full flex items-start gap-3 rounded-lg px-2 sm:px-3 py-2 text-left transition-colors ${
                      selected ? 'bg-surface-2' : 'hover:bg-surface-2/60'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-7 h-7 shrink-0 rounded-md border flex items-center justify-center bg-surface ${
                        selected ? 'border-line-strong text-main' : 'border-line text-muted'
                      }`}
                    >
                      <Icon size={14} strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span className="text-2xs text-muted">{e.kind}</span>
                        <span className="text-2xs text-muted tabular-nums">{e.when}</span>
                      </span>
                      <span className="block text-sm font-medium text-main truncate">{e.title}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-2xs text-muted">
                        <span className={`w-1.5 h-1.5 rounded-full ${PARTY_DOT[e.party]}`} aria-hidden />
                        {e.status}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>

          {/* Detail */}
          <div className="p-4 sm:p-5 border-t md:border-t-0 border-line bg-bg/40" aria-live={playing ? "off" : "polite"}>
            <p className="text-2xs text-muted">{entry.kind}</p>
            {/* A sample card in the hero, not a section of the page: plain text keeps the heading outline H1 → H2 */}
            <p className="mt-0.5 text-base font-semibold text-main">{entry.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">
              <span className={`w-1.5 h-1.5 rounded-full ${PARTY_DOT[entry.party]}`} aria-hidden />
              {PARTY_LABEL[entry.party]}
            </p>
            <dl className="mt-4 divide-y divide-line border-y border-line">
              {entry.fields.map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-2.5 text-sm">
                  <dt className="text-muted">{k}</dt>
                  <dd className="font-medium text-main tabular-nums text-right">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted leading-relaxed">{entry.note}</p>
            {/* Re-keyed so the stamp is pressed again whenever a different entry is selected */}
            <p
              key={entry.id}
              aria-hidden="true"
              className="record-stamp record-stamp-press mt-5 ml-1 inline-flex flex-col items-center rounded-md px-3 py-1.5 font-semibold leading-none"
            >
              <span className="text-[11px] tracking-[0.14em] uppercase">{entry.status.split(' · ')[0]}</span>
              <span className="mt-1 text-[9px] tracking-[0.12em] uppercase tabular-nums">On record · {entry.when}</span>
            </p>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlay}
            className="inline-flex items-center gap-1 rounded border border-line bg-surface px-1.5 h-6 text-2xs text-main hover:border-line-strong"
            aria-label={playing ? 'Pause the example' : 'Replay the example'}
          >
            {playing ? <Pause size={11} aria-hidden /> : <Play size={11} aria-hidden />}
            {playing ? 'Pause' : 'Replay'}
          </button>
          Example project record with sample content. Select an entry to see what is stored.
        </span>
        <span className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden />Your team</span>
          <span className="flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-ledger" aria-hidden />Client</span>
        </span>
      </figcaption>
    </figure>
  );
}
