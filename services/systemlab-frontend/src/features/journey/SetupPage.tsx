import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Boxes, Check, Cloud, Code2, Network, ShieldCheck, Trophy, type LucideIcon } from 'lucide-react';
import { GOALS, MAX_GOALS, type GoalId } from '@shared/journey/goals';
import { DEFAULT_GOAL_MINUTES, GOAL_MINUTES_OPTIONS } from '@shared/journey/rules';
import { Button } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useJourney } from './JourneyProvider';
import { messages } from './messages';
import { buildTrail } from './nodes';

const icons: Record<GoalId, LucideIcon> = { architecture: Boxes, cybersecurity: ShieldCheck, devops: Cloud, networking: Network, algorithms: Code2, certifications: Trophy };

/** Choose the goals (the first is the main one) and the daily study time. Used on first run and to adjust later. */
export function SetupPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const navigate = useNavigate();
  const { state, saveProfile } = useJourney();
  const onboarded = state?.profile.onboarded ?? false;
  const [goals, setGoals] = useState<string[]>(state?.profile.goals ?? []);
  const [minutes, setMinutes] = useState(state?.profile.dailyGoalMinutes ?? DEFAULT_GOAL_MINUTES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const steps = useMemo(() => buildTrail(goals).length, [goals]);

  const toggle = (id: string) => setGoals((current) => current.includes(id) ? current.filter((entry) => entry !== id) : current.length < MAX_GOALS ? [...current, id] : current);

  async function save() {
    if (!goals.length) return setError(m.setup.pickOne);
    setSaving(true);
    setError(null);
    try {
      await saveProfile({ goals, dailyGoalMinutes: minutes });
      navigate('/journey');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
      setSaving(false);
    }
  }

  return (
    <div className="container page journey-setup" data-testid="journey-setup">
      <header className="page-header">
        <p className="eyebrow">{m.setup.eyebrow}</p>
        <h1>{m.setup.title} <span className="gradient-text">{m.setup.titleAccent}</span></h1>
        <p className="hero-lead">{m.setup.lead}</p>
      </header>

      <h2 className="section-title">{m.setup.goals}</h2>
      <div className="card-grid goal-grid">
        {GOALS.map((goal) => {
          const Icon = icons[goal.id];
          const position = goals.indexOf(goal.id);
          const picked = position !== -1;
          return (
            <button key={goal.id} type="button" className={`panel card-link goal-card${picked ? ' picked' : ''}`} aria-pressed={picked} onClick={() => toggle(goal.id)} data-testid={`goal-${goal.id}`}>
              <header><h3>{goal.title[locale]}</h3>{picked ? <span className="goal-check">{position === 0 ? m.setup.main : <Check size={14} />}</span> : <Icon size={20} />}</header>
              <p className="muted small">{goal.summary[locale]}</p>
              <footer><span className="mono-dim">{m.setup.steps(buildTrail([goal.id]).length)}</span></footer>
            </button>
          );
        })}
      </div>

      <h2 className="section-title">{m.setup.time}</h2>
      <p className="muted">{m.setup.timeLead}</p>
      <div className="minutes-row" role="radiogroup" aria-label={m.setup.time}>
        {GOAL_MINUTES_OPTIONS.map((option) => (
          <button key={option} type="button" role="radio" aria-checked={minutes === option} className={`panel minutes-option${minutes === option ? ' picked' : ''}`} onClick={() => setMinutes(option)} data-testid={`minutes-${option}`}>
            <strong>{m.setup.option(option)}</strong><span className="mono-dim">{m.setup.optionHint(option)}</span>
          </button>
        ))}
      </div>

      {error && <p className="banner banner-warning" role="alert">{error}</p>}
      <div className="setup-actions">
        {goals.length > 0 && <span className="mono-dim">{m.setup.preview(steps)}</span>}
        {onboarded && <Link to="/journey" className="btn btn-ghost">{m.setup.cancel}</Link>}
        <Button variant="primary" disabled={saving || !goals.length} onClick={() => void save()} data-testid="journey-save">{saving ? m.setup.saving : onboarded ? m.setup.saveChanges : m.setup.save}</Button>
      </div>
    </div>
  );
}
