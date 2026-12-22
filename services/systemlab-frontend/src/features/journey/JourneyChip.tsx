import { Link } from 'react-router-dom';
import { Flame, Timer, Trophy } from 'lucide-react';
import { useMessages } from '../../lib/messages';
import { useJourney } from './JourneyProvider';
import { messages } from './messages';

/** Streak, level and the day's study progress in the top bar. */
export function JourneyChip() {
  const m = useMessages(messages);
  const { state } = useJourney();
  if (!state) return null;
  const minutes = Math.floor(state.today.studySeconds / 60);
  const goal = Math.round(state.today.goalSeconds / 60);
  const percent = Math.min(100, Math.round((state.today.studySeconds / state.today.goalSeconds) * 100));
  return (
    <Link to="/journey" className={`journey-chip${state.today.met ? ' met' : ''}`} title={m.chip.title(state.streak.current, state.level.level, minutes, goal)} data-testid="journey-chip">
      <span className="journey-chip-seg" data-testid="chip-streak"><Flame size={15} className={state.streak.current > 0 ? 'stat-hot' : ''} /><strong>{state.streak.current}</strong></span>
      <span className="journey-chip-seg"><Trophy size={15} /><strong>{m.chip.level(state.level.level)}</strong></span>
      <span className="journey-chip-seg"><Timer size={15} /><strong>{m.stats.todayValue(minutes, goal)}</strong></span>
      <span className="journey-chip-bar"><i style={{ width: `${percent}%` }} /></span>
    </Link>
  );
}
