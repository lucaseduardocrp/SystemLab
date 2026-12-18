import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ReactFlowProvider } from '@xyflow/react';
import { ArrowLeft, Check, LoaderCircle, Phone } from 'lucide-react';
import { interviewStages } from '@shared/interview';
import { useElapsed } from '../../components/Countdown';
import { Button, ErrorState, PageLoading } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { useRecord } from '../../practice/useRecord';
import { CanvasEditor } from '../../workspace/CanvasEditor';
import { fromFlow } from '../../workspace/designModel';
import { useDesignCanvas } from '../../workspace/useDesignCanvas';
import { CallPanel } from './CallPanel';
import { InterviewReportView } from './InterviewReportView';
import { messages } from './messages';
import { answered, gradeInterview, interviewRecords, type InterviewRecord } from './records';
import { useInterviewCall } from './useInterviewCall';

export function InterviewRoomPage() {
  const m = useMessages(messages);
  const { interviewId = '' } = useParams();
  const loaded = useAsync(() => interviewRecords.get(interviewId), [interviewId]);

  if (loaded.loading) return <PageLoading />;
  if (!loaded.data) return <div className="container page"><ErrorState message={loaded.error ?? m.noHistory} onRetry={loaded.reload} /><Link to="/interview">{m.back}</Link></div>;
  return <ReactFlowProvider><Room key={interviewId} initial={loaded.data} /></ReactFlowProvider>;
}

function Room({ initial }: { initial: InterviewRecord }) {
  const m = useMessages(messages);
  const stored = useRecord(interviewRecords, initial.id, () => initial);
  const record = stored.record ?? initial;
  const { update, flush } = stored;

  const [revision, setRevision] = useState(0);
  const canvas = useDesignCanvas(initial.design, initial.locale, useCallback(() => setRevision((value) => value + 1), []));
  const design = () => ({ ...fromFlow(canvas.nodes, canvas.edges), notes: '', mermaid: '' });
  useEffect(() => {
    if (revision) update({ design: design() });
    // Only a change of the design is written; selecting and dragging are not.
  }, [revision, update]);

  const latest = useRef(record);
  latest.current = { ...record, design: design() };
  const call = useInterviewCall({
    record: () => latest.current,
    onTurns: (turns) => update({ turns }),
    onStage: (stage) => update((current) => ({ stage: Math.max(current.stage, stage) })),
  });

  // The clock only runs while the call is connected, and carries on where it stopped.
  const [anchor, setAnchor] = useState<number>();
  const running = useElapsed(anchor ?? 0, anchor ? undefined : 1);
  const elapsed = anchor ? running : record.elapsedSeconds;
  const seconds = Math.floor(elapsed / 5) * 5;
  useEffect(() => {
    if (anchor) update({ elapsedSeconds: seconds });
  }, [anchor, seconds, update]);

  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);

  async function grade(finished: InterviewRecord) {
    if (!answered(finished)) return;
    setGrading(true);
    setGradeError(null);
    try {
      update({ report: await gradeInterview(finished) });
      await flush();
    } catch (error) {
      setGradeError(error instanceof Error ? error.message : String(error));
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
    const turns = call.hangUp() ?? latest.current.turns;
    const patch = { turns, design: latest.current.design, finishedAt: new Date().toISOString(), elapsedSeconds: Math.round(elapsed) };
    setAnchor(undefined);
    update(patch);
    await flush();
    await grade({ ...latest.current, ...patch });
  }

  const finished = Boolean(record.finishedAt);
  return (
    <div className="practice interview">
      <div className="workspace-bar">
        <div className="workspace-title">
          <Link to="/interview" className="icon-btn" aria-label={m.back} title={m.back}><ArrowLeft size={16} /></Link>
          <strong>{record.problem.title}</strong>
          <span className="mono-dim">{m.minutes(record.minutes)} · {record.style === 'real' ? m.real : m.practice}</span>
        </div>
        {stored.error && <span className="form-error">{stored.error}</span>}
      </div>

      {finished ? (
        <div className="practice-report">
          <InterviewReportView record={record} grading={grading} error={gradeError} onGrade={() => void grade(latest.current)} />
        </div>
      ) : (
        <div className="practice-body">
          <aside className="side-panel left-panel">
            <div className="side-scroll">
              <p className="body-text small">{record.problem.statement}</p>
              <h4 className="panel-label">{m.stages}</h4>
              <ol className="stage-list">
                {interviewStages.map((stage, index) => {
                  const state = index + 1 < record.stage ? 'done' : index + 1 === record.stage ? 'current' : 'pending';
                  return (
                    <li key={stage.id} className={state} aria-current={state === 'current' ? 'step' : undefined}>
                      <i>{state === 'done' && <Check size={11} />}</i>{stage.label[record.locale]}
                    </li>
                  );
                })}
              </ol>
            </div>
          </aside>
          <main className="workspace-center">
            <CanvasEditor {...canvas.editorProps} overlay={null} />
          </main>
          <aside className="side-panel right-panel">
            <div className="side-scroll">
              {call.state ? <CallPanel record={record} call={call} elapsed={elapsed} onEnd={() => void end()} /> : (
                <div className="lobby">
                  <span className="lobby-avatar"><Phone size={28} /></span>
                  <h3>{m.lobby}</h3>
                  {record.input === 'voice' && <p className="muted small">{m.lobbyVoice}</p>}
                  <Button variant="primary" disabled={call.joining} onClick={() => void join()}>
                    {call.joining ? <LoaderCircle size={15} className="spin" /> : <Phone size={15} />}
                    {call.joining ? m.joining : record.turns.length ? m.rejoin : m.join}
                  </Button>
                  {record.turns.length > 0 && <Button variant="chaos" size="sm" disabled={call.joining} onClick={() => void end()}>{m.end}</Button>}
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
