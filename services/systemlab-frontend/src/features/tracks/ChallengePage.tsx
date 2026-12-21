import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CircleCheck, CircleX, Compass, LoaderCircle, Play, RotateCcw, Send, Sparkles } from 'lucide-react';
import { trackChallenge, trackModule, type Challenge, type TrackModule } from '@shared/tracks';
import { AssistantChat } from '../../components/AssistantChat';
import { CodeEditor } from '../../components/CodeEditor';
import { Tabs } from '../../components/Tabs';
import { Button, EmptyState, ErrorState, PageLoading } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { Markdown } from '../../lib/markdown';
import { useMessages } from '../../lib/messages';
import { useRecord } from '../../practice/useRecord';
import { starterFor, type CodeLanguage } from '@shared/code/languages';
import { LanguageSelect } from '../../components/LanguageSelect';
import { preferredLanguage } from '../../lib/language';
import { runCasesIn } from '../../runner/run';
import type { CasesResponse } from '../../runner/sandbox';
import { PanelResizer, usePanelWidth } from '../../workspace/PanelResizer';
import type { ChatMessage } from '../../api/ai';
import { messages } from './messages';
import { newChallenge, newTrackProgress, trackRecords, type ChallengeProgress, type TrackProgress } from './progress';

const EXAMPLES = 2;
const show = (value: unknown) => (value === undefined ? 'undefined' : JSON.stringify(value));

export function ChallengePage() {
  const { moduleId = '', challengeId = '' } = useParams();
  const m = useMessages(messages);
  const module = trackModule(moduleId);
  const challenge = module && trackChallenge(module, challengeId);
  if (!module || !challenge) return <div className="container page"><EmptyState icon={<Compass size={22} />} title={m.notFound} body={challengeId} action={<Link to={categoryPath('tracks', moduleId)}>{m.back}</Link>} /></div>;
  return <Loaded key={`${module.id}/${challenge.id}`} module={module} challenge={challenge} />;
}

function Loaded({ module, challenge }: { module: TrackModule; challenge: Challenge }) {
  const state = useRecord(trackRecords, module.id, () => newTrackProgress(module.id));
  if (!state.record) return state.error ? <div className="container page"><ErrorState message={state.error} /></div> : <PageLoading />;
  return <Solve module={module} challenge={challenge} progress={state.record} update={state.update} flush={state.flush} saveError={state.error} />;
}

interface SolveProps {
  module: TrackModule;
  challenge: Challenge;
  progress: TrackProgress;
  update: (patch: (current: TrackProgress) => Partial<TrackProgress>) => void;
  /** Writes at once: a result must not be lost to a reload. */
  flush: () => Promise<void>;
  saveError: string | null;
}

function Solve({ module, challenge, progress, update, flush, saveError }: SolveProps) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [tab, setTab] = useState<'results' | 'assistant'>('results');
  const [outcome, setOutcome] = useState<CasesResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const left = usePanelWidth('track-left', 360, 260, 640, '--left-width');
  const right = usePanelWidth('track-right', 420, 300, 720, '--right-width');
  const own = progress.challenges[challenge.id] ?? newChallenge();
  const language = own.language ?? (own.code === undefined ? preferredLanguage('typescript') : 'typescript');
  // TypeScript code predates the per-language store and still lives in `code`.
  const stored = language === 'typescript' ? own.code ?? own.codeBy?.typescript : own.codeBy?.[language];
  const code = stored ?? starterFor(challenge, language);
  const setCode = (value: string) => save(language === 'typescript' ? { code: value, language } : { codeBy: { ...own.codeBy, [language]: value }, language });
  const chooseLanguage = (next: CodeLanguage) => { save({ language: next }); setOutcome(null); };

  const save = (patch: Partial<ChallengeProgress>) => update((current) => {
    const previous = current.challenges[challenge.id] ?? newChallenge();
    return { challenges: { ...current.challenges, [challenge.id]: { ...previous, ...patch, solved: previous.solved || Boolean(patch.solved) } } };
  });

  async function execute(submit: boolean) {
    if (running) return;
    setRunning(true);
    setTab('results');
    const cases = submit ? challenge.cases : challenge.cases.slice(0, EXAMPLES);
    const response = await runCasesIn(language, { code, spec: challenge, cases });
    setOutcome(response);
    if (submit) {
      const passed = response.results.filter((result) => result.passed).length;
      save({ solved: passed === cases.length, passed, total: cases.length, at: new Date().toISOString() });
      await flush();
    }
    setRunning(false);
  }

  const system = () => [
    'You are a patient coding coach. Keep answers short and concrete. Do not write the full solution unless the student explicitly asks for it.',
    `Answer in ${locale === 'pt-BR' ? 'Brazilian Portuguese' : 'English'}.`,
    `Subject: ${module.title.en}. Challenge: ${challenge.title.en}. ${challenge.prompt.en}`,
    `The student's current ${language} code:\n\`\`\`\n${code}\n\`\`\``,
  ].join('\n\n');

  const results = outcome?.results ?? [];
  const passed = results.filter((result) => result.passed).length;

  return (
    <div className="practice">
      <div className="workspace-bar">
        <div className="workspace-title">
          <Link to={`/tracks/${module.id}?tab=challenges`} className="icon-btn" aria-label={m.back} title={m.back}><ArrowLeft size={16} /></Link>
          <strong>{challenge.title[locale]}</strong>
          {own.solved && <span className="card-state ok"><CircleCheck size={13} />{m.solved}</span>}
        </div>
        <div className="workspace-actions">
          {saveError && <span className="save-state error" title={saveError}>{m.saveError}</span>}
          <Button size="sm" disabled={running} onClick={() => void execute(false)}><Play size={14} />{m.run}</Button>
          <Button size="sm" variant="primary" disabled={running} onClick={() => void execute(true)}><Send size={14} />{m.submit}</Button>
        </div>
      </div>

      <div className="practice-body" style={{ ...left.style, ...right.style }}>
        <aside className="side-panel left-panel">
          <PanelResizer panel={left} edge="right" label={m.resize} />
          <div className="side-scroll">
            <div className="brief">
              <Markdown source={challenge.prompt[locale]} />
              <h4>{m.examples}</h4>
              {challenge.cases.slice(0, EXAMPLES).map((item, index) => (
                <pre key={index} className="example">{`${challenge.params.map((param, i) => `${param.name} = ${show(item.args[i])}`).join('\n')}\n→ ${show(item.expected)}`}</pre>
              ))}
              {own.revealed ? (
                <>
                  <h4>{m.solutionTitle}</h4>
                  <pre className="example" data-testid="solution-code">{challenge.solution}</pre>
                </>
              ) : <Button size="sm" onClick={() => save({ revealed: true })}><Sparkles size={14} />{m.solution}</Button>}
            </div>
          </div>
        </aside>

        <main className="practice-editor">
          <div className="editor-bar">
            <LanguageSelect value={language} label={m.language} onChange={chooseLanguage} />
            <span className="spacer" />
            <button type="button" className="icon-btn" aria-label={m.reset} title={m.reset} onClick={() => save(language === 'typescript' ? { code: undefined } : { codeBy: { ...own.codeBy, [language]: undefined } })}><RotateCcw size={14} /></button>
          </div>
          <CodeEditor key={language} label={m.editor} language={language} value={code} onRun={() => void execute(false)} onChange={setCode} />
        </main>

        <aside className="side-panel right-panel">
          <PanelResizer panel={right} edge="left" label={m.resize} />
          <Tabs label={m.results} value={tab} onChange={setTab} items={[{ id: 'results', label: m.results }, { id: 'assistant', label: m.assistant }]} />
          <div className="side-scroll">
            {tab === 'results' && (
              <div className="tests" data-testid="tests">
                {running ? <p className="muted small"><LoaderCircle size={13} className="spin" /> {m.running}</p> : !outcome ? <p className="muted small">{m.notRun}</p> : (
                  <div aria-live="polite">
                    {outcome.error
                      ? <pre className="run-error">{outcome.error}</pre>
                      : <p className={`run-summary ${passed === results.length ? 'ok' : 'error'}`} data-testid="run-summary">{m.summary(passed, results.length)}</p>}
                    {results.map((result, index) => (
                      <div key={index} className={`case-result ${result.passed ? 'ok' : 'error'}`}>
                        <strong>{result.passed ? <CircleCheck size={13} /> : <CircleX size={13} />}{index + 1}</strong>
                        <dl>
                          <dt>{m.input}</dt><dd><code>{result.args.map(show).join(', ')}</code></dd>
                          <dt>{m.actual}</dt><dd><code>{result.error ?? show(result.actual)}</code></dd>
                          <dt>{m.expected}</dt><dd><code>{show(result.expected)}</code></dd>
                        </dl>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
            {tab === 'assistant' && <AssistantChat system={system} history={chat} onHistory={setChat} intro={m.intro} quickActions={[]} />}
          </div>
        </aside>
      </div>
    </div>
  );
}
