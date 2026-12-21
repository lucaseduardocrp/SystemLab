import type { CodeLanguage } from '@shared/code/languages';
import { PASS_SCORE, type TrackModule } from '@shared/tracks';
import { recordCollection, type PracticeRecord } from '../../api/records';

export interface ChallengeProgress {
  /** TypeScript code (the original single-language field). */
  code?: string;
  /** Language last used and the code kept for each of the others. */
  language?: CodeLanguage;
  codeBy?: Partial<Record<CodeLanguage, string>>;
  solved: boolean;
  revealed: boolean;
  /** The last submission. */
  passed?: number;
  total?: number;
  at?: string;
}

export interface TrackProgress extends PracticeRecord {
  /** Lesson id → best quiz score, 0 to 100. */
  lessons: Record<string, number>;
  exams: { at: string; score: number }[];
  challenges: Record<string, ChallengeProgress>;
}

export const trackRecords = recordCollection<TrackProgress>('track-progress');

export const newTrackProgress = (id: string): TrackProgress => ({ id, updatedAt: new Date().toISOString(), lessons: {}, exams: [], challenges: {} });

export const newChallenge = (): ChallengeProgress => ({ solved: false, revealed: false });

export const bestExam = (progress?: TrackProgress): number | null => (progress?.exams.length ? Math.max(...progress.exams.map((exam) => exam.score)) : null);

/** Share of the module done: each lesson quiz, the test and each challenge count one step. */
export function completion(module: TrackModule, progress?: TrackProgress): number {
  if (!progress) return 0;
  const done = module.lessons.filter((lesson) => (progress.lessons[lesson.id] ?? 0) >= PASS_SCORE).length
    + ((bestExam(progress) ?? 0) >= PASS_SCORE ? 1 : 0)
    + module.challenges.filter((challenge) => progress.challenges[challenge.id]?.solved).length;
  return Math.round((done / (module.lessons.length + 1 + module.challenges.length)) * 100);
}

/** The same order for the same seed, so a re-render does not move the options. */
export function shuffled<T>(items: T[], seed: string): T[] {
  let state = 2166136261;
  for (const char of seed) state = Math.imul(state ^ char.charCodeAt(0), 16777619) >>> 0;
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = (state >>> 8) % (i + 1);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
