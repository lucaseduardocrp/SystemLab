import type { DsaLanguage } from '@shared/dsa';
import { preferredLanguage } from '../../lib/language';
import type { ChatMessage } from '../../api/ai';
import { recordCollection, type PracticeRecord } from '../../api/records';
import type { CaseInput } from '../../runner/sandbox';

export interface Submission { at: string; language: DsaLanguage; passed: number; total: number }

export interface DsaProgress extends PracticeRecord {
  language: DsaLanguage;
  code: Partial<Record<DsaLanguage, string>>;
  notes: string;
  solved: boolean;
  revealed: boolean;
  hintsShown: number;
  submissions: Submission[];
  customCases: CaseInput[];
  chat: ChatMessage[];
}

export const dsaRecords = recordCollection<DsaProgress>('dsa-progress');

export const newProgress = (id: string): DsaProgress => ({
  id, updatedAt: new Date().toISOString(), language: preferredLanguage(), code: {}, notes: '', solved: false, revealed: false,
  hintsShown: 0, submissions: [], customCases: [], chat: [],
});
