import {
  analysis, analysisRequest, assessment, assessmentRequest, ownProject, realChallenge, selectionRequest,
  type Assessment, type ProjectAnalysis, type ProjectSnapshot, type ReadProject,
} from '@shared/challenges';
import type { Locale } from '@shared/i18n/locale';
import { ai } from '../../api/ai';
import { recordCollection, type PracticeRecord } from '../../api/records';
import type { Turn } from '../../voice/call';
import { fitsWhole, readProject, readText, type Scan } from './folder';

export interface ChallengeRecord extends PracticeRecord {
  challengeId: string;
  startedAt: string;
  /** What the code does not say, in the candidate's words. Optional. */
  notes?: string;
  project?: ProjectSnapshot;
  analysis?: ProjectAnalysis;
  minutes: number;
  input: 'voice' | 'text';
  locale: Locale;
  /** Set when the interview is opened; the project is frozen from then on. */
  submittedAt?: string;
  turns: Turn[];
  elapsedSeconds: number;
  finishedAt?: string;
  assessment?: Assessment;
}

export const challengeRecords = recordCollection<ChallengeRecord>('challenge');

export function createChallengeRun(challengeId: string, locale: Locale): Promise<ChallengeRecord> {
  const now = new Date().toISOString();
  return challengeRecords.put({ id: crypto.randomUUID(), updatedAt: now, challengeId, startedAt: now, notes: '', minutes: 30, input: 'text', locale, turns: [], elapsedSeconds: 0 });
}

export const answeredDefence = (record: ChallengeRecord) => record.turns.some((turn) => turn.role === 'user' && turn.content.trim());

/** A project without a brief is known by its folder. */
export const runTitle = (run: ChallengeRecord, locale: Locale) => (run.challengeId === ownProject.id && run.project?.name) || (realChallenge(run.challengeId)?.title[locale] ?? run.challengeId);

export function readOf(record: ChallengeRecord): ReadProject {
  return { challenge: realChallenge(record.challengeId)!, project: record.project!, analysis: record.analysis!, notes: record.notes ?? '', locale: record.locale };
}

/** Chooses what to read when the project is large, reads it and asks for the analysis. */
export async function analyseProject(record: ChallengeRecord, scan: Scan): Promise<{ project: ProjectSnapshot; analysis: ProjectAnalysis }> {
  const challenge = realChallenge(record.challengeId)!;
  let chosen: string[] = [];
  if (!fitsWhole(scan)) {
    const readme = scan.readable.find((file) => /^readme[^/]*$/i.test(file.path));
    const answer = await ai.completeJson<{ files?: unknown }>(selectionRequest({ challenge, name: scan.name, files: scan.readable, readme: readme ? await readText(readme) : '' }));
    if (Array.isArray(answer.files)) chosen = answer.files.map(String);
  }
  const project = await readProject(scan, chosen);
  return { project, analysis: analysis(await ai.completeJson<Record<string, unknown>>(analysisRequest({ challenge, project, notes: record.notes ?? '', locale: record.locale })), project) };
}

export async function assessChallenge(record: ChallengeRecord): Promise<Assessment> {
  const read = readOf(record);
  const tier = record.challengeId === ownProject.id ? read.analysis.scope : read.challenge.tier;
  return assessment(await ai.completeJson<Record<string, unknown>>(assessmentRequest({ ...read, turns: record.turns })), tier);
}
