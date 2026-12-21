import { CircleCheck, CircleX, Sparkles } from 'lucide-react';
import { projectRubric, type ProjectReport } from '@shared/projects';
import { Button, ScoreRing } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import type { TestResult } from '../../runner/sandbox';
import { messages } from './messages';

export function ReportView({ report, hidden, error, onRegrade, busy }: { report: ProjectReport; hidden: TestResult[]; error: string | null; onRegrade: () => void; busy: boolean }) {
  const m = useMessages(messages);
  return (
    <div className="report panel" data-testid="report">
      <header className="report-head">
        <ScoreRing score={report.total} label={m.score} />
        <div>
          {report.recommendation && <h2 className={`recommendation rec-${report.recommendation}`}>{m.recommendation[report.recommendation]}</h2>}
          <p className="muted">{report.summary || m.preCheck}</p>
          {error && <p className="form-error" role="alert">{m.gradeFailed(error)}</p>}
          {report.total === null && <Button size="sm" disabled={busy} onClick={onRegrade}><Sparkles size={14} />{m.regrade}</Button>}
        </div>
      </header>

      <ul className="rubric-bars">
        {projectRubric.map(({ id, max }) => {
          const value = report.scores[id];
          return (
            <li key={id}>
              <span>{m[id]}</span>
              <span className="meter"><i style={{ width: `${((value ?? 0) / max) * 100}%` }} /></span>
              <strong>{value ?? '—'}/{max}</strong>
            </li>
          );
        })}
      </ul>

      {(report.strengths.length > 0 || report.improvements.length > 0) && (
        <div className="two-col compact">
          <div><h4 className="panel-label">{m.strengths}</h4><ul>{report.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div>
          <div><h4 className="panel-label">{m.improvements}</h4><ul>{report.improvements.map((item) => <li key={item}>{item}</li>)}</ul></div>
        </div>
      )}

      <h4 className="panel-label">{m.hiddenTests} · {report.hiddenPassed}/{report.hiddenTotal}</h4>
      <ul className="result-list">
        {hidden.map((test) => <li key={test.name} className={test.passed ? 'ok' : 'error'}>{test.passed ? <CircleCheck size={13} /> : <CircleX size={13} />}{test.name}</li>)}
      </ul>
    </div>
  );
}
