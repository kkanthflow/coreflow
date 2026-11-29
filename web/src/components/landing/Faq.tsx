import { Plus } from 'lucide-react';

/** Answers are limited to what the product does today. */
const QUESTIONS: [string, string][] = [
  [
    'Does Auvryn collect payments from my clients?',
    'No. Your client pays you the way you already agree, then uploads a payment receipt against the invoice. Your team confirms or rejects it, and only a confirmed proof marks the invoice paid. Auvryn’s own subscription is billed in rupees through Razorpay.',
  ],
  [
    'What can a client see?',
    'Only the projects they were invited to: progress, milestones, change requests, receipts and their invoices. Nothing else in your workspace is visible to them.',
  ],
  [
    'How do client invitations work?',
    'You invite a client from a project. They get a single-use link that expires after seven days.',
  ],
  [
    'What happens when the client signs final acceptance?',
    'The project is sealed and a handover receipt is created. Its history, receipts and evidence stay available to both sides.',
  ],
  [
    'Is there a free plan?',
    'Yes, two. Freelancer Free covers one person and up to three projects. Business Free covers a team of up to three people and five projects.',
  ],
];

export default function Faq() {
  return (
    <div className="border-t border-line">
      {QUESTIONS.map(([q, a]) => (
        <details key={q} className="group border-b border-line">
          <summary className="flex items-center justify-between gap-6 py-5 cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="text-base font-medium">{q}</span>
            <Plus size={18} className="shrink-0 text-muted transition-transform group-open:rotate-45" aria-hidden />
          </summary>
          <p className="pb-5 -mt-1 text-sm text-muted leading-relaxed max-w-2xl">{a}</p>
        </details>
      ))}
    </div>
  );
}
