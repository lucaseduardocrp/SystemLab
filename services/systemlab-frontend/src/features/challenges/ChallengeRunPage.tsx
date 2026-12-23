// One real project: the report is written, handed in, defended on a call and assessed.
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Phone, Send, Sparkles, X } from 'lucide-react';
import { defenceLengths, defenceSystem, realChallenge, reportSections, reportText, requiredSections, type RealChallenge } from '@shared/challenges';
import { interviewerMessages } from '@shared/interview';
import { ai } from '../../api/ai';
import { useElapsed } from '../../components/Countdown';
import { Button, ErrorState, PageLoading } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { useRecord } from '../../practice/useRecord';
import { CallPanel } from '../interview/CallPanel';
import { useCall } from '../interview/useCall';
import { AssessmentView } from './AssessmentView';
import { messages } from './messages';
import { answeredDefence, assessChallenge, challengeRecords, reportReady, type ChallengeRecord } from './records';
import './challenges.css';

const MAX_FILES = 10;
const MAX_CHARS = 60_000;

export function ChallengeRunPage() {
  const m = useMessages(messages);
  const { runId = '' } = useParams();
  const loaded = useAsync(() => challengeRecords.get(runId), [runId]);
  if (loaded.loading) return <PageLoading />;
  const challenge = loaded.data && realChallenge(loaded.data.challengeId);
  if (!loaded.data || !challenge) return <div className="container page"><ErrorState message={loaded.error ?? m.notFound} onRetry={loaded.reload} /><Link to="/challenges">{m.back}</Link></div>;
  return <Run key={runId} initial={loaded.data} challenge={challenge} />;
}

function Run({ initial, challenge }: { initial: ChallengeRecord; challenge: RealChallenge }) {
  const m = useMessages(messages);
  const stored = useRecord(challengeRecords, initial.id, () => initial);
  const record = stored.record ?? initial;
  const { update, flush } = stored;
  return (
    <div className="container page">
      <Link to="/challenges" className="back-link"><ArrowLeft size={14} />{m.back}</Link>
      <header className="page-header"><h1>{challenge.title[record.locale]}</h1></header>
      {stored.error && <p className="form-error" role="alert">{stored.error}</p>}
      {record.assessment ? <><AssessmentView record={record} /><p><Link to={`/challenges/${challenge.id}`}>{m.again}</Link></p></>
        : record.submittedAt ? <Defence record={record} challenge={challenge} update={update} flush={flush} />
          : stored.record ? <Report record={record} challenge={challenge} update={update} flush={flush} /> : <PageLoading />}
    </div>
  );
}

interface StageProps {
  record: ChallengeRecord;
  challenge: RealChallenge;
  update: (patch: Partial<ChallengeRecord> | ((current: ChallengeRecord) => Partial<ChallengeRecord>)) => void;
  flush: () => Promise<void>;
}

function Report({ record, challenge, update, flush }: StageProps) {
  const m = useMessages(messages);
  const status = useAsync(() => ai.status(), []);
  const [skipped, setSkipped] = useState<string[]>([]);
  const { report, locale } = record;

  async function attach(event: ChangeEvent<HTMLInputElement>) {
    const picked = [...(event.target.files ?? [])];
    event.target.value = '';
    const files = [...report.files];
    const refused: string[] = [];
    for (const file of picked) {
      const content = file.size > MAX_CHARS * 4 ? '\0' : await file.text();
      const size = files.reduce((sum, item) => sum + item.content.length, content.length);
      // A NUL character means a binary file.
      if (files.length >= MAX_FILES || size > MAX_CHARS || content.includes('\0') || files.some((item) => item.name === file.name)) refused.push(file.name);
      else files.push({ name: file.name, content });
    }
    setSkipped(refused);
    update((current) => ({ report: { ...current.report, files } }));
  }

  return (
    <>
      <details className="panel"><summary>{m.requirements}</summary>
        <p>{challenge.context[locale]}</p>
        <ul>{[...challenge.requirements, ...challenge.constraints, ...challenge.deliverables].map((item) => <li key={item.en}>{item[locale]}</li>)}</ul>
      </details>
      <section className="panel challenge-report" data-testid="challenge-report">
        <h2 className="panel-title">{m.report}</h2>
        <p className="muted">{m.how}</p>
        {reportSections.map((id) => (
          <label key={id}>{m.sections[id][0]}<small>{m.sections[id][1]}</small>
            <textarea rows={id === 'links' ? 2 : 6} maxLength={12_000} required={requiredSections.includes(id)} data-testid={`section-${id}`} value={report.sections[id] ?? ''} onChange={(event) => { const text = event.target.value; update((current) => ({ report: { ...current.report, sections: { ...current.report.sections, [id]: text } } })); }} />
          </label>
        ))}
        <label>{m.files}<small>{m.filesHint}</small><input type="file" multiple onChange={(event) => void attach(event)} /></label>
        <ul>{report.files.map((file) => <li key={file.name}>{file.name} <button type="button" className="icon-btn" aria-label={`${m.removeFile} ${file.name}`} onClick={() => update((current) => ({ report: { ...current.report, files: current.report.files.filter((item) => item.name !== file.name) } }))}><X size={12} /></button></li>)}</ul>
        {skipped.length > 0 && <p className="form-error">{m.fileSkipped(skipped.join(', '))}</p>}
        <div className="toolbar">
          <label>{m.length}<select value={record.minutes} onChange={(event) => update({ minutes: Number(event.target.value) })}>{defenceLengths.map((minutes) => <option key={minutes} value={minutes}>{m.minutes(minutes)}</option>)}</select></label>
          <label>{m.input}<select value={record.input} onChange={(event) => update({ input: event.target.value as ChallengeRecord['input'] })}><option value="text">{m.text}</option><option value="voice">{m.voice}</option></select></label>
        </div>
        {!status.loading && !status.data && <p className="hint-box">{m.noAi} <Link to="/settings">{m.settings}</Link></p>}
        <Button variant="primary" disabled={!reportReady(report) || !status.data} onClick={() => { update({ submittedAt: new Date().toISOString() }); void flush(); }}><Send size={14} />{m.submit}</Button>
        <p className="muted small">{m.submitHint}</p>
      </section>
    </>
  );
}

function Defence({ record, challenge, update, flush }: StageProps) {
  const m = useMessages(messages);
  const latest = useRef(record);
  latest.current = record;
  const [anchor, setAnchor] = useState<number>();
  const running = useElapsed(anchor ?? 0, anchor ? undefined : 1);
  const elapsed = anchor ? running : record.elapsedSeconds;
  const seconds = Math.floor(elapsed / 5) * 5;
  useEffect(() => { if (anchor) update({ elapsedSeconds: seconds }); }, [anchor, seconds, update]);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const call = useCall({
    session: () => latest.current,
    onTurns: (turns) => update({ turns }),
    async reply(turns, elapsedSeconds, onDelta, signal) {
      const current = latest.current;
      await ai.streamChat({
        system: defenceSystem({ challenge, report: current.report, minutes: current.minutes, elapsedMinutes: elapsedSeconds / 60, locale: current.locale }),
        messages: interviewerMessages(turns), maxTokens: 700,
      }, onDelta, signal);
    },
  });

  async function grade(finished: ChallengeRecord) {
    if (!answeredDefence(finished)) return;
    setGrading(true);
    setError(null);
    try {
      update({ assessment: await assessChallenge(finished) });
      await flush();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setGrading(false);
    }
  }
  async function join() {
    setAnchor(Date.now() - latest.current.elapsedSeconds * 1000);
    await call.join();
  }
  async function end() {
    if (!window.confirm(m.endConfirm)) return;
    const patch = { turns: call.hangUp() ?? latest.current.turns, finishedAt: new Date().toISOString(), elapsedSeconds: Math.round(elapsed) };
    setAnchor(undefined);
    update(patch);
    await flush();
    await grade({ ...latest.current, ...patch });
  }

  if (record.finishedAt) {
    return (
      <div className="panel lobby">
        {grading ? <p role="status"><LoaderCircle size={15} className="spin" /> {m.grading}</p> : !answeredDefence(record)
          ? <><p>{m.nothing}</p><Button onClick={() => update({ finishedAt: undefined })}>{m.rejoin}</Button></>
          : <>{error && <p className="form-error" role="alert">{m.gradeFailed} {error}</p>}<Button variant="primary" onClick={() => void grade(record)}><Sparkles size={14} />{m.grade}</Button></>}
      </div>
    );
  }
  return (
    <div className="challenge-room">
      <section className="panel"><h2 className="panel-title">{m.yourReport}</h2><p className="challenge-text small">{reportText(record.report, 40_000)}</p></section>
      <section className="panel">
        {call.state ? <CallPanel record={record} call={call} elapsed={elapsed} onEnd={() => void end()} board={false} /> : (
          <div className="lobby">
            <span className="lobby-avatar"><Phone size={28} /></span>
            <h3>{m.lobby}</h3>
            <p className="muted small">{m.lobbyLead}</p>
            <Button variant="primary" disabled={call.joining} onClick={() => void join()}>{call.joining ? <LoaderCircle size={15} className="spin" /> : <Phone size={15} />}{call.joining ? m.joining : record.turns.length ? m.rejoin : m.join}</Button>
            {record.turns.length > 0 && <Button size="sm" disabled={call.joining} onClick={() => void end()}>{m.end}</Button>}
          </div>
        )}
      </section>
    </div>
  );
}
