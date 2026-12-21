/// <reference types="node" />
// Boots real machines on this computer. Skipped when the guest image was not built.
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { Frame, LabRuntime } from '@shared/lab/runtime';
import { decodeFrame } from './frames';
import { createWasmRuntime } from './index';
import { createDirectMachine, type Machine } from './machine';

const image = fileURLToPath(new URL('../../../../../systemlab-desktop/lab-image/', import.meta.url));
const wasm = fileURLToPath(new URL('../../../../../../node_modules/v86/build/v86.wasm', import.meta.url));
const buffer = (name: string) => {
  const data = readFileSync(`${image}${name}`);
  return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer;
};
const assets = async () => ({ wasm, bios: buffer('seabios.bin'), vgaBios: buffer('vgabios.bin'), kernel: buffer('vmlinuz'), initrd: buffer('initramfs.gz') });
const role = { 'pt-BR': 'x', en: 'x' };

describe.skipIf(!existsSync(`${image}initramfs.gz`))('wasm runtime with real machines', () => {
  let runtime: LabRuntime;
  let id = '';
  let created = 0;
  let destroyed = 0;
  const sh = (node: string, command: string) => runtime.exec(id, node, command);
  const ok = async (node: string, command: string) => {
    const result = await sh(node, command);
    expect(result.exitCode, `${node}$ ${command}\n${result.output}`).toBe(0);
    return result.output;
  };

  beforeAll(async () => {
    runtime = createWasmRuntime(assets, (config) => {
      const machine = createDirectMachine(config);
      created++;
      return { ...machine, destroy: async () => { destroyed++; await machine.destroy(); } } satisfies Machine;
    });
    const started = Date.now();
    id = await runtime.create({
      networks: [{ id: 'lan', cidr: '10.0.1.0/24' }, { id: 'dmz', cidr: '10.0.2.0/24' }],
      nodes: [
        { name: 'web', role, ramMb: 128, interfaces: [{ network: 'lan', address: '10.0.1.10/24' }], setup: ['ip route add default via 10.0.1.1'] },
        { name: 'router', role, ramMb: 128, interfaces: [{ network: 'lan', address: '10.0.1.1/24' }, { network: 'dmz', address: '10.0.2.1/24' }], setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward'] },
        { name: 'db', role, ramMb: 128, interfaces: [{ network: 'dmz', address: '10.0.2.10/24' }], setup: ['ip route add default via 10.0.2.1'] },
      ],
    });
    console.log(`3 machines ready in ${Date.now() - started} ms`);
  }, 400_000);

  afterAll(async () => {
    if (id) await runtime.destroy(id);
    expect(destroyed).toBe(created);
  }, 60_000);

  it('routes between two networks through a guest with VLAN interfaces', async () => {
    expect(await ok('router', 'ip -br link')).toMatch(/eth0@trunk[\s\S]*eth1@trunk/);
    await ok('web', 'ping -c 2 -W 5 10.0.2.10');
    // Full-size packets survive the extra tag on the trunk.
    await ok('web', 'ping -c 2 -W 5 -s 1472 10.0.2.10');
  }, 90_000);

  it('captures frames per network', async () => {
    const frames: Frame[] = [];
    const stop = runtime.onFrame(id, (item) => frames.push(item));
    await ok('web', 'ping -c 2 -W 5 10.0.2.10');
    stop();
    for (const network of ['lan', 'dmz']) {
      const echo = frames.filter((item) => item.network === network && decodeFrame(item.bytes).info === 'echo request');
      expect(echo.length).toBeGreaterThanOrEqual(2);
    }
  }, 60_000);

  it('has nftables, sshd and nginx', async () => {
    await ok('db', 'nft add table inet f && nft "add chain inet f in { type filter hook input priority 0; }" && nft add rule inet f in tcp dport 8080 drop');
    await ok('db', 'mkdir -p /var/empty && ssh-keygen -q -t ed25519 -N "" -f /etc/ssh/ssh_host_ed25519_key && /usr/sbin/sshd -h /etc/ssh/ssh_host_ed25519_key');
    await ok('web', 'nc -z -w 3 10.0.2.10 22');
    expect((await sh('web', 'nc -z -w 3 10.0.2.10 8080')).exitCode).not.toBe(0);
    await ok('web', 'nginx && sleep 1 && wget -qO- http://127.0.0.1/ >/dev/null; nginx -t');
  }, 90_000);

  it('runs commands in order, with long input and a time limit', async () => {
    const long = 'x'.repeat(8000);
    const [a, b] = await Promise.all([sh('web', `printf %s ${long} | wc -c`), sh('web', 'echo second; exit 3')]);
    expect(a.output.trim()).toBe('8000');
    expect(b).toEqual({ exitCode: 3, output: 'second\n' });
    expect((await runtime.exec(id, 'web', 'sleep 20', { timeoutMs: 2000 })).exitCode).not.toBe(0);
    await ok('web', 'true');
  }, 90_000);

  it('gives a working terminal and stats', async () => {
    const terminal = runtime.attachTerminal(id, 'web');
    let text = '';
    const stop = terminal.onData((data) => { text += new TextDecoder().decode(data); });
    terminal.write('echo marker-$((6*7))\n');
    await expect.poll(() => text, { timeout: 30_000 }).toContain('marker-42');
    stop();
    const stats = await runtime.stats(id, 'web');
    expect(stats.usedMb).toBeGreaterThan(0);
    expect(stats.usedMb).toBeLessThan(stats.ramMb);
  }, 60_000);

  it('rolls the machines back to a snapshot', async () => {
    await ok('web', 'echo one > /root/file');
    await runtime.snapshot(id, 'mission');
    await ok('web', 'echo two > /root/file && ip addr flush dev eth0');
    await runtime.restore(id, 'mission');
    expect(await ok('web', 'cat /root/file')).toBe('one\n');
    await ok('web', 'ping -c 2 -W 5 10.0.2.10');
    await runtime.restore(id, 'baseline');
    expect((await sh('web', 'test -e /root/file')).exitCode).toBe(1);
    await ok('web', 'ping -c 2 -W 5 10.0.2.10');
    expect(await ok('db', 'nft list ruleset')).toBe('');
  }, 120_000);

  it('cleans up after a setup that fails', async () => {
    const before = destroyed;
    await expect(runtime.create({ networks: [{ id: 'lan', cidr: '10.0.1.0/24' }], nodes: [{ name: 'broken', role, ramMb: 128, interfaces: [{ network: 'lan' }], setup: ['echo boom; false'] }] })).rejects.toThrow(/boom/);
    expect(destroyed).toBe(before + 1);
  }, 200_000);
});
