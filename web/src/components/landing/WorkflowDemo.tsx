import { useEffect, useRef, useState } from 'react';
import { Zap, Filter, UserPlus, PauseCircle, Bell, Check, RotateCcw } from 'lucide-react';

/**
 * One workflow run, played step by step when it scrolls into view. The trigger, operator and actions
 * are real options from the workflow builder; the task and people are sample content.
 */
const STEPS = [
  { icon: Zap, kind: 'When', label: 'Task overdue', detail: '“Fix checkout bug” passed its due date', log: 'Triggered by task_overdue' },
  { icon: Filter, kind: 'If', label: 'priority equals high', detail: 'Matched — priority is high', log: 'Conditions matched (1 of 1)' },
  { icon: UserPlus, kind: 'Then', label: 'Assign task', detail: 'Assigned to the Engineering lead', log: 'assign_task · done' },
  { icon: PauseCircle, kind: 'Then', label: 'Request approval', detail: 'Paused until a manager approves — approved', log: 'create_approval_request · approved, resumed' },
  { icon: Bell, kind: 'Then', label: 'Send notification', detail: 'The project owner is notified in the app', log: 'send_notification · done' },
] as const;

const STEP_MS = 1100;

export default function WorkflowDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  // How many steps have run. Reduced motion shows the finished run straight away.
  const [done, setDone] = useState(reduce ? STEPS.length : 0);
  const [run, setRun] = useState(0);
  const started = useRef(false);

  useEffect(() => {
    if (reduce) return;
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setDone(STEPS.length);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting && !started.current) {
          started.current = true;
          setRun((r) => r + 1);
        }
      },
      { threshold: 0.4 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduce]);

  useEffect(() => {
    if (!run) return;
    setDone(0);
    const timers = STEPS.map((_, i) => window.setTimeout(() => setDone(i + 1), 500 + i * STEP_MS));
    return () => timers.forEach(clearTimeout);
  }, [run]);

  const finished = done >= STEPS.length;

  return (
    <figure ref={ref} className="m-0">
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] rounded-xl border border-line bg-surface overflow-hidden shadow-lg">
        {/* The rule */}
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-2xs text-muted">Workflow · sample</p>
              <p className="text-sm font-semibold">Escalate overdue high-priority tasks</p>
            </div>
            <span className={`inline-flex items-center gap-1.5 h-6 px-2 rounded-md border text-2xs font-medium transition-colors ${finished ? 'border-success/40 text-success' : 'border-line text-muted'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${finished ? 'bg-success' : done > 0 ? 'bg-accent animate-pulse' : 'bg-line-strong'}`} aria-hidden />
              {finished ? 'Run complete' : done > 0 ? 'Running' : 'Waiting for trigger'}
            </span>
          </div>

          <ol className="mt-5 relative">
            {STEPS.map((s, i) => {
              const Icon = s.icon;
              const state = i < done ? 'done' : i === done && done > 0 && !finished ? 'active' : 'idle';
              return (
                <li key={s.label} className="relative flex gap-3 pb-4 last:pb-0">
                  {i < STEPS.length - 1 && (
                    <span aria-hidden className="absolute left-[15px] top-8 bottom-0 w-px bg-line overflow-hidden">
                      <span className={`block w-full bg-accent transition-[height] duration-700 ease-out ${i < done - 1 || (finished && i < STEPS.length - 1) ? 'h-full' : 'h-0'}`} />
                    </span>
                  )}
                  <span
                    className={`relative z-[1] w-8 h-8 shrink-0 rounded-lg border flex items-center justify-center transition-colors duration-300 ${
                      state === 'done' ? 'bg-accent border-accent text-accent-fg' : state === 'active' ? 'border-accent text-accent-text bg-accent/5' : 'border-line text-muted bg-surface'
                    }`}
                  >
                    {state === 'done' ? <Check size={15} aria-hidden /> : <Icon size={15} aria-hidden />}
                  </span>
                  <div className="min-w-0 pt-0.5">
                    <p className="text-sm">
                      <span className="text-muted">{s.kind} </span>
                      <span className="font-medium">{s.label}</span>
                    </p>
                    <p className={`text-xs transition-colors duration-300 ${state === 'done' ? 'text-muted' : 'text-faint'}`}>{s.detail}</p>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>

        {/* The run log */}
        <div className="border-t lg:border-t-0 lg:border-l border-line bg-bg/50 p-5 sm:p-6 flex flex-col">
          <p className="text-2xs text-muted">Run history</p>
          <ul className="mt-3 space-y-2 font-mono text-[11px] leading-relaxed flex-1" aria-live="polite">
            {STEPS.slice(0, done).map((s, i) => (
              <li key={s.log} className="flex gap-2 animate-fade-up">
                <span className="text-faint tabular-nums">{String(i + 1).padStart(2, '0')}</span>
                <span className="text-main">{s.log}</span>
              </li>
            ))}
            {done === 0 && <li className="text-faint">No events yet</li>}
          </ul>
          <button
            type="button"
            onClick={() => setRun((r) => r + 1)}
            disabled={!finished}
            className="btn btn-secondary btn-sm self-start mt-4 disabled:opacity-50"
          >
            <RotateCcw size={13} aria-hidden /> Replay the run
          </button>
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-muted">
        A sample run. The trigger, condition and actions are real options in the workflow builder; the task is example content.
      </figcaption>
    </figure>
  );
}
