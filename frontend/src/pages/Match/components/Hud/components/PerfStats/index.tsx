import { useEffect, useState } from 'react';

import type { PerfStatsProps } from './types';

const REFRESH_MS = 500;

/** FPS / ping readout polled twice per second (never updated from the render loop). */
export const PerfStats = ({ runtime }: PerfStatsProps) => {
  const [stats, setStats] = useState({ fps: 0, ping: 0 });

  useEffect(() => {
    const id = window.setInterval(() => setStats({ fps: runtime.fps, ping: runtime.pingMs }), REFRESH_MS);
    return () => window.clearInterval(id);
  }, [runtime]);

  return (
    <div className="hud-panel pointer-events-none absolute top-4 right-4 rounded-full px-3 py-1 text-xs font-semibold text-white/85 tabular-nums">
      {stats.fps} FPS · {stats.ping} ms
    </div>
  );
};
