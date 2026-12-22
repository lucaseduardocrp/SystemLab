// Runs the declarative checks of a lab against a running environment. Every check only reads the machines' state.
import type { Frame, LabRuntime } from './runtime';
import type { CheckResult, FrameMatch, LabCheck, LabDefinition } from './types';

const CHECK_TIMEOUT_MS = 30_000;
/** Frames can still be in flight when the stimulus command returns. */
const TRAFFIC_GRACE_MS = 300;
const EVIDENCE_LIMIT = 2000;

/** Single-quoted shell word. */
const quote = (text: string) => `'${text.replaceAll("'", "'\\''")}'`;
const clip = (text: string) => (text.length > EVIDENCE_LIMIT ? `${text.slice(0, EVIDENCE_LIMIT)}…` : text);

const ip = (bytes: Uint8Array, at: number) => bytes.slice(at, at + 4).join('.');
const word = (bytes: Uint8Array, at: number) => (bytes[at] << 8) | bytes[at + 1];

/** Protocol, addresses and destination port of an Ethernet frame (optionally 802.1Q tagged). */
export function parseFrame(bytes: Uint8Array): FrameMatch | null {
  if (bytes.length < 14) return null;
  let type = word(bytes, 12);
  let start = 14;
  if (type === 0x8100 && bytes.length >= 18) { type = word(bytes, 16); start = 18; }
  if (type === 0x0806) return bytes.length >= start + 28 ? { protocol: 'arp', srcIp: ip(bytes, start + 14), dstIp: ip(bytes, start + 24) } : null;
  if (type !== 0x0800 || bytes.length < start + 20) return null;
  const payload = start + (bytes[start] & 0x0f) * 4;
  const number = bytes[start + 9];
  const protocol = number === 1 ? 'icmp' : number === 6 ? 'tcp' : number === 17 ? 'udp' : number === 47 ? 'gre' : null;
  if (!protocol) return null;
  // Only the first fragment carries the transport header.
  const first = (word(bytes, start + 6) & 0x1fff) === 0;
  const dstPort = (protocol === 'tcp' || protocol === 'udp') && first && bytes.length >= payload + 4 ? word(bytes, payload + 2) : undefined;
  return { protocol, srcIp: ip(bytes, start + 12), dstIp: ip(bytes, start + 16), dstPort };
}

export function frameMatches(match: FrameMatch, bytes: Uint8Array): boolean {
  const frame = parseFrame(bytes);
  if (!frame) return false;
  return frame.protocol === match.protocol
    && (match.srcIp === undefined || frame.srcIp === match.srcIp)
    && (match.dstIp === undefined || frame.dstIp === match.dstIp)
    && (match.dstPort === undefined || frame.dstPort === match.dstPort);
}

type Verdict = { passed: boolean; evidence: string };

async function evaluate(runtime: LabRuntime, environmentId: string, check: LabCheck): Promise<Verdict> {
  const exec = (node: string, command: string) => runtime.exec(environmentId, node, command, { timeoutMs: CHECK_TIMEOUT_MS });
  if (check.kind === 'exec') {
    const { exitCode, output } = await exec(check.node, check.run);
    // Without an expected code or pattern, success means exit code 0.
    const expectedCode = check.exitCode ?? (check.outputMatches || check.outputExcludes ? undefined : 0);
    const passed = (expectedCode === undefined || exitCode === expectedCode)
      && (!check.outputMatches || new RegExp(check.outputMatches, 'm').test(output))
      && (!check.outputExcludes || !new RegExp(check.outputExcludes, 'm').test(output));
    return { passed, evidence: `$ ${check.run}\n${output.trimEnd()}\n[exit ${exitCode}]` };
  }
  if (check.kind === 'file') {
    const path = quote(check.path);
    const present = (await exec(check.node, `test -e ${path}`)).exitCode === 0;
    if (check.exists === false) return { passed: !present, evidence: `${check.path}: ${present ? 'exists' : 'absent'}` };
    if (!present) return { passed: false, evidence: `${check.path}: absent` };
    const evidence = [`${check.path}: exists`];
    let passed = true;
    if (check.contains !== undefined) {
      const found = (await exec(check.node, `grep -qF -- ${quote(check.contains)} ${path}`)).exitCode === 0;
      evidence.push(`contains ${JSON.stringify(check.contains)}: ${found}`);
      passed &&= found;
    }
    if (check.mode !== undefined) {
      const mode = (await exec(check.node, `stat -c %a ${path}`)).output.trim();
      evidence.push(`mode ${mode}`);
      passed &&= parseInt(mode, 8) === parseInt(check.mode, 8);
    }
    return { passed, evidence: evidence.join('\n') };
  }
  if (check.kind === 'service') {
    const connected = (await exec(check.node, `nc -z -w 2 ${quote(check.host)} ${check.port} </dev/null`)).exitCode === 0;
    return { passed: connected === check.reachable, evidence: `${check.node} -> ${check.host}:${check.port}: ${connected ? 'connected' : 'no connection'}` };
  }
  let seen = 0;
  const unsubscribe = runtime.onFrame(environmentId, (frame: Frame) => {
    if (frame.network === check.network && frameMatches(check.match, frame.bytes)) seen += 1;
  });
  try {
    if (check.stimulus) await exec(check.stimulus.node, check.stimulus.run);
    await new Promise((resolve) => setTimeout(resolve, TRAFFIC_GRACE_MS));
  } finally {
    unsubscribe();
  }
  return { passed: check.expect === 'seen' ? seen > 0 : seen === 0, evidence: `${check.network}: ${seen} matching frame(s)` };
}

/** Runs the checks one at a time: the guests are slow and the stimuli of traffic checks must not overlap. */
export async function runChecks(runtime: LabRuntime, environmentId: string, lab: LabDefinition, checks: LabCheck[]): Promise<CheckResult[]> {
  const nodes = new Set(lab.nodes.map((node) => node.name));
  const results: CheckResult[] = [];
  for (const check of checks) {
    const base = { checkId: check.id, weight: check.weight };
    try {
      const node = check.kind === 'traffic' ? check.stimulus?.node : check.node;
      if (node !== undefined && !nodes.has(node)) throw new Error(`Unknown node ${node}.`);
      const verdict = await evaluate(runtime, environmentId, check);
      results.push({ ...base, passed: verdict.passed, evidence: clip(verdict.evidence) });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      results.push({ ...base, passed: false, evidence: clip(message), error: /tim(ed)?[ -]?out/i.test(message) ? 'timeout' : 'error' });
    }
  }
  return results;
}

/** 0–100: share of the lab's total check weight that passed. Checks without a result count as failed. */
export function score(results: CheckResult[], lab: LabDefinition): number {
  const passed = new Map(results.map((result) => [result.checkId, result.passed]));
  const checks = lab.missions.flatMap((mission) => mission.checks);
  const total = checks.reduce((sum, check) => sum + check.weight, 0);
  const earned = checks.reduce((sum, check) => sum + (passed.get(check.id) ? check.weight : 0), 0);
  return total ? Math.round((earned / total) * 100) : 0;
}
