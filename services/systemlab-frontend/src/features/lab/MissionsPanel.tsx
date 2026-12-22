import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, Eye, Lightbulb, ShieldCheck, X } from 'lucide-react';
import { Button, Spinner } from '../../components/ui';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import { validateMission, type LabSession } from './store';

export function MissionsPanel({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const { lab, completed, results } = session;
  const [open, setOpen] = useState<string | null>(lab.missions[0]?.id ?? null);
  const [hints, setHints] = useState<Record<string, number>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [checking, setChecking] = useState<string | null>(null);

  if (!lab.missions.length) return <div className="side-scroll"><p className="muted small">{m.missionsFree}</p></div>;

  return (
    <div className="side-scroll lab-missions">
      {lab.missions.map((mission, index) => {
        const done = completed.includes(mission.id);
        const expanded = open === mission.id;
        const shown = hints[mission.id] ?? 0;
        return (
          <section key={mission.id} className={`lab-mission${done ? ' done' : ''}`} data-testid={`mission-${mission.id}`}>
            <button type="button" className="lab-mission-head" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : mission.id)}>
              {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              <span><small>{m.mission(index + 1)}{done ? ` · ${m.completed}` : ''}</small>{mission.title[locale]}</span>
              {done && <Check size={16} className="lab-ok" />}
            </button>
            {expanded && (
              <div className="lab-mission-body">
                <Markdown source={mission.instructions[locale]} />
                {mission.hints.slice(0, shown).map((hint, position) => <div key={position} className="lab-hint"><Markdown source={hint[locale]} /></div>)}
                {shown < mission.hints.length && (
                  <button type="button" className="link-button" onClick={() => setHints({ ...hints, [mission.id]: shown + 1 })}><Lightbulb size={13} />{m.hint(shown + 1, mission.hints.length)}</button>
                )}
                {mission.solution.length > 0 && (revealed[mission.id] ? (
                  <div className="lab-hint lab-solution">
                    <strong>{m.solution}</strong>
                    {mission.solution.map((step, position) => <pre key={position}><code>{step.node}:~# {step.run}</code></pre>)}
                  </div>
                ) : shown >= mission.hints.length && (
                  <button type="button" className="link-button" onClick={() => setRevealed({ ...revealed, [mission.id]: true })}><Eye size={13} />{m.showSolution}</button>
                ))}
                <ul className="lab-checks">
                  {mission.checks.map((check) => {
                    const result = results[check.id];
                    return (
                      <li key={check.id} className={result ? (result.passed ? 'passed' : 'failed') : ''} data-testid={`check-${check.id}`} data-passed={result?.passed}>
                        <span className="lab-check-title">
                          {result ? (result.passed ? <Check size={14} aria-label={m.passed} /> : <X size={14} aria-label={m.failed} />) : <i />}
                          {check.title[locale]}
                        </span>
                        {result && !result.passed && <p>{result.error ? (result.error === 'timeout' ? m.checkTimeout : m.checkError) : check.failure[locale]}</p>}
                        {result?.evidence && <details><summary>{m.evidence}</summary><pre>{result.evidence}</pre></details>}
                      </li>
                    );
                  })}
                </ul>
                <Button variant="primary" size="sm" disabled={Boolean(session.busy)} onClick={async () => { setChecking(mission.id); await validateMission(mission.id); setChecking(null); }}>
                  <ShieldCheck size={14} />{m.validate}
                </Button>
                {checking === mission.id && session.busy === 'validate' && <Spinner label={m.validating} />}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
