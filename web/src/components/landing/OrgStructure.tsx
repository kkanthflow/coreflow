/**
 * Diagram of how access is scoped in an Auvryn organisation: leadership above,
 * user-defined departments below, each with its own workspace. Sample department names.
 */
const DEPTS = [
  { name: 'Design', people: ['AK', 'MS'], scoped: true },
  { name: 'Engineering', people: ['RV', 'JD', 'PN'], scoped: false },
  { name: 'Finance', people: ['SN'], scoped: false },
];

function Avatar({ initials }: { initials: string }) {
  return (
    <span className="w-6 h-6 rounded-full bg-surface-3 border-2 border-surface text-[9px] font-semibold text-main flex items-center justify-center -ml-1.5 first:ml-0">
      {initials}
    </span>
  );
}

export default function OrgStructure() {
  return (
    <figure className="m-0">
      <div className="rounded-xl border border-line bg-surface p-4 sm:p-6" aria-hidden="true">
        {/* Leadership */}
        <div className="mx-auto max-w-xs rounded-lg border border-line-strong bg-surface px-4 py-3 text-center">
          <p className="text-2xs text-muted">Leadership</p>
          <p className="text-sm font-semibold text-main">Sees every department</p>
          <div className="mt-2 flex justify-center"><Avatar initials="NR" /><Avatar initials="TK" /></div>
        </div>

        {/* Connectors */}
        <div className="relative h-8">
          <span className="absolute left-1/2 top-0 h-4 w-px bg-line-strong" />
          <span className="absolute left-[16.66%] right-[16.66%] top-4 h-px bg-line-strong" />
          {[16.66, 50, 83.33].map((x) => (
            <span key={x} className="absolute top-4 h-4 w-px bg-line-strong" style={{ left: `${x}%` }} />
          ))}
        </div>

        {/* Departments */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {DEPTS.map((d) => (
            <div
              key={d.name}
              className={`rounded-lg border px-2.5 sm:px-3 py-3 min-w-0 ${
                d.scoped ? 'border-accent bg-accent/5' : 'border-line bg-bg/50'
              }`}
            >
              <p className="text-xs sm:text-sm font-semibold text-main truncate">{d.name}</p>
              <ul className="mt-2 space-y-1 text-2xs text-muted">
                <li>Projects</li>
                <li>Tasks</li>
                <li className="hidden sm:list-item">Modules</li>
              </ul>
              <div className="mt-3 flex">{d.people.map((p) => <Avatar key={p} initials={p} />)}</div>
            </div>
          ))}
        </div>

        <p className="mt-4 rounded-md border border-dashed border-line-strong px-3 py-2 text-center text-2xs text-muted">
          + Departments you define yourself
        </p>
      </div>
      <figcaption className="mt-3 text-xs text-muted">
        Example organisation. The highlighted department is what a Design member works in.
      </figcaption>
    </figure>
  );
}
