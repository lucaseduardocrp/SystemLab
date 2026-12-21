// Downloads with a pinned SHA-256: a file only appears under its final name after its digest matched.
const { createHash } = require('node:crypto');
const { createReadStream, createWriteStream, existsSync, renameSync, rmSync } = require('node:fs');
const { Readable, Transform } = require('node:stream');
const { pipeline } = require('node:stream/promises');

async function digest(file) {
  const hash = createHash('sha256');
  await pipeline(createReadStream(file), hash);
  return hash.digest('hex');
}

/** `pin` is { url, sha256 }; without a sha256 (lock update) the digest is computed and returned. */
async function download(pin, file, onBytes = () => {}) {
  if (existsSync(file)) {
    const found = await digest(file);
    if (!pin.sha256 || found === pin.sha256) return found;
    rmSync(file);
  }
  const response = await fetch(pin.url);
  if (!response.ok) throw new Error(`${response.status} downloading ${pin.url}`);
  const hash = createHash('sha256');
  const part = `${file}.part`;
  await pipeline(Readable.fromWeb(response.body), new Transform({
    transform(chunk, _encoding, done) { hash.update(chunk); onBytes(chunk.length); done(null, chunk); },
  }), createWriteStream(part));
  const found = hash.digest('hex');
  if (pin.sha256 && found !== pin.sha256) {
    rmSync(part);
    throw new Error(`Checksum mismatch for ${pin.url}.`);
  }
  renameSync(part, file);
  return found;
}

module.exports = { download, digest };
