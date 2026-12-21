import { projectReport, projectScenario, visibleTests, type ProjectEvidence, type ProjectPhase, type ProjectReport, type ProjectScenario, projectGradingRequest } from '@shared/projects';
import type { Locale } from '@shared/i18n/locale';
import { ai, type ChatMessage } from '../../api/ai';
import { recordCollection, type PracticeRecord } from '../../api/records';
import { runTests } from '../../runner/run';
import type { TestResult } from '../../runner/sandbox';

export interface ProjectRound extends PracticeRecord {
  scenarioId: string;
  startedAt: string;
  finishedAt?: string;
  phase: ProjectPhase;
  phaseStartedAt: string;
  files: Record<string, string>;
  testRuns: number;
  appliedSuggestions: number;
  interviewer: ChatMessage[];
  assistant: ChatMessage[];
  hidden?: TestResult[];
  report?: ProjectReport;
}

export const projectRecords = recordCollection<ProjectRound>('project-run');

export async function createRound(scenario: ProjectScenario, locale: Locale): Promise<ProjectRound> {
  const now = new Date().toISOString();
  return projectRecords.put({
    id: crypto.randomUUID(), updatedAt: now, scenarioId: scenario.id, startedAt: now, phase: 'orientation', phaseStartedAt: now,
    files: { ...scenario.files }, testRuns: 0, appliedSuggestions: 0, assistant: [],
    interviewer: [{ role: 'assistant', content: scenario.questions.orientation[locale] }],
  });
}

export const runVisibleTests = (files: Record<string, string>) => runTests(files, visibleTests(files));

const evidenceOf = (round: ProjectRound, hidden: TestResult[]): ProjectEvidence => ({
  files: round.files, testRuns: round.testRuns, appliedSuggestions: round.appliedSuggestions,
  interviewer: round.interviewer, assistant: round.assistant, hidden,
});

/**
 * Runs the hidden tests and, when there is an assistant model, has it grade the rest.
 * The report is returned even if the grader fails, with the reason.
 */
export async function gradeRound(round: ProjectRound, locale: Locale): Promise<{ hidden: TestResult[]; report: ProjectReport; error: string | null }> {
  const scenario = projectScenario(round.scenarioId)!;
  const hidden = round.hidden ?? (await runTests({ ...round.files, ...scenario.hiddenTests }, Object.keys(scenario.hiddenTests))).results;
  const evidence = evidenceOf(round, hidden);
  try {
    const graded = await ai.status() ? await ai.completeJson<Parameters<typeof projectReport>[1]>(projectGradingRequest(scenario, evidence, locale)) : null;
    return { hidden, report: projectReport(hidden, graded), error: null };
  } catch (error) {
    return { hidden, report: projectReport(hidden, null), error: error instanceof Error ? error.message : String(error) };
  }
}
