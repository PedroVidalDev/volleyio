import { useEffect, useRef, useState } from 'react';

import { joinShowcaseRoom, type MatchRoom } from '@/colyseus/client';
import { MatchRuntime } from '../runtime/MatchRuntime';

/** Watches the shared bots-only showcase match as a spectator (logged out too); leaves it on unmount. */
export function useShowcaseRuntime() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [runtime, setRuntime] = useState<MatchRuntime | null>(null);

  useEffect(() => {
    let cancelled = false;
    let room: MatchRoom | undefined;
    let created: MatchRuntime | undefined;

    joinShowcaseRoom()
      .then((joined) => {
        const host = hostRef.current;
        if (cancelled || !host) {
          void joined.leave();
          return;
        }
        room = joined;
        created = new MatchRuntime(joined, host, { spectator: true });
        setRuntime(created);
      })
      .catch(() => {
        // No server: the page simply keeps its plain background.
      });

    return () => {
      cancelled = true;
      created?.dispose();
      void room?.leave();
    };
  }, []);

  return { hostRef, runtime };
}
