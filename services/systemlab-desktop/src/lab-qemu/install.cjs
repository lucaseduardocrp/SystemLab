// On-demand install of driver B into its own folder (SystemLab-labs): QEMU, the tool that unpacks it and the
// 64-bit guest, every file pinned by SHA-256 in lock.json. Nothing is installed in Windows.
const { execFile } = require('node:child_process');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const { promisify } = require('node:util');
const { isMainThread, parentPort, Worker, workerData } = require('node:worker_threads');
const { download } = require('./download.cjs');
const { buildImage, resolveImage } = require('./image.cjs');

const run = promisify(execFile);
const QEMU_URL = 'https://qemu.weilnetz.de/w64/qemu-w64-setup-20261218.exe';
const SEVENZIP_URL = 'https://www.7-zip.org/a/7z2301-x64.msi';
const WANTED = ['qemu-system-x86_64.exe', 'qemu-img.exe', '*.dll', 'share/bios-256k.bin', 'share/kvmvapic.bin', 'share/linuxboot_dma.bin', 'share/efi-virtio.rom', 'share/vgabios-stdvga.bin'];
const lockFile = path.join(__dirname, 'lock.json');

const fileName = (key, url) => `${key.replace(':', '-')}--${decodeURIComponent(url.split('/').pop())}`;

/** Every file under a folder (which may live inside the packaged app's archive). */
const listFiles = (folder) => (statSync(folder).isDirectory() ? readdirSync(folder).sort().flatMap((item) => listFiles(path.join(folder, item))) : [folder]);

/** Assembling the image takes seconds of CPU and a lot of memory: off the app's main thread, freed on exit. */
function buildInWorker(job) {
  return new Promise((resolve, reject) => {
    const worker = new Worker(__filename, { workerData: job });
    worker.once('message', resolve);
    worker.once('error', reject);
    worker.once('exit', (code) => reject(new Error(`The image builder stopped (${code}).`)));
  });
}

if (!isMainThread && workerData?.keys) {
  const { cache, lock, keys, overlayDir, out } = workerData;
  parentPort.postMessage(buildImage({ file: (key) => path.join(cache, fileName(key, lock[key].url)), keys, overlayDir, out }));
}

function createInstaller({ dir, overlayDir, lock = JSON.parse(readFileSync(lockFile, 'utf8')) }) {
  const cache = path.join(dir, 'downloads');
  const marker = path.join(dir, 'installed.json');
  const paths = {
    qemu: path.join(dir, 'qemu', 'qemu-system-x86_64.exe'),
    qemuImg: path.join(dir, 'qemu', 'qemu-img.exe'),
    share: path.join(dir, 'qemu', 'share'),
    kernel: path.join(dir, 'guest', 'vmlinuz'),
    initrd: path.join(dir, 'guest', 'initramfs.gz'),
    images: path.join(dir, 'guest', 'images.tar.zst'),
    work: path.join(dir, 'run'),
  };
  // A new lock, image builder or guest script rebuilds the image.
  const sources = [lockFile, path.join(__dirname, 'image.cjs'), ...['guest', overlayDir].flatMap((folder) => listFiles(path.resolve(__dirname, folder)))];
  const version = sources.reduce((hash, file) => hash.update(readFileSync(file)), createHash('sha256')).digest('hex').slice(0, 16);
  const downloadBytes = Object.values(lock).reduce((total, pin) => total + pin.size, 0);

  /** The image is built again when the lock changes. */
  function installed() {
    if (!existsSync(marker)) return null;
    const state = JSON.parse(readFileSync(marker, 'utf8'));
    return state.version === version && existsSync(paths.qemu) && existsSync(paths.images) ? state : null;
  }

  async function install(onProgress = () => {}) {
    mkdirSync(cache, { recursive: true });
    mkdirSync(path.join(dir, 'guest'), { recursive: true });
    rmSync(marker, { force: true });
    const file = (key) => path.join(cache, fileName(key, lock[key].url));
    let received = 0;
    for (const key of Object.keys(lock)) {
      if (existsSync(file(key))) received += statSync(file(key)).size;
      await download(lock[key], file(key), (bytes) => { received += bytes; onProgress(Math.min(1, received / downloadBytes)); });
    }
    // An administrative "install" only unpacks the MSI into a folder: nothing is registered in Windows.
    const tools = path.join(dir, 'tools');
    await run('msiexec.exe', ['/a', file('sevenzip'), '/qn', `TARGETDIR=${tools}`], { windowsHide: true });
    await run(path.join(tools, 'Files', '7-Zip', '7z.exe'), ['x', file('qemu'), `-o${path.join(dir, 'qemu')}`, '-y', ...WANTED], { windowsHide: true, maxBuffer: 16 * 1024 * 1024 });
    const guestKeys = Object.keys(lock).filter((key) => key !== 'qemu' && key !== 'sevenzip');
    const { imagesBytes } = await buildInWorker({ cache, lock, keys: guestKeys, overlayDir, out: path.join(dir, 'guest') });
    writeFileSync(marker, JSON.stringify({ version, imagesBytes }));
    return installed();
  }

  return { paths, installed, install, downloadBytes };
}

/** `node install.cjs --update`: resolve the current versions and rewrite lock.json with their digests. */
async function updateLock(cache) {
  mkdirSync(cache, { recursive: true });
  const fetchBuffer = async (url) => Buffer.from(await (await fetch(url)).arrayBuffer());
  const entries = [['qemu', { url: QEMU_URL }], ['sevenzip', { url: SEVENZIP_URL }], ...await resolveImage(fetchBuffer)];
  const lock = {};
  for (const [key, { url }] of entries) {
    const file = path.join(cache, fileName(key, url));
    const sha256 = await download({ url }, file);
    lock[key] = { url, sha256, size: statSync(file).size };
    console.log(key, lock[key].size);
  }
  writeFileSync(lockFile, `${JSON.stringify(lock, null, 2)}\n`);
}

module.exports = { createInstaller };

if (isMainThread && require.main === module) {
  // usage: node install.cjs <folder> [--update]
  const dir = path.resolve(process.argv[2] ?? 'labs');
  const overlayDir = path.resolve(__dirname, '../../scripts/lab-guest');
  const task = process.argv.includes('--update')
    ? updateLock(path.join(dir, 'downloads'))
    : createInstaller({ dir, overlayDir }).install((done) => process.stdout.write(`\r${Math.round(done * 100)}% `));
  task.then(() => console.log('done'), (error) => { console.error(error.message); process.exit(1); });
}
