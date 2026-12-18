import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from 'lucide-react';
import type { DsaProblem, VizStep } from '@shared/dsa';
import { Button } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';

const SPEEDS = [0.5, 1, 2, 4];
const STEP_MS = 1100;

function Frame({ step }: { step: VizStep }) {
  const lit = new Set(step.grid?.highlight?.map(([row, column]) => `${row},${column}`));
  return (
    <div className="viz-frame">
      {step.arrays?.map((array) => (
        <div key={array.name} className="viz-block">
          <span className="panel-label">{array.name}</span>
          <div className="viz-array">
            {array.values.map((value, index) => {
              const pointers = Object.entries(array.pointers ?? {}).filter(([, at]) => at === index).map(([name]) => name);
              const tone = array.highlight?.includes(index) ? ' lit' : array.dim?.includes(index) ? ' dim' : '';
              return (
                <div key={index} className="viz-slot">
                  <span className="viz-pointer">{pointers.join(' ')}</span>
                  <span className={`viz-cell${tone}`}>{value}</span>
                  <span className="viz-index">{index}</span>
                </div>
              );
            })}
          </div>
        </div>
      ))}
      {step.grid && (
        <div className="viz-grid">
          {step.grid.values.map((row, r) => (
            <div key={r} className="viz-grid-row">{row.map((value, c) => <span key={c} className={`viz-cell${lit.has(`${r},${c}`) ? ' lit' : ''}`}>{value}</span>)}</div>
          ))}
        </div>
      )}
      {step.map && (
        <div className="viz-block">
          <span className="panel-label">{step.map.name}</span>
          <div className="viz-map">
            {step.map.entries.length ? step.map.entries.map(([key, value]) => <span key={key} className="viz-entry"><b>{key}</b> → {value}</span>) : <span className="muted small">∅</span>}
          </div>
        </div>
      )}
      {step.stack && (
        <div className="viz-block">
          <span className="panel-label">{step.stack.name}</span>
          <div className="viz-map">{step.stack.items.length ? step.stack.items.map((item, index) => <span key={index} className="viz-entry">{item}</span>) : <span className="muted small">∅</span>}</div>
        </div>
      )}
    </div>
  );
}

/** Steps through the reference algorithm over a preset or a custom input. */
export function VizPlayer({ problem }: { problem: DsaProblem }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [preset, setPreset] = useState(0);
  const [custom, setCustom] = useState<unknown[] | null>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [draftError, setDraftError] = useState(false);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);

  const args = custom ?? problem.inputs[preset].args;
  const steps = useMemo(() => {
    try {
      // A custom input may not have the shape the trace expects.
      const result = problem.trace(args);
      return result.length ? result.slice(0, 500) : null;
    } catch {
      return null;
    }
  }, [problem, args]);
  const last = (steps?.length ?? 1) - 1;
  const step = steps?.[Math.min(index, last)];

  useEffect(() => { setIndex(0); setPlaying(false); }, [steps]);
  useEffect(() => {
    if (!playing) return;
    if (index >= last) { setPlaying(false); return; }
    const timer = window.setTimeout(() => setIndex(index + 1), STEP_MS / speed);
    return () => window.clearTimeout(timer);
  }, [playing, index, last, speed]);

  function applyCustom() {
    try {
      const value = JSON.parse(draft ?? '') as unknown;
      if (!Array.isArray(value) || value.length !== problem.params.length) throw new Error('shape');
      problem.trace(value);
      setCustom(value);
      setDraftError(false);
    } catch {
      setDraftError(true);
    }
  }

  return (
    <div className="viz" data-testid="viz">
      <div className="viz-presets" role="group" aria-label={m.preset}>
        {problem.inputs.map((input, i) => (
          <Button key={input.label.en} size="sm" variant="toggle" active={!custom && draft === null && preset === i} onClick={() => { setPreset(i); setCustom(null); setDraft(null); }}>{input.label[locale]}</Button>
        ))}
        <Button size="sm" variant="toggle" active={custom !== null || draft !== null} onClick={() => setDraft(JSON.stringify(args))}>{m.custom}</Button>
      </div>
      {draft !== null && (
        <form className="viz-custom" onSubmit={(event) => { event.preventDefault(); applyCustom(); }}>
          <input value={draft} onChange={(event) => setDraft(event.target.value)} aria-label={m.args} />
          <Button type="submit" size="sm">{m.customApply}</Button>
          {draftError && <span className="form-error">{m.customError}</span>}
        </form>
      )}
      {step ? <Frame step={step} /> : <p className="hint-box">{m.customError}</p>}
      {step && (
        <>
          <p className="viz-note" aria-live="polite">{step.note[locale]}</p>
          {step.result !== undefined && <p className="viz-result" data-testid="viz-result">{m.answer}: <code>{step.result}</code></p>}
          <div className="viz-controls">
            <Button size="sm" aria-label={m.restart} title={m.restart} onClick={() => { setIndex(0); setPlaying(false); }}><RotateCcw size={14} /></Button>
            <Button size="sm" aria-label={m.previous} title={m.previous} disabled={index === 0} onClick={() => setIndex(index - 1)}><ChevronLeft size={14} /></Button>
            <Button size="sm" variant="primary" aria-label={playing ? m.pause : m.play} onClick={() => { if (index >= last) setIndex(0); setPlaying(!playing); }}>{playing ? <Pause size={14} /> : <Play size={14} />}</Button>
            <Button size="sm" aria-label={m.next} title={m.next} disabled={index >= last} onClick={() => setIndex(index + 1)}><ChevronRight size={14} /></Button>
            <input type="range" min={0} max={last} value={Math.min(index, last)} aria-label={m.viz} onChange={(event) => { setIndex(Number(event.target.value)); setPlaying(false); }} />
            <span className="mono-dim">{m.stepOf(Math.min(index, last) + 1, last + 1)}</span>
            <select value={speed} aria-label={m.speed} onChange={(event) => setSpeed(Number(event.target.value))}>
              {SPEEDS.map((value) => <option key={value} value={value}>{value}x</option>)}
            </select>
          </div>
        </>
      )}
    </div>
  );
}
