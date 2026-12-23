// What to do next, from the weakest skills that have evidence.
import { Link } from 'react-router-dom';
import { computeSkills } from '@shared/interview/compute';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { labApi } from '../lab/api';
import { loadSkillRounds } from '../skills/rounds';
import { nextSteps } from './logic';
import { messages } from './messages';

export function NextSteps() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const steps = useAsync(async () => {
    const [rounds, attempts] = await Promise.all([loadSkillRounds(locale), labApi.listAttempts()]);
    return nextSteps(computeSkills(rounds), attempts, locale);
  }, [locale]);

  if (!steps.data?.length) return null;
  return (
    <section aria-label={m.next.title} data-testid="next-steps">
      <h2 className="section-title">{m.next.title}</h2>
      <div className="card-grid">
        {steps.data.map((step) => (
          <Link key={step.route} to={step.route} className="panel card-link">
            <header><h3>{step.title}</h3></header>
            <p className="muted small">{m.next.lead(step.score)}</p>
            <footer><span className="mono-dim">{m.next[step.kind]}</span></footer>
          </Link>
        ))}
      </div>
    </section>
  );
}
