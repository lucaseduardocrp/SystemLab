// The voice of the mock interview (whisper.cpp and Kokoro): installed once by voice/install.ps1 into its
// own folder, then started and stopped with the app. No Electron here, so it runs under plain Node in tests.
const { spawn, execFile } = require('node:child_process');
const { closeSync, existsSync, mkdirSync, openSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { availableParallelism } = require('node:os');
const path = require('node:path');

const START_MS = 180_000;
const FOLDER = 'SystemLab-voice';

/** The folder chosen at installation, remembered for every launch; `fallback` until there is one. */
function savedDir(configFile, fallback) {
  try {
    const { dir } = JSON.parse(readFileSync(configFile, 'utf8'));
    return typeof dir === 'string' && path.isAbsolute(dir) ? dir : fallback;
  } catch {
    return fallback;
  }
}

/** The voice folder inside what the person picked, unless they picked the folder itself. */
const installFolder = (picked) => (path.basename(picked).toLowerCase() === FOLDER.toLowerCase() ? picked : path.join(picked, FOLDER));

/** What install.ps1 wrote, or null when the voice is not (completely) installed. */
function readManifest(dir) {
  try {
    const manifest = JSON.parse(readFileSync(path.join(dir, 'installed.json'), 'utf8'));
    const inside = (file) => {
      if (typeof file !== 'string') return null;
      const full = path.resolve(dir, file);
      return full.startsWith(path.resolve(dir) + path.sep) && existsSync(full) ? full : null;
    };
    const whisper = inside(manifest.whisper);
    const model = inside(manifest.model);
    const python = inside(path.join('env', 'Scripts', 'python.exe'));
    return whisper && model && python ? { whisper, model, python } : null;
  } catch {
    return null;
  }
}

/** The two programs to run, with their arguments. */
function services(manifest, { scriptsDir, ttsPort, sttPort, threads }) {
  return [
    { name: 'whisper', port: sttPort, probe: '/', exe: manifest.whisper,
      args: ['-m', manifest.model, '--host', '127.0.0.1', '--port', String(sttPort), '-t', String(threads), '--inference-path', '/v1/audio/transcriptions'] },
    { name: 'kokoro', port: ttsPort, probe: '/health', exe: manifest.python,
      args: [path.join(scriptsDir, 'voice.py'), '--port', String(ttsPort), '--parent', String(process.pid)] },
  ];
}

function environment(dir, env) {
  return {
    ...env,
    HF_HOME: path.join(dir, 'models', 'hf'), TORCH_HOME: path.join(dir, 'models', 'torch'), HF_HUB_DISABLE_TELEMETRY: '1',
    PYTHONDONTWRITEBYTECODE: '1', PYTHONIOENCODING: 'utf-8',
    ...(env.SYSTEMLAB_VOICE_CPU === '1' ? { CUDA_VISIBLE_DEVICES: '-1' } : {}),
  };
}

const run = (program, args) => new Promise((resolve) => {
  execFile(program, args, { windowsHide: true }, (error, stdout) => resolve(error ? '' : String(stdout)));
});

/** Ends a process and whatever it started: a Python environment's python.exe is a launcher for another one. */
const killTree = (pid) => run('taskkill.exe', ['/PID', String(pid), '/T', '/F']);

const answers = (url) => fetch(url, { signal: AbortSignal.timeout(1000) }).then((response) => response.status < 500, () => false);

function installerArgs(scriptsDir, dir) {
  return ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', path.join(scriptsDir, 'install.ps1'), '-Dir', dir, '-Pause'];
}

/** Runs PowerShell in a window of its own, where the installer shows its progress. */
function runInstaller(args) {
  return new Promise((resolve) => {
    const child = spawn('powershell.exe', args, { detached: true, stdio: 'ignore' });
    child.once('error', () => resolve(1));
    child.once('exit', (code) => resolve(code ?? 1));
  });
}

/**
 * The installation is in the folder saved in `configFile`, else in `defaultDir`; `chooseDir` asks for
 * another one when installing (null: the person gave up). `stateDir` holds this app's process ids and logs, so the development app
 * and the installed one never stop each other's services.
 */
function createVoice({ defaultDir, configFile, chooseDir, stateDir, scriptsDir, ttsPort, sttPort, env = process.env, platform = process.platform, spawnProcess = spawn, install = runInstaller, probe = answers, kill = killTree }) {
  const supported = platform === 'win32';
  let dir = savedDir(configFile, defaultDir);
  const pidFile = path.join(stateDir, 'voice-pids.json');
  let children = [];
  let state = 'stopped';
  let generation = 0;

  const status = () => ({
    supported, dir,
    state: state === 'installing' ? state : !supported || !readManifest(dir) ? 'absent' : state,
  });

  /** Services left behind by a crash: stopped only if the process still runs from our folder. */
  async function stopLeftovers() {
    let pids = [];
    try { pids = JSON.parse(readFileSync(pidFile, 'utf8')); } catch { return; }
    for (const pid of pids.filter(Number.isInteger)) {
      const exe = await run('powershell.exe', ['-NoProfile', '-Command', `(Get-CimInstance Win32_Process -Filter "ProcessId=${pid}").ExecutablePath`]);
      if (exe.trim().toLowerCase().startsWith(path.resolve(dir).toLowerCase() + path.sep)) await kill(pid);
    }
    rmSync(pidFile, { force: true });
  }

  async function stop() {
    generation++;
    const running = children;
    children = [];
    if (state !== 'installing') state = 'stopped';
    await Promise.all(running.filter((child) => child.exitCode === null).map((child) => kill(child.pid)));
    rmSync(pidFile, { force: true });
  }

  async function start() {
    const manifest = supported ? readManifest(dir) : null;
    if (!manifest || state === 'installing' || state === 'starting' || state === 'ready') return status();
    state = 'starting';
    const current = ++generation;
    await stopLeftovers();
    if (current !== generation) return status();
    mkdirSync(path.join(stateDir, 'voice-logs'), { recursive: true });
    const list = services(manifest, { scriptsDir, ttsPort, sttPort, threads: Math.min(8, Math.max(2, availableParallelism() - 2)) });
    const failed = () => { if (current === generation) void stop().then(() => { state = 'failed'; }); };
    children = list.map(({ name, exe, args }) => {
      const log = openSync(path.join(stateDir, 'voice-logs', `${name}.log`), 'w');
      const child = spawnProcess(exe, args, { cwd: dir, env: environment(dir, env), stdio: ['ignore', log, log], windowsHide: true });
      closeSync(log);
      child.once('error', failed);
      child.once('exit', failed);
      return child;
    });
    writeFileSync(pidFile, JSON.stringify(children.map((child) => child.pid).filter(Boolean)));
    for (const end = Date.now() + START_MS; Date.now() < end && current === generation; await new Promise((resolve) => setTimeout(resolve, 500))) {
      if ((await Promise.all(list.map(({ port, probe: at }) => probe(`http://127.0.0.1:${port}${at}`)))).every(Boolean)) {
        if (current === generation) state = 'ready';
        return status();
      }
    }
    if (current === generation) { await stop(); state = 'failed'; }
    return status();
  }

  async function installVoice() {
    if (!supported || state === 'installing') return status();
    await stop();
    state = 'installing';
    let code = 1;
    try {
      if (chooseDir) {
        const picked = await chooseDir(dir);
        if (!picked) {
          state = 'stopped';
          void start();
          return status();
        }
        dir = installFolder(picked);
      }
      code = await install(installerArgs(scriptsDir, dir));
      if (code === 0) {
        mkdirSync(path.dirname(configFile), { recursive: true });
        writeFileSync(configFile, JSON.stringify({ dir }));
      }
    } finally {
      if (state === 'installing') state = code === 0 ? 'stopped' : 'failed';
    }
    if (code === 0) void start();
    // A failed installation is reported as such even though there is nothing installed yet.
    return code === 0 ? status() : { ...status(), failed: true };
  }

  return { status, start, stop, install: installVoice };
}

module.exports = { createVoice, installFolder, readManifest, savedDir, services };
