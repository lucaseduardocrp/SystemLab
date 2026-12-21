// Builds the Cyber Lab guest only when it is missing: the first build downloads it, later ones are offline.
const { spawnSync } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const dir = path.resolve(__dirname, '../lab-image');
const files = ['vmlinuz', 'initramfs.gz', 'seabios.bin', 'vgabios.bin'];

function ensureLabImage() {
  if (files.every((name) => existsSync(path.join(dir, name)))) return dir;
  const result = spawnSync(process.execPath, [path.join(__dirname, 'lab-image.cjs')], { stdio: 'inherit' });
  if (result.status !== 0) throw new Error('Could not build the Cyber Lab image.');
  return dir;
}

module.exports = { ensureLabImage, files };
