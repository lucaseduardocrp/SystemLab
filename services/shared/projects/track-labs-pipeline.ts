import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

/* ------------------------------------------------------------------ */
/* 1. SBOM gate                                                        */
/* ------------------------------------------------------------------ */

export const sbomGate: ProjectScenario = {
  id: 'sbom-gate',
  title: l('Gate de SBOM', 'SBOM gate'),
  company: 'Nuvem Aduaneira',
  summary: l('O gate que cruza o SBOM com os avisos de vulnerabilidade compara versões como texto e só entende `<X`. Corrija, suporte intervalos e dependências transitivas e adicione política de licenças com relatório de remediação.', 'The gate that crosses the SBOM with vulnerability advisories compares versions as text and only understands `<X`. Fix it, support ranges and transitive dependencies, and add a license policy with a remediation report.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `compareVersions(a, b)` compara texto, então `1.10.0` fica menor que `1.9.0` e `check` acusa componentes que já estão corrigidos. Versões são `X.Y.Z` numéricas (segmento ausente vale 0); a função devolve `-1`, `0` ou `1`. `check(components, advisories)` continua tratando `affected` como `<X` e devolve `{ pass, vulnerable }`, onde cada item tem `name`, `version` e `fixed`.', '**Bug.** `compareVersions(a, b)` compares text, so `1.10.0` ends up below `1.9.0` and `check` flags components that are already fixed. Versions are numeric `X.Y.Z` (a missing segment counts as 0); the function returns `-1`, `0` or `1`. `check(components, advisories)` keeps treating `affected` as `<X` and returns `{ pass, vulnerable }`, where each item has `name`, `version` and `fixed`.'),
    extend: l('**Pedido.** `affected` passa a aceitar vários comparadores separados por espaço, todos obrigatórios: `<`, `<=`, `>`, `>=`, `=` (ex.: `>=1.0.0 <1.4.0`, sem espaço dentro do comparador), além de `^X.Y.Z` (`>=X.Y.Z <(X+1).0.0`) e `~X.Y.Z` (`>=X.Y.Z <X.(Y+1).0`). Crie `isAffected(version, affected)`. `check(components, advisories, graph)` recebe um grafo `graph` de `"nome@versão"` para a lista de componentes dos quais ele depende; os `components` são as dependências diretas e o gate examina também as transitivas (sem repetir `nome@versão`, sem travar em ciclos). Cada item de `vulnerable` ganha `via`: o nome da dependência direta pela qual foi encontrado (a primeira, na ordem de `components`; a própria direta usa o próprio nome). Sem `graph`, só os diretos são examinados.', '**Request.** `affected` now accepts several space-separated comparators, all required: `<`, `<=`, `>`, `>=`, `=` (e.g. `>=1.0.0 <1.4.0`, no space inside a comparator), plus `^X.Y.Z` (`>=X.Y.Z <(X+1).0.0`) and `~X.Y.Z` (`>=X.Y.Z <X.(Y+1).0`). Create `isAffected(version, affected)`. `check(components, advisories, graph)` takes a `graph` from `"name@version"` to the list of components it depends on; `components` are the direct dependencies and the gate also examines the transitive ones (never repeating a `name@version`, never hanging on cycles). Each `vulnerable` item gains `via`: the name of the direct dependency through which it was found (the first one, in `components` order; a direct one uses its own name). Without `graph`, only direct ones are examined.'),
    twist: l('**Mudança.** Crie `report(components, advisories, graph, policy)` que devolve `{ pass, vulnerable, violations, warnings, remediation }`. `policy` é `{ distributed?, allow? }`. Para cada componente examinado (diretos e transitivos): sem `license` (ausente ou vazia) vira um aviso `{ name, version, reason: "unknown-license" }` e nada mais; com `distributed: true` a licença `GPL-3.0` gera violação `{ name, version, license, reason: "denied" }`; senão, se `allow` existe e não contém a licença, a violação tem `reason: "not-allowed"`. `pass` exige zero vulnerabilidades e zero violações (avisos não reprovam). `remediation` é um objeto `"nome@versão"` → a maior versão `fixed` entre os avisos que atingem aquele componente (a menor versão que corrige todos).', '**Change.** Create `report(components, advisories, graph, policy)` returning `{ pass, vulnerable, violations, warnings, remediation }`. `policy` is `{ distributed?, allow? }`. For each examined component (direct and transitive): no `license` (missing or empty) becomes a warning `{ name, version, reason: "unknown-license" }` and nothing else; with `distributed: true` the `GPL-3.0` license yields a violation `{ name, version, license, reason: "denied" }`; otherwise, if `allow` exists and does not contain the license, the violation has `reason: "not-allowed"`. `pass` requires zero vulnerabilities and zero violations (warnings do not fail). `remediation` is an object `"name@version"` → the highest `fixed` version among the advisories that hit that component (the lowest version that fixes all of them).'),
  },
  files: {
    'README.md': '# Nuvem Aduaneira · SBOM gate\n\nDecides whether a release may ship given its SBOM components and the vulnerability advisories. All packages are fictional.\n',
    'src/sbom.ts': `export interface Component { name: string; version: string; license?: string }
export interface Advisory { name: string; affected: string; fixed: string }
export interface Vulnerable { name: string; version: string; fixed: string }
export interface Verdict { pass: boolean; vulnerable: Vulnerable[] }

export function compareVersions(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function isAffected(version: string, affected: string): boolean {
  const limit = affected.replace('<', '');
  return compareVersions(version, limit) < 0;
}

export function check(components: Component[], advisories: Advisory[]): Verdict {
  const vulnerable: Vulnerable[] = [];
  for (const component of components) {
    for (const advisory of advisories) {
      if (advisory.name === component.name && isAffected(component.version, advisory.affected)) {
        vulnerable.push({ name: component.name, version: component.version, fixed: advisory.fixed });
      }
    }
  }
  return { pass: vulnerable.length === 0, vulnerable };
}
`,
    'tests/sbom.test.ts': `import { check, compareVersions } from '../src/sbom';

test('compares numeric segments, not text', () => {
  expect(compareVersions('1.10.0', '1.9.0')).toBe(1);
  expect(compareVersions('1.9.0', '1.10.0')).toBe(-1);
  expect(compareVersions('2.0.0', '2.0.0')).toBe(0);
});

test('a missing segment counts as zero', () => {
  expect(compareVersions('1.2', '1.2.0')).toBe(0);
});

test('1.10.0 is not older than 1.9.5', () => {
  const verdict = check([{ name: 'acme-http', version: '1.10.0', license: 'MIT' }], [{ name: 'acme-http', affected: '<1.9.5', fixed: '1.9.5' }]);
  expect(verdict.pass).toBe(true);
});

test('flags a version below the limit and reports the fix', () => {
  const verdict = check([{ name: 'acme-http', version: '1.2.0', license: 'MIT' }], [{ name: 'acme-http', affected: '<1.2.3', fixed: '1.2.3' }]);
  expect(verdict.pass).toBe(false);
  expect(verdict.vulnerable.length).toBe(1);
  expect(verdict.vulnerable[0].fixed).toBe('1.2.3');
});

test('the limit itself is already fixed', () => {
  const verdict = check([{ name: 'acme-http', version: '1.2.3' }], [{ name: 'acme-http', affected: '<1.2.3', fixed: '1.2.3' }]);
  expect(verdict.pass).toBe(true);
});

test('an advisory for another component is ignored', () => {
  const verdict = check([{ name: 'acme-log', version: '0.1.0' }], [{ name: 'acme-http', affected: '<9.0.0', fixed: '9.0.0' }]);
  expect(verdict.pass).toBe(true);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { check, isAffected } from '../src/sbom';

test('a compound range needs every comparator', () => {
  expect(isAffected('1.3.9', '>=1.0.0 <1.4.0')).toBe(true);
  expect(isAffected('1.4.0', '>=1.0.0 <1.4.0')).toBe(false);
  expect(isAffected('0.9.9', '>=1.0.0 <1.4.0')).toBe(false);
});

test('caret ranges stop at the next major', () => {
  expect(isAffected('1.9.0', '^1.2.3')).toBe(true);
  expect(isAffected('1.2.2', '^1.2.3')).toBe(false);
  expect(isAffected('2.0.0', '^1.2.3')).toBe(false);
});

test('tilde ranges stop at the next minor', () => {
  expect(isAffected('1.2.9', '~1.2.3')).toBe(true);
  expect(isAffected('1.3.0', '~1.2.3')).toBe(false);
});

test('finds a transitive component through the graph', () => {
  const root = { name: 'web-kit', version: '3.0.0', license: 'MIT' };
  const mid = { name: 'mid-lib', version: '1.0.0', license: 'MIT' };
  const deep = { name: 'tiny-parse', version: '0.9.0', license: 'MIT' };
  const graph = { 'web-kit@3.0.0': [mid], 'mid-lib@1.0.0': [deep] };
  const verdict = check([root], [{ name: 'tiny-parse', affected: '<1.0.0', fixed: '1.0.0' }], graph);
  expect(verdict.pass).toBe(false);
  expect(verdict.vulnerable.length).toBe(1);
  expect(verdict.vulnerable[0].via).toBe('web-kit');
});

test('cycles in the graph terminate', () => {
  const a = { name: 'a', version: '1.0.0' };
  const b = { name: 'b', version: '1.0.0' };
  const verdict = check([a], [], { 'a@1.0.0': [b], 'b@1.0.0': [a] });
  expect(verdict.pass).toBe(true);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { report } from '../src/sbom';

const c = (name: string, version: string, license?: string) => ({ name, version, license });

test('GPL-3.0 is denied only for distributed apps', () => {
  const components = [c('gpl-thing', '1.0.0', 'GPL-3.0')];
  const distributed = report(components, [], {}, { distributed: true });
  expect(distributed.pass).toBe(false);
  expect(distributed.violations).toEqual([{ name: 'gpl-thing', version: '1.0.0', license: 'GPL-3.0', reason: 'denied' }]);
  expect(report(components, [], {}, { distributed: false }).pass).toBe(true);
});

test('the allow-list rejects other licenses', () => {
  const result = report([c('a', '1.0.0', 'MIT'), c('b', '1.0.0', 'AGPL-3.0')], [], {}, { allow: ['MIT'] });
  expect(result.violations).toEqual([{ name: 'b', version: '1.0.0', license: 'AGPL-3.0', reason: 'not-allowed' }]);
});

test('an unknown license is a warning that does not fail', () => {
  const result = report([c('mystery', '2.0.0')], [], {}, { distributed: true, allow: ['MIT'] });
  expect(result.pass).toBe(true);
  expect(result.violations).toEqual([]);
  expect(result.warnings).toEqual([{ name: 'mystery', version: '2.0.0', reason: 'unknown-license' }]);
});

test('remediation is the lowest version that fixes every advisory', () => {
  const advisories = [
    { name: 'a', affected: '<1.2.0', fixed: '1.2.0' },
    { name: 'a', affected: '<1.10.0', fixed: '1.10.0' },
    { name: 'a', affected: '<1.9.0', fixed: '1.9.0' },
  ];
  const result = report([c('a', '1.0.0', 'MIT')], advisories, {}, {});
  expect(result.pass).toBe(false);
  expect(result.remediation['a@1.0.0']).toBe('1.10.0');
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { check, compareVersions, isAffected, report } from '../src/sbom';

const c = (name: string, version: string, license?: string) => ({ name, version, license });

test('operators <=, > and = work', () => {
  expect(isAffected('1.2.3', '<=1.2.3')).toBe(true);
  expect(isAffected('1.2.4', '<=1.2.3')).toBe(false);
  expect(isAffected('1.2.4', '>1.2.3')).toBe(true);
  expect(isAffected('1.2.3', '>1.2.3')).toBe(false);
  expect(isAffected('1.2.3', '=1.2.3')).toBe(true);
  expect(isAffected('1.2.4', '=1.2.3')).toBe(false);
});
test('caret and tilde accept the base version itself', () => {
  expect(isAffected('1.2.3', '^1.2.3')).toBe(true);
  expect(isAffected('1.2.3', '~1.2.3')).toBe(true);
  expect(isAffected('1.10.0', '^1.9.0')).toBe(true);
});
test('versions with two digits compare numerically in ranges', () => {
  expect(isAffected('1.10.0', '>=1.9.0 <1.11.0')).toBe(true);
  expect(compareVersions('10.0.0', '9.9.9')).toBe(1);
});
test('a component reached through two roots is reported once, via the first', () => {
  const shared = c('shared', '1.0.0', 'MIT');
  const a = c('root-a', '1.0.0', 'MIT');
  const b = c('root-b', '1.0.0', 'MIT');
  const graph = { 'root-a@1.0.0': [shared], 'root-b@1.0.0': [shared] };
  const verdict = check([a, b], [{ name: 'shared', affected: '<2.0.0', fixed: '2.0.0' }], graph);
  expect(verdict.vulnerable.length).toBe(1);
  expect(verdict.vulnerable[0].via).toBe('root-a');
});
test('a direct vulnerable component uses its own name as via', () => {
  const verdict = check([c('direct', '1.0.0')], [{ name: 'direct', affected: '<2.0.0', fixed: '2.0.0' }]);
  expect(verdict.vulnerable[0].via).toBe('direct');
});
test('licenses of transitive components are checked', () => {
  const graph = { 'app@1.0.0': [c('deep', '1.0.0', 'GPL-3.0')] };
  const result = report([c('app', '1.0.0', 'MIT')], [], graph, { distributed: true });
  expect(result.pass).toBe(false);
  expect(result.violations.length).toBe(1);
  expect(result.violations[0].name).toBe('deep');
});
test('denied wins over not-allowed and an empty license is unknown', () => {
  const result = report([c('x', '1.0.0', 'GPL-3.0'), c('y', '1.0.0', '')], [], {}, { distributed: true, allow: ['MIT'] });
  expect(result.violations.length).toBe(1);
  expect(result.violations[0].reason).toBe('denied');
  expect(result.warnings.length).toBe(1);
  expect(result.warnings[0].name).toBe('y');
});
test('without a policy only vulnerabilities fail the report', () => {
  const result = report([c('x', '1.0.0', 'GPL-3.0')], [], {}, {});
  expect(result.pass).toBe(true);
  expect(result.remediation).toEqual({});
});
`,
  },
  reference: {
    'src/sbom.ts': `export interface Component { name: string; version: string; license?: string }
export interface Advisory { name: string; affected: string; fixed: string }
export interface Vulnerable { name: string; version: string; fixed: string; via: string }
export interface Verdict { pass: boolean; vulnerable: Vulnerable[] }
export type Graph = Record<string, Component[]>;
export interface Policy { distributed?: boolean; allow?: string[] }

const parse = (version: string): number[] => {
  const parts = version.split('.').map((part) => Number(part) || 0);
  while (parts.length < 3) parts.push(0);
  return parts;
};

export function compareVersions(a: string, b: string): number {
  const x = parse(a);
  const y = parse(b);
  for (let i = 0; i < 3; i++) {
    if (x[i] !== y[i]) return x[i] < y[i] ? -1 : 1;
  }
  return 0;
}

function matches(version: string, token: string): boolean {
  if (token.startsWith('^')) {
    const base = token.slice(1);
    return compareVersions(version, base) >= 0 && compareVersions(version, (parse(base)[0] + 1) + '.0.0') < 0;
  }
  if (token.startsWith('~')) {
    const base = token.slice(1);
    const [major, minor] = parse(base);
    return compareVersions(version, base) >= 0 && compareVersions(version, major + '.' + (minor + 1) + '.0') < 0;
  }
  const found = /^(<=|>=|<|>|=)?(.+)$/.exec(token);
  const op = found && found[1] ? found[1] : '=';
  const cmp = compareVersions(version, found ? found[2] : token);
  if (op === '<') return cmp < 0;
  if (op === '<=') return cmp <= 0;
  if (op === '>') return cmp > 0;
  if (op === '>=') return cmp >= 0;
  return cmp === 0;
}

export function isAffected(version: string, affected: string): boolean {
  return affected.split(' ').filter(Boolean).every((token) => matches(version, token));
}

const keyOf = (component: Component) => component.name + '@' + component.version;

function resolve(components: Component[], graph: Graph): { component: Component; via: string }[] {
  const seen = new Set<string>();
  const out: { component: Component; via: string }[] = [];
  const visit = (component: Component, via: string) => {
    const key = keyOf(component);
    if (seen.has(key)) return;
    seen.add(key);
    out.push({ component, via });
    for (const child of graph[key] ?? []) visit(child, via);
  };
  for (const root of components) visit(root, root.name);
  return out;
}

export function check(components: Component[], advisories: Advisory[], graph: Graph = {}): Verdict {
  const vulnerable: Vulnerable[] = [];
  for (const { component, via } of resolve(components, graph)) {
    for (const advisory of advisories) {
      if (advisory.name === component.name && isAffected(component.version, advisory.affected)) {
        vulnerable.push({ name: component.name, version: component.version, fixed: advisory.fixed, via });
      }
    }
  }
  return { pass: vulnerable.length === 0, vulnerable };
}

export function report(components: Component[], advisories: Advisory[], graph: Graph = {}, policy: Policy = {}) {
  const { vulnerable } = check(components, advisories, graph);
  const violations: { name: string; version: string; license: string; reason: string }[] = [];
  const warnings: { name: string; version: string; reason: string }[] = [];
  for (const { component } of resolve(components, graph)) {
    const license = component.license;
    if (!license) {
      warnings.push({ name: component.name, version: component.version, reason: 'unknown-license' });
    } else if (policy.distributed && license === 'GPL-3.0') {
      violations.push({ name: component.name, version: component.version, license, reason: 'denied' });
    } else if (policy.allow && !policy.allow.includes(license)) {
      violations.push({ name: component.name, version: component.version, license, reason: 'not-allowed' });
    }
  }
  const remediation: Record<string, string> = {};
  for (const item of vulnerable) {
    const key = item.name + '@' + item.version;
    if (!remediation[key] || compareVersions(item.fixed, remediation[key]) > 0) remediation[key] = item.fixed;
  }
  return { pass: vulnerable.length === 0 && violations.length === 0, vulnerable, violations, warnings, remediation };
}
`,
  },
  questions: {
    orientation: l('O que um SBOM mostra que o `package.json` não mostra? Por que dependências transitivas importam tanto na prática?', 'What does an SBOM show that `package.json` does not? Why do transitive dependencies matter so much in practice?'),
    fix: l('Por que comparar versões como texto falha e como o SemVer define a ordem? Que casos (pré-lançamentos, build metadata) este comparador ainda não cobre?', 'Why does comparing versions as text fail, and how does SemVer define the order? Which cases (pre-releases, build metadata) does this comparator still not cover?'),
    extend: l('Qual a diferença prática entre `^` e `~`? Como você evita laços infinitos e relatórios duplicados quando o grafo tem ciclos e diamantes?', 'What is the practical difference between `^` and `~`? How do you avoid infinite loops and duplicate reports when the graph has cycles and diamonds?'),
    twist: l('Por que licença desconhecida deve ser aviso e não falha (ou o contrário)? Qual a menor versão que corrige tudo e por que olhar um aviso só não basta?', 'Why should an unknown license be a warning rather than a failure (or the opposite)? What is the lowest version that fixes everything, and why is looking at a single advisory not enough?'),
    debrief,
  },
};

/* ------------------------------------------------------------------ */
/* 2. Secret scanner                                                   */
/* ------------------------------------------------------------------ */

export const secretScanner: ProjectScenario = {
  id: 'secret-scanner',
  title: l('Scanner de segredos', 'Secret scanner'),
  company: 'Cofre Aberto',
  summary: l('O hook de pre-commit que procura segredos em linhas de diff erra o número da linha e só reconhece o formato `CHAVE=valor`. Corrija, detecte tokens de alta entropia e adicione allowlist e máscara no relatório.', 'The pre-commit hook that looks for secrets in diff lines gets the line number wrong and only recognises the `KEY=value` form. Fix it, detect high-entropy tokens and add an allowlist and masking in the report.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `scan(path, lines)` devolve achados `{ path, line, rule, match }`. Hoje o número da linha sai errado (deve ser 1-based: a primeira linha é 1) e a regra `generic-secret` só reconhece `API_KEY=valor`. Ela deve reconhecer também JSON (`"api_key": "valor"`) e atribuição com aspas (`password = \'valor\'`). A regra procura uma das palavras `api_key`/`api-key`/`apikey`, `secret`, `token`, `password` (sem diferenciar maiúsculas, também dentro de nomes como `client_secret`), seguida de `:` ou `=` e de um valor de 16+ caracteres `A-Z a-z 0-9 _ -`, com aspas opcionais; `match` é o valor. A regra `aws-access-key` (`AKIA` + 16 maiúsculas/dígitos) continua valendo, com `match` igual à chave inteira. No máximo um achado por regra por linha; um mesmo valor não é reportado duas vezes na linha (a primeira regra vence: `aws-access-key`, depois `generic-secret`).', '**Bug.** `scan(path, lines)` returns findings `{ path, line, rule, match }`. Today the line number is wrong (it must be 1-based: the first line is 1) and the `generic-secret` rule only recognises `API_KEY=value`. It must also recognise JSON (`"api_key": "value"`) and quoted assignment (`password = \'value\'`). The rule looks for one of `api_key`/`api-key`/`apikey`, `secret`, `token`, `password` (case-insensitive, also inside names such as `client_secret`), followed by `:` or `=` and a value of 16+ characters `A-Z a-z 0-9 _ -`, with optional quotes; `match` is the value. The `aws-access-key` rule (`AKIA` + 16 uppercase letters/digits) stays, with `match` equal to the whole key. At most one finding per rule per line; the same value is not reported twice on a line (the first rule wins: `aws-access-key`, then `generic-secret`).'),
    extend: l('**Pedido.** Segredos sem nome óbvio escapam. `scan(path, lines, options)` aceita `options.entropy = { threshold, minLength }`; sem essa opção nada muda. Com ela, cada *token* (sequência máxima de `A-Z a-z 0-9 + _ -`) com `length >= minLength` e entropia de Shannon (bits por caractere, `log2`) `>= threshold` vira um achado `rule: "high-entropy"` com `match` igual ao token, exceto se o token for um SHA de git (exatamente 40 hex, qualquer caixa) ou um UUID (`8-4-4-4-12` hex). Crie `entropy(text)`. Valores já reportados por outra regra na linha não se repetem; a ordem na linha é aws, generic, depois entropia.', '**Request.** Secrets with no obvious name slip through. `scan(path, lines, options)` accepts `options.entropy = { threshold, minLength }`; without it nothing changes. With it, each *token* (maximal run of `A-Z a-z 0-9 + _ -`) with `length >= minLength` and Shannon entropy (bits per character, `log2`) `>= threshold` becomes a finding with `rule: "high-entropy"` and `match` equal to the token, unless the token is a git SHA (exactly 40 hex, any case) or a UUID (`8-4-4-4-12` hex). Create `entropy(text)`. Values already reported by another rule on the line are not repeated; the order on a line is aws, generic, then entropy.'),
    twist: l('**Mudança.** Falsos positivos travam o time e o relatório vaza o segredo. `options.allowPaths` é uma lista de globs: `*` casa qualquer sequência sem `/`, `**` casa qualquer sequência inclusive `/`; um `path` que case algum glob não é escaneado (resultado `[]`). Uma linha que contenha `# pragma: allowlist` é ignorada (a contagem das linhas segue a posição real). Com `options.mask: true`, cada `match` sai mascarado: os 4 primeiros caracteres seguidos de `****` (se tiver 4 ou menos caracteres, só `****`). Crie `globMatch(glob, path)`.', '**Change.** False positives block the team and the report leaks the secret. `options.allowPaths` is a list of globs: `*` matches any run without `/`, `**` matches any run including `/`; a `path` that matches a glob is not scanned (result `[]`). A line containing `# pragma: allowlist` is skipped (line numbering still follows the real position). With `options.mask: true`, each `match` comes out masked: the first 4 characters followed by `****` (with 4 or fewer characters, just `****`). Create `globMatch(glob, path)`.'),
  },
  files: {
    'README.md': '# Cofre Aberto · secret scanner\n\nScans the added lines of a diff for committed secrets. Every secret in the tests is obviously fake.\n',
    'src/scanner.ts': `export interface Finding { path: string; line: number; rule: string; match: string }

const AWS = /AKIA[0-9A-Z]{16}/;
const GENERIC = /(api_key|secret|token|password)=([A-Za-z0-9]{16,})/i;

export function scan(path: string, lines: string[]): Finding[] {
  const findings: Finding[] = [];
  lines.forEach((text, index) => {
    const aws = text.match(AWS);
    if (aws) findings.push({ path, line: index, rule: 'aws-access-key', match: aws[0] });
    const generic = text.match(GENERIC);
    if (generic) findings.push({ path, line: index, rule: 'generic-secret', match: generic[2] });
  });
  return findings;
}
`,
    'tests/scanner.test.ts': `import { scan } from '../src/scanner';

test('finds an AWS-style key with a 1-based line number', () => {
  const findings = scan('src/a.ts', ['const x = 1;', 'const key = "AKIAFAKEFAKEFAKE1234";']);
  expect(findings.length).toBe(1);
  expect(findings[0].line).toBe(2);
  expect(findings[0].rule).toBe('aws-access-key');
  expect(findings[0].match).toBe('AKIAFAKEFAKEFAKE1234');
  expect(findings[0].path).toBe('src/a.ts');
});

test('finds the ENV form', () => {
  const findings = scan('.env', ['API_KEY=q8Fz1LmN4xVb7TcR2yHd']);
  expect(findings.length).toBe(1);
  expect(findings[0].line).toBe(1);
  expect(findings[0].match).toBe('q8Fz1LmN4xVb7TcR2yHd');
});

test('finds the JSON form', () => {
  const findings = scan('cfg.json', ['{', '  "api_key": "q8Fz1LmN4xVb7TcR2yHd"', '}']);
  expect(findings.length).toBe(1);
  expect(findings[0].line).toBe(2);
  expect(findings[0].rule).toBe('generic-secret');
  expect(findings[0].match).toBe('q8Fz1LmN4xVb7TcR2yHd');
});

test('finds a quoted assignment', () => {
  const findings = scan('a.py', ["password = 'Zr5tKp9WqLx2NvB8mHc4'"]);
  expect(findings.length).toBe(1);
  expect(findings[0].match).toBe('Zr5tKp9WqLx2NvB8mHc4');
});

test('short values and clean lines are not findings', () => {
  expect(scan('a.ts', ['const token = getToken();', 'secret = "short"', 'hello world'])).toEqual([]);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { entropy, scan } from '../src/scanner';

const options = { entropy: { threshold: 3.5, minLength: 20 } };

test('entropy measures bits per character', () => {
  expect(entropy('aaaa')).toBe(0);
  expect(entropy('abcdabcd')).toBe(2);
});

test('without the option there is no entropy rule', () => {
  expect(scan('a.ts', ['const v = "Zk3vQ9xLp2Wm7RtY4nBc8HdF";'])).toEqual([]);
});

test('flags a long high-entropy token', () => {
  const findings = scan('a.ts', ['const v = "Zk3vQ9xLp2Wm7RtY4nBc8HdF";'], options);
  expect(findings.length).toBe(1);
  expect(findings[0].rule).toBe('high-entropy');
  expect(findings[0].match).toBe('Zk3vQ9xLp2Wm7RtY4nBc8HdF');
});

test('ignores short tokens and low-entropy tokens', () => {
  expect(scan('a.ts', ['x = Zk3vQ9xLp2Wm7RtY', 'y = aaaaaaaaaaaaaaaaaaaaaaaa'], options)).toEqual([]);
});

test('ignores git SHAs and UUIDs', () => {
  const lines = ['commit 3f2a9c1d8e7b6a5f4c3d2e1f0a9b8c7d6e5f4a3b', 'id = 123e4567-e89b-12d3-a456-426614174000'];
  expect(scan('a.md', lines, options)).toEqual([]);
});

test('a value already reported by another rule is not repeated', () => {
  const findings = scan('.env', ['API_KEY=Zk3vQ9xLp2Wm7RtY4nBc8HdF'], options);
  expect(findings.length).toBe(1);
  expect(findings[0].rule).toBe('generic-secret');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { globMatch, scan } from '../src/scanner';

const line = ['const key = "AKIAFAKEFAKEFAKE1234";'];

test('single star does not cross directories, double star does', () => {
  expect(globMatch('docs/*.md', 'docs/a.md')).toBe(true);
  expect(globMatch('docs/*.md', 'docs/x/a.md')).toBe(false);
  expect(globMatch('docs/**', 'docs/x/y/a.md')).toBe(true);
  expect(globMatch('**/*.test.ts', 'src/deep/a.test.ts')).toBe(true);
});

test('an allowlisted path is not scanned', () => {
  expect(scan('fixtures/keys.txt', line, { allowPaths: ['fixtures/**'] })).toEqual([]);
  expect(scan('src/keys.txt', line, { allowPaths: ['fixtures/**'] }).length).toBe(1);
});

test('the inline pragma skips only that line', () => {
  const lines = ['const a = "AKIAFAKEFAKEFAKE1234"; # pragma: allowlist', 'const b = "AKIAFAKEFAKEFAKE5678";'];
  const findings = scan('a.ts', lines);
  expect(findings.length).toBe(1);
  expect(findings[0].line).toBe(2);
});

test('masking keeps only the first four characters', () => {
  const findings = scan('a.ts', line, { mask: true });
  expect(findings[0].match).toBe('AKIA****');
});

test('masking applies to every rule', () => {
  const findings = scan('.env', ['API_KEY=q8Fz1LmN4xVb7TcR2yHd'], { mask: true });
  expect(findings[0].match).toBe('q8Fz****');
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { entropy, globMatch, scan } from '../src/scanner';

test('entropy exactly at the threshold and length exactly at the minimum are flagged', () => {
  const token = 'abcdabcdabcdabcdabcd';
  const findings = scan('a.ts', ['v = ' + token], { entropy: { threshold: 2, minLength: 20 } });
  expect(findings.length).toBe(1);
  expect(findings[0].match).toBe(token);
  expect(scan('a.ts', ['v = ' + token], { entropy: { threshold: 2.01, minLength: 20 } })).toEqual([]);
  expect(scan('a.ts', ['v = ' + token], { entropy: { threshold: 2, minLength: 21 } })).toEqual([]);
});
test('an uppercase git SHA is ignored too', () => {
  const sha = '3F2A9C1D8E7B6A5F4C3D2E1F0A9B8C7D6E5F4A3B';
  expect(scan('a.md', ['rev ' + sha], { entropy: { threshold: 3, minLength: 20 } })).toEqual([]);
});
test('several high-entropy tokens on one line are all reported in order', () => {
  const lines = ['a=Zk3vQ9xLp2Wm7RtY4nBc8HdF b=Qw8ErTy5UiOp3AsDf9GhJk'];
  const findings = scan('a.ts', lines, { entropy: { threshold: 3.5, minLength: 20 } });
  expect(findings.map((finding) => finding.match)).toEqual(['Zk3vQ9xLp2Wm7RtY4nBc8HdF', 'Qw8ErTy5UiOp3AsDf9GhJk']);
});
test('aws, generic and entropy order on one line without repeats', () => {
  const lines = ['AKIAFAKEFAKEFAKE1234 token=q8Fz1LmN4xVb7TcR2yHd Zk3vQ9xLp2Wm7RtY4nBc8HdF'];
  const findings = scan('a.ts', lines, { entropy: { threshold: 3.5, minLength: 20 } });
  expect(findings.map((finding) => finding.rule)).toEqual(['aws-access-key', 'generic-secret', 'high-entropy']);
});
test('glob edge cases', () => {
  expect(globMatch('*.env', '.env')).toBe(true);
  expect(globMatch('*.env', 'cfg/prod.env')).toBe(false);
  expect(globMatch('**/prod.env', 'a/b/prod.env')).toBe(true);
  expect(globMatch('src/a.ts', 'src/a.ts')).toBe(true);
  expect(globMatch('src/a.ts', 'src/a.tsx')).toBe(false);
});
test('allowPaths accepts several globs', () => {
  const lines = ['API_KEY=q8Fz1LmN4xVb7TcR2yHd'];
  expect(scan('test/a.ts', lines, { allowPaths: ['docs/**', 'test/*'] })).toEqual([]);
});
test('the pragma works anywhere in the line and the numbering stays real', () => {
  const lines = ['ok', '# pragma: allowlist API_KEY=q8Fz1LmN4xVb7TcR2yHd', 'API_KEY=q8Fz1LmN4xVb7TcR2yHd'];
  const findings = scan('a.env', lines);
  expect(findings.length).toBe(1);
  expect(findings[0].line).toBe(3);
});
test('masking leaves short matches fully hidden and unmasked output intact', () => {
  const findings = scan('a.ts', ['const key = "AKIAFAKEFAKEFAKE1234";'], { mask: false });
  expect(findings[0].match).toBe('AKIAFAKEFAKEFAKE1234');
  const entropyMasked = scan('a.ts', ['v = Zk3vQ9xLp2Wm7RtY4nBc8HdF'], { mask: true, entropy: { threshold: 3.5, minLength: 20 } });
  expect(entropyMasked[0].match).toBe('Zk3v****');
});
test('the generic rule is case-insensitive and finds names inside names', () => {
  const findings = scan('a.env', ['CLIENT_SECRET: "q8Fz1LmN4xVb7TcR2yHd"']);
  expect(findings.length).toBe(1);
  expect(findings[0].match).toBe('q8Fz1LmN4xVb7TcR2yHd');
  expect(entropy('')).toBe(0);
});
`,
  },
  reference: {
    'src/scanner.ts': `export interface Finding { path: string; line: number; rule: string; match: string }
export interface Options {
  entropy?: { threshold: number; minLength: number };
  allowPaths?: string[];
  mask?: boolean;
}

const AWS = /AKIA[0-9A-Z]{16}/;
const GENERIC = /(api[_-]?key|secret|token|password)["']?[ ]*[:=][ ]*["']?([A-Za-z0-9_-]{16,})/i;
const SHA = /^[0-9a-f]{40}$/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function entropy(text: string): number {
  if (text.length === 0) return 0;
  const counts = new Map<string, number>();
  for (const ch of text.split('')) counts.set(ch, (counts.get(ch) ?? 0) + 1);
  let bits = 0;
  for (const n of Array.from(counts.values())) {
    const p = n / text.length;
    bits -= p * Math.log2(p);
  }
  return bits;
}

export function globMatch(glob: string, path: string): boolean {
  const go = (gi: number, pi: number): boolean => {
    if (gi === glob.length) return pi === path.length;
    if (glob[gi] === '*') {
      const double = glob[gi + 1] === '*';
      const next = gi + (double ? 2 : 1);
      for (let k = pi; k <= path.length; k++) {
        if (go(next, k)) return true;
        if (!double && path[k] === '/') break;
      }
      return false;
    }
    return pi < path.length && glob[gi] === path[pi] && go(gi + 1, pi + 1);
  };
  return go(0, 0);
}

const mask = (value: string) => (value.length <= 4 ? '****' : value.slice(0, 4) + '****');

export function scan(path: string, lines: string[], options: Options = {}): Finding[] {
  if ((options.allowPaths ?? []).some((glob) => globMatch(glob, path))) return [];
  const findings: Finding[] = [];
  lines.forEach((text, index) => {
    if (text.includes('# pragma: allowlist')) return;
    const seen = new Set<string>();
    const report = (rule: string, match: string) => {
      if (seen.has(match)) return;
      seen.add(match);
      findings.push({ path, line: index + 1, rule, match: options.mask ? mask(match) : match });
    };
    const aws = text.match(AWS);
    if (aws) report('aws-access-key', aws[0]);
    const generic = text.match(GENERIC);
    if (generic) report('generic-secret', generic[2]);
    if (options.entropy) {
      for (const token of text.split(/[^A-Za-z0-9+_-]+/)) {
        if (token.length < options.entropy.minLength || SHA.test(token) || UUID.test(token)) continue;
        if (entropy(token) >= options.entropy.threshold) report('high-entropy', token);
      }
    }
  });
  return findings;
}
`,
  },
  questions: {
    orientation: l('Por que segredos commitados continuam sendo um vetor tão comum, e por que removê-los do histórico não basta? O que deve acontecer com a credencial vazada?', 'Why are committed secrets still such a common vector, and why is removing them from history not enough? What should happen to the leaked credential?'),
    fix: l('Por que o número da linha 1-based importa para quem corrige o achado? Que formatos de segredo ainda escapariam das suas regexes?', 'Why does a 1-based line number matter to whoever fixes the finding? Which secret formats would still slip past your regexes?'),
    extend: l('Por que entropia sozinha gera falsos positivos e como o limiar e o tamanho mínimo equilibram isso? Que outros valores de alta entropia e inofensivos existem além de SHAs e UUIDs?', 'Why does entropy alone produce false positives and how do the threshold and minimum length balance that? What other harmless high-entropy values exist besides SHAs and UUIDs?'),
    twist: l('Qual o risco de uma allowlist ampla demais ou de um marcador inline que qualquer um pode colocar? Por que o relatório deve mascarar o segredo?', 'What is the risk of an allowlist that is too broad or an inline marker anyone can add? Why should the report mask the secret?'),
    debrief,
  },
};

/* ------------------------------------------------------------------ */
/* 3. Canary controller                                                */
/* ------------------------------------------------------------------ */

export const canaryController: ProjectScenario = {
  id: 'canary-controller',
  title: l('Controlador de canary', 'Canary controller'),
  company: 'Rota Gradual',
  summary: l('O controlador de entrega progressiva (5% → 25% → 50% → 100%) promove mesmo com a taxa de erro alta. Corrija a comparação, adicione latência e amostra mínima, e implemente rollback automático com cooldown e auditoria.', 'The progressive-delivery controller (5% → 25% → 50% → 100%) promotes even with a high error rate. Fix the comparison, add latency and a minimum sample, and implement automatic rollback with cooldown and an audit log.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `new CanaryController({ metrics, clock }, { maxErrorIncrease })` começa em `weight` 5. `evaluate()` lê `metrics.read("canary")` e `metrics.read("baseline")` (cada um `{ requests, errorPct, p95Ms }`, percentuais inteiros) e devolve `"promote"` (sobe para o próximo passo de `STEPS = [5, 25, 50, 100]`) ou `"hold"` (fica onde está). Hoje compara a taxa do canary com `maxErrorIncrease` como valor absoluto e com `>`. A regra correta: o canary é saudável só se `canary.errorPct - baseline.errorPct < maxErrorIncrease` (igual ou maior reprova). Em `weight` 100, `evaluate()` devolve `"complete"` sem ler métricas.', '**Bug.** `new CanaryController({ metrics, clock }, { maxErrorIncrease })` starts at `weight` 5. `evaluate()` reads `metrics.read("canary")` and `metrics.read("baseline")` (each `{ requests, errorPct, p95Ms }`, integer percentages) and returns `"promote"` (moves to the next step of `STEPS = [5, 25, 50, 100]`) or `"hold"` (stays where it is). Today it compares the canary rate with `maxErrorIncrease` as an absolute value and with `>`. The correct rule: the canary is healthy only if `canary.errorPct - baseline.errorPct < maxErrorIncrease` (equal or more fails). At `weight` 100, `evaluate()` returns `"complete"` without reading metrics.'),
    extend: l('**Pedido.** O `config` ganha `maxP95Ratio` e `minRequests`. Com `canary.requests < minRequests` (padrão 0) a decisão é `"wait"`: nada avança e nada reprova. Com `maxP95Ratio` definido, o canary também reprova se `canary.p95Ms > baseline.p95Ms * maxP95Ratio` (igual passa). O erro é verificado antes da latência.', '**Request.** `config` gains `maxP95Ratio` and `minRequests`. With `canary.requests < minRequests` (default 0) the decision is `"wait"`: nothing advances and nothing fails. With `maxP95Ratio` set, the canary also fails if `canary.p95Ms > baseline.p95Ms * maxP95Ratio` (equal passes). Errors are checked before latency.'),
    twist: l('**Mudança.** Duas avaliações reprovadas consecutivas disparam `"rollback"` (`weight` volta a 0; depois disso `evaluate()` devolve `"rolled-back"`). Uma avaliação saudável zera a sequência; `"wait"` não a altera. `config.cooldownMs` (padrão 0): `restart()` devolve `false` se não houve rollback ou se `clock.now() - momentoDoRollback < cooldownMs`; caso contrário volta ao passo 5%, zera tudo e devolve `true`. `controller.audit` é uma lista com uma entrada por chamada de `evaluate()`: `{ at: clock.now(), decision, weight, reason }`, com `weight` já depois da decisão e `reason` igual a `"error-rate"` ou `"latency"` em `hold`/`rollback`, `"min-samples"` em `wait` e `null` nos demais.', '**Change.** Two consecutive failing evaluations trigger `"rollback"` (`weight` goes back to 0; afterwards `evaluate()` returns `"rolled-back"`). A healthy evaluation resets the streak; `"wait"` does not change it. `config.cooldownMs` (default 0): `restart()` returns `false` if there was no rollback or if `clock.now() - rollbackTime < cooldownMs`; otherwise it goes back to the 5% step, resets everything and returns `true`. `controller.audit` is a list with one entry per `evaluate()` call: `{ at: clock.now(), decision, weight, reason }`, with `weight` already after the decision and `reason` equal to `"error-rate"` or `"latency"` on `hold`/`rollback`, `"min-samples"` on `wait` and `null` otherwise.'),
  },
  files: {
    'README.md': '# Rota Gradual · canary controller\n\nDecides whether a canary release advances, holds or rolls back. Metrics and the clock are injected, so nothing here reads real time.\n',
    'src/canary.ts': `export const STEPS = [5, 25, 50, 100];

export interface Snapshot { requests: number; errorPct: number; p95Ms: number }
export interface Deps {
  metrics: { read(group: 'canary' | 'baseline'): Snapshot };
  clock: { now(): number };
}
export interface Config { maxErrorIncrease: number }

export class CanaryController {
  private index = 0;
  private deps: Deps;
  private config: Config;

  constructor(deps: Deps, config: Config) {
    this.deps = deps;
    this.config = config;
  }

  get weight(): number {
    return STEPS[this.index];
  }

  evaluate(): 'promote' | 'hold' | 'complete' {
    if (this.weight === 100) return 'complete';
    const canary = this.deps.metrics.read('canary');
    if (canary.errorPct > this.config.maxErrorIncrease) return 'hold';
    this.index += 1;
    return 'promote';
  }
}
`,
    'tests/canary.test.ts': `import { CanaryController } from '../src/canary';

const setup = (canary: any, baseline: any) => {
  const data: any = { canary, baseline };
  const clock = { t: 0, now() { return this.t; } };
  const metrics = { read: (group: string) => data[group] };
  const controller = new CanaryController({ metrics, clock } as any, { maxErrorIncrease: 2 });
  return { data, clock, controller };
};
const snap = (errorPct: number, p95Ms = 100, requests = 1000) => ({ requests, errorPct, p95Ms });

test('starts at five percent', () => {
  expect(setup(snap(0), snap(0)).controller.weight).toBe(5);
});

test('a healthy canary walks every step and completes', () => {
  const { controller } = setup(snap(1), snap(1));
  expect(controller.evaluate()).toBe('promote');
  expect(controller.weight).toBe(25);
  expect(controller.evaluate()).toBe('promote');
  expect(controller.evaluate()).toBe('promote');
  expect(controller.weight).toBe(100);
  expect(controller.evaluate()).toBe('complete');
});

test('an error increase equal to the threshold holds', () => {
  const { controller } = setup(snap(3), snap(1));
  expect(controller.evaluate()).toBe('hold');
  expect(controller.weight).toBe(5);
});

test('the comparison is against the baseline, not absolute', () => {
  const { controller } = setup(snap(6), snap(5));
  expect(controller.evaluate()).toBe('promote');
});

test('a big increase holds', () => {
  const { controller } = setup(snap(10), snap(1));
  expect(controller.evaluate()).toBe('hold');
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { CanaryController } from '../src/canary';

const snap = (errorPct: number, p95Ms = 100, requests = 1000) => ({ requests, errorPct, p95Ms });
const make = (canary: any, baseline: any, config: any) => {
  const data: any = { canary, baseline };
  const clock = { now: () => 0 };
  return new CanaryController({ metrics: { read: (group: string) => data[group] }, clock } as any, { maxErrorIncrease: 2, ...config });
};

test('too few requests means wait, even when the numbers look terrible', () => {
  const controller = make(snap(50, 900, 10), snap(0), { minRequests: 100 });
  expect(controller.evaluate()).toBe('wait');
  expect(controller.weight).toBe(5);
});

test('exactly the minimum sample is enough to decide', () => {
  const controller = make(snap(0, 100, 100), snap(0), { minRequests: 100 });
  expect(controller.evaluate()).toBe('promote');
});

test('a latency regression above the ratio holds', () => {
  const controller = make(snap(0, 151), snap(0, 100), { maxP95Ratio: 1.5 });
  expect(controller.evaluate()).toBe('hold');
});

test('a latency exactly at the ratio passes', () => {
  const controller = make(snap(0, 150), snap(0, 100), { maxP95Ratio: 1.5 });
  expect(controller.evaluate()).toBe('promote');
});

test('without maxP95Ratio latency is ignored', () => {
  const controller = make(snap(0, 9999), snap(0, 100), {});
  expect(controller.evaluate()).toBe('promote');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { CanaryController } from '../src/canary';

const snap = (errorPct: number, requests = 1000) => ({ requests, errorPct, p95Ms: 100 });
const make = (config: any = {}) => {
  const data: any = { canary: snap(0), baseline: snap(0) };
  const clock = { t: 0, now() { return this.t; } };
  const controller = new CanaryController({ metrics: { read: (group: string) => data[group] }, clock } as any, { maxErrorIncrease: 2, ...config });
  return { data, clock, controller };
};

test('two consecutive failures roll back', () => {
  const { data, controller } = make();
  data.canary = snap(9);
  expect(controller.evaluate()).toBe('hold');
  expect(controller.evaluate()).toBe('rollback');
  expect(controller.weight).toBe(0);
  expect(controller.evaluate()).toBe('rolled-back');
});

test('a healthy evaluation resets the streak', () => {
  const { data, controller } = make();
  data.canary = snap(9);
  expect(controller.evaluate()).toBe('hold');
  data.canary = snap(0);
  expect(controller.evaluate()).toBe('promote');
  data.canary = snap(9);
  expect(controller.evaluate()).toBe('hold');
});

test('wait does not reset the streak', () => {
  const { data, controller } = make({ minRequests: 100 });
  data.canary = snap(9);
  expect(controller.evaluate()).toBe('hold');
  data.canary = snap(0, 5);
  expect(controller.evaluate()).toBe('wait');
  data.canary = snap(9);
  expect(controller.evaluate()).toBe('rollback');
});

test('restart waits for the cooldown', () => {
  const { data, clock, controller } = make({ cooldownMs: 1000 });
  expect(controller.restart()).toBe(false);
  data.canary = snap(9);
  clock.t = 100;
  controller.evaluate();
  controller.evaluate();
  clock.t = 1099;
  expect(controller.restart()).toBe(false);
  clock.t = 1100;
  expect(controller.restart()).toBe(true);
  expect(controller.weight).toBe(5);
});

test('the audit log records every evaluation', () => {
  const { data, clock, controller } = make();
  clock.t = 1000;
  controller.evaluate();
  data.canary = snap(9);
  clock.t = 2000;
  controller.evaluate();
  expect(controller.audit).toEqual([
    { at: 1000, decision: 'promote', weight: 25, reason: null },
    { at: 2000, decision: 'hold', weight: 25, reason: 'error-rate' },
  ]);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { CanaryController } from '../src/canary';

const make = (canary: any, baseline: any, config: any = {}) => {
  const data: any = { canary, baseline };
  const clock = { t: 0, now() { return this.t; } };
  const controller = new CanaryController({ metrics: { read: (group: string) => data[group] }, clock } as any, { maxErrorIncrease: 2, ...config });
  return { data, clock, controller };
};
const snap = (errorPct: number, p95Ms = 100, requests = 1000) => ({ requests, errorPct, p95Ms });

test('a negative difference is healthy', () => {
  expect(make(snap(0), snap(5)).controller.evaluate()).toBe('promote');
});
test('the error check wins over the latency check in the reason', () => {
  const { controller } = make(snap(9, 500), snap(0, 100), { maxP95Ratio: 1.5 });
  controller.evaluate();
  expect(controller.audit[0].reason).toBe('error-rate');
});
test('a latency failure is audited as latency and can roll back', () => {
  const { controller } = make(snap(0, 500), snap(0, 100), { maxP95Ratio: 1.5 });
  expect(controller.evaluate()).toBe('hold');
  expect(controller.evaluate()).toBe('rollback');
  expect(controller.audit.map((entry) => entry.reason)).toEqual(['latency', 'latency']);
  expect(controller.audit[1].weight).toBe(0);
});
test('wait is audited with min-samples and complete with a null reason', () => {
  const { data, controller } = make(snap(0, 100, 1), snap(0), { minRequests: 50 });
  expect(controller.evaluate()).toBe('wait');
  expect(controller.audit[0]).toEqual({ at: 0, decision: 'wait', weight: 5, reason: 'min-samples' });
  data.canary = snap(0);
  controller.evaluate();
  controller.evaluate();
  controller.evaluate();
  expect(controller.evaluate()).toBe('complete');
  expect(controller.audit[4]).toEqual({ at: 0, decision: 'complete', weight: 100, reason: null });
});
test('evaluating after a rollback is audited and does not read the metrics', () => {
  let reads = 0;
  const clock = { now: () => 7 };
  const metrics = { read: (group: string) => { reads += 1; return group === 'canary' ? snap(9) : snap(0); } };
  const controller = new CanaryController({ metrics, clock } as any, { maxErrorIncrease: 2 });
  controller.evaluate();
  controller.evaluate();
  const before = reads;
  expect(controller.evaluate()).toBe('rolled-back');
  expect(reads).toBe(before);
  expect(controller.audit[2]).toEqual({ at: 7, decision: 'rolled-back', weight: 0, reason: null });
});
test('restart resets the walk and the failure streak', () => {
  const { data, controller } = make(snap(9), snap(0));
  controller.evaluate();
  controller.evaluate();
  expect(controller.restart()).toBe(true);
  expect(controller.evaluate()).toBe('hold');
  data.canary = snap(0);
  expect(controller.evaluate()).toBe('promote');
  expect(controller.weight).toBe(25);
});
`,
  },
  reference: {
    'src/canary.ts': `export const STEPS = [5, 25, 50, 100];

export interface Snapshot { requests: number; errorPct: number; p95Ms: number }
export interface Deps {
  metrics: { read(group: 'canary' | 'baseline'): Snapshot };
  clock: { now(): number };
}
export interface Config { maxErrorIncrease: number; maxP95Ratio?: number; minRequests?: number; cooldownMs?: number }
export type Decision = 'promote' | 'hold' | 'wait' | 'rollback' | 'rolled-back' | 'complete';
export interface AuditEntry { at: number; decision: Decision; weight: number; reason: string | null }

export class CanaryController {
  audit: AuditEntry[] = [];
  private index = 0;
  private failures = 0;
  private rolledBackAt: number | null = null;
  private deps: Deps;
  private config: Config;

  constructor(deps: Deps, config: Config) {
    this.deps = deps;
    this.config = config;
  }

  get weight(): number {
    return this.rolledBackAt === null ? STEPS[this.index] : 0;
  }

  evaluate(): Decision {
    const at = this.deps.clock.now();
    const log = (decision: Decision, reason: string | null = null): Decision => {
      this.audit.push({ at, decision, weight: this.weight, reason });
      return decision;
    };
    if (this.rolledBackAt !== null) return log('rolled-back');
    if (this.weight === 100) return log('complete');
    const canary = this.deps.metrics.read('canary');
    const baseline = this.deps.metrics.read('baseline');
    if (canary.requests < (this.config.minRequests ?? 0)) return log('wait', 'min-samples');
    let reason: string | null = null;
    if (canary.errorPct - baseline.errorPct >= this.config.maxErrorIncrease) reason = 'error-rate';
    else if (this.config.maxP95Ratio !== undefined && canary.p95Ms > baseline.p95Ms * this.config.maxP95Ratio) reason = 'latency';
    if (reason === null) {
      this.failures = 0;
      this.index += 1;
      return log('promote');
    }
    this.failures += 1;
    if (this.failures >= 2) {
      this.rolledBackAt = at;
      return log('rollback', reason);
    }
    return log('hold', reason);
  }

  restart(): boolean {
    if (this.rolledBackAt === null) return false;
    if (this.deps.clock.now() - this.rolledBackAt < (this.config.cooldownMs ?? 0)) return false;
    this.rolledBackAt = null;
    this.index = 0;
    this.failures = 0;
    return true;
  }
}
`,
  },
  questions: {
    orientation: l('Por que um canary compara com o baseline em vez de usar um limite absoluto? Que sinais além de erro e latência você olharia antes de promover?', 'Why does a canary compare against the baseline instead of using an absolute limit? Which signals besides errors and latency would you look at before promoting?'),
    fix: l('Qual a diferença prática entre `>` e `>=` num limite de erro, e por que o ruído do baseline importa? Como o controlador se comporta se as métricas falharem ao ler?', 'What is the practical difference between `>` and `>=` on an error limit, and why does baseline noise matter? How should the controller behave if reading the metrics fails?'),
    extend: l('Por que decidir com poucas requisições é perigoso nos dois sentidos? Por que usar razão no p95 e não diferença absoluta?', 'Why is deciding with few requests dangerous in both directions? Why use a ratio on p95 rather than an absolute difference?'),
    twist: l('Por que exigir duas falhas seguidas antes do rollback e para que serve o cooldown? O que o log de auditoria precisa ter para uma revisão pós-incidente?', 'Why require two consecutive failures before rollback, and what is the cooldown for? What does the audit log need to support a post-incident review?'),
    debrief,
  },
};

/* ------------------------------------------------------------------ */
/* 4. IAM simulator                                                    */
/* ------------------------------------------------------------------ */

export const iamSimulator: ProjectScenario = {
  id: 'iam-simulator',
  title: l('Simulador de IAM', 'IAM simulator'),
  company: 'Chave Mestra Cloud',
  summary: l('O simulador de políticas estilo AWS só entende igualdade exata e deixa o último statement ganhar. Corrija os curingas, aplique Deny explícito e negação padrão e adicione Condition e permission boundary.', 'The AWS-style policy simulator only understands exact equality and lets the last statement win. Fix wildcards, apply explicit Deny and default deny, and add Condition and permission boundary.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `evaluate(policies, { action, resource })` devolve `{ allowed, decision }`. Uma política é `{ Statement: [{ Effect, Action, Resource }] }`, onde `Action` e `Resource` são texto ou lista. O casamento só aceita igualdade (e `*`), então `s3:Get*` e `arn:aws:s3:::bucket/*` não funcionam. Exporte `wildcardMatch(pattern, value)`: `*` casa qualquer sequência (inclusive `/` e `:`), `?` casa exatamente um caractere. Ações comparam sem diferenciar maiúsculas de minúsculas; recursos diferenciam. Um request é permitido se algum statement `Allow` casar ação e recurso.', '**Bug.** `evaluate(policies, { action, resource })` returns `{ allowed, decision }`. A policy is `{ Statement: [{ Effect, Action, Resource }] }`, where `Action` and `Resource` are a string or a list. Matching only accepts equality (and `*`), so `s3:Get*` and `arn:aws:s3:::bucket/*` do not work. Export `wildcardMatch(pattern, value)`: `*` matches any run (including `/` and `:`), `?` matches exactly one character. Actions compare case-insensitively; resources are case-sensitive. A request is allowed if some `Allow` statement matches action and resource.'),
    extend: l('**Pedido.** Hoje o último statement que casa vence. Regras: um `Deny` que case (em qualquer política) sempre vence; sem nenhum `Allow` casando é negado por padrão. `decision` passa a ser `"allow"`, `"explicit-deny"` ou `"implicit-deny"`, e `allowed` é `true` só em `"allow"`.', '**Request.** Today the last matching statement wins. Rules: a matching `Deny` (in any policy) always wins; with no matching `Allow` it is denied by default. `decision` becomes `"allow"`, `"explicit-deny"` or `"implicit-deny"`, and `allowed` is `true` only for `"allow"`.'),
    twist: l('**Mudança.** (1) Um statement pode ter `Condition: { Operador: { chave: valor | [valores] } }` avaliado contra `request.context` (objeto chave → valor; ausente vale `{}`). Operadores: `StringEquals` (igualdade exata), `IpAddress` (o IPv4 da chave está em algum CIDR `a.b.c.d/n`, ou IP simples = `/32`) e `Bool` (compara `true`/`false`, sem diferenciar caixa), ex.: `aws:SecureTransport`. Todos os operadores e todas as chaves precisam valer; uma lista de valores vale se algum casar; chave ausente do contexto ou operador desconhecido faz a condição falhar, e o statement (Allow ou Deny) simplesmente não se aplica. (2) `evaluate(policies, request, permissionBoundary)` aceita um terceiro argumento, uma lista de políticas: o acesso só é permitido se a identidade **e** o boundary permitirem; um `Deny` em qualquer um dos dois dá `"explicit-deny"`; qualquer outra falta de `Allow` dá `"implicit-deny"`.', '**Change.** (1) A statement may have `Condition: { Operator: { key: value | [values] } }` evaluated against `request.context` (object key → value; missing means `{}`). Operators: `StringEquals` (exact equality), `IpAddress` (the key IPv4 is inside some CIDR `a.b.c.d/n`, or a plain IP = `/32`) and `Bool` (compares `true`/`false`, case-insensitive), e.g. `aws:SecureTransport`. Every operator and every key must hold; a list of values holds if any matches; a key missing from the context or an unknown operator makes the condition fail, and the statement (Allow or Deny) simply does not apply. (2) `evaluate(policies, request, permissionBoundary)` takes a third argument, a list of policies: access is allowed only if the identity **and** the boundary allow; a `Deny` in either gives `"explicit-deny"`; any other lack of `Allow` gives `"implicit-deny"`.'),
  },
  files: {
    'README.md': '# Chave Mestra Cloud · IAM simulator\n\nAnswers "may this principal do this?" for AWS-style policy documents. All accounts and buckets are fictional.\n',
    'src/iam.ts': `export interface Statement { Effect: 'Allow' | 'Deny'; Action: string | string[]; Resource: string | string[] }
export interface Policy { Statement: Statement[] }
export interface Request { action: string; resource: string }
export interface Result { allowed: boolean; decision: 'allow' | 'explicit-deny' | 'implicit-deny' }

const toArray = (value: string | string[]) => (Array.isArray(value) ? value : [value]);

export function wildcardMatch(pattern: string, value: string): boolean {
  return pattern === value || pattern === '*';
}

export function evaluate(policies: Policy[], request: Request): Result {
  let allowed = false;
  for (const policy of policies) {
    for (const statement of policy.Statement) {
      const actionMatches = toArray(statement.Action).some((pattern) => wildcardMatch(pattern, request.action));
      const resourceMatches = toArray(statement.Resource).some((pattern) => wildcardMatch(pattern, request.resource));
      if (actionMatches && resourceMatches) allowed = statement.Effect === 'Allow';
    }
  }
  return { allowed, decision: allowed ? 'allow' : 'implicit-deny' };
}
`,
    'tests/iam.test.ts': `import { evaluate, wildcardMatch } from '../src/iam';

const allow = (Action: string | string[], Resource: string | string[]) => ({ Statement: [{ Effect: 'Allow' as const, Action, Resource }] });

test('star matches a prefix on actions', () => {
  expect(wildcardMatch('s3:Get*', 's3:GetObject')).toBe(true);
  expect(wildcardMatch('s3:Get*', 's3:PutObject')).toBe(false);
});

test('star on a resource crosses slashes', () => {
  expect(wildcardMatch('arn:aws:s3:::bucket/*', 'arn:aws:s3:::bucket/a/b.txt')).toBe(true);
  expect(wildcardMatch('arn:aws:s3:::bucket/*', 'arn:aws:s3:::other/a')).toBe(false);
});

test('question mark matches exactly one character', () => {
  expect(wildcardMatch('ab?d', 'abcd')).toBe(true);
  expect(wildcardMatch('ab?d', 'abd')).toBe(false);
});

test('a wildcard allow lets the request through', () => {
  const policies = [allow('s3:Get*', 'arn:aws:s3:::bucket/*')];
  expect(evaluate(policies, { action: 's3:GetObject', resource: 'arn:aws:s3:::bucket/a/b.txt' }).allowed).toBe(true);
  expect(evaluate(policies, { action: 's3:DeleteObject', resource: 'arn:aws:s3:::bucket/a' }).allowed).toBe(false);
  expect(evaluate(policies, { action: 's3:GetObject', resource: 'arn:aws:s3:::other/a' }).allowed).toBe(false);
});

test('actions ignore case but resources do not', () => {
  const policies = [allow('s3:GetObject', 'arn:aws:s3:::Bucket/*')];
  expect(evaluate(policies, { action: 'S3:getobject', resource: 'arn:aws:s3:::Bucket/x' }).allowed).toBe(true);
  expect(evaluate(policies, { action: 's3:GetObject', resource: 'arn:aws:s3:::bucket/x' }).allowed).toBe(false);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { evaluate } from '../src/iam';

const statement = (Effect: 'Allow' | 'Deny', Action: string, Resource: string) => ({ Effect, Action, Resource });
const request = { action: 's3:GetObject', resource: 'arn:aws:s3:::bucket/secret.txt' };

test('an explicit deny beats an allow listed after it', () => {
  const policies = [{ Statement: [statement('Deny', 's3:*', 'arn:aws:s3:::bucket/secret*'), statement('Allow', 's3:*', '*')] }];
  const result = evaluate(policies, request);
  expect(result.allowed).toBe(false);
  expect(result.decision).toBe('explicit-deny');
});

test('a deny in another policy also wins', () => {
  const policies = [
    { Statement: [statement('Allow', 's3:*', '*')] },
    { Statement: [statement('Deny', 's3:GetObject', '*')] },
  ];
  expect(evaluate(policies, request).decision).toBe('explicit-deny');
});

test('no policies means an implicit deny', () => {
  const result = evaluate([], request);
  expect(result.allowed).toBe(false);
  expect(result.decision).toBe('implicit-deny');
});

test('a deny that does not match changes nothing', () => {
  const policies = [{ Statement: [statement('Deny', 's3:Put*', '*'), statement('Allow', 's3:Get*', '*')] }];
  const result = evaluate(policies, request);
  expect(result.allowed).toBe(true);
  expect(result.decision).toBe('allow');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { evaluate } from '../src/iam';

const request = { action: 's3:GetObject', resource: 'arn:aws:s3:::bucket/a' };
const withCondition = (Condition: any, Effect: 'Allow' | 'Deny' = 'Allow') => [{ Statement: [{ Effect, Action: 's3:*', Resource: '*', Condition }] }];

test('StringEquals needs the exact value', () => {
  const policies = withCondition({ StringEquals: { 'aws:username': 'alice' } });
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'alice' } }).allowed).toBe(true);
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'Alice' } }).allowed).toBe(false);
  expect(evaluate(policies, request).allowed).toBe(false);
});

test('IpAddress checks the CIDR', () => {
  const policies = withCondition({ IpAddress: { 'aws:SourceIp': '10.0.0.0/8' } });
  expect(evaluate(policies, { ...request, context: { 'aws:SourceIp': '10.20.30.40' } }).allowed).toBe(true);
  expect(evaluate(policies, { ...request, context: { 'aws:SourceIp': '11.0.0.1' } }).allowed).toBe(false);
});

test('Bool compares true and false', () => {
  const policies = withCondition({ Bool: { 'aws:SecureTransport': 'true' } });
  expect(evaluate(policies, { ...request, context: { 'aws:SecureTransport': true } }).allowed).toBe(true);
  expect(evaluate(policies, { ...request, context: { 'aws:SecureTransport': false } }).allowed).toBe(false);
});

test('a deny conditioned on insecure transport blocks only insecure requests', () => {
  const policies = [
    { Statement: [{ Effect: 'Allow' as const, Action: 's3:*', Resource: '*' }] },
    { Statement: [{ Effect: 'Deny' as const, Action: 's3:*', Resource: '*', Condition: { Bool: { 'aws:SecureTransport': 'false' } } }] },
  ];
  expect(evaluate(policies, { ...request, context: { 'aws:SecureTransport': false } }).decision).toBe('explicit-deny');
  expect(evaluate(policies, { ...request, context: { 'aws:SecureTransport': true } }).decision).toBe('allow');
});

test('the permission boundary intersects with the identity policy', () => {
  const identity = [{ Statement: [{ Effect: 'Allow' as const, Action: 's3:*', Resource: '*' }] }];
  const boundary = [{ Statement: [{ Effect: 'Allow' as const, Action: 's3:Get*', Resource: '*' }] }];
  expect(evaluate(identity, request, boundary).allowed).toBe(true);
  const put = { action: 's3:PutObject', resource: 'arn:aws:s3:::bucket/a' };
  expect(evaluate(identity, put, boundary).decision).toBe('implicit-deny');
  expect(evaluate(identity, put).allowed).toBe(true);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { evaluate, wildcardMatch } from '../src/iam';

const request = { action: 's3:GetObject', resource: 'arn:aws:s3:::bucket/a' };
const policy = (Effect: 'Allow' | 'Deny', Condition?: any, Action: string | string[] = 's3:*', Resource: string | string[] = '*') => [{ Statement: [{ Effect, Action, Resource, Condition }] }];

test('wildcards in the middle and at both ends', () => {
  expect(wildcardMatch('*Object', 's3:GetObject')).toBe(true);
  expect(wildcardMatch('s3:*Object*', 's3:GetObjectAcl')).toBe(true);
  expect(wildcardMatch('a*b*c', 'axxbyyc')).toBe(true);
  expect(wildcardMatch('a*b*c', 'axxbyy')).toBe(false);
  expect(wildcardMatch('*', '')).toBe(true);
  expect(wildcardMatch('', '')).toBe(true);
});
test('lists of actions and resources are alternatives', () => {
  const policies = policy('Allow', undefined, ['sqs:Send*', 's3:Get*'], ['arn:aws:s3:::a/*', 'arn:aws:s3:::bucket/*']);
  expect(evaluate(policies, request).allowed).toBe(true);
});
test('a Deny on a different resource does not block', () => {
  const policies = [...policy('Allow'), ...policy('Deny', undefined, 's3:*', 'arn:aws:s3:::other/*')];
  expect(evaluate(policies, request).decision).toBe('allow');
});
test('CIDR edge cases: /32, /0, /16 and plain IPs', () => {
  const ip = (cidr: string, source: string) => evaluate(policy('Allow', { IpAddress: { 'aws:SourceIp': cidr } }), { ...request, context: { 'aws:SourceIp': source } }).allowed;
  expect(ip('192.168.1.5/32', '192.168.1.5')).toBe(true);
  expect(ip('192.168.1.5/32', '192.168.1.6')).toBe(false);
  expect(ip('0.0.0.0/0', '8.8.8.8')).toBe(true);
  expect(ip('172.16.0.0/16', '172.16.255.255')).toBe(true);
  expect(ip('172.16.0.0/16', '172.17.0.0')).toBe(false);
  expect(ip('203.0.113.9', '203.0.113.9')).toBe(true);
  expect(ip('203.0.113.9', '203.0.113.10')).toBe(false);
});
test('a list of values is an OR, several operators are an AND', () => {
  const condition = { StringEquals: { 'aws:username': ['alice', 'bob'] }, Bool: { 'aws:SecureTransport': 'true' } };
  const policies = policy('Allow', condition);
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'bob', 'aws:SecureTransport': true } }).allowed).toBe(true);
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'carol', 'aws:SecureTransport': true } }).allowed).toBe(false);
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'bob', 'aws:SecureTransport': false } }).allowed).toBe(false);
});
test('an unknown operator makes the statement not apply', () => {
  expect(evaluate(policy('Allow', { NumericLessThan: { 'aws:MultiFactorAuthAge': '300' } }), { ...request, context: { 'aws:MultiFactorAuthAge': '10' } }).allowed).toBe(false);
  const policies = [...policy('Allow'), ...policy('Deny', { Weird: { a: 'b' } })];
  expect(evaluate(policies, { ...request, context: { a: 'b' } }).decision).toBe('allow');
});
test('a missing context key makes a Deny not apply', () => {
  const policies = [...policy('Allow'), ...policy('Deny', { StringEquals: { 'aws:username': 'mallory' } })];
  expect(evaluate(policies, request).decision).toBe('allow');
  expect(evaluate(policies, { ...request, context: { 'aws:username': 'mallory' } }).decision).toBe('explicit-deny');
});
test('a Deny in the boundary wins, and an empty boundary allows nothing', () => {
  const identity = policy('Allow');
  expect(evaluate(identity, request, policy('Deny')).decision).toBe('explicit-deny');
  expect(evaluate(identity, request, []).decision).toBe('implicit-deny');
  expect(evaluate([], request, policy('Allow')).decision).toBe('implicit-deny');
  expect(evaluate(policy('Deny'), request, policy('Allow')).decision).toBe('explicit-deny');
});
`,
  },
  reference: {
    'src/iam.ts': `export interface Statement {
  Effect: 'Allow' | 'Deny';
  Action: string | string[];
  Resource: string | string[];
  Condition?: Record<string, Record<string, any>>;
}
export interface Policy { Statement: Statement[] }
export interface Request { action: string; resource: string; context?: Record<string, string | boolean | number> }
export interface Result { allowed: boolean; decision: 'allow' | 'explicit-deny' | 'implicit-deny' }

const toArray = (value: any): any[] => (Array.isArray(value) ? value : [value]);

export function wildcardMatch(pattern: string, value: string): boolean {
  let p = 0;
  let v = 0;
  let star = -1;
  let mark = 0;
  while (v < value.length) {
    if (p < pattern.length && (pattern[p] === '?' || pattern[p] === value[v])) {
      p++;
      v++;
    } else if (p < pattern.length && pattern[p] === '*') {
      star = p++;
      mark = v;
    } else if (star !== -1) {
      p = star + 1;
      v = ++mark;
    } else {
      return false;
    }
  }
  while (p < pattern.length && pattern[p] === '*') p++;
  return p === pattern.length;
}

function ipToNumber(ip: string): number | null {
  const parts = ip.split('.');
  if (parts.length !== 4) return null;
  let n = 0;
  for (const part of parts) {
    const x = Number(part);
    if (part === '' || !Number.isInteger(x) || x < 0 || x > 255) return null;
    n = n * 256 + x;
  }
  return n;
}

function inCidr(ip: string, cidr: string): boolean {
  const [net, bits] = cidr.split('/');
  const size = Math.pow(2, 32 - (bits === undefined ? 32 : Number(bits)));
  const a = ipToNumber(ip);
  const b = ipToNumber(net);
  return a !== null && b !== null && Math.floor(a / size) === Math.floor(b / size);
}

function conditionHolds(condition: Record<string, Record<string, any>>, context: Record<string, any>): boolean {
  for (const operator of Object.keys(condition)) {
    const checks = condition[operator];
    for (const key of Object.keys(checks)) {
      if (!(key in context)) return false;
      const actual = String(context[key]);
      const expected = toArray(checks[key]).map(String);
      let ok: boolean;
      if (operator === 'StringEquals') ok = expected.includes(actual);
      else if (operator === 'Bool') ok = expected.some((value) => value.toLowerCase() === actual.toLowerCase());
      else if (operator === 'IpAddress') ok = expected.some((cidr) => inCidr(actual, cidr));
      else return false;
      if (!ok) return false;
    }
  }
  return true;
}

function judge(policies: Policy[], request: Request): Result['decision'] {
  const context = request.context ?? {};
  let allowed = false;
  for (const policy of policies) {
    for (const statement of policy.Statement) {
      const actionMatches = toArray(statement.Action).some((pattern) => wildcardMatch(pattern.toLowerCase(), request.action.toLowerCase()));
      const resourceMatches = toArray(statement.Resource).some((pattern) => wildcardMatch(pattern, request.resource));
      if (!actionMatches || !resourceMatches) continue;
      if (statement.Condition && !conditionHolds(statement.Condition, context)) continue;
      if (statement.Effect === 'Deny') return 'explicit-deny';
      allowed = true;
    }
  }
  return allowed ? 'allow' : 'implicit-deny';
}

export function evaluate(policies: Policy[], request: Request, permissionBoundary?: Policy[]): Result {
  const identity = judge(policies, request);
  const boundary = permissionBoundary ? judge(permissionBoundary, request) : 'allow';
  let decision: Result['decision'] = 'implicit-deny';
  if (identity === 'explicit-deny' || boundary === 'explicit-deny') decision = 'explicit-deny';
  else if (identity === 'allow' && boundary === 'allow') decision = 'allow';
  return { allowed: decision === 'allow', decision };
}
`,
  },
  questions: {
    orientation: l('Como a AWS decide um acesso: onde entram políticas de identidade, de recurso, SCPs e boundaries? Por que "negar por padrão" é a base do modelo?', 'How does AWS decide an access: where do identity policies, resource policies, SCPs and boundaries come in? Why is "deny by default" the base of the model?'),
    fix: l('Por que `s3:*` em `Resource: "*"` é perigoso, e como curingas ampliam o alcance sem você perceber? Por que ações ignoram caixa e recursos não?', 'Why is `s3:*` on `Resource: "*"` dangerous, and how do wildcards widen reach without you noticing? Why do actions ignore case while resources do not?'),
    extend: l('Por que o Deny explícito precisa ganhar independentemente da ordem? Dê um exemplo de guarda-corpo (por exemplo, bloquear a exclusão de logs) que só funciona por isso.', 'Why must an explicit Deny win regardless of order? Give an example of a guardrail (for example, blocking log deletion) that only works because of it.'),
    twist: l('Por que condição ausente no contexto deve fazer o statement não se aplicar, e o que isso significa para um Deny condicionado? Que problema um permission boundary resolve em times que delegam a criação de roles?', 'Why should a condition key missing from the context make the statement not apply, and what does that mean for a conditioned Deny? What problem does a permission boundary solve for teams that delegate role creation?'),
    debrief,
  },
};

/* ------------------------------------------------------------------ */
/* 5. Actions hardener                                                 */
/* ------------------------------------------------------------------ */

export const actionsHardener: ProjectScenario = {
  id: 'actions-hardener',
  title: l('Hardening de GitHub Actions', 'GitHub Actions hardener'),
  company: 'Esteira Blindada',
  summary: l('O auditor de workflows do GitHub Actions trata qualquer `@versão` como fixado. Corrija a detecção de pin, audite permissões e `pull_request_target`, e detecte injeção de script com sugestão de correção e resumo por severidade.', 'The GitHub Actions workflow auditor treats any `@version` as pinned. Fix pin detection, audit permissions and `pull_request_target`, and detect script injection with a suggested fix and a severity summary.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `audit(workflow)` recebe o workflow já convertido em objeto (`{ on, permissions?, jobs: { nome: { permissions?, steps: [{ uses?, run?, with? }] } } }`) e devolve uma lista de achados. Hoje qualquer `uses` com `@` conta como fixado e ações locais são acusadas. Crie `isPinned(uses)`: é fixado se (a) começa com `./` (ação local), (b) é `docker://imagem@sha256:` seguido de 64 hex, ou (c) é `dono/repo[/caminho]@` seguido de exatamente 40 hex (qualquer caixa). Todo o resto (`@v4`, `@main`, sem `@`, `docker://alpine:3.19`) não é. Cada `uses` não fixado vira `{ rule: "unpinned-action", job, step, uses }` com `step` sendo o índice (0-based) do passo.', '**Bug.** `audit(workflow)` takes the workflow already converted to an object (`{ on, permissions?, jobs: { name: { permissions?, steps: [{ uses?, run?, with? }] } } }`) and returns a list of findings. Today any `uses` with `@` counts as pinned and local actions are flagged. Create `isPinned(uses)`: it is pinned if (a) it starts with `./` (local action), (b) it is `docker://image@sha256:` followed by 64 hex, or (c) it is `owner/repo[/path]@` followed by exactly 40 hex (any case). Everything else (`@v4`, `@main`, no `@`, `docker://alpine:3.19`) is not. Each unpinned `uses` becomes `{ rule: "unpinned-action", job, step, uses }` with `step` being the 0-based step index.'),
    extend: l('**Pedido.** Dois achados novos. (1) Por job, a permissão efetiva é `job.permissions` se existir, senão `workflow.permissions`. Se não existir nenhuma, `{ rule: "missing-permissions", job }`; se for o texto `"write-all"`, `{ rule: "write-all-permissions", job }` (um mapa como `{ contents: "read" }`, `"read-all"` ou `{}` é aceito). (2) Se `on` inclui `pull_request_target` (texto, lista ou chave do objeto) e um passo `uses` `actions/checkout@...` tem `with.ref` contendo `github.event.pull_request.head`, o achado é `{ rule: "pwn-request", job, step }`. A ordem da lista: job a job (na ordem do objeto), primeiro o achado de permissão do job, depois os passos em ordem; num mesmo passo: unpinned-action, depois pwn-request.', '**Request.** Two new findings. (1) Per job, the effective permission is `job.permissions` if present, otherwise `workflow.permissions`. If neither exists, `{ rule: "missing-permissions", job }`; if it is the string `"write-all"`, `{ rule: "write-all-permissions", job }` (a map such as `{ contents: "read" }`, `"read-all"` or `{}` is accepted). (2) If `on` includes `pull_request_target` (string, list or object key) and a step `uses` `actions/checkout@...` has `with.ref` containing `github.event.pull_request.head`, the finding is `{ rule: "pwn-request", job, step }`. List order: job by job (object order), the job permission finding first, then the steps in order; within one step: unpinned-action, then pwn-request.'),
    twist: l('**Mudança.** (1) Injeção de script: num passo com `run`, cada expressão `${{ ... }}` cujo conteúdo (sem espaços nas pontas) começa com `github.event.` ou é exatamente `github.head_ref` é não confiável. Um achado por passo: `{ rule: "script-injection", job, step, expressions, suggestion }`, com `expressions` as expressões não confiáveis distintas, em ordem de aparição. `suggestion` é `{ env, run }`: `env` mapeia um nome para `"${{ expressão }}"` (nome = último segmento da expressão em maiúsculas, caracteres não alfanuméricos viram `_`, ex.: `github.event.issue.title` → `TITLE`, `github.head_ref` → `HEAD_REF`) e `run` é o texto original com cada ocorrência trocada por `$NOME`. No mesmo passo a ordem é unpinned-action, pwn-request, script-injection. (2) Todo achado ganha `severity`: unpinned-action `medium`, missing-permissions `medium`, write-all-permissions `high`, pwn-request `critical`, script-injection `high`. Crie `summarize(findings)` com a contagem por severidade (`critical`, `high`, `medium`, `low`) e `total`.', '**Change.** (1) Script injection: in a step with `run`, each `${{ ... }}` expression whose content (trimmed) starts with `github.event.` or is exactly `github.head_ref` is untrusted. One finding per step: `{ rule: "script-injection", job, step, expressions, suggestion }`, with `expressions` the distinct untrusted expressions in order of appearance. `suggestion` is `{ env, run }`: `env` maps a name to `"${{ expression }}"` (name = last segment of the expression in uppercase, non-alphanumeric characters become `_`, e.g. `github.event.issue.title` → `TITLE`, `github.head_ref` → `HEAD_REF`) and `run` is the original text with each occurrence replaced by `$NAME`. Within one step the order is unpinned-action, pwn-request, script-injection. (2) Every finding gains `severity`: unpinned-action `medium`, missing-permissions `medium`, write-all-permissions `high`, pwn-request `critical`, script-injection `high`. Create `summarize(findings)` with the count per severity (`critical`, `high`, `medium`, `low`) and `total`.'),
  },
  files: {
    'README.md': '# Esteira Blindada · Actions hardener\n\nAudits GitHub Actions workflows (already parsed into plain objects) for supply-chain and injection risks. Everything is fictional.\n',
    'src/hardener.ts': `export interface Step { name?: string; uses?: string; run?: string; with?: Record<string, string>; env?: Record<string, string> }
export interface Job { permissions?: string | Record<string, string>; steps: Step[] }
export interface Workflow {
  on: string | string[] | Record<string, unknown>;
  permissions?: string | Record<string, string>;
  jobs: Record<string, Job>;
}
export interface Finding { rule: string; job: string; step?: number; uses?: string }

export function isPinned(uses: string): boolean {
  return uses.includes('@');
}

export function audit(workflow: Workflow): Finding[] {
  const findings: Finding[] = [];
  for (const job of Object.keys(workflow.jobs)) {
    workflow.jobs[job].steps.forEach((step, index) => {
      if (step.uses && !isPinned(step.uses)) findings.push({ rule: 'unpinned-action', job, step: index, uses: step.uses });
    });
  }
  return findings;
}
`,
    'tests/hardener.test.ts': `import { audit, isPinned } from '../src/hardener';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const DIGEST = 'ab'.repeat(32);
const workflow = (uses: string[]) => ({ on: 'push', permissions: 'read-all', jobs: { build: { steps: uses.map((u) => ({ uses: u })) } } });
const unpinned = (uses: string[]) => audit(workflow(uses)).filter((finding) => finding.rule === 'unpinned-action').map(({ severity, ...rest }: any) => rest);

test('a full commit SHA is pinned', () => {
  expect(isPinned('actions/checkout@' + SHA)).toBe(true);
  expect(unpinned(['actions/checkout@' + SHA])).toEqual([]);
});

test('version tags and branches are not pinned', () => {
  expect(isPinned('actions/checkout@v4')).toBe(false);
  expect(isPinned('actions/checkout@main')).toBe(false);
  expect(isPinned('actions/checkout')).toBe(false);
  expect(isPinned('actions/checkout@0123456')).toBe(false);
});

test('local actions and docker digests are allowed', () => {
  expect(unpinned(['./.github/actions/setup', 'docker://alpine@sha256:' + DIGEST])).toEqual([]);
});

test('a docker tag without a digest is flagged', () => {
  expect(isPinned('docker://alpine:3.19')).toBe(false);
});

test('reports the job and the step index', () => {
  const found = unpinned(['actions/checkout@' + SHA, 'actions/setup-node@v4']);
  expect(found).toEqual([{ rule: 'unpinned-action', job: 'build', step: 1, uses: 'actions/setup-node@v4' }]);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { audit } from '../src/hardener';

const SHA = '0123456789abcdef0123456789abcdef01234567';
const rules = (findings: { rule: string }[]) => findings.map((finding) => finding.rule);
const plain = (findings: any[]) => findings.map(({ severity, ...rest }) => rest);

test('a job with no permissions anywhere is flagged', () => {
  const findings = plain(audit({ on: 'push', jobs: { build: { steps: [] } } }));
  expect(findings).toEqual([{ rule: 'missing-permissions', job: 'build' }]);
});

test('workflow-level permissions cover the jobs and job-level ones override', () => {
  const covered = audit({ on: 'push', permissions: { contents: 'read' }, jobs: { a: { steps: [] } } });
  expect(covered).toEqual([]);
  const overridden = audit({ on: 'push', permissions: 'write-all', jobs: { a: { permissions: { contents: 'read' }, steps: [] } } });
  expect(overridden).toEqual([]);
});

test('write-all is flagged per job', () => {
  const findings = plain(audit({ on: 'push', permissions: 'write-all', jobs: { a: { steps: [] }, b: { permissions: {}, steps: [] } } }));
  expect(findings).toEqual([{ rule: 'write-all-permissions', job: 'a' }]);
});

test('pull_request_target with a checkout of the PR head is a pwn request', () => {
  const steps = [{ uses: 'actions/checkout@' + SHA, with: { ref: '\${{ github.event.pull_request.head.sha }}' } }];
  const findings = plain(audit({ on: { pull_request_target: { types: ['opened'] } }, permissions: 'read-all', jobs: { test: { steps } } }));
  expect(findings).toEqual([{ rule: 'pwn-request', job: 'test', step: 0 }]);
});

test('a plain checkout or another trigger is fine', () => {
  const plain = [{ uses: 'actions/checkout@' + SHA }];
  expect(audit({ on: ['pull_request_target'], permissions: 'read-all', jobs: { t: { steps: plain } } })).toEqual([]);
  const head = [{ uses: 'actions/checkout@' + SHA, with: { ref: '\${{ github.event.pull_request.head.sha }}' } }];
  expect(rules(audit({ on: 'pull_request', permissions: 'read-all', jobs: { t: { steps: head } } }))).toEqual([]);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { audit, summarize } from '../src/hardener';

const run = (text: string) => audit({ on: 'issues', permissions: 'read-all', jobs: { triage: { steps: [{ run: text }] } } });

test('an untrusted event field in run is an injection with a fix', () => {
  const findings = run('echo "\${{ github.event.issue.title }}"');
  expect(findings.length).toBe(1);
  expect(findings[0].rule).toBe('script-injection');
  expect(findings[0].severity).toBe('high');
  expect(findings[0].expressions).toEqual(['github.event.issue.title']);
  expect(findings[0].suggestion).toEqual({ env: { TITLE: '\${{ github.event.issue.title }}' }, run: 'echo "$TITLE"' });
});

test('github.head_ref is untrusted too', () => {
  const findings = run('git checkout \${{ github.head_ref }}');
  expect(findings[0].suggestion.env).toEqual({ HEAD_REF: '\${{ github.head_ref }}' });
  expect(findings[0].suggestion.run).toBe('git checkout $HEAD_REF');
});

test('trusted contexts are not flagged', () => {
  expect(run('echo \${{ github.sha }} \${{ secrets.TOKEN }} \${{ github.event_name }}')).toEqual([]);
});

test('every finding carries its severity', () => {
  const findings = audit({ on: 'push', jobs: { a: { steps: [{ uses: 'actions/checkout@v4' }] } } });
  expect(findings.map((finding) => finding.severity)).toEqual(['medium', 'medium']);
});

test('summarize counts by severity', () => {
  const findings = audit({ on: 'push', permissions: 'write-all', jobs: { a: { steps: [{ uses: 'actions/checkout@v4' }, { run: 'echo \${{ github.event.comment.body }}' }] } } });
  expect(summarize(findings)).toEqual({ critical: 0, high: 2, medium: 1, low: 0, total: 3 });
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { audit, isPinned, summarize } from '../src/hardener';

const SHA = 'ABCDEF0123456789abcdef0123456789ABCDEF01';
const base = { permissions: 'read-all' as const };

test('SHA detection details', () => {
  expect(isPinned('owner/repo/sub/path@' + SHA)).toBe(true);
  expect(isPinned('owner/repo@' + SHA + 'a')).toBe(false);
  expect(isPinned('owner/repo@' + SHA.slice(1))).toBe(false);
  expect(isPinned('owner/repo@' + 'g'.repeat(40))).toBe(false);
  expect(isPinned('./local')).toBe(true);
  expect(isPinned('docker://alpine@sha256:' + 'a'.repeat(63))).toBe(false);
  expect(isPinned('docker://alpine@sha256:' + 'a'.repeat(64))).toBe(true);
});
test('findings are ordered job by job, permission first, then steps', () => {
  const workflow = {
    on: 'push',
    jobs: {
      one: { steps: [{ uses: 'a/b@v1' }] },
      two: { permissions: 'write-all', steps: [{ uses: 'c/d@main' }] },
    },
  };
  const found = audit(workflow).map((finding) => finding.rule + ':' + finding.job);
  expect(found).toEqual(['missing-permissions:one', 'unpinned-action:one', 'write-all-permissions:two', 'unpinned-action:two']);
});
test('one step can hold unpinned, pwn-request and injection, in that order', () => {
  const steps = [{ uses: 'actions/checkout@v4', with: { ref: '\${{ github.event.pull_request.head.ref }}' }, run: 'echo \${{ github.event.pull_request.title }}' }];
  const findings = audit({ on: ['pull_request_target', 'push'], ...base, jobs: { j: { steps } } });
  expect(findings.map((finding) => finding.rule)).toEqual(['unpinned-action', 'pwn-request', 'script-injection']);
  expect(findings.map((finding) => finding.severity)).toEqual(['medium', 'critical', 'high']);
});
test('pull_request_target is found as a string and as an object key only', () => {
  const steps = [{ uses: 'actions/checkout@' + SHA, with: { ref: '\${{ github.event.pull_request.head.sha }}' } }];
  expect(audit({ on: 'pull_request_target', ...base, jobs: { j: { steps } } }).length).toBe(1);
  expect(audit({ on: { push: {} }, ...base, jobs: { j: { steps } } }).length).toBe(0);
});
test('a checkout of another action with a head ref is not a pwn request', () => {
  const steps = [{ uses: 'other/tool@' + SHA, with: { ref: '\${{ github.event.pull_request.head.sha }}' } }];
  expect(audit({ on: 'pull_request_target', ...base, jobs: { j: { steps } } })).toEqual([]);
});
test('repeated expressions are listed once and replaced everywhere; several are all handled', () => {
  const text = 'echo \${{ github.event.issue.title }} \${{github.event.issue.title}} \${{ github.event.issue.body }}';
  const findings = audit({ on: 'issues', ...base, jobs: { j: { steps: [{ run: text }] } } });
  expect(findings.length).toBe(1);
  expect(findings[0].expressions).toEqual(['github.event.issue.title', 'github.event.issue.body']);
  expect(findings[0].suggestion.env).toEqual({ TITLE: '\${{ github.event.issue.title }}', BODY: '\${{ github.event.issue.body }}' });
  expect(findings[0].suggestion.run).toBe('echo $TITLE $TITLE $BODY');
});
test('a run with only trusted expressions has no finding and uses outside run are ignored', () => {
  const steps = [{ run: 'echo \${{ runner.os }}' }, { uses: './x', with: { title: '\${{ github.event.issue.title }}' } }];
  expect(audit({ on: 'issues', ...base, jobs: { j: { steps } } })).toEqual([]);
});
test('summarize of nothing is all zeros and covers every severity', () => {
  expect(summarize([])).toEqual({ critical: 0, high: 0, medium: 0, low: 0, total: 0 });
  const steps = [{ uses: 'actions/checkout@v4', with: { ref: '\${{ github.event.pull_request.head.sha }}' } }];
  const findings = audit({ on: 'pull_request_target', jobs: { j: { steps } } });
  expect(summarize(findings)).toEqual({ critical: 1, high: 0, medium: 2, low: 0, total: 3 });
});
`,
  },
  reference: {
    'src/hardener.ts': `export interface Step { name?: string; uses?: string; run?: string; with?: Record<string, string>; env?: Record<string, string> }
export interface Job { permissions?: string | Record<string, string>; steps: Step[] }
export interface Workflow {
  on: string | string[] | Record<string, unknown>;
  permissions?: string | Record<string, string>;
  jobs: Record<string, Job>;
}
export type Severity = 'critical' | 'high' | 'medium' | 'low';
export interface Finding {
  rule: string;
  severity: Severity;
  job: string;
  step?: number;
  uses?: string;
  expressions?: string[];
  suggestion?: { env: Record<string, string>; run: string };
}

const SEVERITY: Record<string, Severity> = {
  'unpinned-action': 'medium',
  'missing-permissions': 'medium',
  'write-all-permissions': 'high',
  'pwn-request': 'critical',
  'script-injection': 'high',
};
const OPEN = '$' + '{{';

const isHex = (text: string, length: number) => text.length === length && /^[0-9a-f]+$/i.test(text);

export function isPinned(uses: string): boolean {
  if (uses.startsWith('./')) return true;
  if (uses.startsWith('docker://')) {
    const at = uses.indexOf('@sha256:');
    return at > 0 && isHex(uses.slice(at + 8), 64);
  }
  const at = uses.lastIndexOf('@');
  return at > 0 && isHex(uses.slice(at + 1), 40);
}

function triggers(on: Workflow['on']): string[] {
  if (typeof on === 'string') return [on];
  if (Array.isArray(on)) return on;
  return Object.keys(on ?? {});
}

function expressionsIn(run: string): { raw: string; expr: string }[] {
  const found: { raw: string; expr: string }[] = [];
  let from = 0;
  for (;;) {
    const start = run.indexOf(OPEN, from);
    if (start === -1) break;
    const end = run.indexOf('}}', start);
    if (end === -1) break;
    found.push({ raw: run.slice(start, end + 2), expr: run.slice(start + OPEN.length, end).trim() });
    from = end + 2;
  }
  return found;
}

const untrusted = (expr: string) => expr.startsWith('github.event.') || expr === 'github.head_ref';

function envName(expr: string): string {
  const last = expr.split('.').pop() as string;
  return last.toUpperCase().split('').map((ch) => (/[A-Z0-9]/.test(ch) ? ch : '_')).join('');
}

export function audit(workflow: Workflow): Finding[] {
  const findings: Finding[] = [];
  const add = (rule: string, extra: Omit<Finding, 'rule' | 'severity'>) => findings.push({ rule, severity: SEVERITY[rule], ...extra });
  const targeted = triggers(workflow.on).includes('pull_request_target');
  for (const job of Object.keys(workflow.jobs)) {
    const current = workflow.jobs[job];
    const permissions = current.permissions ?? workflow.permissions;
    if (permissions === undefined) add('missing-permissions', { job });
    else if (permissions === 'write-all') add('write-all-permissions', { job });
    current.steps.forEach((step, index) => {
      if (step.uses && !isPinned(step.uses)) add('unpinned-action', { job, step: index, uses: step.uses });
      const ref = step.with && step.with.ref;
      if (targeted && step.uses && step.uses.startsWith('actions/checkout@') && typeof ref === 'string' && ref.includes('github.event.pull_request.head')) {
        add('pwn-request', { job, step: index });
      }
      if (step.run) {
        const bad = expressionsIn(step.run).filter((item) => untrusted(item.expr));
        if (bad.length > 0) {
          const expressions: string[] = [];
          const env: Record<string, string> = {};
          let text = step.run;
          for (const item of bad) {
            if (!expressions.includes(item.expr)) expressions.push(item.expr);
            env[envName(item.expr)] = OPEN + ' ' + item.expr + ' }}';
            text = text.split(item.raw).join('$' + envName(item.expr));
          }
          add('script-injection', { job, step: index, expressions, suggestion: { env, run: text } });
        }
      }
    });
  }
  return findings;
}

export function summarize(findings: Finding[]) {
  const summary = { critical: 0, high: 0, medium: 0, low: 0, total: 0 };
  for (const finding of findings) {
    summary[finding.severity] += 1;
    summary.total += 1;
  }
  return summary;
}
`,
  },
  questions: {
    orientation: l('Por que fixar actions por SHA importa depois de incidentes como o da `tj-actions`? O que um `GITHUB_TOKEN` com `write-all` permite a um passo comprometido?', 'Why does pinning actions by SHA matter after incidents like the `tj-actions` one? What does a `GITHUB_TOKEN` with `write-all` allow a compromised step to do?'),
    fix: l('Por que tags como `@v4` são móveis e SHAs não? Como você mantém SHAs atualizados sem perder o benefício (Dependabot, Renovate)?', 'Why are tags like `@v4` movable while SHAs are not? How do you keep SHAs updated without losing the benefit (Dependabot, Renovate)?'),
    extend: l('Por que `pull_request_target` com checkout do código do PR é perigoso (acesso a segredos e token com escrita)? Qual o desenho seguro (dois workflows, `workflow_run`)?', 'Why is `pull_request_target` with a checkout of the PR code dangerous (access to secrets and a write token)? What is the safe design (two workflows, `workflow_run`)?'),
    twist: l('Por que passar o valor por variável de ambiente evita a injeção, enquanto interpolar `${{ }}` no `run` não? Como você priorizaria os achados usando o resumo por severidade?', 'Why does passing the value through an environment variable avoid the injection while interpolating `${{ }}` in `run` does not? How would you prioritise findings using the severity summary?'),
    debrief,
  },
};

export const labsPipelineScenarios: ProjectScenario[] = [sbomGate, secretScanner, canaryController, iamSimulator, actionsHardener];
