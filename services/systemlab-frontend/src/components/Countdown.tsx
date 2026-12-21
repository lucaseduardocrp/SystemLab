import { useEffect, useState } from 'react';
import { Timer } from 'lucide-react';
import { formatDuration } from '../lib/format';

/** Seconds since `startedAt`, refreshed every second until `stoppedAt`. */
export function useElapsed(startedAt: number, stoppedAt?: number): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (stoppedAt) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [stoppedAt]);
  return Math.max(0, ((stoppedAt ?? now) - startedAt) / 1000);
}

export function Countdown({ elapsed, minutes, label }: { elapsed: number; minutes: number; label: string }) {
  const left = minutes * 60 - elapsed;
  return (
    <span className={`timer${left < 0 ? ' over' : ''}`} title={label}>
      <Timer size={13} />{left < 0 ? `+${formatDuration(-left)}` : formatDuration(left)}
    </span>
  );
}
