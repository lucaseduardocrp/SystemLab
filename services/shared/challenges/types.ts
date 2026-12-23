import type { Localized } from '../i18n/locale';

/** Real projects built outside the app, read from their folder and defended in an interview. */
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

export interface ProjectFile { path: string; content: string }

/** What was read from the project folder. Frozen, so the interview and the result talk about the same code. */
export interface ProjectSnapshot {
  name: string;
  readAt: string;
  /** Every path found, up to a limit, including the files that were not read. */
  tree: string[];
  totalFiles: number;
  /** The files given to the model, with secrets hidden. */
  files: ProjectFile[];
  /** Files that look like credentials and are not ignored by git: never read, only named. */
  sensitive: string[];
  /** Local commits, "date message", without authors. */
  history: string[];
}

export type Severity = 'high' | 'medium' | 'low';
export type RequirementStatus = 'met' | 'partial' | 'missing' | 'unclear';

/** The model's reading of the code. `evidence` is "path" or "path:line", or empty when it could not be confirmed. */
export interface ProjectAnalysis {
  overview: string;
  architecture: string;
  stack: string[];
  /** Size and difficulty, used as the level ceiling when the project does not come from a brief. */
  scope: RealChallenge['tier'];
  decisions: { decision: string; evidence: string }[];
  strengths: { point: string; evidence: string }[];
  weaknesses: { point: string; evidence: string; severity: Severity; fix: string }[];
  requirements: { requirement: string; status: RequirementStatus; evidence: string }[];
  questions: string[];
}
