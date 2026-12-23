import { dimensions, realChallenge } from '@shared/challenges';
import { ScoreRing } from '../../components/ui';
import { formatDuration } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import type { ChallengeRecord } from './records';

export function AssessmentView({ record }: { record: ChallengeRecord }) {
  const m = useMessages(messages);
  const result = record.assessment!;
  const list = (title: string, items: string[]) => items.length > 0 && <div><h4 className="panel-label">{title}</h4><ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul></div>;
  const place = (evidence: string) => evidence && <code className="mono-dim">{evidence}</code>;
  const { analysis } = record;
  return (
    <div className="report panel" data-testid="assessment">
      <header className="report-head">
        <ScoreRing score={result.score} label={m.score} />
        <div>
          <p className="panel-label">{m.level}</p>
          <h2 data-testid="assessment-level">{m.levels[result.level]}</h2>
          <p>{result.summary}</p>
          <p className="muted">{result.levelReason}</p>
        </div>
      </header>
      <p className="hint-box">{m.disclaimer}</p>
      <h4 className="panel-label">{m.byDimension} · {m.scale}</h4>
      <ul className="rubric-bars stage-scores">
        {dimensions.map(({ id, label }) => (
          <li key={id}>
            <span>{label[record.locale]}<small>{result.dimensions[id].evidence}</small></span>
            <span className="meter"><i style={{ width: `${result.dimensions[id].score * 25}%` }} /></span>
            <strong>{result.dimensions[id].score}/4</strong>
          </li>
        ))}
      </ul>
      {result.decisions.length > 0 && <h4 className="panel-label">{m.decisions}</h4>}
      <ul className="challenge-decisions">
        {result.decisions.map((item, index) => (
          <li key={index}><strong className={`verdict-${item.verdict}`}>{m.verdicts[item.verdict]}</strong> · <strong>{item.decision}</strong><p>{item.why}</p><p className="muted small">{m.practice}: {item.practice}</p></li>
        ))}
      </ul>
      <div className="two-col compact">{list(m.strengths, result.strengths)}{list(m.improvements, result.improvements)}{list(m.nextLevel, result.nextLevel)}{list(m.signals, realChallenge(record.challengeId)?.seniorSignals ?? [])}</div>
      {analysis && (
        <section data-testid="code-review">
          <h3>{m.codeReview}</h3>
          <p className="muted small">{m.codeReviewHint(record.project!.files.length, record.project!.totalFiles)}</p>
          {analysis.weaknesses.length > 0 && <h4 className="panel-label">{m.codeWeak}</h4>}
          <ul className="challenge-decisions">{analysis.weaknesses.map((item, index) => <li key={index}><strong className={`severity-${item.severity}`}>{m.severities[item.severity]}</strong> · <strong>{item.point}</strong> {place(item.evidence)}<p className="muted small">{m.fix}: {item.fix}</p></li>)}</ul>
          {analysis.strengths.length > 0 && <h4 className="panel-label">{m.codeStrong}</h4>}
          <ul>{analysis.strengths.map((item, index) => <li key={index}>{item.point} {place(item.evidence)}</li>)}</ul>
          {analysis.requirements.length > 0 && <h4 className="panel-label">{m.requirements}</h4>}
          <ul>{analysis.requirements.map((item, index) => <li key={index}><strong className={`requirement-${item.status}`}>{m.requirementStatus[item.status]}</strong> · {item.requirement} {place(item.evidence)}</li>)}</ul>
        </section>
      )}
      <details><summary>{m.transcript}</summary>
        <ol className="transcript">{record.turns.map((turn, index) => <li key={index} className={turn.role}><span>{formatDuration(turn.at)}</span><p>{turn.content}</p></li>)}</ol>
      </details>
    </div>
  );
}
