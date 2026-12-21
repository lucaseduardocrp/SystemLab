// The virtual L2 network of one environment. Every LabNetwork is its own broadcast domain: frames never
// cross from one to another, so routing only happens where a guest does it.
import type { Frame } from '@shared/lab/runtime';

const VLAN_BASE = 101;
export const vlanOf = (interfaceIndex: number) => VLAN_BASE + interfaceIndex;

interface Port {
  node: string;
  /** Network of each interface, in eth order. */
  networks: string[];
  send(frame: Uint8Array<ArrayBuffer>): void;
}

/**
 * The emulator has a single network card, so a node with several interfaces uses it as an 802.1Q trunk
 * (one VLAN per interface, see `vlanOf`). The switch strips the tag on the way in and adds it on the way
 * out; nodes with one interface exchange untagged frames.
 */
export class VirtualSwitch {
  private ports = new Map<string, Port>();
  private macs = new Map<string, string>(); // "network mac" -> node
  private listeners = new Set<(frame: Frame) => void>();

  attach(port: Port): void {
    this.ports.set(port.node, port);
  }

  onFrame(listener: (frame: Frame) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** Forgets learned addresses, after the machines were rolled back. */
  flush(): void {
    this.macs.clear();
  }

  close(): void {
    this.ports.clear();
    this.macs.clear();
    this.listeners.clear();
  }

  receive(node: string, raw: Uint8Array): void {
    const port = this.ports.get(node);
    if (!port || raw.length < 14) return;
    let index = 0;
    let frame = raw.slice();
    if (port.networks.length > 1) {
      // Anything untagged comes from the trunk device itself, which belongs to no network.
      if (raw.length < 18 || raw[12] !== 0x81 || raw[13] !== 0x00) return;
      index = (((raw[14] & 0x0f) << 8) | raw[15]) - VLAN_BASE;
      frame = new Uint8Array(raw.length - 4);
      frame.set(raw.subarray(0, 12));
      frame.set(raw.subarray(16), 12);
    }
    const network = port.networks[index];
    if (network === undefined) return;

    this.macs.set(`${network} ${frame.subarray(6, 12).join('.')}`, node);
    for (const listener of this.listeners) listener({ time: Date.now(), network, node, bytes: frame.slice() });

    const multicast = (frame[0] & 1) === 1;
    const known = multicast ? undefined : this.macs.get(`${network} ${frame.subarray(0, 6).join('.')}`);
    for (const target of this.ports.values()) {
      if (target === port || (known !== undefined && target.node !== known)) continue;
      target.networks.forEach((id, i) => {
        if (id !== network) return;
        target.send(target.networks.length > 1 ? tag(frame, vlanOf(i)) : frame.slice());
      });
    }
  }
}

function tag(frame: Uint8Array, vlan: number): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(frame.length + 4);
  out.set(frame.subarray(0, 12));
  out.set([0x81, 0x00, vlan >> 8, vlan & 0xff], 12);
  out.set(frame.subarray(12), 16);
  return out;
}
