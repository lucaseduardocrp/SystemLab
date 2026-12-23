// Builds the guest of the Cyber Lab's built-in driver: an Alpine x86 kernel and an initramfs that runs from
// RAM, plus the emulator's BIOS. No Docker or virtual machine needed: downloads, verifies and repacks.
//   node scripts/lab-image.cjs            build, verifying every download against lab-image.lock.json
//   node scripts/lab-image.cjs --update   resolve the current packages again and rewrite the lock file
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { gunzipSync, gzipSync } = require('node:zlib');

const RELEASE = 'v3.25';
const MIRROR = `https://dl-cdn.alpinelinux.org/alpine/${RELEASE}`;
const MINIROOTFS = `${MIRROR}/releases/x86/alpine-minirootfs-3.25.1-x86.tar.gz`;
const BIOS = ['seabios.bin', 'vgabios.bin'].map((name) => ({ name, url: `https://raw.githubusercontent.com/copy/v86/master/bios/${name}` }));
const PACKAGES = ['nftables', 'tcpdump', 'iproute2', 'openssh-server', 'openssh-client-default', 'openssh-keygen', 'nginx', 'busybox-extras', 'sqlite', 'openssl', 'doas'];
// Taken from the kernel package without its dependencies (firmware and initramfs tooling are not used).
const KERNEL = 'linux-virt';
const MODULES = [/\/ne2k-pci\./, /\/8390\./, /\/net\/netfilter\//, /\/netfilter\/(nf|nft)_/, /\/net\/8021q\//, /\/af_packet\./];

const root = path.resolve(__dirname, '..');
const out = path.join(root, 'lab-image');
const cache = path.join(out, '.cache');
const lockFile = path.join(__dirname, 'lab-image.lock.json');
const update = process.argv.includes('--update');
const lock = !update && existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, 'utf8')) : null;
const resolved = {};
const sha256 = (data) => createHash('sha256').update(data).digest('hex');

async function fetchPinned(key, url) {
  const pinned = lock?.[key];
  if (lock && !pinned) throw new Error(`${key} is not in the lock file; run with --update.`);
  const source = pinned?.url ?? url;
  const file = path.join(cache, `${key}-${sha256(source).slice(0, 12)}`);
  let data = existsSync(file) ? readFileSync(file) : null;
  if (!data) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`${response.status} downloading ${source}`);
    data = Buffer.from(await response.arrayBuffer());
    writeFileSync(file, data);
  }
  if (pinned && sha256(data) !== pinned.sha256) throw new Error(`Checksum mismatch for ${key} (${source}).`);
  resolved[key] = { url: source, sha256: sha256(data) };
  return data;
}

/** Entries of a (possibly concatenated, as in .apk files) tar archive. */
function* untar(buffer) {
  let offset = 0;
  let extended = {};
  const text = (start, length) => buffer.toString('utf8', start, start + length).replace(/\0.*$/s, '');
  while (offset + 512 <= buffer.length) {
    if (buffer[offset] === 0) { offset += 512; continue; }
    const size = parseInt(text(offset + 124, 12).trim() || '0', 8);
    const type = String.fromCharCode(buffer[offset + 156] || 48);
    const prefix = text(offset + 345, 155);
    const data = buffer.subarray(offset + 512, offset + 512 + size);
    const name = prefix ? `${prefix}/${text(offset, 100)}` : text(offset, 100);
    const mode = parseInt(text(offset + 100, 8).trim() || '0', 8);
    const link = text(offset + 157, 100);
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') {
      // PAX records: "<length> key=value\n".
      for (const match of data.toString('utf8').matchAll(/\d+ (path|linkpath)=([^\n]*)\n/g)) extended[match[1]] = match[2];
      continue;
    }
    if (type === 'L' || type === 'K') { extended[type === 'L' ? 'path' : 'linkpath'] = data.toString('utf8').replace(/\0.*$/s, ''); continue; }
    if (type === 'g') continue;
    yield { name: (extended.path ?? name).replace(/^\.\//, '').replace(/\/$/, ''), type, mode, link: extended.linkpath ?? link, data };
    extended = {};
  }
}

const fileSystem = new Map();
const S_IFDIR = 0o040000, S_IFREG = 0o100000, S_IFLNK = 0o120000, S_IFCHR = 0o020000;

function addDirs(name) {
  const parts = name.split('/').slice(0, -1);
  for (let i = 1; i <= parts.length; i++) {
    const dir = parts.slice(0, i).join('/');
    if (!fileSystem.has(dir)) fileSystem.set(dir, { mode: S_IFDIR | 0o755 });
  }
}
function add(name, entry) { addDirs(name); fileSystem.set(name, entry); }

function extract(archive, keep = () => true) {
  for (const entry of untar(gunzipSync(archive))) {
    // Package metadata (.PKGINFO, signatures, install scripts) sits at the top level with a leading dot.
    if (!entry.name || entry.name === '.' || /^\.[A-Z]/.test(entry.name) || !keep(entry.name)) continue;
    if (entry.type === '5') add(entry.name, { mode: S_IFDIR | entry.mode });
    else if (entry.type === '2') add(entry.name, { mode: S_IFLNK | 0o777, data: Buffer.from(entry.link) });
    else if (entry.type === '1') add(entry.name, fileSystem.get(entry.link.replace(/^\.\//, '')));
    else if (entry.type === '0' || entry.type === '7') add(entry.name, { mode: S_IFREG | entry.mode, data: Buffer.from(entry.data) });
  }
}

async function packageIndex(repo) {
  const index = await (await fetch(`${MIRROR}/${repo}/x86/APKINDEX.tar.gz`)).arrayBuffer();
  const packages = [];
  for (const entry of untar(gunzipSync(Buffer.from(index)))) {
    if (entry.name !== 'APKINDEX') continue;
    for (const block of entry.data.toString('utf8').split('\n\n')) {
      const field = Object.fromEntries(block.split('\n').filter(Boolean).map((line) => [line[0], line.slice(2)]));
      if (!field.P) continue;
      packages.push({ name: field.P, url: `${MIRROR}/${repo}/x86/${field.P}-${field.V}.apk`, depends: field.D?.split(' ') ?? [], provides: field.p?.split(' ') ?? [] });
    }
  }
  return packages;
}

/** Names of the packages to install, following dependencies, skipping what the minirootfs already has. */
async function resolvePackages(installed) {
  const all = [...await packageIndex('main'), ...await packageIndex('community')];
  const provider = new Map();
  const bare = (dependency) => dependency.split(/[<>=~]/)[0];
  for (const pkg of all) {
    provider.set(pkg.name, pkg);
    for (const provided of pkg.provides) if (!provider.has(bare(provided))) provider.set(bare(provided), pkg);
  }
  const chosen = new Map();
  const visit = (dependency) => {
    if (dependency.startsWith('!')) return;
    const name = bare(dependency);
    const pkg = provider.get(name);
    if (!pkg) throw new Error(`Nothing provides ${name}.`);
    if (installed.has(pkg.name) || chosen.has(pkg.name)) return;
    chosen.set(pkg.name, pkg);
    pkg.depends.forEach(visit);
  };
  PACKAGES.forEach(visit);
  chosen.set(KERNEL, provider.get(KERNEL));
  return [...chosen.values()];
}

/** Keeps the wanted kernel modules and everything they depend on, according to modules.dep. */
function pruneModules() {
  const depFile = [...fileSystem.keys()].find((name) => /^lib\/modules\/[^/]+\/modules\.dep$/.test(name))
    ?? [...fileSystem.keys()].find((name) => /modules\.dep$/.test(name));
  const modules = [...fileSystem.keys()].filter((name) => /\.ko(\.gz|\.xz|\.zst)?$/.test(name));
  if (!modules.length) throw new Error('The kernel package has no modules.');
  const base = depFile ? path.posix.dirname(depFile) : modules[0].split('/').slice(0, 3).join('/');
  const depends = new Map();
  if (depFile) {
    for (const line of fileSystem.get(depFile).data.toString().split('\n')) {
      const [module, list] = line.split(':');
      if (list !== undefined) depends.set(`${base}/${module}`, list.trim().split(/\s+/).filter(Boolean).map((d) => `${base}/${d}`));
    }
  }
  const keep = new Set();
  const visit = (name) => { if (!keep.has(name)) { keep.add(name); (depends.get(name) ?? []).forEach(visit); } };
  modules.filter((name) => MODULES.some((pattern) => pattern.test(name))).forEach(visit);
  for (const name of modules) if (!keep.has(name)) fileSystem.delete(name);
  if (depFile) {
    const lines = [...keep].map((name) => `${name.slice(base.length + 1)}: ${(depends.get(name) ?? []).map((d) => d.slice(base.length + 1)).join(' ')}`);
    fileSystem.set(depFile, { mode: S_IFREG | 0o644, data: Buffer.from(`${lines.join('\n')}\n`) });
    // Binary indexes would still name the removed modules; modprobe falls back to the text one.
    for (const name of [...fileSystem.keys()]) if (name.startsWith(`${base}/modules.`) && name.endsWith('.bin')) fileSystem.delete(name);
  }
  return keep.size;
}

/** cpio "newc", the format of a Linux initramfs. */
function cpio() {
  const chunks = [];
  let inode = 1, length = 0;
  const push = (buffer) => { chunks.push(buffer); length += buffer.length; };
  const pad = () => { if (length % 4) push(Buffer.alloc(4 - (length % 4))); };
  const record = (name, { mode, data = Buffer.alloc(0), major = 0, minor = 0 }) => {
    const fields = [inode++, mode, 0, 0, 1, 0, data.length, 0, 0, major, minor, name.length + 1, 0];
    push(Buffer.from(`070701${fields.map((value) => value.toString(16).padStart(8, '0')).join('')}${name}\0`));
    pad();
    push(data);
    pad();
  };
  for (const name of [...fileSystem.keys()].sort()) record(name, fileSystem.get(name));
  record('TRAILER!!!', { mode: 0 });
  return Buffer.concat(chunks);
}

async function main() {
  mkdirSync(cache, { recursive: true });

  extract(await fetchPinned('minirootfs', MINIROOTFS));
  const installed = new Set(fileSystem.get('lib/apk/db/installed').data.toString().match(/^P:.*$/gm).map((line) => line.slice(2)));
  const packages = lock
    ? Object.keys(lock).filter((key) => key.startsWith('apk:')).map((key) => ({ name: key.slice(4), url: lock[key].url }))
    : await resolvePackages(installed);
  for (const pkg of packages) {
    const archive = await fetchPinned(`apk:${pkg.name}`, pkg.url);
    extract(archive, pkg.name === KERNEL ? (name) => name.startsWith('boot/vmlinuz') || name.startsWith('lib/modules') : undefined);
  }

  const kernelName = [...fileSystem.keys()].find((name) => name.startsWith('boot/vmlinuz'));
  const kernel = fileSystem.get(kernelName).data;
  fileSystem.delete(kernelName);
  const moduleCount = pruneModules();

  // The guest's own files (init, lab agent, users) override whatever the packages shipped.
  const overlay = path.join(__dirname, 'lab-guest');
  const { readdirSync, statSync } = require('node:fs');
  const walk = (dir) => {
    for (const item of readdirSync(dir)) {
      const full = path.join(dir, item);
      if (statSync(full).isDirectory()) walk(full);
      else {
        const name = path.relative(overlay, full).split(path.sep).join('/');
        const executable = name === 'init' || /^(usr\/)?s?bin\//.test(name);
        add(name, { mode: S_IFREG | (executable ? 0o755 : 0o644), data: Buffer.from(readFileSync(full, 'utf8').replace(/\r\n/g, '\n')) });
      }
    }
  };
  walk(overlay);
  for (const dir of ['proc', 'sys', 'dev', 'run', 'tmp', 'root', 'var/empty', 'var/log', 'var/log/nginx', 'var/lib/nginx/tmp']) {
    add(dir, { mode: S_IFDIR | (dir === 'tmp' ? 0o1777 : dir === 'var/empty' ? 0o755 : 0o755) });
  }
  add('dev/console', { mode: S_IFCHR | 0o600, major: 5, minor: 1 });
  add('dev/null', { mode: S_IFCHR | 0o666, major: 1, minor: 3 });

  writeFileSync(path.join(out, 'vmlinuz'), kernel);
  const initramfs = gzipSync(cpio(), { level: 9 });
  writeFileSync(path.join(out, 'initramfs.gz'), initramfs);
  for (const bios of BIOS) writeFileSync(path.join(out, bios.name), await fetchPinned(bios.name, bios.url));
  if (!lock) writeFileSync(lockFile, `${JSON.stringify(resolved, null, 2)}\n`);
  console.log(`lab-image: ${packages.length} packages, ${moduleCount} kernel modules, kernel ${(kernel.length / 2 ** 20).toFixed(1)} MB, initramfs ${(initramfs.length / 2 ** 20).toFixed(1)} MB`);
}

main().catch((error) => { console.error(error.message ?? error); process.exit(1); });
