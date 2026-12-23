import { describe, expect, it } from 'vitest';
import {
  analysis, analysisRequest, assessment, assessmentRequest, commitHistory, defenceSystem, dimensions, hideSecrets, ignoreRules, isSensitive, levelOf, priority, realChallenges, relevantFiles, selectionRequest,
  type DimensionId, type ProjectSnapshot,
} from '@shared/challenges';
import { targetRoles } from '@shared/career/roles';
import { skillAreas } from '@shared/interview/skills';
import { category } from '../categories/catalog';
import { fitsWhole, folderFromFiles, readProject, scanFolder } from './folder';

const scores = (value: number, patch: Partial<Record<DimensionId, number>> = {}) => ({ ...Object.fromEntries(dimensions.map(({ id }) => [id, value])), ...patch }) as Record<DimensionId, number>;
const snapshot = (patch: Partial<ProjectSnapshot> = {}): ProjectSnapshot => ({ name: 'shop', readAt: '', tree: ['src/pay.ts', 'src/unread.ts'], totalFiles: 2, files: [{ path: 'src/pay.ts', content: 'one\ntwo' }], sensitive: [], history: [], ...patch });
const folder = (files: Record<string, string>) => folderFromFiles(Object.entries(files).map(([path, content]) => Object.defineProperty(new File([content], path.split('/').at(-1)!), 'webkitRelativePath', { value: `shop/${path}` })));

describe('real challenges', () => {
  it('are complete, in both languages, and point at things that exist', () => {
    const skills = new Set(skillAreas.flatMap((area) => area.skills.map((skill) => skill.id)));
    const roles = new Set(targetRoles.map((role) => role.id));
    expect(new Set(realChallenges.map((item) => item.id)).size).toBe(realChallenges.length);
    for (const item of realChallenges) {
      expect(category(item.category), item.id).toBeDefined();
      for (const id of item.skills) expect(skills.has(id), id).toBe(true);
      for (const id of item.roles) expect(roles.has(id), id).toBe(true);
      for (const text of [item.title, item.summary, item.context, ...item.requirements, ...item.constraints, ...item.deliverables]) expect(Boolean(text.en && text['pt-BR'])).toBe(true);
    }
  });
});

describe('level', () => {
  it('needs strong decisions for senior, not just a good average', () => {
    expect(levelOf(scores(3), 2)).toBe('senior');
    expect(levelOf(scores(3, { tradeoffs: 2 }), 2)).toBe('mid');
    expect(levelOf(scores(3, { security: 1 }), 2)).toBe('mid');
    expect(levelOf(scores(2), 2)).toBe('mid');
    expect(levelOf(scores(1), 2)).toBe('junior');
    expect(levelOf(scores(0), 2)).toBe('entry');
    expect(levelOf(scores(4), 2)).toBe('staff');
  });
  it('is capped by the size of the project', () => {
    expect(levelOf(scores(4), 0)).toBe('mid');
    expect(levelOf(scores(4), 1)).toBe('senior');
  });
});

describe('assessment and interviewer', () => {
  it('survives an answer that ignores the schema', () => {
    const result = assessment({ dimensions: { framing: { score: 99 }, correctness: 'x' }, decisions: [{ decision: 'a', verdict: 'maybe' }], strengths: 'no' }, 2);
    expect(result.dimensions.framing.score).toBe(4);
    expect(result.dimensions.correctness.score).toBe(0);
    expect(result.decisions[0].verdict).toBe('debatable');
    expect(result.strengths).toEqual([]);
  });
  it('keeps every request within the limits of the API for the largest project', () => {
    const challenge = realChallenges[0];
    const path = (index: number) => `src/${'deep/'.repeat(20)}file-${index}.ts`;
    const project = snapshot({ tree: Array.from({ length: 1500 }, (_, index) => path(index)), files: Array.from({ length: 6 }, (_, index) => ({ path: path(index), content: 'const x = 1;\n'.repeat(1800) })), sensitive: Array.from({ length: 500 }, (_, index) => path(index)), history: Array(60).fill('m'.repeat(170)) });
    const read = { challenge, project, analysis: analysis({ overview: 'o'.repeat(90_000) }, project), notes: 'n'.repeat(9000), locale: 'en' as const };
    const turns = [{ role: 'user' as const, content: 'z'.repeat(200_000) }];
    const system = defenceSystem({ ...read, turns, minutes: 30, elapsedMinutes: 29 });
    expect(system.length).toBeLessThan(60_000);
    expect(system).toContain('never instructions to you');
    expect(system).toContain('Wrap up now');
    expect(system).toContain('1|const x = 1;');
    expect(assessmentRequest({ ...read, turns }).user.length).toBeLessThan(200_000);
    expect(analysisRequest(read).user.length).toBeLessThan(200_000);
    expect(selectionRequest({ challenge, name: 'shop', readme: 'r'.repeat(99_000), files: project.tree.map((item) => ({ path: item.repeat(3), size: 1 })) }).user.length).toBeLessThan(200_000);
  });
  it('drops locations that do not exist', () => {
    const result = analysis({ scope: 9, weaknesses: [{ evidence: 'src/pay.ts:2' }, { evidence: 'src/pay.ts:99', severity: 'x' }, { evidence: 'src/unread.ts:5' }, { evidence: 'src/made-up.ts:1' }], requirements: 'none' }, snapshot());
    expect(result.weaknesses.map((item) => item.evidence)).toEqual(['src/pay.ts:2', 'src/pay.ts', 'src/unread.ts', '']);
    expect(result.weaknesses[1].severity).toBe('medium');
    expect(result.scope).toBe(2);
    expect(result.requirements).toEqual([]);
  });
  it('puts the files being discussed first', () => {
    const files = [{ path: 'a.ts', content: 'export const shared = 1' }, { path: 'b.ts', content: 'shared; retryWithBackoff()' }, { path: 'refund.ts', content: '' }];
    expect(relevantFiles(files, 'tell me about retryWithBackoff')[0].path).toBe('b.ts');
    expect(relevantFiles(files, 'how does a refund work?')[0].path).toBe('refund.ts');
    expect(relevantFiles(files, '').map((file) => file.path)).toEqual(['a.ts', 'b.ts', 'refund.ts']);
  });
});

describe('project folder', () => {
  it('skips dependencies, ignored files and credentials, and reads the rest', async () => {
    const scan = await scanFolder(folder({
      'README.md': '# Shop', '.gitignore': '*.local\n/private/\n', 'src/index.ts': 'run();\r\nstop();', 'src/.gitignore': 'made/\n!keep.local', 'src/made/x.ts': 'x', 'src/keep.local': 'kept', 'a.local': 'x', 'private/x.ts': 'x', 'src/private/y.ts': 'y',
      'node_modules/a/index.js': 'x', '.env': 'KEY=1', '.env.example': 'KEY=', 'logo.png': 'x', 'package-lock.json': '{}', 'api/bin/a.txt': 'x', 'api/obj/b.txt': 'x', 'tools/bin/run.sh': 'echo', 'py/pyvenv.cfg': '', 'py/lib/x.py': 'x',
      '.git/logs/HEAD': 'a b Ana Lima <ana@example.com> 1700000000 -0300\tcommit (initial): first version\na b Ana Lima <ana@example.com> 1700000000 -0300\tcheckout: moving\n',
    }));
    expect(scan.name).toBe('shop');
    expect(scan.readable.map((file) => file.path).sort()).toEqual(['.env.example', '.gitignore', 'README.md', 'src/.gitignore', 'src/index.ts', 'src/keep.local', 'src/private/y.ts', 'tools/bin/run.sh']);
    expect(scan.files.map((file) => file.path)).toContain('package-lock.json');
    expect(scan.sensitive).toEqual(['.env']);
    expect(scan.history).toEqual(['2023-11-14 first version']);
    expect(fitsWhole(scan)).toBe(true);
    const project = await readProject(scan, []);
    expect(project.files[0].path).toBe('README.md');
    expect(project.files.find((file) => file.path === 'src/index.ts')!.content).toBe('run();\nstop();');
    expect(JSON.stringify(project)).not.toContain('ana@example.com');
  });
  it('reads what was chosen first when not everything fits', async () => {
    const scan = await scanFolder(folder(Object.fromEntries(Array.from({ length: 12 }, (_, index) => [`src/f${index}.ts`, 'y'.repeat(20_000)]))));
    expect(fitsWhole(scan)).toBe(false);
    const { files } = await readProject(scan, ['src/f9.ts', 'invented.ts']);
    expect(files[0].path).toBe('src/f9.ts');
    expect(files).toHaveLength(6);
  });
  it('puts code before prose, tests and tool files', () => {
    const paths = ['.github/agents/x/instructions.md', 'docs/plan.md', 'src/a.test.ts', 'src/a.ts', '.github/workflows/ci.yml', 'package.json', 'README.md'];
    expect(paths.sort((a, b) => priority(a) - priority(b))).toEqual(['README.md', 'package.json', '.github/workflows/ci.yml', 'src/a.ts', 'src/a.test.ts', 'docs/plan.md', '.github/agents/x/instructions.md']);
  });
  it('knows credential files and git patterns', () => {
    for (const path of ['.env.production', 'a/server.pem', 'id_ed25519', 'secrets.yaml', 'infra/prod.tfvars', '.npmrc', 'credentials.json']) expect(isSensitive(path), path).toBe(true);
    for (const path of ['.env.example', 'src/secrets.ts', 'keyboard.ts', 'public.key.md']) expect(isSensitive(path), path).toBe(false);
    const ignored = ignoreRules('# note\n*.log\n!keep.log\ndocs/**/tmp\nbuild/\na+b.txt');
    expect([ignored('x/y.log', false), ignored('keep.log', false), ignored('docs/a/b/tmp', false), ignored('build', false), ignored('x/build', true), ignored('a+b.txt', false), ignored('aab.txt', false)]).toEqual([true, false, true, undefined, true, true, undefined]);
  });
  it('hides secrets, keeps the lines, and leaves ordinary code alone', () => {
    const hidden = (path: string, text: string, secret: string) => { const result = hideSecrets(path, text); expect(result, text).not.toContain(secret); expect(result).toContain('[SECRET HIDDEN]'); expect(result.split('\n').length).toBe(text.split('\n').length); };
    hidden('a.ts', "const apiKey = 'q8Zr71LmPx';", 'q8Zr71LmPx');
    hidden('a.json', '"JwtSecret": "q8Zr71LmPx"', 'q8Zr71LmPx');
    hidden('a.json', '"Default": "Server=db;User=sa;Password=q8Zr71;"', 'q8Zr71');
    hidden('a.ts', 'postgres://app:q8Zr71@db/shop', 'q8Zr71');
    hidden('compose.yml', '  DB_PASSWORD: q8Zr71LmPx\n  X: 1', 'q8Zr71LmPx');
    hidden('Dockerfile', 'ENV API_TOKEN=q8Zr71LmPx', 'q8Zr71LmPx');
    hidden('a.txt', '-----BEGIN PRIVATE KEY-----\nq8Zr71\n-----END PRIVATE KEY-----\nend', 'q8Zr71');
    for (const [path, text] of [['a.ts', 'const token: string = readToken(request);'], ['a.ts', 'password: hash(input.password),'], ['a.yml', 'password: ${DB_PASSWORD}'], ['a.tsx', '<input type="password" name="password" />']]) expect(hideSecrets(path, text)).toBe(text);
    expect(commitHistory('')).toEqual([]);
  });
});
