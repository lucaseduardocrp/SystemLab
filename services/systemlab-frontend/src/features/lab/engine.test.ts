import { describe, expect, it } from 'vitest';
import { frameMatches, getLab, runChecks, score, type ExecResult, type Frame, type LabCheck, type LabRuntime } from '@shared/lab';

const lab = getLab('build-your-first-network')!;
const text = { 'pt-BR': 'x', en: 'x' };
const base = { title: text, failure: text, weight: 10 };

/** Ethernet + IPv4 header with a destination port. */
function packet(protocol: number, src: number[], dst: number[], port: number, tag = false): Uint8Array {
  const link = [...new Array(12).fill(0), ...(tag ? [0x81, 0, 0, 5] : []), 8, 0];
  const header = [0x45, 0, 0, 24, 0, 0, 0, 0, 64, protocol, 0, 0, ...src, ...dst];
  return Uint8Array.from([...link, ...header, 0x9c, 0x40, port >> 8, port & 255]);
}

function fake(answer: (node: string, command: string) => ExecResult, frames: Uint8Array[] = []) {
  let listener: ((frame: Frame) => void) | null = null;
  const commands: string[] = [];
  const runtime = {
    exec: async (_id: string, node: string, command: string) => {
      commands.push(command);
      for (const bytes of frames) listener?.({ time: 0, network: 'lan', node, bytes });
      return answer(node, command);
    },
    onFrame: (_id: string, next: (frame: Frame) => void) => { listener = next; return () => { listener = null; }; },
  } as unknown as LabRuntime;
  return { runtime, commands, listening: () => listener !== null };
}

const run = async (check: LabCheck, answer: (node: string, command: string) => ExecResult, frames?: Uint8Array[]) =>
  (await runChecks(fake(answer, frames).runtime, 'env', lab, [check]))[0];
const exits = (exitCode: number, output = '') => () => ({ exitCode, output });

describe('assessment engine', () => {
  it('judges exec checks by exit code and patterns', async () => {
    const check: LabCheck = { ...base, id: 'a', kind: 'exec', node: 'web', run: 'true' };
    expect((await run(check, exits(0))).passed).toBe(true);
    expect((await run(check, exits(1))).passed).toBe(false);
    const matching: LabCheck = { ...check, outputMatches: '^ok$', outputExcludes: 'error' };
    expect((await run(matching, exits(1, 'first\nok\n'))).passed).toBe(true);
    expect((await run(matching, exits(0, 'ok\nerror'))).passed).toBe(false);
    expect((await run({ ...matching, exitCode: 0 }, exits(1, 'ok'))).passed).toBe(false);
  });

  it('judges files and quotes their paths', async () => {
    const check: LabCheck = { ...base, id: 'f', kind: 'file', node: 'web', path: "/tmp/it's", contains: 'key', mode: '600' };
    const guest = fake((_node, command) => ({ exitCode: 0, output: command.startsWith('stat') ? '600\n' : '' }));
    expect((await runChecks(guest.runtime, 'env', lab, [check]))[0].passed).toBe(true);
    expect(guest.commands[0]).toBe("test -e '/tmp/it'\\''s'");
    expect((await run({ ...check, exists: false }, exits(1))).passed).toBe(true);
    expect((await run(check, exits(1))).passed).toBe(false);
  });

  it('judges services in both directions', async () => {
    const check: LabCheck = { ...base, id: 's', kind: 'service', node: 'web', host: '10.0.10.20', port: 22, reachable: false };
    expect((await run(check, exits(1))).passed).toBe(true);
    expect((await run(check, exits(0))).passed).toBe(false);
  });

  it('observes traffic outside the guests and stops listening', async () => {
    const match = { protocol: 'tcp' as const, dstIp: '10.0.10.20', dstPort: 5432 };
    const check: LabCheck = { ...base, id: 't', kind: 'traffic', network: 'lan', match, stimulus: { node: 'web', run: 'nc' }, expect: 'seen' };
    const frame = packet(6, [10, 0, 10, 10], [10, 0, 10, 20], 5432);
    const guest = fake(exits(0), [frame]);
    expect((await runChecks(guest.runtime, 'env', lab, [check]))[0].passed).toBe(true);
    expect(guest.listening()).toBe(false);
    expect((await run(check, exits(0))).passed).toBe(false);
    expect((await run({ ...check, expect: 'absent' }, exits(0), [frame])).passed).toBe(false);
    expect(frameMatches(match, packet(6, [10, 0, 10, 10], [10, 0, 10, 20], 5432, true))).toBe(true);
    expect(frameMatches(match, packet(17, [10, 0, 10, 10], [10, 0, 10, 20], 5432))).toBe(false);
    expect(frameMatches(match, Uint8Array.of(1, 2, 3))).toBe(false);
  });

  it('recognises GRE tunnels without reading a port out of their header', () => {
    const tunnel = packet(47, [198, 51, 100, 1], [198, 51, 100, 2], 0x0800);
    expect(frameMatches({ protocol: 'gre', srcIp: '198.51.100.1', dstIp: '198.51.100.2' }, tunnel)).toBe(true);
    // The GRE protocol type sits where a port would be: it must not be mistaken for one.
    expect(frameMatches({ protocol: 'gre', dstPort: 0x0800 }, tunnel)).toBe(false);
    expect(frameMatches({ protocol: 'udp' }, tunnel)).toBe(false);
  });

  it('turns runtime failures into failed results', async () => {
    const check: LabCheck = { ...base, id: 'e', kind: 'exec', node: 'web', run: 'sleep 60' };
    const late = await run(check, () => { throw new Error('Command timed out on web.'); });
    expect(late).toMatchObject({ passed: false, error: 'timeout' });
    expect(await run({ ...check, node: 'ghost' }, exits(0))).toMatchObject({ passed: false, error: 'error' });
  });

  it('scores by weight, counting missing results as failed', () => {
    const checks = lab.missions.flatMap((mission) => mission.checks);
    const all = checks.map((check) => ({ checkId: check.id, passed: true, weight: check.weight, evidence: '' }));
    expect(score(all, lab)).toBe(100);
    expect(score([], lab)).toBe(0);
    const total = checks.reduce((sum, check) => sum + check.weight, 0);
    expect(score(all.slice(0, 1), lab)).toBe(Math.round((checks[0].weight / total) * 100));
  });
});
