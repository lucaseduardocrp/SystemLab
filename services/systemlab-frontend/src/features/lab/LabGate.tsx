// What stands between a lab and its room: another lab running, the boot progress or a failed start.
import { Link } from 'react-router-dom';
import { LoaderCircle, Play, Trash2 } from 'lucide-react';
import { Button, buttonClass, ErrorState } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages } from './messages';
import { destroyLab, replaceConflicting, SANDBOX_SLUG, startLab, type LabSession } from './store';

export function OtherRunning({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  return (
    <div className="state-box lab-other" data-testid="lab-other-running">
      <p>{m.otherRunning(session.lab.title[locale])}</p>
      <Link to={`/labs/${session.lab.slug === SANDBOX_SLUG ? SANDBOX_SLUG : session.lab.slug}`} className={buttonClass({ size: 'sm' })}><Play size={13} />{m.resume}</Link>
      <Button size="sm" variant="danger" disabled={session.busy === 'destroy'} onClick={() => void destroyLab()}><Trash2 size={13} />{m.destroy}</Button>
    </div>
  );
}

export function BootScreen({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  return (
    <div className="container page lab-boot" data-testid="lab-boot">
      <h1>{m.booting}</h1>
      <p className="muted">{session.lab.title[locale]}. {m.bootingLead}</p>
      <ul className="panel">
        {session.lab.nodes.map((node) => {
          const phase = session.progress[node.name] ?? 'waiting';
          return (
            <li key={node.name}>
              {phase === 'ready' ? <i className="ready" /> : <LoaderCircle size={14} className="spin" />}
              <strong>{node.name}</strong>
              <span className="mono-dim">{m.phases[phase]}</span>
            </li>
          );
        })}
      </ul>
      <Button onClick={() => void destroyLab()}>{m.cancel}</Button>
    </div>
  );
}

export function BootFailed({ session }: { session: LabSession }) {
  const m = useMessages(messages);
  return (
    <div className="container page lab-boot" data-testid="lab-failed">
      <h1>{m.bootFailed}</h1>
      <ErrorState message={session.error ?? ''} />
      <div className="toolbar-group">
        {session.conflictId
          ? <Button variant="primary" onClick={() => void replaceConflicting()}>{m.replace}</Button>
          : <Button variant="primary" onClick={() => void startLab(session.lab)}>{m.retry}</Button>}
        <Button onClick={() => void destroyLab()}>{m.back}</Button>
      </div>
    </div>
  );
}
