import { Lock, Video, Workflow, PauseCircle, Send, ListChecks, ReceiptIndianRupee, BarChart3, MessagesSquare } from 'lucide-react';
import type { ReactNode } from 'react';

/**
 * The everyday modules, each shown as a small fragment of its interface with sample content.
 * Fragments are decorative (aria-hidden); the title and description carry the meaning.
 */
function Tile({ icon: Icon, title, body, className = '', children }: {
  icon: typeof Lock; title: string; body: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={`rounded-xl border border-line bg-surface flex flex-col overflow-hidden ${className}`}>
      <div className="flex-1 min-h-[150px] p-4 sm:p-5 bg-bg/60 border-b border-line flex items-center justify-center" aria-hidden="true">
        {children}
      </div>
      <div className="p-4 sm:p-5">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Icon size={15} className="text-muted" aria-hidden /> {title}
        </h3>
        <p className="mt-1 text-sm text-muted leading-relaxed">{body}</p>
      </div>
    </div>
  );
}

const chip = 'rounded-md border border-line bg-surface px-2 py-1.5 text-2xs text-main shadow-xs';

export default function EverydayBento() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
      <Tile icon={ListChecks} title="Tasks" body="Board and list views with assignees, priorities and due dates." className="md:col-span-4">
        <div className="w-full grid grid-cols-3 gap-2.5">
          {[
            ['To do', ['Store locator copy', 'Footer links']],
            ['In progress', ['Product page layout']],
            ['Done', ['Catalogue pages', 'Checkout review']],
          ].map(([col, cards]) => (
            <div key={col as string} className="rounded-lg bg-surface-2/70 p-2 space-y-1.5 min-w-0">
              <p className="text-2xs text-muted px-0.5">{col as string}</p>
              {(cards as string[]).map((c) => (
                <div key={c} className={`${chip} break-words`}>{c}</div>
              ))}
            </div>
          ))}
        </div>
      </Tile>

      <Tile icon={MessagesSquare} title="Chat" body="Channels and direct messages, end-to-end encrypted." className="md:col-span-2">
        <div className="w-full max-w-[240px] space-y-2 text-2xs">
          <div className="w-fit max-w-[85%] rounded-lg rounded-bl-sm bg-surface border border-line px-2.5 py-1.5 text-main">Photos are in the shared folder.</div>
          <div className="ml-auto w-fit max-w-[85%] rounded-lg rounded-br-sm bg-ink text-bg px-2.5 py-1.5">Thanks, starting the catalogue now.</div>
          <p className="flex items-center gap-1 text-muted"><Lock size={10} /> End-to-end encrypted</p>
        </div>
      </Tile>

      <Tile icon={Workflow} title="Workflows" body="Automations that can pause for someone’s approval, with a run history." className="md:col-span-2">
        <div className="flex flex-col items-center gap-1 text-2xs w-full max-w-[200px]">
          <div className={`${chip} w-full`}>Invoice drafted</div>
          <span className="h-3 w-px bg-line-strong" />
          <div className="w-full rounded-md border border-accent/50 bg-accent/5 px-2 py-1.5 text-main flex items-center gap-1.5">
            <PauseCircle size={11} className="text-accent-text" /> Waiting for Finance to approve
          </div>
          <span className="h-3 w-px bg-line-strong" />
          <div className={`${chip} w-full text-muted flex items-center gap-1.5`}><Send size={10} /> Send to client</div>
        </div>
      </Tile>

      <Tile icon={ReceiptIndianRupee} title="Invoice designer" body="Branded invoice templates with your logo and GST details." className="md:col-span-2">
        <div className="w-full max-w-[190px] rounded-md bg-surface border border-line shadow-sm p-3 text-[9px] leading-tight text-muted">
          <div className="flex items-start justify-between">
            <span className="w-6 h-6 rounded bg-accent" />
            <span className="text-right"><span className="block text-main font-semibold text-[10px]">INVOICE</span>INV-0042</span>
          </div>
          <p className="mt-2">Your GSTIN and address</p>
          <div className="mt-2 space-y-1 border-t border-line pt-1.5">
            <p className="flex justify-between"><span>Storefront rebuild</span><span>1,20,000</span></p>
            <p className="flex justify-between"><span>Store locator page</span><span>18,000</span></p>
          </div>
          <p className="mt-1.5 flex justify-between border-t border-line pt-1.5 text-main font-semibold"><span>Total</span><span>₹1,38,000</span></p>
        </div>
      </Tile>

      <Tile icon={Video} title="Meetings" body="Schedule video meetings and join them in the browser." className="md:col-span-2">
        <div className="w-full max-w-[200px]">
          <div className="grid grid-cols-2 gap-1.5">
            {['NR', 'AK', 'MS', 'You'].map((p) => (
              <div key={p} className="aspect-video rounded-md bg-surface-3 flex items-center justify-center text-2xs font-semibold text-main">{p}</div>
            ))}
          </div>
          <p className="mt-2 text-2xs text-muted text-center">Weekly client review · 4 joined</p>
        </div>
      </Tile>

      <Tile icon={BarChart3} title="Analytics" body="Delivery and revenue, calculated from the work already in Auvryn." className="md:col-span-6">
        <div className="w-full flex items-end gap-1.5 sm:gap-2 h-[110px]">
          {[38, 52, 44, 61, 58, 72, 66, 81, 77, 90, 84, 96].map((h, i) => (
            <div key={i} className="flex-1 flex flex-col justify-end h-full">
              <div className={`rounded-t-sm ${i === 11 ? 'bg-accent' : 'bg-surface-3'}`} style={{ height: `${h}%` }} />
            </div>
          ))}
        </div>
      </Tile>
    </div>
  );
}
