import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Injectable } from '@nestjs/common';
import { canonical, deepEqual } from '../../../shared/code/compare';
import { type FunctionSpec, type ServerLanguage } from '../../../shared/code/languages';
import { CASE_MARKER, FATAL_MARKER, projectFiles, RESULTS_MARKER } from './harness';
import { detectToolchains, exec, type RuntimeReport } from './toolchains';

export interface RunCasesInput extends FunctionSpec {
  language: ServerLanguage;
  code: string;
  cases: { args: unknown[]; expected: unknown }[];
  unordered?: boolean;
}

export interface CaseResult { passed: boolean; args: unknown[]; expected: unknown; actual?: unknown; error?: string; logs: string[]; ms: number }
export interface CasesResponse { type: 'cases'; results: CaseResult[]; error?: string }

const MAX_LOG_LINES = 100;
const limits: Record<ServerLanguage, number> = { python: 15_000, go: 60_000, csharp: 90_000 };
const missing = (name: string) => `${name} is not installed on this computer, so this language cannot run here.`;

/** Runs a function against cases with the local Python, Go or .NET toolchain: the code is written to a temp folder next to a generated harness. */
@Injectable()
export class RunnerService {
  // Runs of one language go one at a time: C# reuses a build folder, and a build cache is faster than parallel builds.
  private readonly queues = new Map<ServerLanguage, Promise<unknown>>();

  async runtimes(): Promise<RuntimeReport> {
    return (await detectToolchains()).report;
  }

  runCases(input: RunCasesInput): Promise<CasesResponse> {
    const previous = this.queues.get(input.language) ?? Promise.resolve();
    const next = previous.catch(() => undefined).then(() => this.execute(input));
    this.queues.set(input.language, next);
    return next;
  }

  private async execute(input: RunCasesInput): Promise<CasesResponse> {
    const { report, tools } = await detectToolchains();
    const fail = (error: string): CasesResponse => ({ type: 'cases', results: [], error });
    if (!report[input.language].available) return fail(missing({ python: 'Python 3', go: 'Go', csharp: '.NET SDK' }[input.language]));

    // C# keeps one folder so builds are incremental; the others get a fresh one.
    const directory = input.language === 'csharp' ? join(tmpdir(), 'systemlab-run', 'csharp') : await mkdtemp(join(tmpdir(), `systemlab-${input.language}-`));
    try {
      await mkdir(directory, { recursive: true });
      for (const file of projectFiles(input.language, input, input.code, tools.dotnetMajor)) await writeFile(join(directory, file.name), file.content, 'utf8');
      await writeFile(join(directory, 'cases.json'), JSON.stringify(input.cases.map((item) => ({ args: item.args }))), 'utf8');

      const timeoutMs = limits[input.language];
      const run = input.language === 'python'
        ? await exec(tools.python!.command, [...tools.python!.args, '-X', 'utf8', 'harness.py', 'cases.json'], { cwd: directory, timeoutMs })
        : input.language === 'go'
          ? await exec('go', ['run', 'solution.go', 'harness.go', 'cases.json'], { cwd: directory, timeoutMs, env: { GO111MODULE: 'off', CGO_ENABLED: '0' } })
          : await this.dotnet(directory, timeoutMs);

      if (run.timedOut) return fail(`Time limit exceeded (${timeoutMs / 1000}s). Look for an endless loop.`);
      return this.collect(input, run.stdout, run.stderr, directory);
    } finally {
      if (input.language !== 'csharp') await rm(directory, { recursive: true, force: true }).catch(() => undefined);
    }
  }

  /** Builds then runs, so compiler errors are told apart from the program's own output. */
  private async dotnet(directory: string, timeoutMs: number) {
    const build = await exec('dotnet', ['build', '--nologo', '-v', 'q', '-o', 'out'], { cwd: directory, timeoutMs });
    if (build.timedOut || build.code !== 0) return { ...build, code: build.code ?? 1 };
    return exec('dotnet', [join('out', 'run.dll'), 'cases.json'], { cwd: directory, timeoutMs });
  }

  private collect(input: RunCasesInput, stdout: string, stderr: string, directory: string): CasesResponse {
    const clean = (text: string) => text.split(directory + '\\').join('').split(directory + '/').join('').split(directory).join('');
    const at = stdout.lastIndexOf(RESULTS_MARKER);
    const fatal = stdout.indexOf(FATAL_MARKER);
    if (fatal >= 0 && at < 0) return { type: 'cases', results: [], error: clean(stdout.slice(fatal + FATAL_MARKER.length).trim().split(/\r?\n/).filter(Boolean).join('\n')) };
    if (at < 0) return { type: 'cases', results: [], error: this.diagnostics(clean(`${stdout}\n${stderr}`)) };

    let raw: { ok: boolean; value?: unknown; error?: string; ms?: number }[];
    try {
      raw = JSON.parse(stdout.slice(at + RESULTS_MARKER.length).trim().split(/\r?\n/)[0]);
    } catch {
      return { type: 'cases', results: [], error: 'The program printed something the test runner could not read.' };
    }
    // The user's own output sits between the case markers.
    const logs = new Map<number, string[]>();
    const sections = stdout.slice(0, at).split(CASE_MARKER);
    sections.slice(1).forEach((section) => {
      const [first, ...rest] = section.split(/\r?\n/);
      logs.set(Number(first.trim()), rest.filter((line, position, all) => line !== '' || (position > 0 && position < all.length - 1)).slice(0, MAX_LOG_LINES).map((line) => line.slice(0, 500)));
    });

    const results = input.cases.map((item, index): CaseResult => {
      const outcome = raw[index];
      const lines = (logs.get(index) ?? []).filter((line, position, all) => !(line === '' && (position === 0 || position === all.length - 1)));
      if (!outcome) return { passed: false, args: item.args, expected: item.expected, error: 'The program ended before this case ran.', logs: lines, ms: 0 };
      if (!outcome.ok) return { passed: false, args: item.args, expected: item.expected, error: outcome.error && clean(outcome.error), logs: lines, ms: outcome.ms ?? 0 };
      const same = input.unordered ? deepEqual(canonical(outcome.value), canonical(item.expected)) : deepEqual(outcome.value, item.expected);
      return { passed: same, args: item.args, expected: item.expected, actual: outcome.value, logs: lines, ms: outcome.ms ?? 0 };
    });
    return { type: 'cases', results };
  }

  /** Compiler output without the noise: file paths of the temp folder are removed and the build summary is dropped. */
  private diagnostics(text: string): string {
    const lines = text.split(/\r?\n/).map((line) => line.replace(/[A-Za-z]:\\[^\s(]*[\\/]/g, '').replace(/\/[^\s(]*systemlab[^/\s]*\//g, '').replace(/\s*\[[^\]]*\.csproj\]\s*$/, '').trimEnd()).filter(Boolean);
    const compiler = lines.filter((line) => /error CS\d+/.test(line));
    const errors = compiler.length ? compiler : lines.filter((line) => /error|Error|panic|Traceback|SyntaxError|undefined:|declared and not used|imported and not used|expected/.test(line) && !/Fix the build errors/.test(line));
    return [...new Set(errors.length ? errors : lines)].slice(0, 12).join('\n') || 'The program did not run.';
  }
}

