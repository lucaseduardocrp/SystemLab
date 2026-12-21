// Tar (and .apk, which is concatenated tar.gz), cpio "newc" and Alpine package resolution, for the 64-bit guest.
const { gunzipSync } = require('node:zlib');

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
      for (const match of data.toString('utf8').matchAll(/\d+ (path|linkpath)=([^\n]*)\n/g)) extended[match[1]] = match[2];
      continue;
    }
    if (type === 'L' || type === 'K') { extended[type === 'L' ? 'path' : 'linkpath'] = data.toString('utf8').replace(/\0.*$/s, ''); continue; }
    if (type === 'g') continue;
    yield { name: (extended.path ?? name).replace(/^\.\//, '').replace(/\/$/, ''), type, mode, link: extended.linkpath ?? link, data };
    extended = {};
  }
}

const S_IFDIR = 0o040000, S_IFREG = 0o100000, S_IFLNK = 0o120000, S_IFCHR = 0o020000;

/** The guest's root file system in memory, written out as an initramfs. */
function createTree() {
  const files = new Map();
  const add = (name, entry) => {
    const parts = name.split('/').slice(0, -1);
    for (let i = 1; i <= parts.length; i++) {
      const dir = parts.slice(0, i).join('/');
      if (!files.has(dir)) files.set(dir, { mode: S_IFDIR | 0o755 });
    }
    files.set(name, entry);
  };
  const extract = (archive, keep = () => true) => {
    for (const entry of untar(gunzipSync(archive))) {
      // Names come from a checksum-pinned archive and only ever become cpio entries, never host paths.
      if (!entry.name || entry.name === '.' || /^\.[A-Z]/.test(entry.name) || !keep(entry.name)) continue;
      if (entry.type === '5') add(entry.name, { mode: S_IFDIR | entry.mode });
      else if (entry.type === '2') add(entry.name, { mode: S_IFLNK | 0o777, data: Buffer.from(entry.link) });
      else if (entry.type === '1') add(entry.name, files.get(entry.link.replace(/^\.\//, '')));
      else if (entry.type === '0' || entry.type === '7') add(entry.name, { mode: S_IFREG | entry.mode, data: Buffer.from(entry.data) });
    }
  };
  const cpio = () => {
    const chunks = [];
    let inode = 1, length = 0;
    const push = (buffer) => { chunks.push(buffer); length += buffer.length; };
    const pad = () => { if (length % 4) push(Buffer.alloc(4 - (length % 4))); };
    const record = (name, { mode, data = Buffer.alloc(0), major = 0, minor = 0 }) => {
      const fields = [inode++, mode, 0, 0, 1, 0, data.length, 0, 0, major, minor, Buffer.byteLength(name) + 1, 0];
      push(Buffer.from(`070701${fields.map((value) => value.toString(16).padStart(8, '0')).join('')}${name}\0`));
      pad();
      push(data);
      pad();
    };
    for (const name of [...files.keys()].sort()) record(name, files.get(name));
    record('TRAILER!!!', { mode: 0 });
    return Buffer.concat(chunks);
  };
  return { files, add, extract, cpio };
}

/** Index of an Alpine repository: what each package is, needs and provides. */
function parseIndex(archive, base) {
  const packages = [];
  for (const entry of untar(gunzipSync(archive))) {
    if (entry.name !== 'APKINDEX') continue;
    for (const block of entry.data.toString('utf8').split('\n\n')) {
      const field = Object.fromEntries(block.split('\n').filter(Boolean).map((line) => [line[0], line.slice(2)]));
      if (field.P) packages.push({ name: field.P, url: `${base}/${field.P}-${field.V}.apk`, depends: field.D?.split(' ') ?? [], provides: field.p?.split(' ') ?? [] });
    }
  }
  return packages;
}

function resolvePackages(all, wanted, installed) {
  const bare = (dependency) => dependency.split(/[<>=~]/)[0];
  const provider = new Map();
  for (const pkg of all) {
    provider.set(pkg.name, pkg);
    for (const provided of pkg.provides) if (!provider.has(bare(provided))) provider.set(bare(provided), pkg);
  }
  const chosen = new Map();
  const visit = (dependency) => {
    if (dependency.startsWith('!')) return;
    const pkg = provider.get(bare(dependency));
    if (!pkg) throw new Error(`Nothing provides ${bare(dependency)}.`);
    if (installed.has(pkg.name) || chosen.has(pkg.name)) return;
    chosen.set(pkg.name, pkg);
    pkg.depends.forEach(visit);
  };
  wanted.forEach(visit);
  return [...chosen.values()];
}

module.exports = { untar, createTree, parseIndex, resolvePackages, S_IFDIR, S_IFREG, S_IFCHR };
