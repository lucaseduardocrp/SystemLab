import { computeSkills } from '@shared/interview/compute';
import type { Locale } from '@shared/i18n/locale';
import { recordCollection, type PracticeRecord } from '../../api/records';
import { loadSkillRounds } from '../skills/rounds';
import { currentSkills, type TransitionChoice } from './plan';

export interface TransitionAdvice { summary: string; transferable: string[]; focus: string[]; risks: string[]; story: string }
export interface TransitionRecord extends PracticeRecord, TransitionChoice {
  createdAt: string;
  /** Skills when the plan was made. */
  baseline: Record<string, number>;
  background?: string;
  advice?: TransitionAdvice;
}

export const careerRecords = recordCollection<TransitionRecord>('career');
const ID = 'transition';
export const loadTransition = (): Promise<TransitionRecord | null> => careerRecords.get(ID);

/** Keeps the plan when nothing changed: a new baseline would reorder steps already under way. */
export async function saveTransition(choice: TransitionChoice, locale: Locale, force = false): Promise<TransitionRecord> {
  const current = await loadTransition();
  if (!force && current && current.from === choice.from && current.to === choice.to && current.level === choice.level) return current;
  const now = new Date().toISOString();
  return careerRecords.put({ id: ID, updatedAt: now, createdAt: now, ...choice, baseline: currentSkills(choice, computeSkills(await loadSkillRounds(locale))), background: current?.background });
}
