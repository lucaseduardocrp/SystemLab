// Checks that need to run code: the solutions of challenges and the tests of a project round.
import { isTestFile, type DsaData, type HubKind, type ProjectData, type QualityIssue, type TrackData } from '@shared/hub';
import { execute, type CasesResponse, type TestsResponse } from '../../runner/sandbox';

const error = (path: string, message: string): QualityIssue => ({ level: 'error', path, message });
const runCases = async (code: string, functionName: string, cases: { args: unknown[]; expected: unknown }[], unordered?: boolean) =>
  await execute({ type: 'cases', code, functionName, cases, unordered }) as CasesResponse;
const runTests = async (files: Record<string, string>, tests: string[]) => await execute({ type: 'tests', files, tests }) as TestsResponse;
const asRecord = (list: { path: string; content: string }[]) => Object.fromEntries(list.map((file) => [file.path, file.content]));

async function checkFunction(path: string, item: { functionName: string; solution: string; cases: { args: unknown[]; expected?: unknown }[]; unordered?: boolean }): Promise<QualityIssue[]> {
  const cases = item.cases.map((entry) => ({ args: entry.args, expected: entry.expected }));
  const solved = await runCases(item.solution, item.functionName, cases, item.unordered);
  if (solved.error) return [error(`${path}.solution`, `the solution does not run: ${solved.error}`)];
  const failed = solved.results.filter((result) => !result.passed);
  if (failed.length) {
    const first = failed[0];
    return [error(`${path}.cases`, `${failed.length} of ${item.cases.length} cases fail with the solution, e.g. ${JSON.stringify(first.args)} expected ${JSON.stringify(first.expected)} but got ${first.error ?? JSON.stringify(first.actual)}`)];
  }
  const empty = await runCases(`function ${item.functionName}() {}`, item.functionName, cases, item.unordered);
  return empty.results.every((result) => result.passed) ? [error(`${path}.cases`, 'an empty function passes every case: the cases do not test anything')] : [];
}

const failures = (response: TestsResponse) => response.results.filter((result) => !result.passed).map((result) => `${result.name}: ${result.error}`);

async function checkProject(data: ProjectData): Promise<QualityIssue[]> {
  const issues: QualityIssue[] = [];
  const files = asRecord(data.files);
  const visible = Object.keys(files).filter(isTestFile).sort();
  const start = await runTests(files, visible);
  if (start.error) return [error('files', `the repository does not run: ${start.error}`)];
  if (start.results.length < 3) issues.push(error('files', 'the visible tests need at least 3 tests'));
  if (!failures(start).length) issues.push(error('files', 'the repository as handed over must have a failing test (the bug of the first ticket)'));
  if (!start.results.some((result) => result.passed)) issues.push(error('files', 'some visible tests should already pass, so the repository is believable'));
  const everything = { ...files, ...asRecord(data.addedExtend), ...asRecord(data.addedTwist), ...asRecord(data.hiddenTests) };
  const solved = { ...everything, ...asRecord(data.reference) };
  const done = await runTests(solved, Object.keys(solved).filter(isTestFile).sort());
  if (done.error) issues.push(error('reference', `the reference solution does not run: ${done.error}`));
  else for (const message of failures(done).slice(0, 4)) issues.push(error('reference', `with the reference solution a test fails: ${message}`));
  const hidden = await runTests({ ...files, ...asRecord(data.hiddenTests) }, data.hiddenTests.map((file) => file.path));
  if (!hidden.error && !failures(hidden).length) issues.push(error('hiddenTests', 'the hidden tests pass on the untouched code: they must fail until the work is done'));
  return issues;
}

/** Runs what the static checks cannot. Labs, designs, articles and interview contexts have nothing to run. */
export async function verifyHubData(kind: HubKind, data: unknown): Promise<QualityIssue[]> {
  try {
    if (kind === 'track') {
      const track = data as TrackData;
      return (await Promise.all(track.challenges.map((item, index) => checkFunction(`challenges.${index}`, item)))).flat();
    }
    if (kind === 'dsa') return await checkFunction('dsa', data as DsaData);
    if (kind === 'project') return await checkProject(data as ProjectData);
  } catch (reason) {
    return [error('(root)', `could not run the checks: ${reason instanceof Error ? reason.message : String(reason)}`)];
  }
  return [];
}
