// The frame every study tool shares, and the cards that lead to them.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Briefcase, ClipboardCheck, Compass, Hammer, Repeat, Swords, type LucideIcon } from 'lucide-react';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { dueQuestions } from './logic';
import { messages } from './messages';
import { loadReviewQueue } from './records';
import './study.css';

export function StudyPage({ title, lead, children }: { title: string; lead: string; children: ReactNode }) {
  const m = useMessages(messages);
  const { t } = useI18n();
  return (
    <div className="container page">
      <Link to="/" className="back-link"><ArrowLeft size={14} />{t.topbar.home}</Link>
      <header className="page-header">
        <p className="eyebrow">{m.tools}</p>
        <h1>{title}</h1>
        <p className="hero-lead">{lead}</p>
      </header>
      {children}
    </div>
  );
}

export function StudyTools() {
  const m = useMessages(messages);
  const queue = useAsync(loadReviewQueue, []);
  const tools: { to: string; title: string; text: string; icon: LucideIcon }[] = [
    { to: '/review', title: m.review.title, text: m.review.card(queue.data ? dueQuestions(queue.data, new Date()).length : 0), icon: Repeat },
    { to: '/diagnostic', title: m.diagnostic.title, text: m.diagnostic.card, icon: Compass },
    { to: '/challenges', title: m.challenges.title, text: m.challenges.card, icon: Hammer },
    { to: '/campaigns', title: m.campaign.title, text: m.campaign.card, icon: Swords },
    { to: '/exams', title: m.exams.title, text: m.exams.card, icon: ClipboardCheck },
    { to: '/portfolio', title: m.portfolio.title, text: m.portfolio.card, icon: Briefcase },
  ];
  return (
    <section className="study-tools" aria-label={m.tools}>
      <h2 className="section-title">{m.tools}</h2>
      <div className="card-grid">
        {tools.map(({ to, title, text, icon: Icon }) => (
          <Link key={to} to={to} className="panel card-link" data-testid={`tool-${to.slice(1)}`}>
            <header><h3>{title}</h3><Icon size={20} /></header>
            <p className="muted small">{text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
