import { useLayoutEffect } from 'react';
import { useLocation } from 'react-router-dom';

const MARKETING = /^\/(landing|pricing|contact|privacy|privacy-policy|terms|terms-and-conditions|terms-of-service)\/?$/;

/**
 * Marks product screens with data-zone="app" so they use the product palette; the marketing
 * pages keep theirs. index.html sets the same attribute before first paint, so there's no flash.
 */
export default function ZoneSync() {
  const { pathname } = useLocation();
  useLayoutEffect(() => {
    // '/' is the homepage; signed-in visitors are redirected away from it, which re-runs this.
    const marketing = pathname === '/' || MARKETING.test(pathname);
    if (marketing) document.documentElement.removeAttribute('data-zone');
    else document.documentElement.setAttribute('data-zone', 'app');
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', '#5D866C');
  }, [pathname]);
  return null;
}
