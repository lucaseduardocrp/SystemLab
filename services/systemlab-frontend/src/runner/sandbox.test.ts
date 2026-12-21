import { describe, expect, it } from 'vitest';
import { execute, type CasesResponse, type TestsResponse } from './sandbox';

const cases = async (code: string) => await execute({ type: 'cases', code, functionName: 'add', cases: [{ args: [1, 2], expected: 3 }] }) as CasesResponse;

describe('sandbox', () => {
  it('runs TypeScript cases and captures console output', async () => {
    const response = await cases('function add(a: number, b: number): number { console.log("adding", a); return a + b; }');
    expect(response.results[0]).toMatchObject({ passed: true, actual: 3, logs: ['adding 1'] });
  });

  it('reports wrong answers, exceptions, syntax errors and a missing function', async () => {
    expect((await cases('const add = (a, b) => a - b;')).results[0]).toMatchObject({ passed: false, actual: -1 });
    expect((await cases('function add() { throw new Error("boom"); }')).results[0].error).toBe('boom');
    expect((await cases('function add( {')).error).toBeTruthy();
    expect((await cases('const sum = 1;')).error).toContain('add');
  });

  it('ignores order when asked and does not let a solution change the case', async () => {
    const args = [[2, 1]];
    const response = await execute({ type: 'cases', code: 'function f(list) { return list.sort(); }', functionName: 'f', cases: [{ args, expected: [2, 1] }], unordered: true }) as CasesResponse;
    expect(response.results[0].passed).toBe(true);
    expect(args[0]).toEqual([2, 1]);
  });

  it('runs test files that import virtual modules', async () => {
    const response = await execute({
      type: 'tests',
      files: {
        'src/math.ts': 'export const double = (n: number) => n * 2;',
        'tests/math.test.ts': `
          import { double } from '../src/math';
          describe('double', () => {
            test('doubles', () => expect(double(2)).toBe(4));
            test('fails', async () => expect(double(2)).toEqual(5));
            test('throws', () => expect(() => { throw new Error('no'); }).toThrow('no'));
          });`,
      },
      tests: ['tests/math.test.ts'],
    });
    expect(response.results.map((result) => ['name' in result && result.name, result.passed])).toEqual([
      ['double › doubles', true], ['double › fails', false], ['double › throws', true],
    ]);
  });

  it('reports a test file that cannot be loaded', async () => {
    const response = await execute({ type: 'tests', files: { 'a.test.ts': "import x from './nope'; x();" }, tests: ['a.test.ts'] }) as TestsResponse;
    expect(response.results[0]).toMatchObject({ passed: false });
  });
});
