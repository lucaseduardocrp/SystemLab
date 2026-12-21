// Decoding of Ethernet frames seen on the virtual switch, and export to the classic .pcap format.
import type { Frame } from '@shared/lab/runtime';

export interface DecodedFrame {
  src: string;
  dst: string;
  srcIp?: string;
  dstIp?: string;
  srcPort?: number;
  dstPort?: number;
  protocol: 'arp' | 'icmp' | 'tcp' | 'udp' | 'ipv6' | 'ipv4' | 'other';
  info: string;
}

const mac = (b: Uint8Array, at: number) => Array.from(b.subarray(at, at + 6), (v) => v.toString(16).padStart(2, '0')).join(':');
const ip = (b: Uint8Array, at: number) => `${b[at]}.${b[at + 1]}.${b[at + 2]}.${b[at + 3]}`;
const u16 = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1];
const TCP_FLAGS = [[0x02, 'SYN'], [0x10, 'ACK'], [0x01, 'FIN'], [0x04, 'RST'], [0x08, 'PSH']] as const;

export function decodeFrame(bytes: Uint8Array): DecodedFrame {
  if (bytes.length < 14) return { src: '', dst: '', protocol: 'other', info: `truncated frame (${bytes.length} bytes)` };
  const link = { src: mac(bytes, 6), dst: mac(bytes, 0) };
  const type = u16(bytes, 12);
  if (type === 0x0806 && bytes.length >= 42) {
    const srcIp = ip(bytes, 28);
    const dstIp = ip(bytes, 38);
    const info = u16(bytes, 20) === 1 ? `who has ${dstIp}? tell ${srcIp}` : `${srcIp} is at ${mac(bytes, 22)}`;
    return { src: srcIp, dst: dstIp, srcIp, dstIp, protocol: 'arp', info };
  }
  if (type === 0x86dd) return { ...link, protocol: 'ipv6', info: 'IPv6' };
  if (type !== 0x0800 || bytes.length < 34) return { ...link, protocol: 'other', info: `ethertype 0x${type.toString(16).padStart(4, '0')}` };

  const srcIp = ip(bytes, 26);
  const dstIp = ip(bytes, 30);
  const base = { src: srcIp, dst: dstIp, srcIp, dstIp };
  const protocol = bytes[23];
  const at = 14 + (bytes[14] & 0x0f) * 4;
  // Only the first fragment carries the transport header.
  const fragment = (u16(bytes, 20) & 0x1fff) !== 0;
  if (protocol === 1) {
    const kind = bytes[at];
    const info = fragment ? 'fragment' : kind === 8 ? 'echo request' : kind === 0 ? 'echo reply' : kind === 3 ? 'destination unreachable' : kind === 11 ? 'time exceeded' : `type ${kind}`;
    return { ...base, protocol: 'icmp', info };
  }
  if ((protocol === 6 || protocol === 17) && !fragment && bytes.length >= at + 4) {
    const srcPort = u16(bytes, at);
    const dstPort = u16(bytes, at + 2);
    const ports = `${srcPort} → ${dstPort}`;
    if (protocol === 17) return { ...base, srcPort, dstPort, protocol: 'udp', info: ports };
    const flags = TCP_FLAGS.filter(([bit]) => (bytes[at + 13] ?? 0) & bit).map(([, name]) => name).join(',');
    return { ...base, srcPort, dstPort, protocol: 'tcp', info: `${ports} [${flags}]` };
  }
  return { ...base, protocol: protocol === 6 ? 'tcp' : protocol === 17 ? 'udp' : 'ipv4', info: fragment ? 'fragment' : `IP protocol ${protocol}` };
}

export function describeFrame(frame: Frame): { src: string; dst: string; protocol: string; info: string } {
  const { src, dst, protocol, info } = decodeFrame(frame.bytes);
  return { src, dst, protocol, info };
}

export function framesToPcap(frames: readonly Frame[]): Uint8Array<ArrayBuffer> {
  const size = 24 + frames.reduce((total, frame) => total + 16 + frame.bytes.length, 0);
  const out = new Uint8Array(size);
  const view = new DataView(out.buffer);
  view.setUint32(0, 0xa1b2c3d4, true);
  view.setUint16(4, 2, true);
  view.setUint16(6, 4, true);
  view.setUint32(16, 65535, true);
  view.setUint32(20, 1, true); // LINKTYPE_ETHERNET
  let at = 24;
  for (const frame of frames) {
    view.setUint32(at, Math.floor(frame.time / 1000), true);
    view.setUint32(at + 4, Math.floor(frame.time % 1000) * 1000, true);
    view.setUint32(at + 8, frame.bytes.length, true);
    view.setUint32(at + 12, frame.bytes.length, true);
    out.set(frame.bytes, at + 16);
    at += 16 + frame.bytes.length;
  }
  return out;
}
