import { spawn } from 'node:child_process';
import type { ServerLanguage } from '../../../shared/code/languages';

export interface RuntimeStatus { available: boolean; version?: string }
export type RuntimeReport = Record<ServerLanguage, RuntimeStatus>;

export interface Exec { code: number | null; stdout: string; stderr: string; timedOut: boolean }

const MAX_OUTPUT = 2_000_000;
const quiet = { DOTNET_NOLOGO: '1', DOTNET_CLI_TELEMETRY_OPTOUT: '1', DOTNET_SKIP_FIRST_TIME_EXPERIENCE: '1', PYTHONIOENCODING: 'utf-8', PYTHONUTF8: '1' };

/** Runs a command with a time limit; the whole process tree is killed on timeout. Output is capped. */
export function exec(command: string, args: string[], options: { cwd: string; timeoutMs: number; env?: Record<string, string> }): Promise<Exec> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd: options.cwd, env: { ...process.env, ...quiet, ...options.env }, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], detached: process.platform !== 'win32' });
    let stdout = '';
    let stderr = '';
    let timedOut = false;
    const kill = () => {
      if (child.pid === undefined) return;
      if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F'], { windowsHide: true });
      else { try { process.kill(-child.pid, 'SIGKILL'); } catch { child.kill('SIGKILL'); } }
    };
    const timer = setTimeout(() => { timedOut = true; kill(); }, options.timeoutMs);
    child.stdout.on('data', (chunk: Buffer) => { if (stdout.length < MAX_OUTPUT) stdout += chunk.toString('utf8'); });
    child.stderr.on('data', (chunk: Buffer) => { if (stderr.length < MAX_OUTPUT) stderr += chunk.toString('utf8'); });
    child.on('error', (error) => { clearTimeout(timer); resolve({ code: null, stdout, stderr: stderr || error.message, timedOut }); });
    child.on('close', (code) => { clearTimeout(timer); resolve({ code, stdout, stderr, timedOut }); });
  });
}

async function probe(command: string, args: string[]): Promise<string | null> {
  const result = await exec(command, args, { cwd: process.cwd(), timeoutMs: 8_000 });
  const text = `${result.stdout}${result.stderr}`.trim();
  return result.code === 0 && text ? text : null;
}

export interface Toolchain { python: { command: string; args: string[] } | null; dotnetMajor: number }

let cached: { at: number; report: RuntimeReport; tools: Toolchain } | null = null;

/** What is installed on this machine, cached for a minute. */
export async function detectToolchains(): Promise<{ report: RuntimeReport; tools: Toolchain }> {
  if (cached && Date.now() - cached.at < 60_000) return cached;
  let python: Toolchain['python'] = null;
  let pythonVersion: string | undefined;
  for (const candidate of [{ command: 'python3', args: [] }, { command: 'python', args: [] }, { command: 'py', args: ['-3'] }]) {
    const text = await probe(candidate.command, [...candidate.args, '--version']);
    if (text && /^Python 3/.test(text)) { python = candidate; pythonVersion = text.replace('Python ', ''); break; }
  }
  const goText = await probe('go', ['version']);
  const dotnetText = await probe('dotnet', ['--version']);
  const report: RuntimeReport = {
    python: { available: python !== null, version: pythonVersion },
    go: { available: goText !== null, version: goText?.replace(/^go version go/, '').split(' ')[0] },
    csharp: { available: dotnetText !== null, version: dotnetText?.split('\n')[0] },
  };
  cached = { at: Date.now(), report, tools: { python, dotnetMajor: Number.parseInt(dotnetText ?? '', 10) || 8 } };
  return cached;
}
