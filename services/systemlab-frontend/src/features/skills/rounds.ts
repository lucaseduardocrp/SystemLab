// Turns the stored practice history into rounds that score skills.

import { realChallenge } from '@shared/challenges';
import { dsaProblem } from '@shared/dsa';
import { getLab } from '@shared/lab';
import type { LabAttempt } from '@shared/lab/types';
import type { SkillRound, SkillScore } from '@shared/interview/compute';
import type { Locale } from '@shared/i18n/locale';
import { projectRubric, projectScenario, type ProjectCriterion } from '@shared/projects';
import { dsaRecords, type DsaProgress } from '../dsa/progress';
import { trackModule } from '@shared/tracks';
import { trackRecords, type TrackProgress } from '../tracks/progress';
import { interviewRecords, type InterviewRecord } from '../interview/records';
import { challengeRecords, runTitle, type ChallengeRecord } from '../challenges/records';
import { labApi } from '../lab/api';
import { diagnosticRecords, type DiagnosticRecord } from '../study/records';
import { projectRecords, type ProjectRound } from '../projects/records';

const criterionSkill: Record<ProjectCriterion, string> = { correctness: 'correctness', verification: 'verification', understanding: 'explaining', driving: 'ai-driving', quality: 'code-quality' };

export function topicSkill(topics: string[]): string {
  const has = (...names: string[]) => names.some((name) => topics.includes(name));
  if (has('dynamic-programming', 'graph', 'dfs', 'bfs')) return 'dp-graphs';
  if (has('binary-search', 'sorting', 'heap')) return 'search-sorting';
  if (has('string', 'stack', 'linked-list')) return 'strings-stacks';
  return 'arrays-hashing';
}

/** A solved problem scores less for each hint, failed submission and look at the solution. */
export function dsaScore(progress: DsaProgress): number | null {
  const last = progress.submissions.at(-1);
  if (!last) return null;
  if (!progress.solved) return Math.round((last.passed / Math.max(1, last.total)) * 60);
  const failed = progress.submissions.filter((item) => item.passed < item.total).length;
  return Math.max(40, 100 - progress.hintsShown * 10 - failed * 5 - (progress.revealed ? 30 : 0));
}

/** Each test taken and each challenge submitted is one round of the module's skill. */
function trackRounds(progress: TrackProgress, locale: Locale): SkillRound[] {
  const module = trackModule(progress.id);
  if (!module) return [];
  const round = (at: string, title: string, score: number): SkillRound => ({ at, source: 'track', title, scores: [{ id: module.id, score }] });
  const exams = progress.exams.map((exam) => round(exam.at, module.title[locale], exam.score));
  const challenges = module.challenges.flatMap((challenge) => {
    const own = progress.challenges[challenge.id];
    if (!own?.at) return [];
    const score = own.solved ? (own.revealed ? 70 : 100) : Math.round(((own.passed ?? 0) / Math.max(1, own.total ?? 1)) * 60);
    return [round(own.at, challenge.title[locale], score)];
  });
  return [...exams, ...challenges];
}

/** Each hint costs a little and a revealed solution a lot, down to 30: it was still practice. */
export function labSkillScore({ score, hintsUsed = 0, solutionsRevealed = 0 }: LabAttempt): number {
  return Math.min(score, Math.max(30, score - hintsUsed * 5 - solutionsRevealed * 20));
}

/** A finished lab is one round of each skill it declares, with the score of its checks. */
function labRounds(attempt: LabAttempt, locale: Locale): SkillRound[] {
  const lab = getLab(attempt.labSlug);
  if (!lab) return [];
  const score = labSkillScore(attempt);
  return [{ at: attempt.finishedAt, source: 'lab', title: lab.title[locale], scores: lab.skills.map((id) => ({ id, score })) }];
}

/** A defended project is evidence for its skills, and for explaining. 100 is the senior bar. */
function challengeRounds(run: ChallengeRecord, locale: Locale): SkillRound[] {
  const challenge = realChallenge(run.challengeId);
  if (!challenge || !run.assessment) return [];
  const { score, dimensions } = run.assessment;
  return [{ at: run.finishedAt ?? run.startedAt, source: 'project', title: runTitle(run, locale), scores: [...challenge.skills.map((id) => ({ id, score })), { id: 'explaining', score: dimensions.communication.score * 25 }] }];
}

export function skillRounds(history: { interviews: InterviewRecord[]; projects: ProjectRound[]; dsa: DsaProgress[]; tracks?: TrackProgress[]; labs?: LabAttempt[]; diagnostics?: DiagnosticRecord[]; challenges?: ChallengeRecord[] }, locale: Locale): SkillRound[] {
  const interviews = history.interviews.flatMap((record): SkillRound[] => record.report
    ? [{ at: record.finishedAt ?? record.startedAt, source: 'interview', title: record.problem.title, scores: record.report.skills }]
    : []);
  const projects = history.projects.flatMap((round): SkillRound[] => {
    const { report } = round;
    if (!report) return [];
    const scores = projectRubric.flatMap(({ id, max }): SkillScore[] => (report.scores[id] === undefined ? [] : [{ id: criterionSkill[id], score: Math.round((report.scores[id]! / max) * 100) }]));
    return [{ at: round.finishedAt ?? round.startedAt, source: 'project', title: projectScenario(round.scenarioId)?.title[locale] ?? round.scenarioId, scores }];
  });
  const algorithms = history.dsa.flatMap((progress): SkillRound[] => {
    const problem = dsaProblem(progress.id);
    const score = dsaScore(progress);
    if (!problem || score === null) return [];
    return [{ at: progress.submissions.at(-1)!.at, source: 'dsa', title: problem.title[locale], scores: [{ id: topicSkill(problem.topics), score }] }];
  });
  const labs = (history.labs ?? []).flatMap((attempt) => labRounds(attempt, locale));
  const diagnostics = (history.diagnostics ?? []).flatMap((record) => Object.entries(record.scores).map(([id, score]): SkillRound => (
    { at: record.at, source: 'track', title: trackModule(id)?.title[locale] ?? id, scores: [{ id, score }] }
  )));
  return [...interviews, ...projects, ...algorithms, ...(history.tracks ?? []).flatMap((progress) => trackRounds(progress, locale)), ...labs, ...diagnostics, ...(history.challenges ?? []).flatMap((run) => challengeRounds(run, locale))];
}

export async function loadSkillRounds(locale: Locale): Promise<SkillRound[]> {
  const [interviews, projects, dsa, tracks, labs, diagnostics, challenges] = await Promise.all([interviewRecords.list(), projectRecords.list(), dsaRecords.list(), trackRecords.list(), labApi.listAttempts(), diagnosticRecords.list(), challengeRecords.list()]);
  return skillRounds({ interviews, projects, dsa, tracks, labs, diagnostics, challenges }, locale);
}
