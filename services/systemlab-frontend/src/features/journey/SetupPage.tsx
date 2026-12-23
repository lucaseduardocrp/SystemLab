import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRightLeft, Boxes, Check, Cloud, Code2, Network, ShieldCheck, Trophy, type LucideIcon } from 'lucide-react';
import { GOALS, MAX_GOALS, TRANSITION_GOAL, type GoalId } from '@shared/journey/goals';
import { DEFAULT_GOAL_MINUTES, GOAL_MINUTES_OPTIONS } from '@shared/journey/rules';
import type { JourneyState } from '@shared/journey/types';
import { Button, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { messages as careerMessages } from '../career/messages';
import { buildPlan, currentSkills, type TransitionChoice } from '../career/plan';
import { loadTransition, saveTransition } from '../career/records';
import { TransitionFields, validChoice } from '../career/TransitionFields';
import '../career/career.css';
import { useJourney } from './JourneyProvider';
import { messages } from './messages';
import { buildTrail } from './nodes';

const icons: Record<GoalId, LucideIcon> = { architecture: Boxes, cybersecurity: ShieldCheck, devops: Cloud, networking: Network, algorithms: Code2, certifications: Trophy };

/** Choose the goals (the first is the main one) and the daily study time. Used on first run and to adjust later. */
export function SetupPage() {
  const { state, error } = useJourney();
  // The form starts from the saved profile: opened before it arrives, saving would erase the goals.
  if (!state) return error ? <div className="container page"><ErrorState message={error} /></div> : <PageLoading />;
  return <Setup state={state} />;
}

function Setup({ state }: { state: JourneyState }) {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const navigate = useNavigate();
  const { saveProfile } = useJourney();
  const { onboarded } = state.profile;
  const [goals, setGoals] = useState<string[]>(state.profile.goals);
  const [minutes, setMinutes] = useState(state.profile.onboarded ? state.profile.dailyGoalMinutes : DEFAULT_GOAL_MINUTES);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const career = useMessages(careerMessages);
  const [choice, setChoice] = useState<Partial<TransitionChoice>>({ level: 'mid' });
  const moving = goals.includes(TRANSITION_GOAL);
  // The stored plan fills the fields unless the person already started choosing.
  useEffect(() => {
    let alive = true;
    void loadTransition().then((stored) => { if (alive && stored) setChoice((current) => (current.from || current.to ? current : { from: stored.from, to: stored.to, level: stored.level })); }, () => undefined);
    return () => { alive = false; };
  }, []);
  const steps = useMemo(() => {
    const plan = validChoice(choice) ? buildPlan(choice, currentSkills(choice, {})).phases.flatMap((phase) => phase.steps.map((step) => step.node)) : [];
    return buildTrail(goals, plan).length;
  }, [goals, choice]);

  const toggle = (id: string) => setGoals((current) => current.includes(id) ? current.filter((entry) => entry !== id) : current.length < MAX_GOALS ? [...current, id] : current);

  async function save() {
    if (!goals.length) return setError(m.setup.pickOne);
    if (moving && !validChoice(choice)) return setError(career.pick);
    setSaving(true);
    setError(null);
    try {
      if (moving && validChoice(choice)) await saveTransition(choice, locale);
      await saveProfile({ goals, dailyGoalMinutes: minutes });
      navigate(moving ? '/journey/transition' : '/journey');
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
        <button type="button" className={`panel card-link goal-card${moving ? ' picked' : ''}`} aria-pressed={moving} onClick={() => toggle(TRANSITION_GOAL)} data-testid="goal-transition">
          <header><h3>{career.goalTitle}</h3>{moving ? <span className="goal-check">{goals[0] === TRANSITION_GOAL ? m.setup.main : <Check size={14} />}</span> : <ArrowRightLeft size={20} />}</header>
          <p className="muted small">{career.goalSummary}</p>
        </button>
      </div>
      {moving && <TransitionFields value={choice} onChange={setChoice} />}

      <h2 className="section-title">{m.setup.time}</h2>
      <p className="muted">{m.setup.timeLead}</p>
      <div className="minutes-row" role="radiogroup" aria-label={m.setup.time}>
        {GOAL_MINUTES_OPTIONS.map((option) => (
          <button key={option} type="button" role="radio" aria-checked={minutes === option} className={`panel minutes-option${minutes === option ? ' picked' : ''}`} onClick={() => setMinutes(option)} data-testid={`minutes-${option}`}>
            <strong>{m.setup.option(option)}</strong><span className="mono-dim">{m.setup.optionHint(option)}</span>
          </button>
        ))}
      </div>

      <p className="muted"><Link to="/diagnostic">{locale === 'en' ? 'Not sure where you stand? Take the placement test.' : 'Não sabe seu nível? Faça o diagnóstico.'}</Link></p>

      {error && <p className="banner banner-warning" role="alert">{error}</p>}
      <div className="setup-actions">
        {goals.length > 0 && <span className="mono-dim">{m.setup.preview(steps)}</span>}
        {onboarded && <Link to="/journey" className="btn btn-ghost">{m.setup.cancel}</Link>}
        <Button variant="primary" disabled={saving || !goals.length} onClick={() => void save()} data-testid="journey-save">{saving ? m.setup.saving : onboarded ? m.setup.saveChanges : m.setup.save}</Button>
      </div>
    </div>
  );
}
