import { Link } from 'react-router-dom';
import { LoaderCircle, Sparkles } from 'lucide-react';
import { interviewStages } from '@shared/interview';
import { Button, ScoreRing } from '../../components/ui';
import { formatDuration } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import { answered, type InterviewRecord } from './records';

export function InterviewReportView({ record, grading, error, onGrade }: { record: InterviewRecord; grading: boolean; error: string | null; onGrade: () => void }) {
  const m = useMessages(messages);
  const { report } = record;
  return (
    <div className="report panel" data-testid="report">
      {report ? (
        <>
          <header className="report-head">
            <ScoreRing score={report.total} label={m.score} />
            <div>
              <h2 className={`recommendation rec-${report.recommendation}`}>{m.recommendation[report.recommendation]}</h2>
              <p className="muted">{report.summary}</p>
              <Link to="/skills" className="btn btn-ghost btn-sm">{m.seeSkills}</Link>
            </div>
          </header>
          <h4 className="panel-label">{m.byStage}</h4>
          <ul className="rubric-bars stage-scores">
            {interviewStages.map((stage) => (
              <li key={stage.id}>
                <span>{stage.label[record.locale]}<small>{report.stages[stage.id].feedback}</small></span>
                <span className="meter"><i style={{ width: `${report.stages[stage.id].score * 10}%` }} /></span>
                <strong>{report.stages[stage.id].score}/10</strong>
              </li>
            ))}
          </ul>
          <div className="two-col compact">
            <div><h4 className="panel-label">{m.strengths}</h4><ul>{report.strengths.map((item) => <li key={item}>{item}</li>)}</ul></div>
            <div><h4 className="panel-label">{m.improvements}</h4><ul>{report.improvements.map((item) => <li key={item}>{item}</li>)}</ul></div>
          </div>
        </>
      ) : (
        <div className="lobby">
          {grading ? <p role="status"><LoaderCircle size={15} className="spin" /> {m.grading}</p> : !answered(record) ? <p>{m.nothingToGrade}</p> : (
            <>
              {error && <p className="form-error" role="alert">{m.gradeFailed(error)}</p>}
              <Button variant="primary" onClick={onGrade}><Sparkles size={14} />{m.grade}</Button>
            </>
          )}
        </div>
      )}
      <details>
        <summary>{m.transcript}</summary>
        <ol className="transcript">
          {record.turns.map((turn, index) => (
            <li key={index} className={turn.role}><span>{turn.role === 'user' ? m.you : m.interviewer} · {formatDuration(turn.at)}</span><p>{turn.content}</p></li>
          ))}
        </ol>
      </details>
    </div>
  );
}
