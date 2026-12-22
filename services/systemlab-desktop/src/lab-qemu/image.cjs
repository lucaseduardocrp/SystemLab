// The 64-bit guest of driver B: Alpine x86_64 with Docker, k3s and Samba, as a kernel plus an initramfs that moves
// itself to a tmpfs (containers cannot pivot_root on the initial ramfs). Same agent and init as driver A.
const { readdirSync, readFileSync, statSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { gzipSync, gunzipSync, zstdDecompressSync } = require('node:zlib');
const { createTree, parseIndex, resolvePackages, untar, S_IFDIR, S_IFREG, S_IFCHR } = require('./archive.cjs');

const RELEASE = 'v3.25';
const MIRROR = `https://dl-cdn.alpinelinux.org/alpine/${RELEASE}`;
const K3S = 'https://github.com/k3s-io/k3s/releases/download/v1.37.4%2Bk3s1';
const PACKAGES = ['busybox-extras', 'nftables', 'iptables', 'tcpdump', 'iproute2', 'docker', 'zstd', 'ca-certificates', 'samba-dc', 'samba-client', 'samba-winbind', 'krb5', 'dnsmasq', 'wireguard-tools'];
const KERNEL = 'linux-virt';
const MODULES = [/\/kernel\/net\//, /\/drivers\/net\/(.*\/)?(virtio_net|veth|vxlan|dummy|tun|net_failover)\./, /\/drivers\/net\/wireguard\//, /\/drivers\/(virtio|block\/virtio_blk)/, /\/fs\/overlayfs\//, /\/drivers\/char\/virtio/];
const FIXED = {
  minirootfs: `${MIRROR}/releases/x86_64/alpine-minirootfs-3.25.1-x86_64.tar.gz`,
  k3s: `${K3S}/k3s`,
  images: `${K3S}/k3s-airgap-images-amd64.tar.zst`,
};

const WRAPPER = `#!/bin/sh
export PATH=/usr/sbin:/usr/bin:/sbin:/bin
mount -t proc proc /proc
mount -t sysfs sysfs /sys
for module in virtio_pci virtio_net virtio_blk overlay; do modprobe "$module"; done
umount /sys /proc
# A copy of busybox that stays put while /bin moves away.
cp /bin/busybox.static /busybox
/busybox mkdir -p /newroot
/busybox mount -t tmpfs -o size=90%,mode=755 tmpfs /newroot
cd /
for item in bin etc lib sbin usr var root opt home init.lab; do [ -e "$item" ] && /busybox mv "$item" /newroot/; done
for item in proc sys dev run tmp; do /busybox mkdir -p "/newroot/$item"; done
/busybox chmod 1777 /newroot/tmp
exec /busybox switch_root /newroot /init.lab
`;

/** Entries of the lock for the guest: the fixed files and every package, resolved now. */
async function resolveImage(fetchBuffer) {
  const entries = Object.entries(FIXED).map(([key, url]) => [key, { url }]);
  const minirootfs = createTree();
  minirootfs.extract(await fetchBuffer(FIXED.minirootfs));
  const installed = new Set(minirootfs.files.get('lib/apk/db/installed').data.toString().match(/^P:.*$/gm).map((line) => line.slice(2)));
  const all = [];
  for (const repo of ['main', 'community']) all.push(...parseIndex(await fetchBuffer(`${MIRROR}/${repo}/x86_64/APKINDEX.tar.gz`), `${MIRROR}/${repo}/x86_64`));
  // busybox-static runs switch_root after /bin and /lib have moved away.
  const packages = resolvePackages(all, [...PACKAGES, 'busybox-static'], installed);
  packages.push(all.find((pkg) => pkg.name === KERNEL));
  return [...entries, ...packages.map((pkg) => [`apk:${pkg.name}`, { url: pkg.url }])];
}

function pruneModules(files) {
  const depFile = [...files.keys()].find((name) => /modules\.dep$/.test(name));
  const base = path.posix.dirname(depFile);
  const depends = new Map();
  for (const line of files.get(depFile).data.toString().split('\n')) {
    const [module, list] = line.split(':');
    if (list !== undefined) depends.set(`${base}/${module}`, list.trim().split(/\s+/).filter(Boolean).map((d) => `${base}/${d}`));
  }
  const modules = [...files.keys()].filter((name) => /\.ko(\.gz|\.xz|\.zst)?$/.test(name));
  const keep = new Set();
  const visit = (name) => { if (!keep.has(name)) { keep.add(name); (depends.get(name) ?? []).forEach(visit); } };
  modules.filter((name) => MODULES.some((pattern) => pattern.test(name))).forEach(visit);
  for (const name of modules) if (!keep.has(name)) files.delete(name);
  const lines = [...keep].map((name) => `${name.slice(base.length + 1)}: ${(depends.get(name) ?? []).map((d) => d.slice(base.length + 1)).join(' ')}`);
  files.set(depFile, { mode: S_IFREG | 0o644, data: Buffer.from(`${lines.join('\n')}\n`) });
  for (const name of [...files.keys()]) if (name.startsWith(`${base}/modules.`) && name.endsWith('.bin')) files.delete(name);
}

/** A tar file of the given {name, data} entries (names up to 100 characters). */
function tarOf(entries) {
  const octal = (value, length) => value.toString(8).padStart(length - 1, '0') + '\0';
  const blocks = [];
  for (const { name, data } of entries) {
    const header = Buffer.alloc(512);
    header.write(name, 0, 'utf8');
    header.write(`${octal(0o644, 8)}${octal(0, 8)}${octal(0, 8)}${octal(data.length, 12)}${octal(0, 12)}        0`, 100, 'latin1');
    header.write('ustar\0' + '00', 257, 'latin1');
    header.write(octal([...header].reduce((sum, byte) => sum + byte, 0), 7) + ' ', 148, 'latin1');
    blocks.push(header, data, Buffer.alloc((512 - (data.length % 512)) % 512));
  }
  return Buffer.concat([...blocks, Buffer.alloc(1024)]);
}

/**
 * The few images a worker node needs (pause and busybox) cut out of the k3s airgap archive: importing all of it
 * would fill the memory of a small machine, whose file system lives in RAM.
 */
function workerImages(airgap) {
  const entries = new Map();
  for (const entry of untar(zstdDecompressSync(airgap))) entries.set(entry.name, entry);
  const wanted = JSON.parse(entries.get('index.json').data).manifests.filter((item) => /mirrored-(pause|library-busybox):/.test(item.annotations?.['io.containerd.image.name'] ?? ''));
  const blobs = new Set();
  const visit = (digest) => {
    const name = `blobs/${digest.replace(':', '/')}`;
    const entry = entries.get(name);
    if (!entry || blobs.has(name)) return;
    blobs.add(name);
    let document;
    try { document = JSON.parse(entry.data); } catch { return; }
    for (const child of [document.config, ...(document.layers ?? []), ...(document.manifests ?? [])]) if (child?.digest) visit(child.digest);
  };
  wanted.forEach((item) => visit(item.digest));
  const docker = JSON.parse(entries.get('manifest.json').data).filter((item) => item.RepoTags?.some((tag) => /mirrored-(pause|library-busybox):/.test(tag)));
  return tarOf([
    { name: 'oci-layout', data: Buffer.from('{"imageLayoutVersion":"1.0.0"}') },
    { name: 'index.json', data: Buffer.from(JSON.stringify({ schemaVersion: 2, manifests: wanted })) },
    { name: 'manifest.json', data: Buffer.from(JSON.stringify(docker)) },
    ...[...blobs].map((name) => ({ name, data: entries.get(name).data })),
  ]);
}

/** Writes vmlinuz, initramfs.gz and images.tar.zst into `out` from the downloaded, verified files. */
function buildImage({ file, keys, overlayDir, out }) {
  const tree = createTree();
  const { files, add } = tree;
  const read = (key) => readFileSync(file(key));
  tree.extract(read('minirootfs'));
  for (const key of keys.filter((item) => item.startsWith('apk:'))) {
    tree.extract(read(key), key === `apk:${KERNEL}` ? (name) => name.startsWith('boot/vmlinuz') || name.startsWith('lib/modules') : undefined);
  }
  const kernelName = [...files.keys()].find((name) => name.startsWith('boot/vmlinuz'));
  writeFileSync(path.join(out, 'vmlinuz'), files.get(kernelName).data);
  files.delete(kernelName);
  pruneModules(files);

  const walk = (dir) => {
    for (const item of readdirSync(dir)) {
      const full = path.join(dir, item);
      if (statSync(full).isDirectory()) { walk(full); continue; }
      let name = path.relative(overlayDir, full).split(path.sep).join('/');
      const executable = name === 'init' || /^(usr\/)?s?bin\//.test(name);
      if (name === 'init') name = 'init.lab';
      add(name, { mode: S_IFREG | (executable ? 0o755 : 0o644), data: Buffer.from(readFileSync(full, 'utf8').replace(/\r\n/g, '\n')) });
    }
  };
  walk(overlayDir);
  // Helpers only the 64-bit guest has, used by the setup of its labs.
  for (const script of readdirSync(path.join(__dirname, 'guest'))) {
    add(`usr/bin/${script}`, { mode: S_IFREG | 0o755, data: Buffer.from(readFileSync(path.join(__dirname, 'guest', script), 'utf8').replace(/\r\n/g, '\n')) });
  }
  add('usr/bin/kubectl', { mode: 0o120000 | 0o777, data: Buffer.from('k3s') });
  add('init', { mode: S_IFREG | 0o755, data: Buffer.from(WRAPPER) });
  add('usr/bin/k3s', { mode: S_IFREG | 0o755, data: read('k3s') });
  for (const dir of ['proc', 'sys', 'dev', 'run', 'tmp', 'root', 'var/empty', 'var/log']) add(dir, { mode: S_IFDIR | (dir === 'tmp' ? 0o1777 : 0o755) });
  add('dev/console', { mode: S_IFCHR | 0o600, major: 5, minor: 1 });
  add('dev/null', { mode: S_IFCHR | 0o666, major: 1, minor: 3 });
  const images = read('images');
  add('usr/share/lab/worker-images.tar', { mode: S_IFREG | 0o644, data: workerImages(images) });
  writeFileSync(path.join(out, 'initramfs.gz'), gzipSync(tree.cpio(), { level: 1 }));

  // The airgap images are handed to the guest as a raw read-only disk, whose size is a multiple of a sector.
  writeFileSync(path.join(out, 'images.tar.zst'), Buffer.concat([images, Buffer.alloc((512 - (images.length % 512)) % 512)]));
  return { imagesBytes: images.length };
}

module.exports = { resolveImage, buildImage, gunzipSync };
