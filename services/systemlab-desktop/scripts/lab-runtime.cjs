// Compiles the TypeScript runtime for the Electron main process, where the QEMU driver runs.
const path = require('node:path');

function buildLabRuntime(outfile) {
  const services = path.resolve(__dirname, '../..');
  require('esbuild').buildSync({
    entryPoints: [path.join(services, 'systemlab-frontend/src/features/lab/runtime/qemuHost.ts')],
    outfile, bundle: true, platform: 'node', format: 'cjs', target: 'node22', logLevel: 'warning',
    alias: { '@shared': path.join(services, 'shared') }, tsconfigRaw: {},
  });
}

module.exports = { buildLabRuntime };
