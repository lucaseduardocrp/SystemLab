import { trackModule, PASS_SCORE } from '@shared/tracks';
import type { LabAttempt } from '@shared/lab/types';
import { api } from '../../api';
import type { SessionSummary } from '../../types';
import { challengeRecords, type ChallengeRecord } from '../challenges/records';
import { dsaRecords, type DsaProgress } from '../dsa/progress';
import { labApi } from '../lab/api';
import { projectRecords, type ProjectRound } from '../projects/records';
import { completion, trackRecords, type TrackProgress } from '../tracks/progress';
import { categoryDsa, categoryLabs, type Category } from './catalog';

export interface History {
  tracks: TrackProgress[];
  labs: LabAttempt[];
  sessions: SessionSummary[];
  projects: ProjectRound[];
  dsa: DsaProgress[];
  challenges?: ChallengeRecord[];
}

/** Everything the learner has done, read from the stored records. */
export async function loadHistory(): Promise<History> {
  const [tracks, labs, sessions, projects, dsa, challenges] = await Promise.all([trackRecords.list(), labApi.listAttempts(), api.listSessions(), projectRecords.list(), dsaRecords.list(), challengeRecords.list()]);
  return { tracks, labs, sessions: sessions.items, projects, dsa, challenges };
}

export interface CategoryProgress { done: number; total: number; percent: number }

/**
 * Every item of a subject weighs the same. A module counts its own completion; a lab and a design
 * problem count once passed; a project once a round has its report; an algorithm once solved.
 */
export function categoryProgress(item: Category, history: History): CategoryProgress {
  const tracks = item.tracks.flatMap((id) => {
    const module = trackModule(id);
    return module ? [completion(module, history.tracks.find((entry) => entry.id === id)) / 100] : [];
  });
  const items = [
    ...tracks,
    ...categoryLabs(item).map((lab) => Number(history.labs.some((attempt) => attempt.labSlug === lab.slug && attempt.score >= PASS_SCORE))),
    ...item.design.map((id) => Number(history.sessions.some((session) => session.problemId === id && (session.bestScore ?? 0) >= PASS_SCORE))),
    ...item.projects.map((id) => Number(history.projects.some((round) => round.scenarioId === id && round.report))),
    ...categoryDsa(item).map((problem) => Number(history.dsa.some((entry) => entry.id === problem.id && entry.solved))),
  ];
  const sum = items.reduce((total, value) => total + value, 0);
  return { done: items.filter((value) => value === 1).length, total: items.length, percent: items.length ? Math.round((sum / items.length) * 100) : 0 };
}
