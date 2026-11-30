import { Link } from 'react-router-dom';
import AuvrynLogo from '../components/AuvrynLogo';
import { useAuth } from '../hooks/useAuth';
import { usePageMeta } from '../lib/usePageMeta';

export default function NotFound() {
  // Unknown app paths still reach the app shell with a 200 (they could be client routes), so keep them out of search.
  usePageMeta({ title: 'Page not found · Auvryn', index: false });
  const { session } = useAuth();
  const home = session?.user?.id ? '/dashboard' : '/';

  return (
    <div className="min-h-screen bg-bg text-main flex items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Link to={home} aria-label="Auvryn home"><AuvrynLogo size={24} /></Link>
        <p className="mt-8 text-sm font-medium text-accent tabular-nums">404</p>
        <h1 className="mt-1 text-xl sm:text-2xl font-semibold tracking-tight">This page doesn’t exist</h1>
        <p className="mt-2 text-sm text-muted leading-relaxed">
          The link may be out of date, or the page was moved. Check the address, or head back and find it from navigation.
        </p>
        <div className="mt-6 flex gap-2">
          <Link to={home} className="btn btn-primary">{session?.user?.id ? 'Go to overview' : 'Go to home'}</Link>
          <button type="button" onClick={() => window.history.back()} className="btn btn-secondary">Go back</button>
        </div>
      </div>
    </div>
  );
}
