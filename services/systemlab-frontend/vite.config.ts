import { createReadStream, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** In development the Cyber Lab image is served from where the desktop scripts build it; the bundle copies it. */
function labImage(): Plugin {
  const dir = new URL('../systemlab-desktop/lab-image/', import.meta.url);
  return {
    name: 'systemlab-lab-image',
    configureServer(server) {
      server.middlewares.use('/lab-image', (request, response) => {
        // Plain file names only: no subfolders, no download cache, no way out of the directory.
        const name = (request.url ?? '').split('?')[0].slice(1);
        const file = new URL(name, dir);
        if (!/^\w[\w.-]*$/.test(name) || !existsSync(file)) {
          response.statusCode = 404;
          response.end();
          return;
        }
        response.setHeader('Content-Type', 'application/octet-stream');
        createReadStream(file).pipe(response);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const environment = loadEnv(mode, '../../', '');
  return {
    envDir: '../../',
    plugins: [react(), labImage()],
    resolve: {
      alias: { '@shared': fileURLToPath(new URL('../shared', import.meta.url)) },
    },
    // Only workers import these: without this the dev server discovers it on the first run and reloads.
    optimizeDeps: { include: ['sucrase', 'v86'] },
    // The machine worker loads the emulator as modules; the default format cannot split them.
    worker: { format: 'es' },
    build: {
      chunkSizeWarningLimit: 1500,
    },
    server: {
      strictPort: false,
      port: 5173,
      proxy: {
        '/api': {
          target: environment.API_PROXY_TARGET ?? environment.API_BASE_URL ?? 'http://localhost:3000',
          changeOrigin: true,
        },
      },
    },
    test: {
      environment: 'node',
    },
  };
});
