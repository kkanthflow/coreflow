import { Mail, Shield } from 'lucide-react';
import { PublicHeader, PublicFooter } from '../components/landing/PublicChrome';
import { usePageMeta } from '../lib/usePageMeta';
import { FOX_THINKING } from '../lib/mascot';

const CHANNELS = [
  {
    icon: Mail,
    title: 'Support',
    body: 'Account access, billing questions and help using Auvryn.',
    email: 'contactauvryn@auvryn.in',
  },
  {
    icon: Shield,
    title: 'Privacy and legal',
    body: 'Data requests, account deletion and questions about our policies.',
    email: 'contactauvryn@auvryn.in',
  },
];

export default function Contact() {
  usePageMeta({ title: 'Contact support and the legal team · Auvryn', description: 'Email Auvryn support, or the privacy and legal team.', path: '/contact' });
  return (
    <div className="min-h-screen bg-bg text-main flex flex-col">
      <PublicHeader />
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-5 sm:px-8 lg:px-12 2xl:px-16 pt-14 pb-20 grid grid-cols-1 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] gap-10 lg:gap-16 items-start">
        <div className="relative">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold tracking-[-0.02em]">Contact us</h1>
          <p className="mt-3 text-muted max-w-xl">
            Email the team that can help. We reply from the same address you write to.
          </p>
          <p className="mt-6 text-sm text-muted max-w-xl">
            Already signed in? The fox button in the top bar of the app explains the page you’re on and can replay
            the guided tour.
          </p>
          <img
            src={FOX_THINKING.src}
            alt=""
            width={FOX_THINKING.width}
            height={FOX_THINKING.height}
            loading="eager"
            className="hidden lg:block mt-8 w-60 h-auto object-contain select-none"
            draggable={false}
          />
        </div>

        <ul className="border border-line rounded-xl divide-y divide-line bg-surface lg:mt-4">
          {CHANNELS.map(({ icon: Icon, title, body, email }) => (
            <li key={title} className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
              <Icon size={18} strokeWidth={1.75} className="text-accent shrink-0" aria-hidden />
              <div className="flex-1 min-w-0">
                <h2 className="text-sm font-semibold">{title}</h2>
                <p className="text-sm text-muted mt-0.5">{body}</p>
              </div>
              <a href={`mailto:${email}`} className="btn btn-secondary btn-sm self-start sm:self-auto">
                {email}
              </a>
            </li>
          ))}
        </ul>
      </main>
      <PublicFooter />
    </div>
  );
}
