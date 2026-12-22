import { useEffect } from 'react';
import { Flame, Medal, Sparkles, TrendingUp, X } from 'lucide-react';
import { BADGES } from '@shared/journey/badges';
import type { Celebration } from '@shared/journey/types';
import { useMessages } from '../../lib/messages';
import { useJourney } from './JourneyProvider';
import { messages } from './messages';

const SHOW_MS = 6000;

/** What just happened, bottom right: points for finished content, the goal of the day, a new level, a new badge. */
export function Celebrations() {
  const m = useMessages(messages);
  const { celebrations, dismiss } = useJourney();

  // Several finished steps in one go read as one line.
  const nodes = celebrations.filter((item): item is Extract<Celebration, { type: 'node' }> => item.type === 'node');
  const others = celebrations.filter((item) => item.type !== 'node');
  const lines = [
    ...(nodes.length ? [{ key: 'nodes', icon: <Sparkles size={16} />, text: nodes.length === 1 ? m.toast.node(nodes[0].xp) : m.toast.nodes(nodes.length, nodes.reduce((sum, item) => sum + item.xp, 0)), tone: 'node' }] : []),
    ...others.map((item, index) => {
      if (item.type === 'goal-met') return { key: `goal-${index}`, icon: <Flame size={16} />, text: m.toast.goal(item.streak), tone: 'goal' };
      if (item.type === 'level-up') return { key: `level-${item.level}`, icon: <TrendingUp size={16} />, text: m.toast.level(item.level), tone: 'level' };
      const badge = BADGES.find((entry) => entry.code === (item as { code: string }).code);
      return { key: `badge-${(item as { code: string }).code}`, icon: <Medal size={16} />, text: m.toast.badge(badge ? m.badgeLabel(badge.kind, badge.threshold) : (item as { code: string }).code), tone: 'badge' };
    }),
  ];

  // They all leave a few seconds after the last one arrived.
  useEffect(() => {
    if (!celebrations.length) return;
    const timer = window.setTimeout(() => { for (let index = celebrations.length - 1; index >= 0; index--) dismiss(index); }, SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [celebrations, dismiss]);

  if (!lines.length) return null;
  return (
    <div className="toasts" role="status" aria-live="polite">
      {lines.map((line) => (
        <div key={line.key} className={`toast toast-${line.tone}`}>
          {line.icon}<span>{line.text}</span>
        </div>
      ))}
      <button type="button" className="toast-close" aria-label={m.toast.close} onClick={() => { for (let index = celebrations.length - 1; index >= 0; index--) dismiss(index); }}><X size={12} /></button>
    </div>
  );
}
