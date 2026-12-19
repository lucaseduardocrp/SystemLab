import { transform } from 'sucrase';

/** Runs user code: virtual modules, a small test framework and function cases. Pure, so it is unit tested. */

export interface TestResult { name: string; passed: boolean; error?: string }
export interface CaseInput { args: unknown[]; expected: unknown }
export interface CaseResult { passed: boolean; args: unknown[]; expected: unknown; actual?: unknown; error?: string; logs: string[]; ms: number }

export type RunRequest =
  | { type: 'cases'; code: string; functionName: string; cases: CaseInput[]; unordered?: boolean }
  | { type: 'tests'; files: Record<string, string>; tests: string[] };

export interface CasesResponse { type: 'cases'; results: CaseResult[]; error?: string }
export interface TestsResponse { type: 'tests'; results: TestResult[]; logs: string[]; error?: string }
export type RunResponse = CasesResponse | TestsResponse;

const MAX_LOG_LINES = 100;

function compile(code: string, file: string): string {
  return transform(code, { transforms: ['typescript', 'imports'], filePath: file, production: true }).code;
}

const show = (value: unknown): string => {
  if (typeof value === 'string') return value;
  try {
    return JSON.stringify(value) ?? String(value);
  } catch {
    return String(value);
  }
};

function collectLogs() {
  const lines: string[] = [];
  const write = (...values: unknown[]) => { if (lines.length < MAX_LOG_LINES) lines.push(values.map(show).join(' ').slice(0, 500)); };
  return { lines, console: { log: write, info: write, warn: write, error: write, debug: write } };
}

function resolvePath(from: string, request: string): string {
  if (!request.startsWith('.')) return request;
  const parts = from.split('/').slice(0, -1);
  for (const segment of request.split('/')) {
    if (segment === '..') parts.pop();
    else if (segment !== '.') parts.push(segment);
  }
  return parts.join('/');
}

/** A CommonJS loader over in-memory files. */
function createLoader(files: Record<string, string>, globals: Record<string, unknown>) {
  const cache = new Map<string, { exports: Record<string, unknown> }>();
  const load = (path: string): Record<string, unknown> => {
    const file = [path, `${path}.ts`, `${path}.js`, `${path}/index.ts`].find((candidate) => candidate in files);
    if (!file) throw new Error(`Cannot find module '${path}'`);
    const cached = cache.get(file);
    if (cached) return cached.exports;
    const module = { exports: {} as Record<string, unknown> };
    cache.set(file, module);
    const names = Object.keys(globals);
    const run = new Function('module', 'exports', 'require', ...names, compile(files[file], file));
    run(module, module.exports, (request: string) => load(resolvePath(file, request)), ...names.map((name) => globals[name]));
    return module.exports;
  };
  return load;
}

export function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (a instanceof Map || b instanceof Map) return a instanceof Map && b instanceof Map && deepEqual([...a], [...b]);
  if (a instanceof Set || b instanceof Set) return a instanceof Set && b instanceof Set && deepEqual([...a], [...b]);
  const left = a as Record<string, unknown>;
  const right = b as Record<string, unknown>;
  const keys = Object.keys(left).filter((key) => left[key] !== undefined);
  return keys.length === Object.keys(right).filter((key) => right[key] !== undefined).length && keys.every((key) => deepEqual(left[key], right[key]));
}

/** For answers whose order does not matter, at the top level and inside each item. */
export function canonical(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map(canonical).sort((a, b) => show(a).localeCompare(show(b)));
}

function createExpect() {
  const build = (actual: unknown, negated: boolean) => {
    const check = (passed: boolean, expectation: string) => {
      if (passed === negated) throw new Error(`Expected ${show(actual)} ${negated ? 'not ' : ''}${expectation}`);
    };
    return {
      toBe: (expected: unknown) => check(Object.is(actual, expected), `to be ${show(expected)}`),
      toEqual: (expected: unknown) => check(deepEqual(actual, expected), `to equal ${show(expected)}`),
      toBeTruthy: () => check(Boolean(actual), 'to be truthy'),
      toBeFalsy: () => check(!actual, 'to be falsy'),
      toBeNull: () => check(actual === null, 'to be null'),
      toBeUndefined: () => check(actual === undefined, 'to be undefined'),
      toContain: (expected: unknown) => check((actual as unknown[]).includes(expected), `to contain ${show(expected)}`),
      toHaveLength: (length: number) => check((actual as unknown[]).length === length, `to have length ${length}`),
      toBeGreaterThan: (other: number) => check((actual as number) > other, `to be greater than ${other}`),
      toBeLessThan: (other: number) => check((actual as number) < other, `to be less than ${other}`),
      toBeCloseTo: (other: number, digits = 2) => check(Math.abs((actual as number) - other) < 10 ** -digits / 2, `to be close to ${other}`),
      toThrow: (message?: string) => {
        let thrown: Error | null = null;
        try {
          (actual as () => unknown)();
        } catch (error) {
          thrown = error as Error;
        }
        check(thrown !== null && (!message || thrown.message.includes(message)), `to throw ${message ?? 'an error'}`);
      },
    };
  };
  return (actual: unknown) => ({ ...build(actual, false), not: build(actual, true) });
}

async function runTests(files: Record<string, string>, testFiles: string[]): Promise<TestsResponse> {
  const logs = collectLogs();
  const queue: { name: string; run: () => unknown }[] = [];
  const prefix: string[] = [];
  const test = (name: string, run: () => unknown) => queue.push({ name: [...prefix, name].join(' › '), run });
  const describe = (name: string, body: () => void) => {
    prefix.push(name);
    body();
    prefix.pop();
  };
  const load = createLoader(files, { test, it: test, describe, expect: createExpect(), console: logs.console });
  const results: TestResult[] = [];
  for (const file of testFiles) {
    try {
      load(file);
    } catch (error) {
      results.push({ name: file, passed: false, error: (error as Error).message });
    }
  }
  for (const item of queue) {
    try {
      await item.run();
      results.push({ name: item.name, passed: true });
    } catch (error) {
      results.push({ name: item.name, passed: false, error: (error as Error).message ?? String(error) });
    }
  }
  return { type: 'tests', results, logs: logs.lines };
}

async function runCases(request: Extract<RunRequest, { type: 'cases' }>): Promise<CasesResponse> {
  const logs = collectLogs();
  let solve: (...args: unknown[]) => unknown;
  try {
    const source = `${request.code}\n;exports.__solution = typeof ${request.functionName} === 'function' ? ${request.functionName} : undefined;`;
    const loaded = createLoader({ 'solution.ts': source }, { console: logs.console })('solution');
    if (typeof loaded.__solution !== 'function') throw new Error(`Define a function called ${request.functionName}.`);
    solve = loaded.__solution as typeof solve;
  } catch (error) {
    return { type: 'cases', results: [], error: (error as Error).message };
  }
  const results: CaseResult[] = [];
  // One at a time, so each case keeps its own logs.
  for (const { args, expected } of request.cases) {
    results.push(await (async (): Promise<CaseResult> => {
    const from = logs.lines.length;
    const started = performance.now();
    const outcome = (result: Pick<CaseResult, 'passed' | 'actual' | 'error'>): CaseResult => ({ ...result, args, expected, logs: logs.lines.slice(from), ms: performance.now() - started });
    try {
      // A copy, so a solution that sorts its input in place does not change the case.
      // A solution may return a promise.
      const actual = await solve(...structuredClone(args));
      return outcome({ actual, passed: request.unordered ? deepEqual(canonical(actual), canonical(expected)) : deepEqual(actual, expected) });
    } catch (error) {
      return outcome({ passed: false, error: (error as Error).message ?? String(error) });
    }
    })());
  }
  return { type: 'cases', results };
}

export async function execute(request: RunRequest): Promise<RunResponse> {
  return request.type === 'cases' ? runCases(request) : runTests(request.files, request.tests);
}
