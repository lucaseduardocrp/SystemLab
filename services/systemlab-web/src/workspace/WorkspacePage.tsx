import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ReactFlowProvider, useReactFlow } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { ArrowLeft, Bomb, Check, CloudOff, FileCode2, Gavel, LayoutGrid, Lightbulb, BookCheck, LoaderCircle, PanelLeft, SlidersHorizontal, Timer } from 'lucide-react';
import { simulateChaos } from '@shared/engine/chaos';
import { designToMermaid, mermaidToDesign } from '@shared/engine/graph';
import { analyzeDesign } from '@shared/engine/rubric';
import { api } from '../api';
import { Button, DifficultyBadge, ErrorState, PageLoading } from '../components/ui';
import { useI18n } from '../i18n';
import { formatDuration, formatNumber, padNumber } from '../lib/format';
import { useAsync } from '../lib/useAsync';
import type { ChaosRequest, ChaosResult, ChaosRun, Design, Evaluation, PracticeSession, ProblemDetail } from '../types';
import { CanvasEditor } from './CanvasEditor';
import { ChaosPanel } from './ChaosPanel';
import { designWarnings, fromFlow, toFlow } from './designModel';
import { useDesignCanvas, type CanvasSelection } from './useDesignCanvas';
import { PanelResizer, usePanelWidth } from './PanelResizer';
import { SolutionView } from './SolutionView';
import { Inspector } from './Inspector';
import { JudgesPanel } from './JudgesPanel';
import { MermaidPanel } from './MermaidPanel';
import { createSaver } from './saver';

interface WorkspaceData { session: PracticeSession; problem: ProblemDetail; runs: ChaosRun[]; evaluations: Evaluation[]; aiAvailable: boolean }

export function WorkspacePage() {
  const { t } = useI18n();
  const { sessionId = '' } = useParams();
  const loaded = useAsync<WorkspaceData>(async () => {
    const session = await api.getSession(sessionId);
    const [problem, runs, evaluations, health] = await Promise.all([
      api.getProblem(session.problemId), api.listChaosRuns(sessionId), api.listEvaluations(sessionId), api.getHealth().catch(() => null),
    ]);
    return { session, problem, runs, evaluations: evaluations.items, aiAvailable: Boolean(health?.judgeProvider) };
  }, [sessionId]);

  if (loaded.loading) return <PageLoading />;
  if (loaded.error || !loaded.data) return <div className="container page"><ErrorState message={loaded.error ?? t.workspace.sessionNotFound} onRetry={loaded.reload} /></div>;
  return <ReactFlowProvider><Workspace key={sessionId} initial={loaded.data} /></ReactFlowProvider>;
}

function Workspace({ initial }: { initial: WorkspaceData }) {
  const { session, problem } = initial;
  const { t, locale } = useI18n();
  const navigate = useNavigate();
  const { fitView } = useReactFlow();
  const [notes, setNotes] = useState(session.design.notes);
  const [mermaid, setMermaid] = useState(session.design.mermaid);
  const [mermaidWarnings, setMermaidWarnings] = useState<string[]>([]);
  const [revision, setRevision] = useState(0);
  const [savedRevision, setSavedRevision] = useState(0);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [overlay, setOverlay] = useState<ChaosResult | null>(null);
  const [runs, setRuns] = useState(initial.runs);
  const [chaosRunning, setChaosRunning] = useState(false);
  const [chaosError, setChaosError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [centerTab, setCenterTab] = useState<'canvas' | 'mermaid' | 'solution'>('canvas');
  const [solutionRevealed, setSolutionRevealed] = useState(false);
  const leftPanel = usePanelWidth('left', 300, 220, 640);
  const rightPanel = usePanelWidth('right', 340, 260, 640);
  const [rightTab, setRightTab] = useState<'inspect' | 'chaos' | 'judges'>('inspect');
  const [leftTab, setLeftTab] = useState<'brief' | 'notes'>('brief');
  const [leftOpen, setLeftOpen] = useState(() => window.innerWidth > 1100);

  // Declared before the canvas so it can report changes to it.
  const touch = useCallback(() => {
    setRevision((value) => value + 1);
    setOverlay(null);
  }, []);
  const canvas = useDesignCanvas(session.design, locale, touch);
  const { nodes, edges, setNodes, setEdges, selection, setSelection, onNodeChange, onEdgeChange, onDelete } = canvas;
  const onAdd: typeof canvas.editorProps.onAdd = (kind, position, variant) => {
    canvas.editorProps.onAdd(kind, position, variant);
    if (kind !== 'note') setRightTab((tab) => tab === 'judges' ? 'inspect' : tab);
  };
  const onInspect = (target: CanvasSelection, reveal: boolean) => {
    canvas.editorProps.onInspect(target);
    if (reveal) setRightTab('inspect');
  };

  const latest = useRef({ nodes, edges, notes, mermaid, revision });
  latest.current = { nodes, edges, notes, mermaid, revision };

  const currentDesign = useCallback((): Design => {
    const snapshot = latest.current;
    return { ...fromFlow(snapshot.nodes, snapshot.edges), notes: snapshot.notes, mermaid: snapshot.mermaid };
  }, []);

  const [saver] = useState(() => createSaver({
    revision: () => latest.current.revision,
    persist: () => api.saveDesign(session.id, currentDesign()),
    onStart: () => setSaving(true),
    onSaved: (value) => { setSavedRevision(value); setSaveError(null); },
    onError: (error) => setSaveError(error instanceof Error ? error.message : t.workspace.saveFailed),
    onSettled: () => setSaving(false),
  }));
  const { save, flush } = saver;

  // Leaving through an in-app link cancels the autosave timer and does not fire beforeunload.
  useEffect(() => () => { void flush(); }, [flush]);

  const dirty = revision !== savedRevision;
  useEffect(() => {
    if (!dirty) return;
    const timer = window.setTimeout(() => void save(), 1000);
    return () => window.clearTimeout(timer);
  }, [dirty, revision, save]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') { event.preventDefault(); void save(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const selectedNode = nodes.find((node) => node.id === selection.nodeId);
  const selectedEdge = edges.find((edge) => edge.id === selection.edgeId);
  const labelOf = (id: string) => nodes.find((node) => node.id === id)?.data.label ?? id;
  const selectionLabel = selectedNode ? selectedNode.data.label || t.workspace.note : selectedEdge ? `${labelOf(selectedEdge.source)} → ${labelOf(selectedEdge.target)}` : undefined;

  const warnings = useMemo(() => designWarnings(nodes, edges, t.workspace.warnings), [nodes, edges, t]);
  const designForAnalysis = useMemo(() => ({ ...fromFlow(nodes, edges), notes, mermaid }), [nodes, edges, notes, mermaid]);
  const deferredDesign = useDeferredValue(designForAnalysis);
  const rubric = useMemo(() => analyzeDesign(deferredDesign, problem, locale).rubric, [deferredDesign, problem, locale]);

  async function runChaos(request: ChaosRequest) {
    setChaosError(null);
    try {
      setOverlay(simulateChaos(currentDesign(), problem, request, { locale }));
    } catch (error) {
      setChaosError(error instanceof Error ? error.message : t.workspace.simulateFailed);
      return;
    }
    setChaosRunning(true);
    try {
      if (!await flush()) throw new Error(t.workspace.notSaved);
      const run = await api.runChaos(session.id, request);
      setRuns((current) => [run, ...current]);
    } catch (error) {
      setChaosError(t.workspace.notRecorded(error instanceof Error ? error.message : t.common.unknownError));
    } finally {
      setChaosRunning(false);
    }
  }

  async function submit() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      if (!await flush()) throw new Error(t.workspace.notSaved);
      const evaluation = await api.requestEvaluation(session.id);
      navigate(`/evaluations/${evaluation.id}`);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : t.workspace.submitFailed);
      setSubmitting(false);
    }
  }

  function openMermaid() {
    if (!mermaid.trim()) { setMermaid(designToMermaid(currentDesign(), locale)); touch(); }
    setCenterTab('mermaid');
  }

  function applyMermaid() {
    const componentCount = nodes.filter((node) => node.type === 'component').length;
    if (componentCount > 1 && !window.confirm(t.workspace.confirmApplyMermaid)) return;
    const imported = mermaidToDesign(mermaid, locale);
    const flow = toFlow(imported);
    setNodes((current) => [...current.filter((node) => node.type !== 'component'), ...flow.nodes]);
    setEdges(flow.edges);
    setMermaidWarnings(imported.warnings);
    setSelection({});
    touch();
    setCenterTab('canvas');
    window.setTimeout(() => void fitView({ padding: 0.25, minZoom: 0.65, maxZoom: 1.15, duration: 300 }), 60);
  }

  const componentCount = nodes.filter((node) => node.type === 'component').length;
  const noteLength = notes.trim().length + nodes.filter((node) => node.type === 'note').reduce((sum, node) => sum + node.data.label.length, 0);

  return (
    <div className="workspace">
      <div className="workspace-bar">
        <div className="workspace-title">
          <Link to={`/problems/${problem.id}`} className="icon-btn" aria-label={t.workspace.backToProblem} title={t.workspace.backToProblem}><ArrowLeft size={16} /></Link>
          <button className={`icon-btn${leftOpen ? ' active' : ''}`} onClick={() => setLeftOpen((value) => !value)} aria-label={t.workspace.showBrief} title={t.workspace.briefAndNotes}><PanelLeft size={16} /></button>
          <span className="mono-dim">{padNumber(problem.number)}</span>
          <strong>{problem.title}</strong>
          <DifficultyBadge difficulty={problem.difficulty} />
        </div>
        <div className="segmented" role="tablist" aria-label={t.workspace.editor}>
          <button role="tab" aria-selected={centerTab === 'canvas'} className={centerTab === 'canvas' ? 'active' : ''} onClick={() => setCenterTab('canvas')}><LayoutGrid size={14} />Canvas</button>
          <button role="tab" aria-selected={centerTab === 'mermaid'} className={centerTab === 'mermaid' ? 'active' : ''} onClick={openMermaid}><FileCode2 size={14} />Mermaid</button>
          <button role="tab" aria-selected={centerTab === 'solution'} className={centerTab === 'solution' ? 'active' : ''} onClick={() => setCenterTab('solution')}><BookCheck size={14} />{t.solution.tab}</button>
        </div>
        <div className="workspace-actions">
          <SessionTimer createdAt={session.createdAt} estimatedMinutes={problem.estimatedMinutes} />
          <SaveIndicator dirty={dirty} saving={saving} error={saveError} onRetry={() => void save()} />
          <Button variant="chaos" size="sm" onClick={() => setRightTab('chaos')}><Bomb size={14} />{t.workspace.chaos}</Button>
          <Button variant="primary" size="sm" onClick={() => setRightTab('judges')}><Gavel size={14} />{t.workspace.submit}</Button>
        </div>
      </div>

      <div className={`workspace-body${leftOpen ? '' : ' left-closed'}`} style={{ '--left-width': `${leftPanel.width}px`, '--right-width': `${rightPanel.width}px` } as CSSProperties}>
        {leftOpen && (
          <aside className="side-panel left-panel">
            <PanelResizer panel={leftPanel} edge="right" label={t.workspace.resizeBrief} />
            <div className="side-tabs" role="tablist">
              <button role="tab" aria-selected={leftTab === 'brief'} className={leftTab === 'brief' ? 'active' : ''} onClick={() => setLeftTab('brief')}>{t.workspace.tabProblem}</button>
              <button role="tab" aria-selected={leftTab === 'notes'} className={leftTab === 'notes' ? 'active' : ''} onClick={() => setLeftTab('notes')}>{t.workspace.tabNotes}{noteLength ? <span className="tab-count">{noteLength}</span> : null}</button>
            </div>
            <div className="side-scroll">
              {leftTab === 'brief' ? <Brief problem={problem} /> : (
                <div className="notes-editor">
                  <p className="muted small">{t.workspace.notesHelp}</p>
                  <textarea
                    value={notes} maxLength={20000} onChange={(event) => { setNotes(event.target.value); touch(); }}
                    placeholder={t.workspace.notesPlaceholder}
                    aria-label={t.workspace.notesLabel}
                  />
                </div>
              )}
            </div>
          </aside>
        )}

        <main className="workspace-center">
          {centerTab === 'canvas' ? (
            <CanvasEditor {...canvas.editorProps} overlay={overlay} onAdd={onAdd} onInspect={onInspect} />
          ) : centerTab === 'solution' ? (
            <SolutionView problemId={problem.id} revealed={solutionRevealed} onReveal={() => setSolutionRevealed(true)} />
          ) : (
            <MermaidPanel
              source={mermaid}
              onChange={(value) => { setMermaid(value); touch(); }}
              onGenerateFromCanvas={() => { setMermaid(designToMermaid(currentDesign(), locale)); setMermaidWarnings([]); touch(); }}
              onApplyToCanvas={applyMermaid}
              warnings={mermaidWarnings}
            />
          )}
        </main>

        <aside className="side-panel right-panel">
          <PanelResizer panel={rightPanel} edge="left" label={t.workspace.resizeInspector} />
          <div className="side-tabs" role="tablist">
            <button role="tab" aria-selected={rightTab === 'inspect'} className={rightTab === 'inspect' ? 'active' : ''} onClick={() => setRightTab('inspect')}><SlidersHorizontal size={13} />{t.workspace.tabInspector}</button>
            <button role="tab" aria-selected={rightTab === 'chaos'} className={rightTab === 'chaos' ? 'active' : ''} onClick={() => setRightTab('chaos')}><Bomb size={13} />{t.workspace.chaos}</button>
            <button role="tab" aria-selected={rightTab === 'judges'} className={rightTab === 'judges' ? 'active' : ''} onClick={() => setRightTab('judges')}><Gavel size={13} />{t.workspace.tabJudges}</button>
          </div>
          <div className="side-scroll">
            {rightTab === 'inspect' && <Inspector node={selectedNode} edge={selectedEdge} nodes={nodes} rubric={rubric} warnings={warnings} onNodeChange={onNodeChange} onEdgeChange={onEdgeChange} onDelete={onDelete} />}
            {rightTab === 'chaos' && (
              <ChaosPanel
                selection={{ ...selection, label: selectionLabel }} result={overlay} runs={runs} running={chaosRunning} error={chaosError}
                onRun={(request) => { setCenterTab('canvas'); void runChaos(request); }} onClear={() => setOverlay(null)}
                onShowRun={(run) => { setCenterTab('canvas'); setOverlay(run.result); }}
              />
            )}
            {rightTab === 'judges' && (
              <JudgesPanel
                evaluations={initial.evaluations} componentCount={componentCount} notesLength={noteLength} chaosRunCount={runs.length}
                submitting={submitting} error={submitError} aiAvailable={initial.aiAvailable} onSubmit={() => void submit()}
              />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function Brief({ problem }: { problem: ProblemDetail }) {
  const { t } = useI18n();
  const [showHints, setShowHints] = useState(false);
  return (
    <div className="brief">
      <p className="body-text small">{problem.statement}</p>
      <h4>{t.workspace.functional}</h4>
      <ul className="check-list compact">{problem.functionalRequirements.map((text) => <li key={text}>{text}</li>)}</ul>
      <h4>{t.workspace.nonFunctional}</h4>
      <ul className="check-list compact">{problem.nonFunctionalRequirements.map((text) => <li key={text}>{text}</li>)}</ul>
      <h4>{t.workspace.scale}</h4>
      <div className="scale-grid compact">
        {problem.scale.map((entry) => <div key={entry.label} className="scale-item"><span>{entry.label}</span><strong>{entry.value}</strong></div>)}
      </div>
      <p className="muted small">{t.workspace.chaosProfile(formatNumber(problem.peakRps), problem.latencyBudgetMs)}</p>
      <button className="hint-toggle" onClick={() => setShowHints((value) => !value)} aria-expanded={showHints}><Lightbulb size={14} />{showHints ? t.common.hideHints : t.common.showHints}</button>
      {showHints && <ol className="hint-list">{problem.hints.map((hint) => <li key={hint}>{hint}</li>)}</ol>}
    </div>
  );
}

function SessionTimer({ createdAt, estimatedMinutes }: { createdAt: string; estimatedMinutes: number }) {
  const { t } = useI18n();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const elapsed = Math.max(0, (now - Date.parse(createdAt)) / 1000);
  const over = elapsed > estimatedMinutes * 60;
  return (
    <span className={`timer${over ? ' over' : ''}`} title={t.workspace.timerTitle(estimatedMinutes)}>
      <Timer size={13} />{elapsed > 86_400 ? t.time.overADay : formatDuration(elapsed)}<small>/ {estimatedMinutes}:00</small>
    </span>
  );
}

function SaveIndicator({ dirty, saving, error, onRetry }: { dirty: boolean; saving: boolean; error: string | null; onRetry: () => void }) {
  const { t } = useI18n();
  if (error) return <button className="save-state error" onClick={onRetry} title={error}><CloudOff size={13} />{t.workspace.notSavedRetry}</button>;
  if (saving || dirty) return <span className="save-state"><LoaderCircle size={13} className="spin" />{t.workspace.saving}</span>;
  return <span className="save-state saved"><Check size={13} />{t.workspace.savedState}</span>;
}
