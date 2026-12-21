import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FlaskConical, Play } from 'lucide-react';
import { getLab } from '@shared/lab';
import { Button, buttonClass, EmptyState } from '../../components/ui';
import { categoryPath } from '../categories/catalog';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { BootFailed, BootScreen, OtherRunning } from './LabGate';
import { LabRoom } from './LabRoom';
import { messages } from './messages';
import { labRamMb, startLab, useLabSession } from './store';
import './lab.css';

export function LabRoomPage() {
  const { slug = '' } = useParams();
  const m = useMessages(messages);
  const { locale } = useI18n();
  const session = useLabSession();
  const lab = getLab(slug);

  if (session && session.lab.slug === slug) {
    if (session.phase === 'creating') return <BootScreen session={session} />;
    if (session.phase === 'failed') return <BootFailed session={session} />;
    return <LabRoom key={session.startedAt} session={session} />;
  }
  if (!lab) {
    return <div className="container page"><EmptyState icon={<FlaskConical size={22} />} title={m.notFoundTitle} body={m.notFoundBody} action={<Link to={categoryPath('labs', slug)} className={buttonClass({ variant: 'primary' })}>{m.back}</Link>} /></div>;
  }
  const blocked = session !== null && session.phase !== 'failed';

  return (
    <div className="container page lab-intro">
      <Link to={categoryPath('labs', slug)} className="back-link"><ArrowLeft size={14} />{m.back}</Link>
      <header className="page-header">
        <p className="eyebrow">{m.categories[lab.category]} · {m.difficulty[lab.difficulty]} · {m.minutes(lab.minutes)}</p>
        <h1>{lab.title[locale]}</h1>
        <p className="hero-lead">{lab.summary[locale]}</p>
        <p className="mono-dim">{m.machines(lab.nodes.length)} · {m.ram(labRamMb(lab))} · {m.missionsCount(lab.missions.length)}</p>
      </header>
      {lab.driver === 'qemu' && <p className="state-box" data-testid="lab-advanced">{m.advancedEngine}</p>}
      {blocked ? <OtherRunning session={session} /> : (
        <Button variant="primary" onClick={() => void startLab(lab)}><Play size={15} />{m.start}</Button>
      )}
      <div className="lab-intro-grid">
        <section className="panel">
          <h2 className="panel-title">{m.objectives}</h2>
          <ul>{lab.objectives.map((item, index) => <li key={index}>{item[locale]}</li>)}</ul>
        </section>
        <section className="panel">
          <h2 className="panel-title">{m.prerequisites}</h2>
          <ul>{lab.prerequisites.map((item, index) => <li key={index}>{item[locale]}</li>)}</ul>
        </section>
      </div>
      <p className="muted small">{m.safety}{lab.category === 'offensive' ? ` ${m.offensiveScope}` : ''}</p>
    </div>
  );
}
