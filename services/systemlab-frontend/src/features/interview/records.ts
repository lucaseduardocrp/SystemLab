import { designToMermaid } from '@shared/engine/graph';
import { interviewGradingRequest, interviewReport, type InterviewProblem, type InterviewReport, type InterviewStyle } from '@shared/interview';
import type { Locale } from '@shared/i18n/locale';
import { ai } from '../../api/ai';
import { recordCollection, type PracticeRecord } from '../../api/records';
import type { Design } from '../../types';
import type { Turn } from '../../voice/call';

export interface InterviewRecord extends PracticeRecord {
  problemId: string;
  problem: InterviewProblem;
  minutes: number;
  style: InterviewStyle;
  input: 'voice' | 'text';
  locale: Locale;
  startedAt: string;
  finishedAt?: string;
  elapsedSeconds: number;
  stage: number;
  turns: Turn[];
  design: Design;
  report?: InterviewReport;
}

export const interviewRecords = recordCollection<InterviewRecord>('interview');

export const emptyDesign = (): Design => ({ nodes: [], edges: [], notes: '', mermaid: '' });

/** What the interviewer and the grader see of the whiteboard. */
export function boardText(design: Design, locale: Locale): string {
  const notes = design.nodes.filter((node) => node.type === 'note').map((node) => node.data.label.trim()).filter(Boolean);
  return [designToMermaid(design, locale), ...(notes.length ? [`Notes on the board: ${notes.join(' | ')}`] : [])].join('\n');
}

export const answered = (record: InterviewRecord) => record.turns.some((turn) => turn.role === 'user') || record.design.nodes.length > 0;

export async function gradeInterview(record: InterviewRecord): Promise<InterviewReport> {
  return interviewReport(await ai.completeJson<Record<string, unknown>>(interviewGradingRequest({
    problem: record.problem, turns: record.turns, board: boardText(record.design, record.locale), minutes: record.minutes, locale: record.locale,
  })));
}
