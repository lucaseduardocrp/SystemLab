import { isServerLanguage, type CodeLanguage, type FunctionSpec } from '@shared/code/languages';
import { api } from '../api';
import type { CaseInput, CasesResponse, RunRequest, RunResponse, TestsResponse } from './sandbox';

export const RUN_TIMEOUT_MS = 8_000;

/** Runs the request in a fresh worker, which is thrown away: an endless loop only costs the timeout. */
function run(request: RunRequest, timeoutMs: number): Promise<RunResponse> {
  return new Promise((resolve) => {
    const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
    const finish = (response: RunResponse) => {
      clearTimeout(timer);
      worker.terminate();
      resolve(response);
    };
    const fail = (error: string) => finish(request.type === 'cases' ? { type: 'cases', results: [], error } : { type: 'tests', results: [], logs: [], error });
    const timer = setTimeout(() => fail(`Time limit exceeded (${timeoutMs / 1000}s). Look for an endless loop.`), timeoutMs);
    worker.onmessage = (event: MessageEvent<RunResponse>) => finish(event.data);
    worker.onerror = (event) => fail(event.message || 'The code could not be run.');
    worker.postMessage(request);
  });
}

export const runCases = (request: Omit<Extract<RunRequest, { type: 'cases' }>, 'type'>, timeoutMs = RUN_TIMEOUT_MS) =>
  run({ type: 'cases', ...request }, timeoutMs) as Promise<CasesResponse>;

export const runTests = (files: Record<string, string>, tests: string[], timeoutMs = RUN_TIMEOUT_MS) =>
  run({ type: 'tests', files, tests }, timeoutMs) as Promise<TestsResponse>;

/**
 * Runs a function against cases in any language. JavaScript and TypeScript run in a worker in the browser;
 * Python, Go and C# run on the local toolchain through the API.
 */
export async function runCasesIn(language: CodeLanguage, input: { code: string; spec: FunctionSpec; cases: CaseInput[]; unordered?: boolean }): Promise<CasesResponse> {
  if (!isServerLanguage(language)) return runCases({ code: input.code, functionName: input.spec.functionName, cases: input.cases, unordered: input.unordered });
  try {
    return await api.runCases({ ...input.spec, language, code: input.code, cases: input.cases, unordered: input.unordered });
  } catch (error) {
    return { type: 'cases', results: [], error: error instanceof Error ? error.message : String(error) };
  }
}
