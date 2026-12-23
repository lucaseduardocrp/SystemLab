// One real project: its folder is read, the author is interviewed about it and gets an assessment.
import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, LoaderCircle, Phone, Sparkles } from 'lucide-react';
import { defenceSystem, realChallenge, type RealChallenge } from '@shared/challenges';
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
import { ProjectStage, ProjectSummary } from './ProjectStage';
import { answeredDefence, assessChallenge, challengeRecords, readOf, runTitle, type ChallengeRecord } from './records';
import './challenges.css';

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
      <header className="page-header"><h1>{runTitle(record, record.locale)}</h1></header>
      {stored.error && <p className="form-error" role="alert">{stored.error}</p>}
      {record.assessment ? <><AssessmentView record={record} /><p><Link to={`/challenges/${challenge.id}`}>{m.again}</Link></p></>
        : record.submittedAt && record.analysis ? <Defence record={record} update={update} flush={flush} />
          : stored.record ? <ProjectStage record={record} challenge={challenge} update={update} flush={flush} /> : <PageLoading />}
    </div>
  );
}

export interface StageProps {
  record: ChallengeRecord;
  challenge: RealChallenge;
  update: (patch: Partial<ChallengeRecord> | ((current: ChallengeRecord) => Partial<ChallengeRecord>)) => void;
  flush: () => Promise<void>;
}

function Defence({ record, update, flush }: Omit<StageProps, 'challenge'>) {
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
        system: defenceSystem({ ...readOf(current), turns, minutes: current.minutes, elapsedMinutes: elapsedSeconds / 60 }),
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
      <section className="panel"><ProjectSummary record={record} /></section>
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
