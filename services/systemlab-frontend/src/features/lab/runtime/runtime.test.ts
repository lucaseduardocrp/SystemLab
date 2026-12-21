import { describe, expect, it, vi } from 'vitest';
import type { Frame } from '@shared/lab/runtime';
import { decodeFrame, framesToPcap } from './frames';
import { VirtualSwitch, vlanOf } from './switch';
import { createRuntime } from './wasmRuntime';
import type { Machine } from './machine';

const frame = (dst: number, src: number) => Uint8Array.from([2, 2, 2, 2, 2, dst, 2, 2, 2, 2, 2, src, 0x88, 0xb5, 1, 2]);
const broadcast = (src: number) => Uint8Array.from([255, 255, 255, 255, 255, 255, 2, 2, 2, 2, 2, src, 0x88, 0xb5, 1, 2]);

function wire(topology: Record<string, string[]>) {
  const network = new VirtualSwitch();
  const inbox: Record<string, Uint8Array[]> = {};
  for (const [node, networks] of Object.entries(topology)) {
    inbox[node] = [];
    network.attach({ node, networks, send: (bytes) => inbox[node].push(bytes) });
  }
  return { network, inbox };
}

describe('VirtualSwitch', () => {
  it('keeps networks apart', () => {
    const { network, inbox } = wire({ a: ['lan'], b: ['lan'], c: ['dmz'] });
    network.receive('a', broadcast(1));
    expect([inbox.a.length, inbox.b.length, inbox.c.length]).toEqual([0, 1, 0]);
  });

  it('floods unknown destinations and then sends only to the learned port', () => {
    const { network, inbox } = wire({ a: ['lan'], b: ['lan'], c: ['lan'] });
    network.receive('a', frame(2, 1));
    expect([inbox.b.length, inbox.c.length]).toEqual([1, 1]);
    network.receive('b', frame(1, 2));
    expect([inbox.a.length, inbox.c.length]).toEqual([1, 1]);
    network.flush();
    network.receive('b', frame(1, 2));
    expect(inbox.c).toHaveLength(2);
  });

  it('untags frames of a trunk and tags them on the way back', () => {
    const { network, inbox } = wire({ router: ['lan', 'dmz'], a: ['lan'], c: ['dmz'] });
    const seen: Frame[] = [];
    network.onFrame((item) => seen.push(item));
    const plain = broadcast(9);
    network.receive('router', Uint8Array.from([...plain.subarray(0, 12), 0x81, 0, 0, vlanOf(1), ...plain.subarray(12)]));
    expect(inbox.c).toEqual([plain]);
    expect(inbox.a).toHaveLength(0);
    expect(seen[0]).toMatchObject({ network: 'dmz', node: 'router' });
    network.receive('c', broadcast(3));
    expect([...inbox.router[0].subarray(12, 16)]).toEqual([0x81, 0, 0, vlanOf(1)]);
    // Untagged frames from a trunk belong to no network.
    network.receive('router', plain);
    expect(inbox.c).toHaveLength(1);
  });
});

const tcpSyn = Uint8Array.from([
  2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 8, 0,
  0x45, 0, 0, 40, 0, 0, 0x40, 0, 64, 6, 0, 0, 10, 0, 1, 1, 10, 0, 1, 2,
  0x9c, 0x40, 0, 22, 0, 0, 0, 0, 0, 0, 0, 0, 0x50, 0x02, 0, 0, 0, 0, 0, 0,
]);

describe('frames', () => {
  it('decodes a TCP segment', () => {
    expect(decodeFrame(tcpSyn)).toMatchObject({ protocol: 'tcp', srcIp: '10.0.1.1', dstIp: '10.0.1.2', srcPort: 40000, dstPort: 22, info: '40000 → 22 [SYN]' });
  });

  it('never throws on truncated input', () => {
    for (let length = 0; length < tcpSyn.length; length++) expect(() => decodeFrame(tcpSyn.subarray(0, length))).not.toThrow();
  });

  it('writes a pcap file', () => {
    const pcap = framesToPcap([{ time: 1_700_000_000_123, network: 'lan', node: 'a', bytes: tcpSyn }]);
    const view = new DataView(pcap.buffer);
    expect(pcap.length).toBe(24 + 16 + tcpSyn.length);
    expect(view.getUint32(0, true)).toBe(0xa1b2c3d4);
    expect(view.getUint32(24, true)).toBe(1_700_000_000);
    expect(view.getUint32(28, true)).toBe(123_000);
    expect(view.getUint32(32, true)).toBe(tcpSyn.length);
  });
});

describe('runtime cleanup', () => {
  const spec = { networks: [{ id: 'lan', cidr: '10.0.1.0/24' }], nodes: ['a', 'b'].map((name) => ({ name, role: { 'pt-BR': name, en: name }, ramMb: 128, interfaces: [{ network: 'lan' }], setup: ['false'] })) };
  const empty = new ArrayBuffer(0);
  const assets = async () => ({ wasm: '', bios: empty, vgaBios: empty, kernel: empty, initrd: empty });
  /** Boots at once and answers every command with exit code 1. */
  function fake() {
    const destroy = vi.fn(async () => {});
    const create = (): Machine => {
      let serial: (port: 0 | 1, data: Uint8Array) => void = () => {};
      const say = (text: string) => setTimeout(() => serial(1, new TextEncoder().encode(text)), 1);
      return {
        write: (_, data) => say(`@@${new TextDecoder().decode(data).split(' ')[0]} 1 \n`),
        onSerial: (listener) => { serial = listener; say('@@ready\n'); },
        onFrame: () => {}, receive: () => {}, pause: async () => {}, resume: async () => {},
        save: async () => new ArrayBuffer(1), restore: async () => {}, destroy,
      };
    };
    return { create, destroy };
  }

  it('destroys every machine when setup fails', async () => {
    const { create, destroy } = fake();
    await expect(createRuntime(assets, create).create(spec)).rejects.toThrow(/Setup failed on a/);
    expect(destroy).toHaveBeenCalledTimes(2);
  });

  it('rejects specs over quota and destroys idempotently', async () => {
    const { create, destroy } = fake();
    const runtime = createRuntime(assets, create);
    await expect(runtime.create({ ...spec, nodes: spec.nodes.map((n) => ({ ...n, ramMb: 4096 })) })).rejects.toThrow(/memory/);
    const id = await runtime.create({ ...spec, nodes: spec.nodes.map((n) => ({ ...n, setup: [] as string[], interfaces: [{ network: 'lan' }] })) });
    await runtime.destroy(id);
    await runtime.destroy(id);
    expect(destroy).toHaveBeenCalledTimes(2);
    await expect(runtime.exec(id, 'a', 'true')).rejects.toThrow(/Unknown environment/);
  });
});
