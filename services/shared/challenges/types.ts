import type { Localized } from '../i18n/locale';

/** Real projects built outside the app, handed in as a report and defended in an interview. */
export interface RealChallenge {
  id: string;
  /** The subject (category id) it belongs to. */
  category: string;
  /** Destination roles it is good evidence for. */
  roles: string[];
  tier: 0 | 1 | 2;
  hours: number;
  skills: string[];
  title: Localized;
  summary: Localized;
  /** The situation, as a company would describe it. */
  context: Localized;
  requirements: Localized[];
  constraints: Localized[];
  deliverables: Localized[];
  /** What separates a senior answer. For the interviewer and the grader; shown to the learner only with the result. */
  seniorSignals: string[];
}

export const reportSections = ['summary', 'architecture', 'decisions', 'security', 'testing', 'operations', 'retrospective', 'links'] as const;
export type ReportSection = (typeof reportSections)[number];
/** Without these there is nothing to defend. */
export const requiredSections: ReportSection[] = ['summary', 'architecture', 'decisions'];
export interface ChallengeFile { name: string; content: string }
export interface ChallengeReport { sections: Partial<Record<ReportSection, string>>; files: ChallengeFile[] }
