import type { Localized } from '../i18n/locale';

export type ProjectPhase = 'orientation' | 'fix' | 'extend' | 'twist' | 'debrief';
export const projectPhases: ProjectPhase[] = ['orientation', 'fix', 'extend', 'twist', 'debrief'];
/** The phases in which the candidate writes code against a ticket. */
export type CodingPhase = 'fix' | 'extend' | 'twist';

export interface ProjectScenario {
  id: string;
  title: Localized;
  /** A made-up company. */
  company: string;
  summary: Localized;
  difficulty: 'Easy' | 'Medium';
  minutes: Record<ProjectPhase, number>;
  tickets: Record<CodingPhase, Localized>;
  /** The repository as it is handed over, tests of the first ticket included. */
  files: Record<string, string>;
  /** Files that arrive with a later phase. */
  added: Partial<Record<CodingPhase, Record<string, string>>>;
  /** Run only when the round ends. */
  hiddenTests: Record<string, string>;
  /** Source files of a correct solution, to keep the scenario honest. */
  reference: Record<string, string>;
  /** What the interviewer asks on entering each phase. */
  questions: Record<ProjectPhase, Localized>;
}

export const isTestFile = (path: string) => path.endsWith('.test.ts');
