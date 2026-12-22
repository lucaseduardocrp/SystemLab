import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Check, FileUp, LoaderCircle, RotateCcw, Save, ShieldCheck, Sparkles, TriangleAlert, FileText } from 'lucide-react';
import {
  assessHubData, defaultCategory, hasErrors, hubCategories, hubKinds, hubSlug, hubTemplateText, hubTitleOf,
  type HubCategory, type HubItem, type HubKind, type QualityIssue,
} from '@shared/hub';
import { ai } from '../../api/ai';
import { HighlightedTextarea } from '../../components/HighlightedTextarea';
import { Textarea } from '../../components/Textarea';
import { Button, Spinner } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { generateHubItem } from './generate';
import { messages } from './messages';
import { inspect, labCategory, qualityContext, saveHubItem } from './store';
import { projectScenarios } from '@shared/projects';
import './hub.css';

type Language = 'pt-BR' | 'en';

export function IssueList({ issues }: { issues: QualityIssue[] }) {
  const m = useMessages(messages);
  const errors = issues.filter((issue) => issue.level === 'error');
  const warnings = issues.filter((issue) => issue.level === 'warning');
  return (
    <div className="panel">
      <h4 className="panel-label">{m.issuesTitle}</h4>
      <p className="hub-summary"><span>{m.errors(errors.length)}</span><span>{m.warnings(warnings.length)}</span></p>
      {!issues.length ? <p className="muted small"><Check size={14} /> {m.allGood}</p> : (
        <ul className="hub-issues">
          {[...errors, ...warnings].map((issue, index) => (
            <li key={index} className={`hub-issue-${issue.level}`}>
              <TriangleAlert size={14} />
              <span><code>{issue.path}</code> {issue.message}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

interface Props { existing?: HubItem; initialKind?: HubKind; onDone: (item?: HubItem) => void }

export function Composer({ existing, initialKind, onDone }: Props) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const [kind, setKind] = useState<HubKind | undefined>(existing?.kind ?? initialKind);
  const [stage, setStage] = useState<'kind' | 'start' | 'edit'>(existing ? 'edit' : initialKind ? 'start' : 'kind');
  const [language, setLanguage] = useState<Language>(locale);
  const [category, setCategory] = useState<HubCategory>(existing?.category ?? 'system-design');
  const [context, setContext] = useState('');
  const [notes, setNotes] = useState('');
  const [text, setText] = useState(existing ? JSON.stringify(existing.data, null, 2) : '');
  const [origin, setOrigin] = useState<HubItem['origin']>(existing?.origin ?? 'manual');
  const [busy, setBusy] = useState<null | 'writing' | 'checking' | 'fixing' | 'saving'>(null);
  const [issues, setIssues] = useState<QualityIssue[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const assistant = useAsync(() => ai.status().catch(() => null), []);
  const ctx = useAsync(() => qualityContext(), []);

  const parsed = (() => { try { return { value: JSON.parse(text) as unknown }; } catch { return null; } })();
  // Quick structural feedback while typing; the code that has to run is checked on demand and on save.
  useEffect(() => {
    if (stage !== 'edit' || !kind || busy) return undefined;
    let value: unknown;
    try { value = JSON.parse(text); } catch { setIssues([{ level: 'error', path: '(root)', message: m.invalidJson }]); return undefined; }
    const handle = setTimeout(() => setIssues(assessHubData(kind, value, ctx.data)), 350);
    return () => clearTimeout(handle);
  }, [text, stage, kind, ctx.data, busy, m.invalidJson]);

  const chooseKind = (value: HubKind) => {
    setKind(value);
    setCategory(defaultCategory(value));
    setStage('start');
  };

  const fromTemplate = (value: HubKind = kind!) => {
    setText(hubTemplateText(value, language));
    setOrigin('manual');
    setNote(null);
    setFailure(null);
    setStage('edit');
  };

  async function generate() {
    if (!kind || !context.trim()) return;
    setFailure(null);
    setBusy('writing');
    try {
      const context_ = await qualityContext();
      const result = await generateHubItem({
        kind, context, language, category, notes, knownProjects: projectScenarios.map((item) => item.id), knownDesigns: context_.designIds,
        onStage: (stageName) => setBusy(stageName),
      });
      setText(JSON.stringify(result.data, null, 2));
      setIssues(result.issues);
      setOrigin('ai');
      setNote(m.generatedNote(result.repairs));
      setStage('edit');
    } catch (reason) {
      setFailure(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(null);
    }
  }

  async function runChecks() {
    if (!kind || !parsed) return;
    setBusy('checking');
    try { setIssues(await inspect(kind, parsed.value)); } finally { setBusy(null); }
  }

  async function save() {
    if (!kind || !parsed) return;
    setBusy('saving');
    setFailure(null);
    try {
      const subject = kind === 'lab' ? labCategory(parsed.value as { category: never }) : category;
      const result = await saveHubItem({ kind, category: subject, data: parsed.value, origin, existing });
      setIssues(result.issues);
      if (result.ok) onDone(result.item);
    } catch (reason) {
      setFailure(reason instanceof Error ? reason.message : String(reason));
    } finally {
      setBusy(null);
    }
  }

  async function importFile(chosen: File) {
    try {
      const value = JSON.parse(await chosen.text()) as unknown;
      setText(JSON.stringify(value, null, 2));
      setOrigin('manual');
    } catch { setFailure(m.invalidJson); }
  }

  const back = (
    <Button size="sm" onClick={() => (stage === 'edit' && !existing ? setStage('start') : stage === 'start' && !initialKind ? setStage('kind') : onDone())}>
      <ArrowLeft size={14} />{m.back}
    </Button>
  );
  const working = busy === 'writing' || busy === 'checking' || busy === 'fixing' || busy === 'saving';

  if (stage === 'kind' || !kind) {
    return (
      <div className="hub-composer">
        <div className="hub-actions">{back}</div>
        <h2 className="section-title">{m.chooseKind}</h2>
        <div className="hub-kind-grid">
          {hubKinds.map((value) => (
            <button key={value} type="button" className="hub-kind" onClick={() => chooseKind(value)}>
              <strong>{m.kinds[value].title}</strong>
              <span>{m.kinds[value].blurb}</span>
              <small>{m.kinds[value].contains}</small>
            </button>
          ))}
        </div>
      </div>
    );
  }

  const text_ = m.kinds[kind];
  const languageField = (
    <label className="field"><span>{m.language}</span>
      <select value={language} onChange={(event) => setLanguage(event.target.value as Language)}><option value="pt-BR">Português (Brasil)</option><option value="en">English</option></select>
    </label>
  );
  const subjectField = kind !== 'lab' && kind !== 'interview' && (
    <label className="field"><span>{m.subject}</span>
      <select value={category} onChange={(event) => setCategory(event.target.value as HubCategory)}>{hubCategories.map((value) => <option key={value} value={value}>{m.categories[value]}</option>)}</select>
    </label>
  );

  if (stage === 'start') {
    return (
      <div className="hub-composer">
        <div className="hub-actions">{back}</div>
        <header><h2 className="section-title">{text_.title}</h2><p className="muted">{text_.blurb} {m.where[kind]}</p></header>
        <section className="panel">
          <h3><Sparkles size={16} /> {m.viaAi}</h3>
          <p className="muted small">{m.viaAiHint}</p>
          {!assistant.loading && !assistant.data && <div className="banner banner-info"><TriangleAlert size={18} /><p>{m.needsAi} <Link to="/settings">{m.openSettings}</Link></p></div>}
          <label className="field"><span>{m.contextLabel}</span>
            <Textarea className="hub-context" value={context} onChange={(event) => setContext(event.target.value)} placeholder={text_.placeholder} maxLength={100_000} aria-label={m.contextLabel} />
            <small className="muted">{m.contextHint}</small>
          </label>
          <div className="hub-row">{languageField}{subjectField}</div>
          <label className="field"><span>{m.notesLabel}</span><input type="text" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder={m.notesPlaceholder} maxLength={1500} /></label>
          {failure && <div className="banner banner-error"><TriangleAlert size={18} /><p>{failure}</p></div>}
          <div className="hub-actions">
            <Button variant="primary" onClick={() => void generate()} disabled={!assistant.data || !context.trim() || working}>
              {working ? <LoaderCircle size={14} className="spin" /> : <Sparkles size={14} />}{busy && busy !== 'saving' ? m.stages[busy] : m.generate}
            </Button>
          </div>
        </section>
        <section className="panel">
          <h3><FileText size={16} /> {m.viaTemplate}</h3>
          <p className="muted small">{m.viaTemplateHint}</p>
          <div className="hub-actions"><Button onClick={() => fromTemplate()}>{m.viaTemplate}</Button></div>
        </section>
      </div>
    );
  }

  const title = parsed ? hubTitleOf(kind, parsed.value) : '';
  const errorsFound = hasErrors(issues);
  return (
    <div className="hub-composer">
      <div className="hub-actions">{back}</div>
      <header><h2 className="section-title">{m.editorTitle}{title ? ` · ${title}` : ''}</h2><p className="muted small">{m.editorHint}</p></header>
      {note && <div className="banner banner-info"><Sparkles size={18} /><p>{note}</p></div>}
      <div className="hub-row">
        {subjectField}
        {kind === 'lab' && <p className="muted small">{m.labPlaced}</p>}
        <p className="muted small">{m.where[kind]}</p>
      </div>
      <label className="field"><span>{m.contentLabel}</span>
        <HighlightedTextarea language="json" value={text} label={m.contentLabel} onChange={(value) => { setText(value); setNote(null); }} />
      </label>
      {failure && <div className="banner banner-error"><TriangleAlert size={18} /><p>{failure}</p></div>}
      <IssueList issues={issues} />
      <div className="hub-actions">
        <Button variant="primary" onClick={() => void save()} disabled={working || !parsed || !hubSlug(kind, parsed.value)}>{busy === 'saving' ? <LoaderCircle size={14} className="spin" /> : <Save size={14} />}{busy === 'saving' ? m.saving : m.save}</Button>
        <Button onClick={() => void runChecks()} disabled={working || !parsed}>{busy === 'checking' ? <Spinner /> : <ShieldCheck size={14} />}{busy === 'checking' ? m.checking : m.check}</Button>
        {!existing && <Button onClick={() => fromTemplate()} disabled={working}><RotateCcw size={14} />{m.resetTemplate}</Button>}
        <Button onClick={() => file.current?.click()} disabled={working}><FileUp size={14} />{m.importFile}</Button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(event) => { const chosen = event.target.files?.[0]; event.target.value = ''; if (chosen) void importFile(chosen); }} />
        {errorsFound && <span className="muted small">{m.mustFix}</span>}
      </div>
    </div>
  );
}
