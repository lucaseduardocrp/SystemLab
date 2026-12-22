// Asks the assistant for a Hub item, checks it, and lets it fix what is wrong.
import { generationRequest, normalizeAi, repairRequest, hasErrors, type GenerateOptions, type QualityIssue } from '@shared/hub';
import { ai } from '../../api/ai';
import { inspect } from './store';

export interface Generated { data: unknown; issues: QualityIssue[]; repairs: number }
const MAX_REPAIRS = 2;

export async function generateHubItem(options: GenerateOptions & { onStage?: (stage: 'writing' | 'checking' | 'fixing') => void }): Promise<Generated> {
  const { kind, onStage } = options;
  onStage?.('writing');
  let data = normalizeAi(kind, await ai.completeJson<unknown>(generationRequest(options)));
  onStage?.('checking');
  let issues = await inspect(kind, data);
  let repairs = 0;
  while (hasErrors(issues) && repairs < MAX_REPAIRS) {
    repairs++;
    onStage?.('fixing');
    try {
      data = normalizeAi(kind, await ai.completeJson<unknown>(repairRequest(data, issues, options)));
    } catch { break; }
    onStage?.('checking');
    issues = await inspect(kind, data);
  }
  return { data, issues, repairs };
}
