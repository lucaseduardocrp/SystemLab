// Choosing the project folder, seeing what will be sent, and the analysis that prepares the interview.
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderOpen, LoaderCircle, Phone, Sparkles } from 'lucide-react';
import { defenceLengths } from '@shared/challenges';
import { ai } from '../../api/ai';
import { Button } from '../../components/ui';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import type { StageProps } from './ChallengeRunPage';
import { canPickFolder, folderFromFiles, pickFolder, scanFolder, type ReadableFolder, type Scan } from './folder';
import { messages } from './messages';
import { analyseProject, type ChallengeRecord } from './records';

export function ProjectStage({ record, challenge, update, flush }: StageProps) {
  const m = useMessages(messages);
  const status = useAsync(() => ai.status(), []);
  const [scan, setScan] = useState<Scan>();
  const [busy, setBusy] = useState<'scan' | 'analyse'>();
  const [error, setError] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const { locale, project, analysis } = record;
  // React has no property for it.
  useEffect(() => { input.current?.setAttribute('webkitdirectory', ''); }, []);

  async function run(step: 'scan' | 'analyse', task: () => Promise<void>) {
    setError(null);
    setBusy(step);
    try {
      await task();
    } catch (reason) {
      setError(`${step === 'scan' ? m.scanFailed : m.analysisFailed} ${reason instanceof Error ? reason.message : String(reason)}`);
    } finally {
      setBusy(undefined);
    }
  }
  const open = (getFolder: () => Promise<ReadableFolder | null>) => run('scan', async () => {
    const folder = await getFolder();
    if (!folder) return;
    const found = await scanFolder(folder);
    if (found.readable.length) setScan(found);
    else { setScan(undefined); setError(m.emptyFolder); }
  });
  const analyse = (chosen: Scan) => run('analyse', async () => {
    update(await analyseProject(record, chosen));
    setScan(undefined);
    await flush();
  });
  const choose = () => (canPickFolder() ? void open(pickFolder) : input.current?.click());

  return (
    <>
      {challenge.requirements.length > 0 && (
        <details className="panel"><summary>{m.requirements}</summary>
          <p>{challenge.context[locale]}</p>
          <ul>{[...challenge.requirements, ...challenge.constraints, ...challenge.deliverables].map((item) => <li key={item.en}>{item[locale]}</li>)}</ul>
        </details>
      )}
      <section className="panel challenge-project" data-testid="challenge-project">
        <h2 className="panel-title">{m.project}</h2>
        <p className="muted">{m.how}</p>
        <label>{m.notes}<small>{m.notesHint}</small>
          <textarea rows={4} maxLength={4000} data-testid="project-notes" disabled={busy === 'analyse'} value={record.notes ?? ''} onChange={(event) => update({ notes: event.target.value })} />
        </label>
        <input ref={input} type="file" multiple hidden aria-label={m.choose} onChange={(event) => { const files = [...(event.target.files ?? [])]; event.target.value = ''; if (files.length) void open(async () => folderFromFiles(files)); }} />
        <Button variant={scan || analysis ? 'ghost' : 'primary'} disabled={Boolean(busy)} onClick={choose}>{busy === 'scan' ? <LoaderCircle size={14} className="spin" /> : <FolderOpen size={14} />}{scan || analysis ? m.chooseOther : m.choose}</Button>
        {!status.loading && !status.data && <p className="hint-box">{m.noAi} <Link to="/settings">{m.settings}</Link></p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        {scan && (
          <div data-testid="project-scan">
            <h3>{scan.name}</h3>
            <p>{m.found(scan.files.length, scan.readable.length)}{scan.truncated && ` ${m.truncated}`}</p>
            {scan.sensitive.length > 0 && <p className="hint-box">{m.sensitive(scan.sensitive.slice(0, 10).join(', '))}</p>}
            <p className="muted small">{m.privacy(status.data?.label ?? m.anyAi)}</p>
            <Button variant="primary" disabled={Boolean(busy) || !status.data} onClick={() => void analyse(scan)}>{busy === 'analyse' ? <LoaderCircle size={14} className="spin" /> : <Sparkles size={14} />}{busy === 'analyse' ? m.analysing : m.analyse}</Button>
          </div>
        )}
      </section>
      {project && analysis && !scan && (
        <section className="panel" data-testid="project-ready">
          <ProjectSummary record={record} />
          <div className="toolbar">
            <label>{m.length}<select value={record.minutes} onChange={(event) => update({ minutes: Number(event.target.value) })}>{defenceLengths.map((minutes) => <option key={minutes} value={minutes}>{m.minutes(minutes)}</option>)}</select></label>
            <label>{m.input}<select value={record.input} onChange={(event) => update({ input: event.target.value as ChallengeRecord['input'] })}><option value="text">{m.text}</option><option value="voice">{m.voice}</option></select></label>
          </div>
          <Button variant="primary" disabled={!status.data || Boolean(busy)} onClick={() => { update({ submittedAt: new Date().toISOString(), finishedAt: undefined }); void flush(); }}><Phone size={14} />{m.submit}</Button>
          <p className="muted small">{m.submitHint}</p>
        </section>
      )}
    </>
  );
}

/** What the AI understood, without its opinion: the strong and weak points wait for the result. */
export function ProjectSummary({ record }: { record: ChallengeRecord }) {
  const m = useMessages(messages);
  const project = record.project!;
  const analysis = record.analysis!;
  return (
    <>
      <h2 className="panel-title">{project.name}</h2>
      <p>{analysis.overview}</p>
      <p>{analysis.architecture}</p>
      <p className="muted small">{analysis.stack.join(' · ')}</p>
      <details><summary>{m.filesRead(project.files.length, project.totalFiles)}</summary>
        <ul className="challenge-files">{project.files.map((file) => <li key={file.path}><details><summary>{file.path}</summary><pre>{file.content}</pre></details></li>)}</ul>
      </details>
    </>
  );
}
