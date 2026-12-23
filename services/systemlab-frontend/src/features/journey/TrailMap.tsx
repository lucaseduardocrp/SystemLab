import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Boxes, Braces, Check, ChevronLeft, ChevronRight, Crosshair, FlaskConical, GraduationCap, Medal, Rocket, type LucideIcon } from 'lucide-react';
import { BADGES } from '@shared/journey/badges';
import { nodeXp, type NodeKind } from '@shared/journey/rules';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import type { TrailNode } from './nodes';

export const kindIcons: Record<NodeKind, LucideIcon> = { track: GraduationCap, lab: FlaskConical, project: Rocket, design: Boxes, dsa: Braces, challenge: Briefcase };
/** Each kind of content has its own colour (a design token), used on the trail and in the cards. */
export const kindColors: Record<NodeKind, string> = { track: 'var(--accent)', lab: 'var(--teal)', project: 'var(--sky)', design: 'var(--rose)', dsa: 'var(--caution)', challenge: 'var(--pass-fg)' };

// The path runs left to right: a step every STEP px, rising and falling around the middle line.
const HEIGHT = 460;
const STEP = 200;
const PAD = 170;
const AMPLITUDE = 100;

export type TrailItem =
  | { type: 'node'; node: TrailNode; progress: number; order: number }
  | { type: 'medal'; threshold: number; earned: boolean };

/** The content nodes of the trail with a medal after the steps that earn a "steps finished" badge. */
export function trailItems(trail: TrailNode[], progress: (node: TrailNode) => number, earned: Set<string>): TrailItem[] {
  const medals = new Set(BADGES.filter((badge) => badge.kind === 'nodes').map((badge) => badge.threshold));
  const items: TrailItem[] = [];
  trail.forEach((node, index) => {
    items.push({ type: 'node', node, progress: progress(node), order: index + 1 });
    if (medals.has(index + 1)) items.push({ type: 'medal', threshold: index + 1, earned: earned.has(`nodes:${index + 1}`) });
  });
  return items;
}

const point = (index: number) => ({ x: PAD + index * STEP, y: HEIGHT / 2 + AMPLITUDE * Math.sin(index * 1.1) });

function pathThrough(count: number): string {
  let d = '';
  for (let index = 0; index < count; index++) {
    const { x, y } = point(index);
    if (index === 0) { d += `M ${x.toFixed(1)} ${y.toFixed(1)}`; continue; }
    const previous = point(index - 1);
    d += ` C ${(previous.x + STEP / 2).toFixed(1)} ${previous.y.toFixed(1)} ${(x - STEP / 2).toFixed(1)} ${y.toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  return d;
}

/** A winding path: done steps are lit, the current one pulses, what is ahead is dim but can still be opened. */
export function TrailMap({ items }: { items: TrailItem[] }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [selected, setSelected] = useState<string | null>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(0);
  const [offset, setOffset] = useState(0);
  const centered = useRef(false);

  const currentIndex = useMemo(() => items.findIndex((item) => item.type === 'node' && item.progress < 1), [items]);
  const lastDone = currentIndex === -1 ? items.length : currentIndex;
  const width = PAD * 2 + Math.max(0, items.length - 1) * STEP;

  const maxOffset = Math.max(0, width - viewport);
  const go = (to: number) => { setSelected(null); setOffset(Math.min(maxOffset, Math.max(0, to))); };

  // A carousel: no scrollbar, the arrows (or the keyboard, or a trackpad swipe) slide it by most of a screen.
  useEffect(() => {
    const element = viewportRef.current;
    if (!element) return;
    const measure = () => setViewport(element.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  // It opens on the current step.
  useEffect(() => {
    if (!viewport || centered.current) return;
    centered.current = true;
    setOffset(Math.min(Math.max(0, width - viewport), Math.max(0, point(Math.max(0, currentIndex)).x - viewport / 2)));
  }, [viewport, width, currentIndex]);
  const page = Math.max(STEP, viewport * 0.8);
  const pages = maxOffset > 0 ? Math.ceil(maxOffset / page) + 1 : 1;
  const currentPage = Math.min(pages, Math.round(offset / page) + 1);
  // A step near the edge is brought towards the middle so its panel is not clipped.
  const select = (id: string, x: number) => {
    if (selected === id) { setSelected(null); return; }
    const screenX = x - offset;
    if (screenX < 150 || screenX > viewport - 150) {
      setOffset(Math.min(maxOffset, Math.max(0, x - viewport / 2)));
    }
    setSelected(id);
  };
  // Click outside (or Escape) closes the open panel.
  useEffect(() => {
    if (!selected) return;
    const onDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target?.closest('.trail-pop, .trail-node')) setSelected(null);
    };
    const onEscape = (event: KeyboardEvent) => { if (event.key === 'Escape') setSelected(null); };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onEscape);
    return () => { document.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onEscape); };
  }, [selected]);
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'ArrowRight') go(offset + page);
    if (event.key === 'ArrowLeft') go(offset - page);
  };
  const onWheel = (event: React.WheelEvent) => { if (Math.abs(event.deltaX) > Math.abs(event.deltaY)) go(offset + event.deltaX); };

  return (
    <>
    <div className="trail-carousel" onKeyDown={onKeyDown} onWheel={onWheel}>
      <button type="button" className="trail-arrow prev" aria-label={m.trailPrev} disabled={offset <= 0} onClick={() => go(offset - page)}><ChevronLeft size={20} /></button>
      <div className={`trail-viewport${offset > 0 ? ' can-prev' : ''}${offset < maxOffset ? ' can-next' : ''}`} ref={viewportRef}>
    <div className="trail" style={{ width, height: HEIGHT, transform: `translateX(${-offset}px)` }} data-testid="trail">
      <svg className="trail-svg" viewBox={`0 0 ${width} ${HEIGHT}`} aria-hidden="true">
        <path d={pathThrough(items.length)} className="trail-line" />
        {lastDone > 0 && <path d={pathThrough(Math.min(items.length, lastDone + 1))} className="trail-line trail-line-done" />}
      </svg>
      {items.map((item, index) => {
        const { x, y } = point(index);
        const place = { left: x, top: y };
        if (item.type === 'medal') {
          return (
            <div key={`medal-${item.threshold}`} className={`trail-spot trail-medal${item.earned ? ' earned' : ''}`} style={place}>
              <span className="trail-medal-disc"><Medal size={22} /></span>
              <span className="trail-label">{m.medal(item.threshold)}</span>
            </div>
          );
        }
        const { node } = item;
        const Icon = kindIcons[node.kind];
        const state = item.progress >= 1 ? 'done' : index === currentIndex ? 'current' : 'upcoming';
        const open = selected === node.id;
        return (
          <div key={node.id} className={`trail-spot${open ? ' open' : ''}${y > HEIGHT * 0.4 ? ' low' : ''}`} style={{ ...place, '--kc': kindColors[node.kind] } as React.CSSProperties}>
            {state === 'current' && <span className="trail-here">{m.here}</span>}
            <button type="button" className={`trail-node ${state}`} style={{ '--p': `${Math.round(item.progress * 100)}%`, '--kc': kindColors[node.kind] } as React.CSSProperties} data-partial={item.progress > 0 && item.progress < 1} aria-expanded={open} aria-label={node.title[locale]} onClick={() => select(node.id, x)} data-testid={`trail-node-${node.id}`}>
              {state === 'done' ? <Check size={24} /> : <Icon size={state === 'current' ? 28 : 22} />}
            </button>
            <span className="trail-label" title={node.title[locale]}>{node.title[locale]}</span>
            <span className="trail-xp" style={{ '--kc': kindColors[node.kind] } as React.CSSProperties}>{state === 'done' ? m.done : m.reward(nodeXp(node.kind, node.tier))}</span>
            {open && (
              <div className="trail-pop panel" role="dialog" aria-label={node.title[locale]}>
                <p className="trail-pop-kind mono-dim"><Icon size={16} />{m.stage(item.order)} · {m.kinds[node.kind]} · {m.tiers[node.tier]}</p>
                <strong>{node.title[locale]}</strong>
                <p className="mono-dim">{m.reward(nodeXp(node.kind, node.tier))} · {m.minutes(node.minutes)}{item.progress > 0 && item.progress < 1 ? ` · ${Math.round(item.progress * 100)}%` : ''}</p>
                <Link to={node.route} className="btn btn-primary btn-sm">{state === 'done' ? m.review : item.progress > 0 ? m.resume : m.start}</Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
      </div>
      <button type="button" className="trail-arrow next" aria-label={m.trailNext} disabled={offset >= maxOffset} onClick={() => go(offset + page)}><ChevronRight size={20} /></button>
    </div>
    <div className="trail-footer">
      <span className="mono-dim">{m.stage(Math.max(1, items.slice(0, Math.max(0, currentIndex)).filter((item) => item.type === 'node').length + 1))} / {items.filter((item) => item.type === 'node').length}</span>
      <div className="trail-pager" aria-label={m.pageOf(currentPage, pages)}>
        {Array.from({ length: pages }, (_, index) => (
          <button key={index} type="button" className={`trail-dot${index + 1 === currentPage ? ' active' : ''}`} aria-label={m.pageOf(index + 1, pages)} aria-current={index + 1 === currentPage} onClick={() => go(index * page)} />
        ))}
        <span className="mono-dim">{currentPage} / {pages}</span>
      </div>
      {currentIndex !== -1 && <button type="button" className="btn btn-ghost btn-sm" onClick={() => go(point(currentIndex).x - viewport / 2)}><Crosshair size={14} />{m.goCurrent}</button>}
    </div>
    </>
  );
}
