import { useEffect, useState } from 'react';

/** Pages live after the # in the address: "#/when". An empty route is the landing page. */
const ROUTES = ['', 'signin', 'home', 'when', 'where', 'decide', 'focus', 'profile'] as const;
export type Route = (typeof ROUTES)[number];
type RouteMatch = { page: Route; userId?: string };

export const profileLink = (userId: string) => `#/profile/${encodeURIComponent(userId)}`;

export const goTo = (route: Route) => {
  location.hash = `/${route}`;
};

export function parseRoute(hash: string): RouteMatch {
  if (hash.startsWith('#plan=') || hash.startsWith('#join=')) return { page: 'when' };
  const path = hash.replace(/^#\/?/, '');
  const profile = /^profile\/([^/]+)\/?$/.exec(path);
  if (profile) {
    try {
      return { page: 'profile', userId: decodeURIComponent(profile[1]) };
    } catch {
      return { page: 'profile', userId: '' };
    }
  }
  return { page: ROUTES.find(route => route === path) ?? '' };
}

export function useRoute() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  useEffect(() => {
    const update = () => {
      setRoute(parseRoute(location.hash));
      scrollTo(0, 0);
    };
    addEventListener('hashchange', update);
    return () => removeEventListener('hashchange', update);
  }, []);
  return route;
}
