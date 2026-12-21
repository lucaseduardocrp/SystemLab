import wasm from 'v86/build/v86.wasm?url';
import type { LabAssets } from './machine';

let cached: Promise<LabAssets> | null = null;

async function load(file: string): Promise<ArrayBuffer> {
  const response = await fetch(`/lab-image/${file}`);
  // The app answers unknown paths with its HTML page, which must not be booted as a kernel.
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
    throw new Error(`Lab image file missing: ${file}. Build it with "node scripts/lab-image.cjs" in services/systemlab-desktop.`);
  }
  return response.arrayBuffer();
}

export function loadBrowserAssets(): Promise<LabAssets> {
  cached ??= Promise.all([load('vmlinuz'), load('initramfs.gz'), load('seabios.bin'), load('vgabios.bin')]).then(
    ([kernel, initrd, bios, vgaBios]) => ({ wasm: new URL(wasm, location.href).href, kernel, initrd, bios, vgaBios }),
    (error) => { cached = null; throw error; },
  );
  return cached;
}
