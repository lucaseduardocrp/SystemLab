// One QEMU process behind the runtime's Machine interface. The console, the platform agent, the Ethernet frames
// (in and out) and the monitor are loopback connections verified to come from that process (see `listen`), and
// the guest has no host share, no USB and no network backend that leaves the process.
const { execFile, spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { existsSync, mkdirSync, readdirSync, rmSync } = require('node:fs');
const net = require('node:net');
const path = require('node:path');
const { promisify } = require('node:util');

const CONNECT_TIMEOUT_MS = 20_000;
const run = promisify(execFile);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const running = new Set();

/**
 * A one-shot loopback listener for one channel: QEMU connects to it while starting. (Named pipes are not
 * usable: on Windows QEMU only notices their input when something else wakes it, stalling an idle machine.)
 * Anything may connect to a loopback port, so a connection is only used after the operating system confirms
 * it belongs to the QEMU process; the others are dropped without a byte being read or written.
 */
function listen() {
  return new Promise((resolve, reject) => {
    const accepted = [];
    const server = net.createServer((socket) => { socket.on('error', () => {}); socket.pause(); accepted.push(socket); });
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => resolve({ server, accepted, port: server.address().port }));
  });
}

/** Source port -> owning process of every established loopback connection. */
async function connectionOwners() {
  const { stdout } = await run('netstat.exe', ['-ano', '-p', 'TCP'], { windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
  const owners = new Map();
  for (const line of stdout.split('\n')) {
    const [, local, remote, , pid] = line.trim().split(/\s+/);
    if (local?.startsWith('127.0.0.1:') && remote) owners.set(`${local} ${remote}`, Number(pid));
  }
  return owners;
}

async function claim(listeners, child) {
  const deadline = Date.now() + CONNECT_TIMEOUT_MS;
  const sockets = {};
  for (;;) {
    if (child.exitCode !== null || child.signalCode) throw new Error('QEMU stopped while starting.');
    if (Object.values(listeners).every((listener) => listener.accepted.length)) {
      const owners = await connectionOwners();
      for (const [channel, listener] of Object.entries(listeners)) {
        sockets[channel] ??= listener.accepted.find((socket) => owners.get(`127.0.0.1:${socket.remotePort} 127.0.0.1:${listener.port}`) === child.pid);
      }
      if (Object.keys(listeners).every((channel) => sockets[channel])) return sockets;
    }
    if (Date.now() > deadline) throw new Error('Timed out connecting to QEMU.');
    await delay(100);
  }
}

/**
 * `files`: { qemu, qemuImg, share, kernel, initrd, images?, imagesBytes?, work }. `accel` is 'whpx' or 'tcg'.
 */
function createMachineFactory(files, accel) {
  return ({ name, ramMb }) => {
    const id = `systemlab-${randomBytes(8).toString('hex')}`;
    const work = path.join(files.work, id);
    mkdirSync(work, { recursive: true });
    const state = path.join(work, 'state.qcow2');
    let serial = () => {}, frames = () => {};
    let child = null, pipes = null, destroyed = false, stderr = '';
    const pendingReplies = [];

    const qmp = (execute, args) => new Promise((resolve, reject) => {
      pendingReplies.push({ resolve, reject });
      pipes.qmp.write(`${JSON.stringify({ execute, arguments: args })}\n`);
    });

    const started = (async () => {
      // Snapshots of the whole machine are stored inside this disk; the guest never sees it.
      await run(files.qemuImg, ['create', '-q', '-f', 'qcow2', state, '1G'], { windowsHide: true });
      if (destroyed) throw new Error('The environment was destroyed.');
      const listeners = {};
      for (const channel of ['con', 'agent', 'qmp', 'netout', 'netin']) listeners[channel] = await listen();
      const args = [
        '-L', files.share, '-nodefaults', '-display', 'none', '-no-reboot',
        '-accel', accel === 'whpx' ? 'whpx' : 'tcg,thread=multi', '-smp', '2', '-m', String(ramMb),
        '-kernel', files.kernel, '-initrd', files.initrd,
        '-append', `console=ttyS0 quiet lab.host=${name}${files.images ? ` lab.images=${files.imagesBytes}` : ''} random.trust_cpu=on`,
        ...Object.entries(listeners).flatMap(([channel, { port }]) => ['-chardev', `socket,id=${channel},host=127.0.0.1,port=${port},server=off,nodelay=on`]),
        '-serial', 'chardev:con', '-serial', 'chardev:agent', '-mon', 'chardev=qmp,mode=control',
        '-netdev', 'hubport,id=n0,hubid=0', '-device', `virtio-net-pci,netdev=n0,mac=52:54:00:${randomBytes(3).toString('hex').match(/../g).join(':')}`,
        '-object', 'filter-redirector,id=out,netdev=n0,queue=rx,outdev=netout',
        '-object', 'filter-redirector,id=in,netdev=n0,queue=tx,indev=netin',
        // Option values are comma separated in QEMU: a comma in a folder name must be doubled.
        ...(files.images ? ['-drive', `file=${files.images.replaceAll(',', ',,')},format=raw,if=virtio,readonly=on`] : []),
        '-drive', `file=${state.replaceAll(',', ',,')},format=qcow2,if=none,id=state`,
      ];
      child = spawn(files.qemu, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
      running.add(child);
      child.stderr.on('data', (data) => { stderr = (stderr + data).slice(-4000); });
      child.on('error', (error) => { stderr += error.message; });
      child.on('exit', () => {
        running.delete(child);
        for (const reply of pendingReplies.splice(0)) reply.reject(new Error('QEMU stopped.'));
      });

      let sockets;
      try {
        sockets = await claim(listeners, child);
      } finally {
        for (const { server, accepted } of Object.values(listeners)) {
          server.close();
          for (const socket of accepted) if (!Object.values(sockets ?? {}).includes(socket)) socket.destroy();
        }
      }
      pipes = sockets;
      sockets.con.on('data', (data) => serial(0, new Uint8Array(data)));
      sockets.agent.on('data', (data) => serial(1, new Uint8Array(data)));
      // Frames travel as a 4-byte big-endian length followed by the packet.
      let buffer = Buffer.alloc(0);
      sockets.netout.on('data', (data) => {
        buffer = buffer.length ? Buffer.concat([buffer, data]) : data;
        while (buffer.length >= 4) {
          const length = buffer.readUInt32BE(0);
          if (buffer.length < 4 + length) break;
          frames(new Uint8Array(buffer.subarray(4, 4 + length)));
          buffer = buffer.subarray(4 + length);
        }
      });
      let text = '';
      sockets.qmp.on('data', (data) => {
        text += data;
        let end;
        while ((end = text.indexOf('\n')) >= 0) {
          const line = text.slice(0, end).trim();
          text = text.slice(end + 1);
          if (!line) continue;
          const message = JSON.parse(line);
          if ('return' in message) pendingReplies.shift()?.resolve(message.return);
          else if (message.error) pendingReplies.shift()?.reject(new Error(message.error.desc));
        }
      });
      // Held until here so nothing was read from an unverified connection.
      for (const socket of Object.values(sockets)) socket.resume();
      await qmp('qmp_capabilities');
    })().catch((error) => {
      throw new Error(`${error.message}${stderr ? `\n${stderr.trim()}` : ''}`);
    });
    started.catch(() => {});

    /** savevm/loadvm have no plain QMP form; the human monitor prints something only when they fail. */
    const monitor = async (line) => {
      await started;
      const output = await qmp('human-monitor-command', { 'command-line': line });
      if (String(output).trim()) throw new Error(String(output).trim());
    };

    return {
      write: (port, data) => { if (!destroyed && pipes) (port === 0 ? pipes.con : pipes.agent).write(data); },
      onSerial: (listener) => { serial = listener; },
      onFrame: (listener) => { frames = listener; },
      receive: (frame) => {
        if (destroyed || !pipes) return;
        const header = Buffer.alloc(4);
        header.writeUInt32BE(frame.length);
        pipes.netin.write(Buffer.concat([header, frame]));
      },
      pause: async () => { await started; await qmp('stop'); },
      resume: async () => { await started; await qmp('cont'); },
      // The state stays inside QEMU's disk; what the runtime keeps is only the snapshot's tag.
      save: async () => {
        const tag = `s${randomBytes(8).toString('hex')}`;
        await monitor(`savevm ${tag}`);
        return new TextEncoder().encode(tag).buffer;
      },
      restore: (tag) => monitor(`loadvm ${new TextDecoder().decode(tag)}`),
      destroy: async () => {
        if (destroyed) return;
        destroyed = true;
        serial = frames = () => {};
        await started.catch(() => {});
        if (child && child.exitCode === null && !child.signalCode) {
          const exited = new Promise((resolve) => child.once('exit', resolve));
          child.kill();
          await exited;
        }
        for (const socket of Object.values(pipes ?? {})) socket.destroy();
        rmSync(work, { recursive: true, force: true });
      },
    };
  };
}

/** Whether this computer's hypervisor platform can accelerate QEMU. */
async function detectAccel(files) {
  const probe = spawn(files.qemu, ['-L', files.share, '-nodefaults', '-display', 'none', '-accel', 'whpx', '-S'], { windowsHide: true, stdio: 'ignore' });
  const alive = await Promise.race([new Promise((resolve) => probe.once('exit', () => resolve(false))), delay(1500).then(() => true)]);
  probe.kill();
  return alive ? 'whpx' : 'tcg';
}

/** Last resort when the app closes: no QEMU process may outlive it. */
function killAll() {
  for (const child of running) child.kill();
}

/** A crash of the app leaves QEMU running on Windows: ends those of this install whose parent is gone. */
async function killOrphans(files) {
  const script = `Get-CimInstance Win32_Process -Filter "Name='qemu-system-x86_64.exe'" | Where-Object { $_.ExecutablePath -eq $env:LAB_QEMU -and -not (Get-Process -Id $_.ParentProcessId -ErrorAction SilentlyContinue) } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`;
  await run('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, env: { ...process.env, LAB_QEMU: path.resolve(files.qemu) } }).catch(() => {});
  // Leftover state disks. One still held by a live QEMU (another app instance) stays where it is.
  for (const item of existsSync(files.work) ? readdirSync(files.work) : []) {
    try { rmSync(path.join(files.work, item), { recursive: true, force: true }); } catch {}
  }
}

module.exports = { createMachineFactory, detectAccel, killAll, killOrphans };
