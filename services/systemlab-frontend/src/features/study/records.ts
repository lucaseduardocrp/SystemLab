import { recordCollection, type PracticeRecord } from '../../api/records';
import { applyAnswers, type Answer, type ReviewQueue } from './logic';

export interface ReviewRecord extends PracticeRecord { items: ReviewQueue }
export interface ExamRecord extends PracticeRecord { moduleId: string; score: number; at: string }
/** One per area; taking it again replaces it. */
export interface DiagnosticRecord extends PracticeRecord { at: string; scores: Record<string, number> }
export interface CampaignRecord extends PracticeRecord { report: string; at: string; review?: string }

export const reviewRecords = recordCollection<ReviewRecord>('review');
export const examRecords = recordCollection<ExamRecord>('exam-run');
export const diagnosticRecords = recordCollection<DiagnosticRecord>('diagnostic');
export const campaignRecords = recordCollection<CampaignRecord>('campaign');

const QUEUE = 'queue';
let writing: Promise<unknown> = Promise.resolve();

export const loadReviewQueue = async (): Promise<ReviewQueue> => (await reviewRecords.get(QUEUE))?.items ?? {};

/** Adds what a quiz showed to the review queue. Writes go one at a time: they all read the same record. */
export function recordAnswers(answers: Answer[]): void {
  writing = writing.then(async () => {
    const items = await loadReviewQueue();
    await reviewRecords.put({ id: QUEUE, updatedAt: new Date().toISOString(), items: applyAnswers(items, answers, new Date()) });
  }).catch(() => undefined);
}
