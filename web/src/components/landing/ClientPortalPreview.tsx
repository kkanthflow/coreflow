import { Upload } from 'lucide-react';

/** Static illustration of the client's side of a project, with sample content. */
export default function ClientPortalPreview() {
  return (
    <figure className="m-0">
      <div className="rounded-xl border border-line bg-surface overflow-hidden" aria-hidden="true">
        <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-2xs text-muted">Client portal</p>
            <p className="text-sm font-semibold text-main truncate">Storefront rebuild</p>
          </div>
          <span className="inline-flex items-center gap-1.5 h-5 px-1.5 rounded border border-line bg-surface-2 text-2xs text-muted whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-ledger" /> Waiting on you
          </span>
        </div>

        <div className="p-4 space-y-4">
          <div>
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-muted">Progress</span>
              <span className="font-medium text-main tabular-nums">5 of 7 deliverables</span>
            </div>
            <div className="mt-1.5 h-1 rounded-full bg-surface-3 overflow-hidden">
              <div className="h-full w-[71%] rounded-full bg-accent" />
            </div>
          </div>

          <div className="rounded-lg border border-line p-3">
            <p className="text-2xs text-muted">Change request</p>
            <p className="text-sm font-medium text-main">Add a store locator page</p>
            <p className="mt-0.5 text-xs text-muted tabular-nums">+₹18,000 · +4 days · +1 deliverable</p>
            <div className="mt-3 flex gap-2">
              <span className="h-7 px-3 rounded-md bg-ink text-bg text-xs font-medium flex items-center">Approve</span>
              <span className="h-7 px-3 rounded-md border border-line text-xs font-medium text-main flex items-center">Decline</span>
            </div>
          </div>

          <div className="rounded-lg border border-line p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-2xs text-muted">Invoice INV-0042</p>
              <p className="text-sm font-medium text-main tabular-nums">₹1,38,000 · due 08 Feb</p>
            </div>
            <span className="h-7 px-2.5 rounded-md border border-line text-xs font-medium text-main flex items-center gap-1.5 shrink-0">
              <Upload size={12} /> Payment proof
            </span>
          </div>
        </div>
      </div>
      <figcaption className="mt-3 text-xs text-muted">Illustration with sample content.</figcaption>
    </figure>
  );
}
