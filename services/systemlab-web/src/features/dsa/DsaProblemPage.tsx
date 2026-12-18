import { useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AArrowDown, AArrowUp, ArrowLeft, Bug, CloudOff, Lightbulb, Play, RotateCcw, Send, Sparkles } from 'lucide-react';
import { dsaProblem, starterCode, VISIBLE_CASES, type DsaLanguage, type DsaProblem } from '@shared/dsa';
import { AssistantChat } from '../../components/AssistantChat';
import { CodeEditor } from '../../components/CodeEditor';
import { useElapsed } from '../../components/Countdown';
import { Tabs } from '../../components/Tabs';
import { Button, DifficultyBadge, EmptyState, ErrorState, PageLoading, TagChip } from '../../components/ui';
import { useI18n } from '../../i18n';
import { formatDuration } from '../../lib/format';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { useRecord } from '../../practice/useRecord';
import { runCases } from '../../runner/run';
import { PanelResizer, usePanelWidth } from '../../workspace/PanelResizer';
import { messages } from './messages';
import { dsaRecords, newProgress, type DsaProgress } from './progress';
import { TestsPanel, type RunOutcome } from './TestsPanel';
import { VizPlayer } from './VizPlayer';

export function DsaProblemPage() {
  const { problemId = '' } = useParams();
  const m = useMessages(messages);
  const problem = dsaProblem(problemId);
  if (!problem) return <div className="container page"><EmptyState icon={<Bug size={22} />} title={m.notFound} body={problemId} action={<Link to="/dsa">{m.back}</Link>} /></div>;
  return <Problem key={problem.id} problem={problem} />;
}

function Problem({ problem }: { problem: DsaProblem }) {
  const state = useRecord(dsaRecords, problem.id, () => newProgress(problem.id));
  if (!state.record) return state.error ? <div className="container page"><ErrorState message={state.error} /></div> : <PageLoading />;
  return <Practice problem={problem} progress={state.record} update={state.update} saveError={state.error} />;
}

interface PracticeProps {
  problem: DsaProblem;
  progress: DsaProgress;
  update: (patch: Partial<DsaProgress> | ((current: DsaProgress) => Partial<DsaProgress>)) => void;
  saveError: string | null;
}

function Practice({ problem, progress, update, saveError }: PracticeProps) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [startedAt] = useState(() => Date.now());
  const elapsed = useElapsed(startedAt);
  const [leftTab, setLeftTab] = useState<'description' | 'solution' | 'notes'>('description');
  const [rightTab, setRightTab] = useState<'viz' | 'tests' | 'assistant'>('viz');
  const [outcome, setOutcome] = useState<RunOutcome | null>(null);
  const [running, setRunning] = useState(false);
  const [fontSize, setFontSize] = useState(13);
  const left = usePanelWidth('dsa-left', 360, 260, 640);
  const right = usePanelWidth('dsa-right', 420, 300, 720);
  const language = progress.language;
  const code = progress.code[language] ?? starterCode(problem, language);

  async function execute(kind: RunOutcome['kind']) {
    if (running) return;
    setRunning(true);
    setRightTab('tests');
    const cases = kind === 'submit' ? problem.cases : [...problem.cases.slice(0, VISIBLE_CASES), ...progress.customCases];
    const response = await runCases({ code, functionName: problem.functionName, cases, unordered: problem.unordered });
    setOutcome({ kind, response });
    if (kind === 'submit') {
      const passed = response.results.filter((result) => result.passed).length;
      update((current) => ({
        solved: current.solved || passed === cases.length,
        submissions: [{ at: new Date().toISOString(), language, passed, total: cases.length }, ...current.submissions].slice(0, 20),
      }));
    }
    setRunning(false);
  }

  const assistantSystem = () => [
    'You are a patient coding interview coach. Keep answers short and concrete. Do not write the full solution unless the candidate explicitly asks for it.',
    `Answer in ${locale === 'pt-BR' ? 'Brazilian Portuguese' : 'English'}.`,
    `Problem: ${problem.title.en}. ${problem.statement.en}`,
    `Constraints: ${problem.constraints.join('; ')}`,
    `The candidate's current ${language} code:\n\`\`\`\n${code}\n\`\`\``,
  ].join('\n\n');

  return (
    <div className="practice">
      <div className="workspace-bar">
        <div className="workspace-title">
          <Link to="/dsa" className="icon-btn" aria-label={m.back} title={m.back}><ArrowLeft size={16} /></Link>
          <strong>{problem.title[locale]}</strong>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>
        <div className="workspace-actions">
          {saveError && <span className="save-state error" title={saveError}><CloudOff size={13} />{m.saveError}</span>}
          <span className="timer">{formatDuration(elapsed)}</span>
          <Button size="sm" disabled={running} onClick={() => void execute('run')}><Play size={14} />{m.run}</Button>
          <Button size="sm" variant="primary" disabled={running} onClick={() => void execute('submit')}><Send size={14} />{m.submit}</Button>
        </div>
      </div>

      <div className="practice-body" style={{ '--left-width': `${left.width}px`, '--right-width': `${right.width}px` } as CSSProperties}>
        <aside className="side-panel left-panel">
          <PanelResizer panel={left} edge="right" label={m.resizeLeft} />
          <Tabs label={m.description} value={leftTab} onChange={setLeftTab} items={[{ id: 'description', label: m.description }, { id: 'solution', label: m.solution }, { id: 'notes', label: m.notes }]} />
          <div className="side-scroll">
            {leftTab === 'description' && (
              <div className="brief">
                <Markdown source={problem.statement[locale]} />
                <h4>{m.examples}</h4>
                {problem.cases.slice(0, VISIBLE_CASES).map((item, index) => (
                  <pre key={index} className="example">{`${problem.params.map((param, i) => `${param.name} = ${JSON.stringify(item.args[i])}`).join(', ')}\n→ ${JSON.stringify(item.expected)}`}</pre>
                ))}
                <h4>{m.constraints}</h4>
                <ul>{problem.constraints.map((item) => <li key={item}><code>{item}</code></li>)}</ul>
                <h4>{m.topics}</h4>
                <div className="chip-row">{problem.topics.map((topic) => <TagChip key={topic}>{topic}</TagChip>)}</div>
                {progress.hintsShown > 0 && <><h4>{m.hints}</h4><ol className="hint-list">{problem.hints.slice(0, progress.hintsShown).map((hint) => <li key={hint.en}>{hint[locale]}</li>)}</ol></>}
                {progress.hintsShown < problem.hints.length && <button type="button" className="hint-toggle" onClick={() => update({ hintsShown: progress.hintsShown + 1 })}><Lightbulb size={14} />{m.hint}</button>}
              </div>
            )}
            {leftTab === 'solution' && (progress.revealed ? (
              <div className="brief">
                <Markdown source={problem.writeup[locale]} />
                <h4>{m.writeupCode}</h4>
                <pre className="example" data-testid="solution-code">{problem.solution}</pre>
              </div>
            ) : (
              <div className="brief">
                <p className="muted small">{m.revealLead}</p>
                <Button variant="primary" size="sm" onClick={() => update({ revealed: true })}><Sparkles size={14} />{m.reveal}</Button>
              </div>
            ))}
            {leftTab === 'notes' && (
              <div className="notes-editor">
                <textarea value={progress.notes} maxLength={10000} aria-label={m.notes} placeholder={m.notesPlaceholder} onChange={(event) => update({ notes: event.target.value })} />
              </div>
            )}
          </div>
        </aside>

        <main className="practice-editor">
          <div className="editor-bar">
            <select value={language} aria-label={m.language} onChange={(event) => { update({ language: event.target.value as DsaLanguage }); setOutcome(null); }}>
              <option value="javascript">JavaScript</option>
              <option value="typescript">TypeScript</option>
            </select>
            <span className="spacer" />
            <button type="button" className="icon-btn" aria-label={m.smaller} title={m.smaller} onClick={() => setFontSize(Math.max(11, fontSize - 1))}><AArrowDown size={15} /></button>
            <button type="button" className="icon-btn" aria-label={m.larger} title={m.larger} onClick={() => setFontSize(Math.min(20, fontSize + 1))}><AArrowUp size={15} /></button>
            <button type="button" className="icon-btn" aria-label={m.reset} title={m.reset} onClick={() => { if (window.confirm(m.resetConfirm)) update((current) => ({ code: { ...current.code, [language]: undefined } })); }}><RotateCcw size={14} /></button>
          </div>
          <CodeEditor key={language} label={m.editor} language={language} fontSize={fontSize} value={code} onRun={() => void execute('run')} onChange={(value) => update((current) => ({ code: { ...current.code, [language]: value } }))} />
        </main>

        <aside className="side-panel right-panel">
          <PanelResizer panel={right} edge="left" label={m.resizeRight} />
          <Tabs label={m.viz} value={rightTab} onChange={setRightTab} items={[{ id: 'viz', label: m.viz }, { id: 'tests', label: m.tests }, { id: 'assistant', label: m.assistant }]} />
          <div className="side-scroll">
            {rightTab === 'viz' && <VizPlayer problem={problem} />}
            {rightTab === 'tests' && <TestsPanel problem={problem} customCases={progress.customCases} onCustomCases={(customCases) => update({ customCases })} outcome={outcome} running={running} submissions={progress.submissions} />}
            {rightTab === 'assistant' && (
              <AssistantChat
                system={assistantSystem} history={progress.chat} onHistory={(chat) => update({ chat: chat.slice(-40) })} intro={m.intro}
                quickActions={[
                  { label: m.quickHint, prompt: m.quickHintPrompt, icon: <Lightbulb size={13} /> },
                  { label: m.quickExplain, prompt: m.quickExplainPrompt, icon: <Sparkles size={13} /> },
                  { label: m.quickDebug, prompt: m.quickDebugPrompt, icon: <Bug size={13} /> },
                ]}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
