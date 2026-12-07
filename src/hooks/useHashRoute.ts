import { useCallback, useEffect, useState } from 'react';
import { validateRoomCode } from '../engine/rules';

export type AppRoute = { page: 'home' } | { page: 'room'; code: string } | { page: 'solo' };

function parseHash(hash: string): AppRoute {
  const cleaned = hash.replace(/^#\/?/, '').trim();
  if (/^solo$/i.test(cleaned)) {
    return { page: 'solo' };
  }
  const match = /^room\/([A-Za-z0-9]+)$/i.exec(cleaned);
  if (match && match[1]) {
    const validated = validateRoomCode(match[1]);
    if (validated.ok) {
      return { page: 'room', code: validated.value };
    }
  }
  return { page: 'home' };
}

export function buildRoomInviteUrl(code: string): string {
  const { origin, pathname } = window.location;
  return `${origin}${pathname}#/room/${encodeURIComponent(code)}`;
}

export function useHashRoute(): {
  route: AppRoute;
  goHome: () => void;
  goRoom: (code: string) => void;
  goSolo: () => void;
} {
  const [route, setRoute] = useState<AppRoute>(() => parseHash(window.location.hash));

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const goHome = useCallback(() => {
    window.location.hash = '#/';
    setRoute({ page: 'home' });
  }, []);

  const goRoom = useCallback((code: string) => {
    const upper = code.toUpperCase();
    window.location.hash = `#/room/${upper}`;
    setRoute({ page: 'room', code: upper });
  }, []);

  const goSolo = useCallback(() => {
    window.location.hash = '#/solo';
    setRoute({ page: 'solo' });
  }, []);

  return { route, goHome, goRoom, goSolo };
}
