import { useEffect, useState } from 'react';

// ----------------------------------------------------------------------------
// Minimal history router for the Aetherfall portal.
// Two top-level experiences: the promotional website ('site') and the
// dedicated game page ('play'). Path-tolerant so the GitHub Pages mirror
// (served from a /Aetherfall/ subpath) resolves /play correctly too.
// SSR-safe: all window access is guarded for renderToString in tests.
// ----------------------------------------------------------------------------

export type Route = 'site' | 'play';

export function getRoute(): Route {
  if (typeof window === 'undefined') return 'site';
  const p = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  return p === '/play' || p.endsWith('/play') ? 'play' : 'site';
}

// Navigate without a full page reload. `to` is a path like '/play' or '/'.
export function navigate(to: string) {
  if (typeof window === 'undefined') return;
  const cur = (window.location.pathname || '/').replace(/\/+$/, '') || '/';
  const norm = to.replace(/\/+$/, '') || '/';
  if (norm === cur) {
    window.dispatchEvent(new Event('aetherfall:navigate'));
    return;
  }
  window.history.pushState({}, '', norm);
  window.dispatchEvent(new Event('aetherfall:navigate'));
}

export function useRoute(): Route {
  const [route, setRoute] = useState<Route>(() => getRoute());
  useEffect(() => {
    const on = () => {
      setRoute(getRoute());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('popstate', on);
    window.addEventListener('aetherfall:navigate', on);
    return () => {
      window.removeEventListener('popstate', on);
      window.removeEventListener('aetherfall:navigate', on);
    };
  }, []);
  return route;
}
