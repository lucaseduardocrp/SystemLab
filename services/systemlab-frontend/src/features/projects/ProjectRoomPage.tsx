import { useState } from 'react';
import type React from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CircleCheck, CircleX, Flag, FlaskConical, LoaderCircle, RotateCcw, SkipForward, Undo2 } from 'lucide-react';
import { filesAddedAt, nextPhase, projectPhases, projectScenario, type ProjectScenario } from '@shared/projects';
import { AssistantChat } from '../../components/AssistantChat';
import { CodeEditor } from '../../components/CodeEditor';
import { Countdown, useElapsed } from '../../components/Countdown';
import { Tabs } from '../../components/Tabs';
import { Button, EmptyState, ErrorState, PageLoading } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { useRecord } from '../../practice/useRecord';
import type { TestsResponse } from '../../runner/sandbox';
import { PanelResizer, usePanelWidth } from '../../workspace/PanelResizer';
import { FileTree } from './FileTree';
import { messages } from './messages';
import { createRound, gradeRound, projectRecords, runVisibleTests, type ProjectRound } from './records';
import { ReportView } from './ReportView';

const OUTPUT_KEY = 'systemlab:panel:project-output';
const OUTPUT_MIN = 80;
const OUTPUT_DEFAULT = 260;

const emptyRound = (id: string): ProjectRound => ({
  id, updatedAt: '', scenarioId: '', startedAt: '', phase: 'orientation', phaseStartedAt: '', files: {}, testRuns: 0, appliedSuggestions: 0, interviewer: [], assistant: [],
});

export function ProjectRoomPage() {
  const { roundId = '' } = useParams();
  return <Loader key={roundId} roundId={roundId} />;
}

function Loader({ roundId }: { roundId: string }) {
  const m = useMessages(messages);
  const state = useRecord(projectRecords, roundId, () => emptyRound(roundId));
  if (!state.record) return state.error ? <div className="container page"><ErrorState message={state.error} /></div> : <PageLoading />;
  const scenario = projectScenario(state.record.scenarioId);
  if (!scenario) return <div className="container page"><EmptyState icon={<FlaskConical size={22} />} title={m.notFound} body={roundId} action={<Link to={categoryPath('projects', state.record.scenarioId)}>{m.back}</Link>} /></div>;
  return <Room scenario={scenario} round={state.record} update={state.update} flush={state.flush} />;
}

interface RoomProps {
  scenario: ProjectScenario;
  round: ProjectRound;
  update: (patch: Partial<ProjectRound> | ((current: ProjectRound) => Partial<ProjectRound>)) => void;
  flush: () => Promise<void>;
}

function Room({ scenario, round, update, flush }: RoomProps) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const navigate = useNavigate();
  const [selected, setSelected] = useState('README.md');
  const [tests, setTests] = useState<TestsResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [grading, setGrading] = useState(false);
  const [gradeError, setGradeError] = useState<string | null>(null);
  const [chatTab, setChatTab] = useState<'interviewer' | 'assistant'>('interviewer');
  const [undo, setUndo] = useState<{ path: string; content: string } | null>(null);
  const files = usePanelWidth('project-files', 210, 150, 360, '--left-width');
  const [outputHeight, setOutputHeight] = useState(() => Number(localStorage.getItem(OUTPUT_KEY)) || OUTPUT_DEFAULT);
  const resizeOutput = (value: number) => {
    const next = Math.round(Math.min(window.innerHeight - 260, Math.max(OUTPUT_MIN, value)));
    setOutputHeight(next);
    localStorage.setItem(OUTPUT_KEY, String(next));
  };
  const startOutputDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    event.preventDefault();
    const handle = event.currentTarget;
    const origin = event.clientY;
    const base = outputHeight;
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add('is-resizing', 'row');
    const move = (moved: globalThis.PointerEvent) => resizeOutput(base + origin - moved.clientY);
    const finish = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', finish);
      handle.removeEventListener('pointercancel', finish);
      document.body.classList.remove('is-resizing', 'row');
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', finish);
    handle.addEventListener('pointercancel', finish);
  };
  const chat = usePanelWidth('project-chat', 360, 280, 640, '--right-width');
  const finished = Boolean(round.report);
  const elapsed = useElapsed(Date.parse(round.phaseStartedAt), round.finishedAt ? Date.parse(round.finishedAt) : undefined);
  const path = selected in round.files ? selected : 'README.md';
  const next = nextPhase(round.phase);
  const coding = round.phase === 'fix' || round.phase === 'extend' || round.phase === 'twist';

  async function run() {
    if (running) return;
    setRunning(true);
    setTests(await runVisibleTests(round.files));
    update((current) => ({ testRuns: current.testRuns + 1 }));
    setRunning(false);
  }

  function advance() {
    if (!next) return;
    setTests(null);
    update((current) => ({
      phase: next,
      phaseStartedAt: new Date().toISOString(),
      files: { ...current.files, ...filesAddedAt(scenario, next) },
      interviewer: [...current.interviewer, { role: 'assistant', content: scenario.questions[next][locale] }],
    }));
    setChatTab('interviewer');
  }

  async function finish() {
    setGrading(true);
    setGradeError(null);
    const { hidden, report, error } = await gradeRound(round, locale);
    update({ hidden, report, finishedAt: round.finishedAt ?? new Date().toISOString() });
    await flush();
    setGradeError(error);
    setGrading(false);
  }

  function apply(target: string, code: string) {
    setUndo({ path: target, content: round.files[target] ?? '' });
    update((current) => ({ files: { ...current.files, [target]: `${code}\n` }, appliedSuggestions: current.appliedSuggestions + 1 }));
    setSelected(target);
  }

  const assistantSystem = () => [
    'You are an AI coding assistant inside a practical interview. Help with what is asked, concisely.',
    'When you propose code, give the whole new content of one file in a fenced block whose first line is the language and the path, like ```ts src/search.ts.',
    `Answer in ${locale === 'pt-BR' ? 'Brazilian Portuguese' : 'English'}.`,
    `Current task: ${coding ? scenario.tickets[round.phase as 'fix'].en : 'explore the repository'}`,
    `The candidate has ${path} open.`,
    ...Object.entries(round.files).map(([name, content]) => `--- ${name}\n${content}`),
  ].join('\n\n').slice(0, 58_000);

  const interviewerSystem = () => [
    'You are the interviewer of a practical coding round. Ask one short follow-up question at a time about the candidate\'s reasoning, testing and use of the AI assistant. Do not solve the task for them.',
    `Speak ${locale === 'pt-BR' ? 'Brazilian Portuguese' : 'English'}. Current phase: ${round.phase}.`,
    `Tickets: ${Object.values(scenario.tickets).map((ticket) => ticket.en).join(' | ')}`,
    `The candidate ran the tests ${round.testRuns} times and applied ${round.appliedSuggestions} suggestions.`,
    ...Object.entries(round.files).filter(([name]) => name.startsWith('src/')).map(([name, content]) => `--- ${name}\n${content}`),
  ].join('\n\n').slice(0, 58_000);

  const passed = tests?.results.filter((result) => result.passed).length ?? 0;
  return (
    <div className="practice">
      <div className="workspace-bar">
        <div className="workspace-title">
          <Link to={categoryPath('projects', scenario.id)} className="icon-btn" aria-label={m.back} title={m.back}><ArrowLeft size={16} /></Link>
          <strong>{scenario.title[locale]}</strong>
          <span className="mono-dim">{scenario.company}</span>
        </div>
        <ol className="phase-bar">
          {projectPhases.map((phase, index) => (
            <li key={phase} className={finished || index < projectPhases.indexOf(round.phase) ? 'done' : phase === round.phase ? 'current' : ''} aria-current={phase === round.phase && !finished ? 'step' : undefined}>
              {finished || index < projectPhases.indexOf(round.phase) ? <Check size={11} /> : null}{m.phases[phase]}
            </li>
          ))}
        </ol>
        <div className="workspace-actions">
          {!finished ? (
            <>
              <Countdown elapsed={elapsed} minutes={scenario.minutes[round.phase]} label={m.phases[round.phase]} />
              <Button size="sm" disabled={running} onClick={() => void run()}>{running ? <LoaderCircle size={14} className="spin" /> : <FlaskConical size={14} />}{m.run}</Button>
              {next && <Button size="sm" variant="primary" onClick={advance}><SkipForward size={14} />{m.advance(m.phases[next])}</Button>}
              <Button size="sm" variant={next ? 'ghost' : 'primary'} disabled={grading} onClick={() => { if (window.confirm(m.endConfirm)) void finish(); }}>{grading ? <LoaderCircle size={14} className="spin" /> : <Flag size={14} />}{m.end}</Button>
            </>
          ) : (
            <Button size="sm" onClick={() => void createRound(scenario, locale).then((created) => navigate(`/projects/${created.id}`))}><RotateCcw size={14} />{m.newRound}</Button>
          )}
        </div>
      </div>

      <div className="practice-body" style={{ ...files.style, ...chat.style }}>
        <aside className="side-panel left-panel">
          <PanelResizer panel={files} edge="right" label={m.resizeFiles} />
          <div className="side-scroll">
            <span className="panel-label">{m.files}</span>
            <FileTree paths={Object.keys(round.files)} selected={path} onSelect={setSelected} label={m.files} />
          </div>
        </aside>

        {grading ? (
          <main className="practice-report"><p className="muted"><LoaderCircle size={15} className="spin" /> {m.grading}</p></main>
        ) : round.report ? (
          <main className="practice-report"><ReportView report={round.report} hidden={round.hidden ?? []} error={gradeError} busy={grading} onRegrade={() => void finish()} /></main>
        ) : (
          <main className="practice-editor">
            <div className="task-banner">
              <span className="panel-label">{m.task} · {m.phases[round.phase]}</span>
              <Markdown source={coding ? scenario.tickets[round.phase as 'fix'][locale] : round.phase === 'orientation' ? m.orientationTask : m.debriefTask} />
            </div>
            <div className="editor-bar">
              <span className="mono-dim">{path}</span>
              <span className="spacer" />
              {undo && <Button size="sm" onClick={() => { update((current) => ({ files: { ...current.files, [undo.path]: undo.content } })); setSelected(undo.path); setUndo(null); }}><Undo2 size={13} />{m.undo}</Button>}
              {path.includes('.test.') && <span className="mono-dim">{m.readOnly}</span>}
            </div>
            <CodeEditor key={path} label={m.editor} language="typescript" value={round.files[path] ?? ''} readOnly={path.includes('.test.')} onRun={() => void run()}
              onChange={(value) => update((current) => ({ files: { ...current.files, [path]: value } }))} />
            <div className="output-resizer" role="separator" aria-orientation="horizontal" aria-label={m.resizeOutput} title={m.resizeOutput} tabIndex={0}
              aria-valuenow={outputHeight} aria-valuemin={OUTPUT_MIN}
              onPointerDown={startOutputDrag} onDoubleClick={() => resizeOutput(OUTPUT_DEFAULT)}
              onKeyDown={(event) => { if (event.key === 'ArrowUp' || event.key === 'ArrowDown') { event.preventDefault(); resizeOutput(outputHeight + (event.key === 'ArrowUp' ? 24 : -24)); } }} />
            <section className="test-output" aria-live="polite" style={{ flexBasis: outputHeight }}>
              <header><span className="panel-label">{m.output}</span>{tests && <strong data-testid="test-summary" className={passed === tests.results.length ? 'ok' : 'error'}>{m.summary(passed, tests.results.length - passed)}</strong>}</header>
              {running ? <p className="muted small">{m.running}</p> : !tests ? <p className="muted small">{m.notRun}</p> : (
                <ul className="result-list">
                  {tests.error && <li className="error">{tests.error}</li>}
                  {tests.results.map((result, index) => (
                    <li key={`${result.name}-${index}`} className={result.passed ? 'ok' : 'error'}>
                      {result.passed ? <CircleCheck size={13} /> : <CircleX size={13} />}<span>{result.name}{result.error && <small>{result.error}</small>}</span>
                    </li>
                  ))}
                  {tests.logs.map((line, index) => <li key={`log-${index}`} className="log">{line}</li>)}
                </ul>
              )}
            </section>
          </main>
        )}

        <aside className="side-panel right-panel">
          <PanelResizer panel={chat} edge="left" label={m.resizeChat} />
          <Tabs label={m.interviewer} value={chatTab} onChange={setChatTab} items={[{ id: 'interviewer', label: m.interviewer }, { id: 'assistant', label: m.assistant }]} />
          <div className="side-scroll">
            {chatTab === 'interviewer' ? (
              <AssistantChat key="interviewer" testId="interviewer" author={m.interviewer} placeholder={m.answerPlaceholder} recordOnly system={interviewerSystem} intro={m.interviewerIntro}
                history={round.interviewer} onHistory={(interviewer) => update({ interviewer })} />
            ) : (
              <AssistantChat key="assistant" system={assistantSystem} intro={m.assistantIntro} history={round.assistant} onHistory={(assistant) => update({ assistant })}
                codeActions={finished ? undefined : (code, info) => {
                  const named = info.split(/\s+/)[1];
                  const target = named && named in round.files && !named.includes('.test.') ? named : path;
                  return target.includes('.test.') || target.endsWith('.md') ? null : <Button size="sm" onClick={() => apply(target, code)}>{m.apply(target)}</Button>;
                }} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
