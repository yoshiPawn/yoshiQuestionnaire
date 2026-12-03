import { useEffect, useState } from 'react';

/** "#/edit/abc" → { path: '/edit', params: ['abc'] } */
function parse() {
  const raw = window.location.hash.replace(/^#/, '') || '/';
  const parts = raw.split('?')[0].split('/').filter(Boolean);
  return { path: `/${parts[0] || ''}`, params: parts.slice(1) };
}

export function navigate(to, { replace = false } = {}) {
  const hash = `#${to}`;
  if (replace) window.history.replaceState(null, '', hash);
  else window.location.hash = to;
  if (replace) window.dispatchEvent(new HashChangeEvent('hashchange'));
}

export function useHashRoute() {
  const [route, setRoute] = useState(parse);
  useEffect(() => {
    const onChange = () => {
      setRoute(parse());
      window.scrollTo({ top: 0, behavior: 'instant' });
    };
    window.addEventListener('hashchange', onChange);
    return () => window.removeEventListener('hashchange', onChange);
  }, []);
  return route;
}
