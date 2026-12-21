// Assembles app/: the API bundled into one file, the built web app, the Cyber Lab image and the hub content.
const { cpSync, rmSync } = require('node:fs');
const path = require('node:path');
const { build } = require('esbuild');
const { buildLabRuntime } = require('./lab-runtime.cjs');
const { ensureLabImage, files: labImageFiles } = require('./lab-image-ensure.cjs');

const root = path.resolve(__dirname, '../../..');
const out = path.resolve(__dirname, '../app');

async function main() {
  rmSync(out, { recursive: true, force: true });
  await build({
    entryPoints: [path.join(root, 'services/systemlab-api/dist/systemlab-api/src/server.js')],
    outfile: path.join(out, 'server.cjs'),
    bundle: true,
    platform: 'node',
    format: 'cjs',
    target: 'node22',
    keepNames: true,
    logLevel: 'warning',
    // PGlite ships WebAssembly files next to its code; the others are optional NestJS/pg add-ons.
    external: [
      '@electric-sql/pglite', 'pg-native', '@nestjs/websockets', '@nestjs/websockets/*', '@nestjs/microservices',
      '@nestjs/microservices/*', 'class-validator', 'class-transformer', 'class-transformer/*', '@fastify/*',
    ],
  });
  cpSync(path.join(root, 'services/systemlab-frontend/dist'), path.join(out, 'web'), { recursive: true });
  cpSync(path.join(root, 'hub/dist'), path.join(out, 'hub'), { recursive: true });
  // Driver B: the runtime for the main process and the guest files its image is built from.
  buildLabRuntime(path.join(out, 'lab-qemu.cjs'));
  cpSync(path.join(__dirname, 'lab-guest'), path.join(out, 'lab-guest'), { recursive: true });
  const labImage = ensureLabImage();
  for (const name of labImageFiles) cpSync(path.join(labImage, name), path.join(out, 'web/lab-image', name));
}

main().catch((error) => { console.error(error); process.exit(1); });
