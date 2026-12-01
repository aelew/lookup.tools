import {
  useRouter,
  useRouterState,
  type AnyRouteMatch
} from '@tanstack/react-router';
import { useEffect } from 'react';

const PLAUSIBLE_SCRIPT_URL =
  'https://pa.aelew.dev/js/pa-riSECZHCgWmjtqo3VRd0P.js';

declare global {
  interface Window {
    plausible?: (...args: Array<unknown>) => void;
  }
}

function isNotFoundMatch(match: AnyRouteMatch) {
  return match._notFound || match.status === 'notFound';
}

export function PlausibleAnalytics() {
  const router = useRouter();
  const shouldLoad = useRouterState({
    select: ({ matches, resolvedLocation, status }) =>
      status === 'idle' && !!resolvedLocation && !matches.some(isNotFoundMatch)
  });

  useEffect(() => {
    if (!shouldLoad || window.plausible) return;

    const queue: Array<Array<unknown>> = [];
    window.plausible = Object.assign(
      (...args: Array<unknown>) => {
        queue.push(args);
      },
      {
        q: queue,
        o: {
          transformRequest: (payload: unknown) => {
            const location = router.parseLocation(router.history.location);
            return router.matchRoutes(location).some(isNotFoundMatch)
              ? null
              : payload;
          }
        }
      }
    );

    const script = document.createElement('script');
    script.src = PLAUSIBLE_SCRIPT_URL;
    script.async = true;
    document.head.appendChild(script);
  }, [router, shouldLoad]);

  return null;
}
