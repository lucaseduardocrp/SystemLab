import { assessment, assessmentRequest, realChallenge, requiredSections, type Assessment, type ChallengeReport } from '@shared/challenges';
import type { Locale } from '@shared/i18n/locale';
import { ai } from '../../api/ai';
import { recordCollection, type PracticeRecord } from '../../api/records';
import type { Turn } from '../../voice/call';

export interface ChallengeRecord extends PracticeRecord {
  challengeId: string;
  startedAt: string;
  report: ChallengeReport;
  /** Set when the defence starts; the report is frozen from then on. */
  minutes: number;
  input: 'voice' | 'text';
  locale: Locale;
  submittedAt?: string;
  turns: Turn[];
  elapsedSeconds: number;
  finishedAt?: string;
  assessment?: Assessment;
}

export const challengeRecords = recordCollection<ChallengeRecord>('challenge');

export function createChallengeRun(challengeId: string, locale: Locale): Promise<ChallengeRecord> {
  const now = new Date().toISOString();
  return challengeRecords.put({ id: crypto.randomUUID(), updatedAt: now, challengeId, startedAt: now, report: { sections: {}, files: [] }, minutes: 30, input: 'text', locale, turns: [], elapsedSeconds: 0 });
}

export const answeredDefence = (record: ChallengeRecord) => record.turns.some((turn) => turn.role === 'user' && turn.content.trim());
const MIN_SECTION = 40;
export const reportReady = (report: ChallengeReport) => requiredSections.every((id) => (report.sections[id]?.trim().length ?? 0) >= MIN_SECTION);

export async function assessChallenge(record: ChallengeRecord): Promise<Assessment> {
  const challenge = realChallenge(record.challengeId)!;
  return assessment(await ai.completeJson<Record<string, unknown>>(assessmentRequest({ challenge, report: record.report, turns: record.turns, locale: record.locale })), challenge.tier);
}
