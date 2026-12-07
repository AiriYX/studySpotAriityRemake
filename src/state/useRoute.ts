import { useEffect, useState } from 'react';
import { isInviteLink } from '../lib/planStorage';

/** Pages live after the # in the address: "#/when". An empty route is the landing page. */
const ROUTES = ['', 'signin', 'when', 'where', 'decide', 'focus'] as const;
export type Route = (typeof ROUTES)[number];

export const goTo = (route: Route) => {
  location.hash = `/${route}`;
};

function currentRoute(): Route {
  if (isInviteLink()) return 'when';
  const path = location.hash.replace(/^#\/?/, '');
  return ROUTES.find(route => route === path) ?? '';
}

export function useRoute() {
  const [route, setRoute] = useState(currentRoute);
  useEffect(() => {
    const update = () => {
      setRoute(currentRoute());
      scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}
