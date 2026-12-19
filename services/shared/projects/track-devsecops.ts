import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

export const pipelineGate: ProjectScenario = {
  id: 'pipeline-gate',
  title: l('Gate do pipeline', 'Pipeline gate'),
  company: 'Ponte Segura',
  summary: l('A biblioteca que decide se o build passa com base nos achados dos scanners deixa passar falhas críticas e conta duplicatas. Corrija, adicione waivers com validade e políticas por ambiente.', 'The library that decides whether the build passes from scanner findings lets critical flaws through and counts duplicates. Fix it, add expiring waivers and per-environment policies.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `evaluate(findings, policy)` bloqueia pela severidade `failOn`, mas compara os nomes como texto (`critical` fica abaixo de `high`) e deixa builds críticos passarem. Além disso, o mesmo achado (mesmo `id` e `pkg`) reportado por dois scanners é contado duas vezes. A ordem é `low < medium < high < critical`; o mesmo id em pacotes diferentes são achados diferentes; se a mesma chave vier com severidades diferentes, vale a maior.', '**Bug.** `evaluate(findings, policy)` blocks by the `failOn` severity, but compares the names as text (`critical` ends up below `high`) and lets critical builds through. Also, the same finding (same `id` and `pkg`) reported by two scanners is counted twice. The order is `low < medium < high < critical`; the same id in different packages is a different finding; if the same key comes with different severities, the highest wins.'),
    extend: l('**Pedido.** Times precisam aceitar riscos temporariamente. `policy.waivers` é uma lista de `{ id, pkg?, expires }` (`YYYY-MM-DD`). `evaluate(findings, policy, today)` recebe a data de hoje como parâmetro (nunca leia o relógio). Um achado coberto por um waiver válido (`expires >= today`; sem `pkg` vale para todos os pacotes) sai de `blocking` e vai para `waived`. Waiver vencido não vale. Sem `today`, nenhum waiver vale.', '**Request.** Teams need to accept risks temporarily. `policy.waivers` is a list of `{ id, pkg?, expires }` (`YYYY-MM-DD`). `evaluate(findings, policy, today)` takes today date as a parameter (never read the clock). A finding covered by a valid waiver (`expires >= today`; with no `pkg` it covers every package) leaves `blocking` and goes to `waived`. An expired waiver does not apply. Without `today`, no waiver applies.'),
    twist: l('**Mudança.** Produção deve ser mais rígida que staging. `policy.environments` mapeia o nome do ambiente para a severidade mínima que bloqueia, e `evaluate(findings, policy, today, env)` usa esse valor no lugar de `failOn` (ambiente desconhecido ou ausente usa `failOn`). Crie também `summarize(findings)`, que devolve a contagem por severidade (`critical`, `high`, `medium`, `low`) mais `total`, já sem duplicatas.', '**Change.** Production must be stricter than staging. `policy.environments` maps the environment name to the minimum blocking severity, and `evaluate(findings, policy, today, env)` uses that value instead of `failOn` (an unknown or missing environment uses `failOn`). Also create `summarize(findings)`, which returns the count per severity (`critical`, `high`, `medium`, `low`) plus `total`, with duplicates already removed.'),
  },
  files: {
    'README.md': '# Ponte Segura · pipeline gate\n\nDecides whether a build may continue given the findings of the scanners (SCA, SAST, containers). All ids and packages in the tests are fictional.\n',
    'src/gate.ts': `export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Finding { id: string; pkg: string; severity: Severity }
export interface Policy { failOn: Severity }
export interface Verdict { pass: boolean; blocking: Finding[] }

export function evaluate(findings: Finding[], policy: Policy): Verdict {
  const blocking = findings.filter((finding) => finding.severity >= policy.failOn);
  return { pass: blocking.length === 0, blocking };
}
`,
    'tests/gate.test.ts': `import { evaluate } from '../src/gate';

const policy = { failOn: 'high' as const };

test('passes when nothing reaches the threshold', () => {
  const verdict = evaluate([{ id: 'CVE-1', pkg: 'left-pad', severity: 'medium' }], policy);
  expect(verdict.pass).toBe(true);
  expect(verdict.blocking).toEqual([]);
});

test('blocks a finding at the threshold', () => {
  const verdict = evaluate([{ id: 'CVE-2', pkg: 'lodash', severity: 'high' }], policy);
  expect(verdict.pass).toBe(false);
});

test('blocks a critical finding when the threshold is high', () => {
  const verdict = evaluate([{ id: 'CVE-3', pkg: 'openssl', severity: 'critical' }], policy);
  expect(verdict.pass).toBe(false);
  expect(verdict.blocking.length).toBe(1);
});

test('the same finding from two scanners counts once', () => {
  const finding = { id: 'CVE-4', pkg: 'zlib', severity: 'high' as const };
  const verdict = evaluate([finding, { ...finding }], policy);
  expect(verdict.blocking.length).toBe(1);
});

test('the same id in another package is another finding', () => {
  const verdict = evaluate([
    { id: 'CVE-5', pkg: 'a', severity: 'high' },
    { id: 'CVE-5', pkg: 'b', severity: 'high' },
  ], policy);
  expect(verdict.blocking.length).toBe(2);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { evaluate } from '../src/gate';

const finding = { id: 'CVE-9', pkg: 'express', severity: 'critical' as const };
const base = { failOn: 'high' as const };

test('a valid waiver moves the finding out of blocking', () => {
  const verdict = evaluate([finding], { ...base, waivers: [{ id: 'CVE-9', expires: '2026-03-01' }] }, '2026-02-01');
  expect(verdict.pass).toBe(true);
  expect(verdict.blocking).toEqual([]);
  expect(verdict.waived).toEqual([finding]);
});

test('an expired waiver does not apply', () => {
  const verdict = evaluate([finding], { ...base, waivers: [{ id: 'CVE-9', expires: '2026-01-31' }] }, '2026-02-01');
  expect(verdict.pass).toBe(false);
  expect(verdict.blocking).toEqual([finding]);
  expect(verdict.waived).toEqual([]);
});

test('a waiver with a package only covers that package', () => {
  const other = { id: 'CVE-9', pkg: 'koa', severity: 'critical' as const };
  const verdict = evaluate([finding, other], { ...base, waivers: [{ id: 'CVE-9', pkg: 'express', expires: '2026-03-01' }] }, '2026-02-01');
  expect(verdict.blocking).toEqual([other]);
  expect(verdict.waived).toEqual([finding]);
});

test('a waiver without a package covers every package', () => {
  const other = { id: 'CVE-9', pkg: 'koa', severity: 'critical' as const };
  const verdict = evaluate([finding, other], { ...base, waivers: [{ id: 'CVE-9', expires: '2026-03-01' }] }, '2026-02-01');
  expect(verdict.pass).toBe(true);
  expect(verdict.waived.length).toBe(2);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { evaluate, summarize } from '../src/gate';

const medium = { id: 'CVE-20', pkg: 'a', severity: 'medium' as const };
const policy = { failOn: 'high' as const, environments: { prod: 'medium' as const, staging: 'high' as const } };

test('prod is stricter than staging', () => {
  expect(evaluate([medium], policy, '2026-02-01', 'prod').pass).toBe(false);
  expect(evaluate([medium], policy, '2026-02-01', 'staging').pass).toBe(true);
});

test('an unknown or missing environment falls back to failOn', () => {
  expect(evaluate([medium], policy, '2026-02-01', 'qa').pass).toBe(true);
  expect(evaluate([medium], policy, '2026-02-01').pass).toBe(true);
});

test('summarize counts by severity without duplicates', () => {
  const findings = [
    { id: 'CVE-1', pkg: 'a', severity: 'critical' as const },
    { id: 'CVE-1', pkg: 'a', severity: 'critical' as const },
    { id: 'CVE-2', pkg: 'a', severity: 'low' as const },
    { id: 'CVE-3', pkg: 'b', severity: 'low' as const },
  ];
  expect(summarize(findings)).toEqual({ critical: 1, high: 0, medium: 0, low: 2, total: 3 });
});

test('summarize of nothing is all zeros', () => {
  expect(summarize([])).toEqual({ critical: 0, high: 0, medium: 0, low: 0, total: 0 });
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { evaluate, summarize } from '../src/gate';

const base = { failOn: 'high' as const };

test('a waiver is still valid on its expiry day', () => {
  const finding = { id: 'CVE-1', pkg: 'a', severity: 'high' as const };
  const verdict = evaluate([finding], { ...base, waivers: [{ id: 'CVE-1', expires: '2026-02-01' }] }, '2026-02-01');
  expect(verdict.pass).toBe(true);
});
test('without today no waiver applies', () => {
  const finding = { id: 'CVE-1', pkg: 'a', severity: 'high' as const };
  const verdict = evaluate([finding], { ...base, waivers: [{ id: 'CVE-1', expires: '2099-01-01' }] });
  expect(verdict.pass).toBe(false);
});
test('duplicates with different severities keep the highest', () => {
  const verdict = evaluate([
    { id: 'CVE-2', pkg: 'a', severity: 'medium' },
    { id: 'CVE-2', pkg: 'a', severity: 'critical' },
  ], base);
  expect(verdict.blocking).toEqual([{ id: 'CVE-2', pkg: 'a', severity: 'critical' }]);
  expect(summarize([
    { id: 'CVE-2', pkg: 'a', severity: 'medium' },
    { id: 'CVE-2', pkg: 'a', severity: 'critical' },
  ])).toEqual({ critical: 1, high: 0, medium: 0, low: 0, total: 1 });
});
test('a waived duplicate is reported once', () => {
  const finding = { id: 'CVE-3', pkg: 'a', severity: 'critical' as const };
  const verdict = evaluate([finding, finding], { ...base, waivers: [{ id: 'CVE-3', expires: '2026-12-31' }] }, '2026-06-01');
  expect(verdict.waived.length).toBe(1);
  expect(verdict.pass).toBe(true);
});
test('environments combine with waivers and low findings never block unless asked', () => {
  const policy = { failOn: 'critical' as const, environments: { prod: 'low' as const } };
  const low = { id: 'CVE-4', pkg: 'a', severity: 'low' as const };
  expect(evaluate([low], policy, '2026-06-01', 'prod').pass).toBe(false);
  expect(evaluate([low], policy, '2026-06-01', 'dev').pass).toBe(true);
  const waived = evaluate([low], { ...policy, waivers: [{ id: 'CVE-4', expires: '2026-06-01' }] }, '2026-06-01', 'prod');
  expect(waived.pass).toBe(true);
});
test('the summary is not affected by waivers', () => {
  expect(summarize([{ id: 'CVE-5', pkg: 'a', severity: 'high' }])).toEqual({ critical: 0, high: 1, medium: 0, low: 0, total: 1 });
});
`,
  },
  reference: {
    'src/gate.ts': `export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Finding { id: string; pkg: string; severity: Severity }
export interface Waiver { id: string; pkg?: string; expires: string }
export interface Policy {
  failOn: Severity;
  waivers?: Waiver[];
  environments?: Record<string, Severity>;
}
export interface Verdict { pass: boolean; blocking: Finding[]; waived: Finding[] }

const ORDER: Severity[] = ['low', 'medium', 'high', 'critical'];
const rank = (severity: Severity) => ORDER.indexOf(severity);

export function dedupe(findings: Finding[]): Finding[] {
  const byKey = new Map<string, Finding>();
  for (const finding of findings) {
    const key = finding.id + '|' + finding.pkg;
    const known = byKey.get(key);
    if (!known || rank(finding.severity) > rank(known.severity)) byKey.set(key, finding);
  }
  return Array.from(byKey.values());
}

export function evaluate(findings: Finding[], policy: Policy, today?: string, env?: string): Verdict {
  const threshold = (env && policy.environments && policy.environments[env]) || policy.failOn;
  const waivers = today ? (policy.waivers ?? []).filter((waiver) => waiver.expires >= today) : [];
  const blocking: Finding[] = [];
  const waived: Finding[] = [];
  for (const finding of dedupe(findings)) {
    if (rank(finding.severity) < rank(threshold)) continue;
    const covered = waivers.some((waiver) => waiver.id === finding.id && (waiver.pkg === undefined || waiver.pkg === finding.pkg));
    (covered ? waived : blocking).push(finding);
  }
  return { pass: blocking.length === 0, blocking, waived };
}

export function summarize(findings: Finding[]) {
  const summary = { critical: 0, high: 0, medium: 0, low: 0, total: 0 };
  for (const finding of dedupe(findings)) {
    summary[finding.severity] += 1;
    summary.total += 1;
  }
  return summary;
}
`,
  },
  questions: {
    orientation: l('Quando um gate deve quebrar o build e quando só avisar? Que sinais mostram que um scanner está gerando ruído demais?', 'When should a gate break the build and when only warn? What signs show a scanner is generating too much noise?'),
    fix: l('Por que comparar severidades como texto falha? Como você representaria a ordem para não depender de strings, e por que a chave de deduplicação inclui o pacote?', 'Why does comparing severities as text fail? How would you represent the order so you do not depend on strings, and why does the dedupe key include the package?'),
    extend: l('Por que `today` entra como parâmetro e não é lido do relógio? O que um waiver sem data de expiração causaria ao longo do tempo?', 'Why is `today` a parameter instead of read from the clock? What would a waiver with no expiry cause over time?'),
    twist: l('Por que produção deve ser mais rígida que staging, e que risco existe se um ambiente desconhecido cair no padrão frouxo? Qual o padrão mais seguro?', 'Why should production be stricter than staging, and what risk exists if an unknown environment falls back to a loose default? What is the safer default?'),
    debrief,
  },
};
