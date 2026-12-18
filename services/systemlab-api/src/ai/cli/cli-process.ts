import { spawn } from 'node:child_process';

export interface CliRunOptions {
  command: string;
  args: readonly string[];
  /** The prompt. It always travels through stdin, so it never needs shell quoting. */
  stdin: string;
  cwd: string;
  env: Record<string, string>;
  signal?: AbortSignal;
  timeoutMs: number;
}

export interface CliExit {
  exitCode: number;
  stderr: string;
  timedOut: boolean;
  aborted: boolean;
}

/** Variables a provider CLI needs to find its own login; nothing from SystemLab's configuration. */
const ENV_ALLOWLIST = [
  'PATH', 'Path', 'PATHEXT', 'HOME', 'USERPROFILE', 'HOMEDRIVE', 'HOMEPATH', 'APPDATA', 'LOCALAPPDATA',
  'SystemRoot', 'SYSTEMROOT', 'ComSpec', 'COMSPEC', 'TEMP', 'TMP', 'TMPDIR', 'LANG', 'LC_ALL', 'TERM',
  'XDG_CONFIG_HOME', 'XDG_DATA_HOME', 'XDG_CACHE_HOME', 'HTTPS_PROXY', 'HTTP_PROXY', 'NO_PROXY',
  'https_proxy', 'http_proxy', 'no_proxy', 'SSL_CERT_FILE', 'NODE_EXTRA_CA_CERTS',
];

/**
 * Built from an allowlist on purpose: this process holds the database settings, the encryption key and
 * API keys, and a CLI has no business with them. Without the API keys a CLI keeps using the user's
 * subscription login instead of silently switching to metered billing.
 */
export function cliEnvironment(source: NodeJS.ProcessEnv = process.env): Record<string, string> {
  const env: Record<string, string> = {};
  for (const name of ENV_ALLOWLIST) {
    const value = source[name];
    if (value !== undefined) env[name] = value;
  }
  return env;
}

/** Stops a process and everything it started. */
export function killTree(pid: number): void {
  if (process.platform === 'win32') {
    spawn('taskkill', ['/pid', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }).on('error', () => undefined);
    return;
  }
  try {
    process.kill(-pid, 'SIGKILL');
  } catch {
    // Already gone.
  }
}

/** Arguments are fixed flags, file names and a validated model id: nothing else. */
const SAFE_ARGUMENT = /^[A-Za-z0-9_.:/\\[\]=,@+?&~-]*$/;
/** The command may be a full path (from the environment), so spaces are fine; shell syntax is not. */
const UNSAFE_COMMAND = /["%!^&|<>\r\n]/;

/**
 * Runs a provider CLI, handing stdout to `onChunk` as it is produced. This is the only place that
 * spawns one: no shell metacharacter reaches a command line, the environment is an allowlist and the
 * whole process tree dies on abort or timeout.
 */
export function runCli(options: CliRunOptions, onChunk: (chunk: string) => void): Promise<CliExit> {
  for (const argument of options.args) {
    if (!SAFE_ARGUMENT.test(argument)) throw new Error('A CLI argument contains characters that are not allowed.');
  }
  if (UNSAFE_COMMAND.test(options.command)) throw new Error('The CLI path contains characters that are not allowed.');

  const windows = process.platform === 'win32';
  const spawnOptions = { cwd: options.cwd, env: options.env as NodeJS.ProcessEnv, detached: !windows, windowsHide: true };
  // npm installs CLIs on Windows as .cmd shims, which only a shell can start. The command line is
  // built here with every part quoted, because Node joins shell arguments without quoting.
  const child = windows
    ? spawn([options.command, ...options.args].map((part) => `"${part}"`).join(' '), { ...spawnOptions, shell: true })
    : spawn(options.command, [...options.args], spawnOptions);

  return new Promise<CliExit>((resolve) => {
    let stderr = '';
    let timedOut = false;
    let aborted = false;
    let done = false;
    const stop = () => {
      if (!done && child.pid !== undefined) killTree(child.pid);
    };
    const timer = setTimeout(() => { timedOut = true; stop(); }, options.timeoutMs);
    const onAbort = () => { aborted = true; stop(); };
    const finish = (exitCode: number) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', onAbort);
      resolve({ exitCode, stderr, timedOut, aborted });
    };
    child.stdout!.setEncoding('utf8');
    child.stdout!.on('data', onChunk);
    child.stderr!.setEncoding('utf8');
    child.stderr!.on('data', (chunk: string) => { stderr = (stderr + chunk).slice(-4000); });
    child.on('error', (error) => { stderr = error.message; finish(127); });
    child.on('close', (code) => finish(code ?? 1));
    // A CLI that exits early closes its stdin; that failure shows up as its exit code instead.
    child.stdin!.on('error', () => undefined);
    child.stdin!.end(options.stdin);
    if (options.signal?.aborted) onAbort();
    else options.signal?.addEventListener('abort', onAbort, { once: true });
  });
}
