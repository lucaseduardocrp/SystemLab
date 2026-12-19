import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

export const dockerfileLint: ProjectScenario = {
  id: 'dockerfile-lint',
  title: l('Linter de Dockerfile', 'Dockerfile linter'),
  company: 'Fiordo Cloud',
  summary: l('O linter que revisa Dockerfiles antes do build marca imagens com tag como se fossem soltas. Corrija, adicione regras de usuário root, ADD remoto e curl | sh, e depois segredos em ENV com supressão justificada.', 'The linter that reviews Dockerfiles before the build flags tagged images as if they were loose. Fix it, add rules for root user, remote ADD and curl | sh, then secrets in ENV with a justified suppression.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `lint(lines)` devolve `{ rule, line, severity }[]` (`line` começa em 1) e marca `unpinned-base-image` (`high`) nas linhas `FROM`, mas lê a última palavra da linha como imagem: `FROM node:18 AS build` é marcado porque a "imagem" virou `build`. Regras: a imagem é a primeira palavra depois das flags do `FROM` (palavras que começam com `--`, como `--platform=linux/amd64`); é problema quando não há tag ou a tag é `latest`; um digest `@sha256:` conta como fixada; dois-pontos antes da última `/` é porta do registry, não tag (`localhost:5000/app` não tem tag); `scratch` e nomes de estágios anteriores (`AS nome`, sem diferenciar maiúsculas) nunca são marcados; os nomes das instruções não diferenciam maiúsculas.', '**Bug.** `lint(lines)` returns `{ rule, line, severity }[]` (`line` starts at 1) and flags `unpinned-base-image` (`high`) on `FROM` lines, but it reads the last word of the line as the image: `FROM node:18 AS build` is flagged because the "image" became `build`. Rules: the image is the first word after the `FROM` flags (words starting with `--`, such as `--platform=linux/amd64`); it is a problem when there is no tag or the tag is `latest`; a `@sha256:` digest counts as pinned; a colon before the last `/` is a registry port, not a tag (`localhost:5000/app` has no tag); `scratch` and names of earlier stages (`AS name`, case-insensitive) are never flagged; instruction names are case-insensitive.'),
    extend: l('**Pedido.** Adicione três regras (cada item do array é uma instrução; linhas vazias e comentários são ignorados). `root-user` (`high`): só o último estágio (depois do último `FROM`) conta; se o último `USER` dele for `root` ou `0` (sufixo `:grupo` é ignorado), reporte na linha desse `USER`; se não houver `USER`, reporte na linha do último `FROM`. `add-remote-url` (`medium`): `ADD` cuja origem (primeira palavra depois das flags) começa com `http://` ou `https://`, na linha do `ADD`. `curl-pipe-shell` (`high`): linha `RUN` em que `curl` ou `wget` é encadeado por pipe (`|`) em `sh` ou `bash` (opcionalmente via `sudo`). O resultado vem ordenado por linha e, na mesma linha, pelo nome da regra em ordem alfabética.', '**Request.** Add three rules (each array item is one instruction; blank lines and comments are ignored). `root-user` (`high`): only the final stage (after the last `FROM`) counts; if its last `USER` is `root` or `0` (a `:group` suffix is ignored), report on that `USER` line; if there is no `USER`, report on the last `FROM` line. `add-remote-url` (`medium`): `ADD` whose source (first word after the flags) starts with `http://` or `https://`, on the `ADD` line. `curl-pipe-shell` (`high`): a `RUN` line where `curl` or `wget` is piped (`|`) into `sh` or `bash` (optionally through `sudo`). The result is ordered by line and, on the same line, by rule name alphabetically.'),
    twist: l('**Mudança.** Duas coisas. (1) `secret-in-env` (`high`): `ENV` ou `ARG` cujo nome de variável contém `PASSWORD`, `TOKEN`, `SECRET` ou `KEY` (sem diferenciar maiúsculas) com valor padrão não vazio (`NOME=valor` ou `NOME valor`). Sem valor (`ARG TOKEN`) ou com valor que começa com `$` (referência) está certo. Só a primeira variável da instrução é verificada. (2) Supressão: uma linha de comentário `# lint-ignore: <regra> <motivo>` suprime essa regra apenas na linha imediatamente seguinte. O motivo é obrigatório: sem ele nada é suprimido e a linha do comentário recebe um achado `ignore-without-reason` (`low`). Ignorar uma regra nunca esconde outra.', '**Change.** Two things. (1) `secret-in-env` (`high`): `ENV` or `ARG` whose variable name contains `PASSWORD`, `TOKEN`, `SECRET` or `KEY` (case-insensitive) with a non-empty default value (`NAME=value` or `NAME value`). No value (`ARG TOKEN`) or a value starting with `$` (a reference) is fine. Only the first variable of the instruction is checked. (2) Suppression: a comment line `# lint-ignore: <rule> <reason>` suppresses that rule only on the line right after it. The reason is required: without it nothing is suppressed and the comment line gets an `ignore-without-reason` (`low`) finding. Ignoring one rule never hides another.'),
  },
  files: {
    'README.md': '# Fiordo Cloud · Dockerfile lint\n\nReviews Dockerfiles (an array with one instruction per item) before the image build. All images and names in the tests are fictional.\n',
    'src/lint.ts': `export type Severity = 'low' | 'medium' | 'high';

export interface Finding { rule: string; line: number; severity: Severity }

export function lint(lines: string[]): Finding[] {
  const findings: Finding[] = [];
  lines.forEach((text, index) => {
    const match = /^\\s*FROM\\s+(.*)$/i.exec(text);
    if (!match) return;
    const image = match[1].trim().split(/\\s+/).pop() as string;
    const pinned = image.includes('@sha256:') || (image.includes(':') && !image.endsWith(':latest'));
    if (!pinned) findings.push({ rule: 'unpinned-base-image', line: index + 1, severity: 'high' });
  });
  return findings;
}
`,
    'tests/lint.test.ts': `import { lint as lintAll } from '../src/lint';

// This ticket is only about the base image rule.
const lint = (lines: string[]) => lintAll(lines).filter((finding) => finding.rule === 'unpinned-base-image');
const unpinned = (line: number) => ({ rule: 'unpinned-base-image', line, severity: 'high' });

test('a tagged image is fine', () => {
  expect(lint(['FROM node:18-alpine'])).toEqual([]);
});

test('an untagged image and the latest tag are flagged', () => {
  expect(lint(['FROM node'])).toEqual([unpinned(1)]);
  expect(lint(['FROM node:latest'])).toEqual([unpinned(1)]);
});

test('an alias does not change the verdict', () => {
  expect(lint(['FROM node:18 AS build'])).toEqual([]);
  expect(lint(['FROM node AS build'])).toEqual([unpinned(1)]);
});

test('a digest counts as pinned', () => {
  expect(lint(['FROM node@sha256:3f1c9a AS app'])).toEqual([]);
});

test('scratch and earlier stages are never flagged', () => {
  expect(lint(['FROM golang:1.22 AS build', '', 'FROM scratch', 'FROM build'])).toEqual([]);
});

test('flags are skipped and a registry port is not a tag', () => {
  expect(lint(['FROM --platform=linux/amd64 node:18'])).toEqual([]);
  expect(lint(['# base', 'FROM localhost:5000/team/app'])).toEqual([unpinned(2)]);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { lint } from '../src/lint';

test('a final stage without USER runs as root', () => {
  expect(lint(['FROM node:18', 'RUN npm ci'])).toEqual([{ rule: 'root-user', line: 1, severity: 'high' }]);
});

test('USER root in the final stage is reported on the USER line', () => {
  expect(lint(['FROM node:18', 'USER root'])).toEqual([{ rule: 'root-user', line: 2, severity: 'high' }]);
});

test('only the final stage counts', () => {
  expect(lint(['FROM node:18 AS build', 'USER root', 'FROM node:18-slim', 'USER app'])).toEqual([]);
});

test('ADD from a URL is flagged and a local ADD is not', () => {
  const lines = ['FROM node:18', 'USER app', 'ADD https://files.test/app.tgz /opt/', 'ADD ./config /etc/app'];
  expect(lint(lines)).toEqual([{ rule: 'add-remote-url', line: 3, severity: 'medium' }]);
});

test('curl piped into a shell is flagged', () => {
  const lines = ['FROM node:18', 'USER app', 'RUN curl -fsSL https://files.test/install.sh | sh'];
  expect(lint(lines)).toEqual([{ rule: 'curl-pipe-shell', line: 3, severity: 'high' }]);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { lint } from '../src/lint';

test('a secret with a value in ENV is flagged', () => {
  const lines = ['FROM node:18', 'ENV DB_PASSWORD=hunter2', 'USER app'];
  expect(lint(lines)).toEqual([{ rule: 'secret-in-env', line: 2, severity: 'high' }]);
});

test('ARG without a value or with a reference is fine', () => {
  expect(lint(['FROM node:18', 'ARG NPM_TOKEN', 'ENV API_KEY $BUILD_KEY', 'USER app'])).toEqual([]);
});

test('a justified ignore suppresses the next line', () => {
  const lines = ['FROM node:18', 'USER app', '# lint-ignore: add-remote-url checksum verified below', 'ADD https://files.test/a.tgz /a'];
  expect(lint(lines)).toEqual([]);
});

test('an ignore without a reason is reported and suppresses nothing', () => {
  const lines = ['FROM node:18', 'USER app', '# lint-ignore: add-remote-url', 'ADD https://files.test/a.tgz /a'];
  expect(lint(lines)).toEqual([
    { rule: 'ignore-without-reason', line: 3, severity: 'low' },
    { rule: 'add-remote-url', line: 4, severity: 'medium' },
  ]);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { lint } from '../src/lint';

test('instruction names are case-insensitive and flags are skipped', () => {
  expect(lint(['from --platform=linux/amd64 node AS Build', 'user app'])).toEqual([{ rule: 'unpinned-base-image', line: 1, severity: 'high' }]);
});

test('a registry port is not a tag and a stage name is not an image', () => {
  const lines = ['FROM localhost:5000/team/app AS base', 'USER app', 'FROM base', 'USER app'];
  expect(lint(lines)).toEqual([{ rule: 'unpinned-base-image', line: 1, severity: 'high' }]);
});

test('the USER of an earlier stage does not carry over', () => {
  expect(lint(['FROM golang:1.22 AS build', 'USER builder', 'FROM scratch'])).toEqual([{ rule: 'root-user', line: 3, severity: 'high' }]);
});

test('USER 0:0 is root and the last USER wins', () => {
  expect(lint(['FROM node:18', 'USER 0:0'])).toEqual([{ rule: 'root-user', line: 2, severity: 'high' }]);
  expect(lint(['FROM node:18', 'USER root', 'USER app'])).toEqual([]);
});

test('findings are ordered by line and then by rule name', () => {
  const lines = ['FROM node', 'ADD https://files.test/a.tgz /a', 'RUN curl https://files.test/i.sh | bash'];
  expect(lint(lines)).toEqual([
    { rule: 'root-user', line: 1, severity: 'high' },
    { rule: 'unpinned-base-image', line: 1, severity: 'high' },
    { rule: 'add-remote-url', line: 2, severity: 'medium' },
    { rule: 'curl-pipe-shell', line: 3, severity: 'high' },
  ]);
});

test('wget through sudo sh is flagged, a download without a pipe is not', () => {
  const lines = ['FROM node:18', 'RUN wget -qO- https://files.test/i.sh | sudo sh', 'RUN curl -o /tmp/i.sh https://files.test/i.sh && sh /tmp/i.sh', 'USER app'];
  expect(lint(lines)).toEqual([{ rule: 'curl-pipe-shell', line: 2, severity: 'high' }]);
});

test('secrets are matched by name and need a literal value', () => {
  const lines = ['FROM node:18', 'ARG REGISTRY_SECRET=abc', 'ENV DB_PASSWORD hunter2', 'ENV NODE_ENV=production', 'ENV api_key $FROM_BUILD', 'USER app'];
  expect(lint(lines)).toEqual([
    { rule: 'secret-in-env', line: 2, severity: 'high' },
    { rule: 'secret-in-env', line: 3, severity: 'high' },
  ]);
});

test('an ignore only covers the line right after it', () => {
  const lines = ['# lint-ignore: add-remote-url vendor tarball, hash checked', 'FROM node:18', 'ADD https://files.test/a.tgz /a', 'USER app'];
  expect(lint(lines)).toEqual([{ rule: 'add-remote-url', line: 3, severity: 'medium' }]);
});

test('an ignore only covers the named rule', () => {
  const lines = ['FROM node:18', '# lint-ignore: curl-pipe-shell trusted mirror', 'ADD https://files.test/a.tgz /a', 'USER app'];
  expect(lint(lines)).toEqual([{ rule: 'add-remote-url', line: 3, severity: 'medium' }]);
});

test('an ignore can cover a finding reported on a FROM line', () => {
  expect(lint(['# lint-ignore: root-user build image only, never deployed', 'FROM node:18'])).toEqual([]);
});
`,
  },
  reference: {
    'src/lint.ts': `export type Severity = 'low' | 'medium' | 'high';

export interface Finding { rule: string; line: number; severity: Severity }

const SECRET_NAME = /PASSWORD|TOKEN|SECRET|KEY/i;
const withoutFlags = (args: string) => args.split(/\\s+/).filter((word) => !word.startsWith('--'));

function instruction(text: string) {
  const match = /^\\s*([A-Za-z]+)\\s+(.*)$/.exec(text);
  return match ? { name: match[1].toUpperCase(), args: match[2].trim() } : null;
}

function unpinned(ref: string): boolean {
  if (ref.includes('@sha256:')) return false;
  const name = ref.slice(ref.lastIndexOf('/') + 1);
  const colon = name.indexOf(':');
  return colon === -1 || name.slice(colon + 1) === 'latest';
}

export function lint(lines: string[]): Finding[] {
  const found: Finding[] = [];
  const add = (rule: string, line: number, severity: Severity) => { found.push({ rule, line, severity }); };
  const stages = new Set<string>();
  const ignored = new Set<string>();
  const final = { from: 0, user: null as { root: boolean; line: number } | null };

  lines.forEach((text, index) => {
    const line = index + 1;
    const ignore = /^\\s*#\\s*lint-ignore:\\s*([a-z-]+)\\s*(.*)$/i.exec(text);
    if (ignore) {
      if (ignore[2].trim()) ignored.add((line + 1) + ':' + ignore[1].toLowerCase());
      else add('ignore-without-reason', line, 'low');
      return;
    }
    const ins = instruction(text);
    if (!ins) return;
    if (ins.name === 'FROM') {
      const words = withoutFlags(ins.args);
      const ref = words[0];
      if (ref && ref.toLowerCase() !== 'scratch' && !stages.has(ref.toLowerCase()) && unpinned(ref)) add('unpinned-base-image', line, 'high');
      if (words[1] && words[1].toUpperCase() === 'AS' && words[2]) stages.add(words[2].toLowerCase());
      final.from = line;
      final.user = null;
    } else if (ins.name === 'USER') {
      const who = ins.args.split(/\\s+/)[0].split(':')[0];
      final.user = { root: who === 'root' || who === '0', line };
    } else if (ins.name === 'ADD') {
      if (/^https?:\\/\\//i.test(withoutFlags(ins.args)[0] || '')) add('add-remote-url', line, 'medium');
    } else if (ins.name === 'RUN') {
      if (/\\b(curl|wget)\\b[^|]*\\|\\s*(sudo\\s+)?(ba)?sh\\b/.test(ins.args)) add('curl-pipe-shell', line, 'high');
    } else if (ins.name === 'ENV' || ins.name === 'ARG') {
      const assign = /^([A-Za-z_][A-Za-z0-9_]*)(?:=|\\s+)(.+)$/.exec(ins.args);
      if (assign && SECRET_NAME.test(assign[1]) && !assign[2].trim().startsWith('$')) add('secret-in-env', line, 'high');
    }
  });

  if (final.from) {
    if (!final.user) add('root-user', final.from, 'high');
    else if (final.user.root) add('root-user', final.user.line, 'high');
  }
  return found
    .filter((finding) => !ignored.has(finding.line + ':' + finding.rule))
    .sort((a, b) => a.line - b.line || (a.rule < b.rule ? -1 : a.rule > b.rule ? 1 : 0));
}
`,
  },
  questions: {
    orientation: l('Por que fixar a imagem base por tag ou digest importa? Qual a diferença de proteção entre uma tag e um digest?', 'Why does pinning the base image by tag or digest matter? What is the difference in protection between a tag and a digest?'),
    fix: l('Por que ler a última palavra da linha falha com `AS`? Como você trataria a porta do registry e as flags do FROM sem uma regex frágil?', 'Why does reading the last word of the line fail with `AS`? How would you handle the registry port and FROM flags without a fragile regex?'),
    extend: l('Por que só o último estágio importa para o usuário em runtime? Que riscos `curl | sh` e `ADD` remoto trazem para a cadeia de suprimentos?', 'Why does only the final stage matter for the runtime user? What supply-chain risks do `curl | sh` and remote `ADD` bring?'),
    twist: l('Por que exigir um motivo em cada supressão? Como evitar que `lint-ignore` vire a forma padrão de silenciar o linter, e onde segredos de build deveriam ficar?', 'Why require a reason on each suppression? How do you keep `lint-ignore` from becoming the default way to silence the linter, and where should build secrets live?'),
    debrief,
  },
};

export const k8sAuditor: ProjectScenario = {
  id: 'k8s-auditor',
  title: l('Auditor de pods Kubernetes', 'Kubernetes pod auditor'),
  company: 'Rota Norte',
  summary: l('O auditor de especificações de pod só olha o primeiro container e ignora initContainers. Corrija, adicione checagens de securityContext e limites, e calcule o veredito de Pod Security Standards.', 'The pod spec auditor only looks at the first container and ignores initContainers. Fix it, add securityContext and limits checks, and compute the Pod Security Standards verdict.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `audit(pod)` devolve a lista de achados `{ rule, severity, container? }`. `host-network` (`high`, sem `container`) aparece quando `pod.hostNetwork` é `true`. `privileged-container` (`critical`, com `container` = nome) deveria aparecer para todo container com `securityContext.privileged === true`, mas só o primeiro item de `containers` é verificado e `initContainers` é ignorado. Corrija: verifique `initContainers` e `containers`. Ordem: achados do pod primeiro, depois initContainers e containers na ordem declarada.', '**Bug.** `audit(pod)` returns the list of findings `{ rule, severity, container? }`. `host-network` (`high`, no `container`) shows up when `pod.hostNetwork` is `true`. `privileged-container` (`critical`, with `container` = name) should show up for every container with `securityContext.privileged === true`, but only the first item of `containers` is checked and `initContainers` is ignored. Fix it: check both `initContainers` and `containers`. Order: pod-level findings first, then initContainers and containers in declared order.'),
    extend: l('**Pedido.** Quatro regras novas, por container (initContainers incluídos), nesta ordem depois de `privileged-container`: `run-as-root` (`high`) quando o `runAsNonRoot` efetivo não é `true` (vale o do container se estiver definido, senão o de `pod.securityContext`); `privilege-escalation` (`high`) quando `securityContext.allowPrivilegeEscalation` do container não é `false`; `writable-root-fs` (`low`) quando `readOnlyRootFilesystem` não é `true`; `missing-limits` (`medium`) quando `resources.limits` não tem `cpu` e `memory` ambos.', '**Request.** Four new rules, per container (initContainers included), in this order after `privileged-container`: `run-as-root` (`high`) when the effective `runAsNonRoot` is not `true` (the container value wins if defined, otherwise `pod.securityContext`); `privilege-escalation` (`high`) when the container `securityContext.allowPrivilegeEscalation` is not `false`; `writable-root-fs` (`low`) when `readOnlyRootFilesystem` is not `true`; `missing-limits` (`medium`) when `resources.limits` lacks `cpu` and `memory` both.'),
    twist: l('**Mudança.** Duas coisas. (1) Novos achados do pod, depois de `host-network` e nesta ordem: `host-pid` (`high`) quando `pod.hostPID` é `true`; `host-path-volume` (`high`), um único achado se algum item de `pod.volumes` tiver `hostPath`. (2) Crie `verdict(findings)` que devolve o nível de Pod Security Standards: `privileged` se existir algum achado de `privileged-container`, `host-network`, `host-pid` ou `host-path-volume`; senão `baseline` se existir `run-as-root` ou `privilege-escalation`; senão `restricted` (inclusive sem achados). `writable-root-fs` e `missing-limits` não alteram o veredito.', '**Change.** Two things. (1) New pod findings, after `host-network` and in this order: `host-pid` (`high`) when `pod.hostPID` is `true`; `host-path-volume` (`high`), a single finding if any item of `pod.volumes` has `hostPath`. (2) Create `verdict(findings)` returning the Pod Security Standards level: `privileged` if there is any `privileged-container`, `host-network`, `host-pid` or `host-path-volume` finding; otherwise `baseline` if there is `run-as-root` or `privilege-escalation`; otherwise `restricted` (also with no findings). `writable-root-fs` and `missing-limits` do not change the verdict.'),
  },
  files: {
    'README.md': '# Rota Norte · pod auditor\n\nAudits pod specs (plain objects parsed from YAML) before they reach the cluster. All names in the tests are fictional.\n',
    'src/audit.ts': `export type Severity = 'low' | 'medium' | 'high' | 'critical';

export interface Container {
  name: string;
  image: string;
  securityContext?: { privileged?: boolean };
}
export interface Pod {
  name: string;
  hostNetwork?: boolean;
  initContainers?: Container[];
  containers: Container[];
}
export interface Finding { rule: string; severity: Severity; container?: string }

export function audit(pod: Pod): Finding[] {
  const findings: Finding[] = [];
  if (pod.hostNetwork) findings.push({ rule: 'host-network', severity: 'high' });
  const first = pod.containers[0];
  if (first && first.securityContext && first.securityContext.privileged) {
    findings.push({ rule: 'privileged-container', severity: 'critical', container: first.name });
  }
  return findings;
}
`,
    'tests/audit.test.ts': `import { audit as auditAll } from '../src/audit';

// This ticket is only about the host-network and privileged rules.
const audit = (pod: any) => auditAll(pod).filter((finding) => finding.rule === 'host-network' || finding.rule === 'privileged-container');
const web = { name: 'web', image: 'registry.test/web:1.4' };

test('a plain pod has nothing to report', () => {
  expect(audit({ name: 'p', containers: [web] })).toEqual([]);
});

test('hostNetwork is reported at pod level', () => {
  expect(audit({ name: 'p', hostNetwork: true, containers: [web] })).toEqual([{ rule: 'host-network', severity: 'high' }]);
});

test('a privileged first container is reported', () => {
  const pod = { name: 'p', containers: [{ ...web, securityContext: { privileged: true } }] };
  expect(audit(pod)).toEqual([{ rule: 'privileged-container', severity: 'critical', container: 'web' }]);
});

test('a privileged second container is reported', () => {
  const pod = { name: 'p', containers: [web, { name: 'sidecar', image: 'registry.test/proxy:2', securityContext: { privileged: true } }] };
  expect(audit(pod)).toEqual([{ rule: 'privileged-container', severity: 'critical', container: 'sidecar' }]);
});

test('a privileged init container is reported', () => {
  const pod = { name: 'p', initContainers: [{ name: 'setup', image: 'registry.test/setup:1', securityContext: { privileged: true } }], containers: [web] };
  expect(audit(pod)).toEqual([{ rule: 'privileged-container', severity: 'critical', container: 'setup' }]);
});

test('privileged false is fine', () => {
  const pod = { name: 'p', containers: [{ ...web, securityContext: { privileged: false } }] };
  expect(audit(pod)).toEqual([]);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { audit } from '../src/audit';

const hardened = (name: string) => ({
  name,
  image: 'registry.test/' + name + ':1',
  securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true },
  resources: { limits: { cpu: '500m', memory: '128Mi' } },
});

test('a hardened container has no findings', () => {
  expect(audit({ name: 'p', containers: [hardened('api')] })).toEqual([]);
});

test('a bare container gets the four new findings in order', () => {
  const pod = { name: 'p', containers: [{ name: 'api', image: 'registry.test/api:1' }] };
  expect(audit(pod)).toEqual([
    { rule: 'run-as-root', severity: 'high', container: 'api' },
    { rule: 'privilege-escalation', severity: 'high', container: 'api' },
    { rule: 'writable-root-fs', severity: 'low', container: 'api' },
    { rule: 'missing-limits', severity: 'medium', container: 'api' },
  ]);
});

test('runAsNonRoot can come from the pod security context', () => {
  const api = hardened('api');
  delete (api.securityContext as any).runAsNonRoot;
  expect(audit({ name: 'p', securityContext: { runAsNonRoot: true }, containers: [api] })).toEqual([]);
});

test('limits need both cpu and memory', () => {
  const api = { ...hardened('api'), resources: { limits: { cpu: '500m' } } };
  expect(audit({ name: 'p', containers: [api] })).toEqual([{ rule: 'missing-limits', severity: 'medium', container: 'api' }]);
});

test('init containers are audited too', () => {
  const pod = { name: 'p', initContainers: [{ name: 'setup', image: 'registry.test/setup:1' }], containers: [hardened('api')] };
  expect(audit(pod).map((finding) => finding.container)).toEqual(['setup', 'setup', 'setup', 'setup']);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { audit, verdict } from '../src/audit';

const hardened = {
  name: 'api',
  image: 'registry.test/api:1',
  securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true },
  resources: { limits: { cpu: '500m', memory: '128Mi' } },
};

test('hostPID and hostPath volumes are pod findings', () => {
  const pod = { name: 'p', hostPID: true, volumes: [{ name: 'logs', hostPath: { path: '/var/log' } }, { name: 'tmp', emptyDir: {} }], containers: [hardened] };
  expect(audit(pod)).toEqual([
    { rule: 'host-pid', severity: 'high' },
    { rule: 'host-path-volume', severity: 'high' },
  ]);
});

test('a clean pod is restricted', () => {
  expect(verdict(audit({ name: 'p', containers: [hardened] }))).toBe('restricted');
  expect(verdict([])).toBe('restricted');
});

test('missing root settings drop the pod to baseline', () => {
  const pod = { name: 'p', containers: [{ name: 'api', image: 'registry.test/api:1', resources: hardened.resources, securityContext: { readOnlyRootFilesystem: true } }] };
  expect(verdict(audit(pod))).toBe('baseline');
});

test('a privileged container makes the pod privileged', () => {
  const pod = { name: 'p', containers: [{ ...hardened, securityContext: { ...hardened.securityContext, privileged: true } }] };
  expect(verdict(audit(pod))).toBe('privileged');
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { audit, verdict } from '../src/audit';

const hardened = (name: string) => ({
  name,
  image: 'registry.test/' + name + ':1',
  securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true },
  resources: { limits: { cpu: '1', memory: '256Mi' } },
});

test('a container value overrides the pod runAsNonRoot', () => {
  const api = { ...hardened('api'), securityContext: { runAsNonRoot: false, allowPrivilegeEscalation: false, readOnlyRootFilesystem: true } };
  const pod = { name: 'p', securityContext: { runAsNonRoot: true }, containers: [hardened('web'), api] };
  expect(audit(pod)).toEqual([{ rule: 'run-as-root', severity: 'high', container: 'api' }]);
});

test('pod findings come first, then init containers, then containers', () => {
  const pod = {
    name: 'p',
    hostNetwork: true,
    initContainers: [{ ...hardened('setup'), securityContext: { ...hardened('x').securityContext, privileged: true } }],
    containers: [{ ...hardened('api'), resources: {} }],
  };
  expect(audit(pod)).toEqual([
    { rule: 'host-network', severity: 'high' },
    { rule: 'privileged-container', severity: 'critical', container: 'setup' },
    { rule: 'missing-limits', severity: 'medium', container: 'api' },
  ]);
});

test('two hostPath volumes produce a single finding', () => {
  const pod = { name: 'p', volumes: [{ name: 'a', hostPath: { path: '/a' } }, { name: 'b', hostPath: { path: '/b' } }], containers: [hardened('api')] };
  expect(audit(pod)).toEqual([{ rule: 'host-path-volume', severity: 'high' }]);
});

test('allowPrivilegeEscalation is not inherited from anywhere else', () => {
  const api = { ...hardened('api'), securityContext: { runAsNonRoot: true, readOnlyRootFilesystem: true } };
  expect(audit({ name: 'p', containers: [api] })).toEqual([{ rule: 'privilege-escalation', severity: 'high', container: 'api' }]);
});

test('hygiene findings alone keep the pod restricted', () => {
  const api = { ...hardened('api'), resources: {}, securityContext: { runAsNonRoot: true, allowPrivilegeEscalation: false } };
  const findings = audit({ name: 'p', containers: [api] });
  expect(findings.map((finding) => finding.rule)).toEqual(['writable-root-fs', 'missing-limits']);
  expect(verdict(findings)).toBe('restricted');
});

test('host namespaces and hostPath volumes make the pod privileged', () => {
  expect(verdict(audit({ name: 'p', hostNetwork: true, containers: [hardened('api')] }))).toBe('privileged');
  expect(verdict(audit({ name: 'p', hostPID: true, containers: [hardened('api')] }))).toBe('privileged');
  expect(verdict(audit({ name: 'p', volumes: [{ name: 'v', hostPath: { path: '/' } }], containers: [{ name: 'api', image: 'x:1' }] }))).toBe('privileged');
});

test('privileged wins over baseline findings', () => {
  const findings = [{ rule: 'run-as-root', severity: 'high' }, { rule: 'host-pid', severity: 'high' }];
  expect(verdict(findings as any)).toBe('privileged');
  expect(verdict([{ rule: 'privilege-escalation', severity: 'high' }] as any)).toBe('baseline');
});
`,
  },
  reference: {
    'src/audit.ts': `export type Severity = 'low' | 'medium' | 'high' | 'critical';
export type Level = 'privileged' | 'baseline' | 'restricted';

export interface Container {
  name: string;
  image: string;
  securityContext?: {
    privileged?: boolean;
    runAsNonRoot?: boolean;
    allowPrivilegeEscalation?: boolean;
    readOnlyRootFilesystem?: boolean;
  };
  resources?: { limits?: { cpu?: string; memory?: string } };
}
export interface Pod {
  name: string;
  hostNetwork?: boolean;
  hostPID?: boolean;
  securityContext?: { runAsNonRoot?: boolean };
  volumes?: { name: string; hostPath?: { path: string } }[];
  initContainers?: Container[];
  containers: Container[];
}
export interface Finding { rule: string; severity: Severity; container?: string }

const BASELINE_RULES = ['privileged-container', 'host-network', 'host-pid', 'host-path-volume'];
const RESTRICTED_RULES = ['run-as-root', 'privilege-escalation'];

function auditContainer(pod: Pod, container: Container): Finding[] {
  const ctx = container.securityContext || {};
  const out: Finding[] = [];
  const add = (rule: string, severity: Severity) => { out.push({ rule, severity, container: container.name }); };
  if (ctx.privileged === true) add('privileged-container', 'critical');
  const nonRoot = ctx.runAsNonRoot !== undefined ? ctx.runAsNonRoot : (pod.securityContext || {}).runAsNonRoot;
  if (nonRoot !== true) add('run-as-root', 'high');
  if (ctx.allowPrivilegeEscalation !== false) add('privilege-escalation', 'high');
  if (ctx.readOnlyRootFilesystem !== true) add('writable-root-fs', 'low');
  const limits = (container.resources && container.resources.limits) || {};
  if (!limits.cpu || !limits.memory) add('missing-limits', 'medium');
  return out;
}

export function audit(pod: Pod): Finding[] {
  const findings: Finding[] = [];
  if (pod.hostNetwork === true) findings.push({ rule: 'host-network', severity: 'high' });
  if (pod.hostPID === true) findings.push({ rule: 'host-pid', severity: 'high' });
  if ((pod.volumes || []).some((volume) => volume.hostPath)) findings.push({ rule: 'host-path-volume', severity: 'high' });
  for (const container of [...(pod.initContainers || []), ...pod.containers]) {
    findings.push(...auditContainer(pod, container));
  }
  return findings;
}

export function verdict(findings: Finding[]): Level {
  const rules = findings.map((finding) => finding.rule);
  if (rules.some((rule) => BASELINE_RULES.includes(rule))) return 'privileged';
  if (rules.some((rule) => RESTRICTED_RULES.includes(rule))) return 'baseline';
  return 'restricted';
}
`,
  },
  questions: {
    orientation: l('O que muda entre os níveis privileged, baseline e restricted de Pod Security Standards? Por que um container privilegiado é tão perigoso?', 'What changes between the privileged, baseline and restricted levels of Pod Security Standards? Why is a privileged container so dangerous?'),
    fix: l('Por que initContainers precisam da mesma auditoria que os containers principais? Que outros lugares de um pod podem esconder a mesma falha?', 'Why do initContainers need the same audit as the main containers? Where else in a pod can the same flaw hide?'),
    extend: l('Por que o `securityContext` do container vence o do pod? Qual o risco de `allowPrivilegeEscalation` ausente, e por que limites de recursos são uma questão de segurança?', 'Why does the container `securityContext` win over the pod one? What is the risk of a missing `allowPrivilegeEscalation`, and why are resource limits a security matter?'),
    twist: l('Por que `readOnlyRootFilesystem` e limites não entram no veredito? Onde você aplicaria esse veredito: no CI, em um admission controller, ou nos dois?', 'Why do `readOnlyRootFilesystem` and limits not enter the verdict? Where would you enforce this verdict: in CI, in an admission controller, or both?'),
    debrief,
  },
};

export const netpolSimulator: ProjectScenario = {
  id: 'netpol-simulator',
  title: l('Simulador de NetworkPolicy', 'NetworkPolicy simulator'),
  company: 'Malha Azul',
  summary: l('O simulador que responde "o pod A alcança o pod B?" exige rótulos idênticos em vez de um subconjunto. Corrija, aplique default-deny com regras aditivas e implemente namespaceSelector, AND/OR e portas.', 'The simulator that answers "can pod A reach pod B?" requires identical labels instead of a subset. Fix it, apply default-deny with additive rules and implement namespaceSelector, AND/OR and ports.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `canConnect(cluster, from, to)` diz se o pod `from` alcança o pod `to` (ingress). Uma política só vale para pods do seu próprio `namespace` e seleciona os pods cujo `labels` contém todos os pares de `podSelector.matchLabels` (subconjunto: rótulos a mais no pod não atrapalham; seletor vazio `{}` seleciona todos os pods do namespace). Hoje `matches` exige rótulos idênticos e por isso políticas não selecionam pods que têm rótulos extras. Pod não selecionado por nenhuma política aceita qualquer origem. Pod selecionado só aceita origens permitidas por uma regra de `ingress`, onde cada item de `from` com `podSelector` casa pods do namespace da política.', '**Bug.** `canConnect(cluster, from, to)` says whether pod `from` reaches pod `to` (ingress). A policy only applies to pods in its own `namespace` and selects the pods whose `labels` contain every pair of `podSelector.matchLabels` (subset: extra labels on the pod are fine; an empty selector `{}` selects every pod in the namespace). Today `matches` demands identical labels, so policies do not select pods that carry extra labels. A pod not selected by any policy accepts any source. A selected pod only accepts sources allowed by an `ingress` rule, where each `from` item with a `podSelector` matches pods in the policy namespace.'),
    extend: l('**Pedido.** Hoje só a primeira política que seleciona o pod é considerada. Regra do Kubernetes: um pod selecionado por QUALQUER política passa a negar tudo por padrão, e as permissões de todas as políticas que o selecionam se somam (basta uma regra de uma delas permitir). Uma política sem `ingress` (ou com lista vazia) não permite nada. Uma regra de `ingress` sem `from` (ou com `from` vazio) permite qualquer origem.', '**Request.** Today only the first policy selecting the pod is considered. Kubernetes rule: a pod selected by ANY policy becomes default-deny, and the allows of every policy selecting it are additive (one rule from any of them is enough). A policy without `ingress` (or with an empty list) allows nothing. An `ingress` rule without `from` (or with an empty `from`) allows any source.'),
    twist: l('**Mudança.** Dois pontos. (1) Itens de `from` aceitam `namespaceSelector` (casa os rótulos de `cluster.namespaces[nome]`, subconjunto; namespace ausente do mapa não tem rótulos; `{}` casa todos). Só `namespaceSelector`: qualquer pod dos namespaces casados. Só `podSelector`: pods do namespace da política. Os dois no MESMO item: E (pod precisa estar num namespace casado e ter os rótulos). Em itens separados: OU. Item sem nenhum seletor nunca casa. (2) Portas: `canConnect(cluster, from, to, port?)`; uma regra com `ports: [{ port }]` só vale para essas portas, sem `ports` vale para todas; se `port` não for informado, portas não são verificadas.', '**Change.** Two points. (1) `from` items accept `namespaceSelector` (matches the labels in `cluster.namespaces[name]`, subset; a namespace missing from the map has no labels; `{}` matches all). Only `namespaceSelector`: any pod of the matched namespaces. Only `podSelector`: pods in the policy namespace. Both in the SAME item: AND (the pod must be in a matched namespace and have the labels). In separate items: OR. An item with no selector never matches. (2) Ports: `canConnect(cluster, from, to, port?)`; a rule with `ports: [{ port }]` only applies to those ports, without `ports` it applies to all; if `port` is not given, ports are not checked.'),
  },
  files: {
    'README.md': '# Malha Azul · netpol simulator\n\nAnswers whether one pod may reach another under Kubernetes NetworkPolicy (ingress only). Pods, namespaces and policies are plain objects. All names are fictional.\n',
    'src/netpol.ts': `export type Labels = Record<string, string>;
export interface Selector { matchLabels?: Labels }
export interface Pod { name: string; namespace: string; labels: Labels }
export interface Peer { podSelector?: Selector }
export interface Rule { from?: Peer[] }
export interface Policy { name: string; namespace: string; podSelector: Selector; ingress?: Rule[] }
export interface Cluster { policies: Policy[] }

export function matches(selector: Selector | undefined, labels: Labels): boolean {
  const wanted = selector && selector.matchLabels ? selector.matchLabels : {};
  return JSON.stringify(wanted) === JSON.stringify(labels);
}

export function canConnect(cluster: Cluster, from: Pod, to: Pod): boolean {
  const policy = cluster.policies.find((candidate) => candidate.namespace === to.namespace && matches(candidate.podSelector, to.labels));
  if (!policy) return true;
  return (policy.ingress || []).some((rule) =>
    (rule.from || []).some((peer) => from.namespace === policy.namespace && matches(peer.podSelector, from.labels)));
}
`,
    'tests/netpol.test.ts': `import { canConnect } from '../src/netpol';

const pod = (name: string, namespace: string, labels: Record<string, string>) => ({ name, namespace, labels });
const db = pod('db-0', 'shop', { app: 'db', tier: 'data' });
const api = pod('api-0', 'shop', { app: 'api', tier: 'backend' });
const web = pod('web-0', 'shop', { app: 'web' });

const allowApi = {
  name: 'db-allow-api',
  namespace: 'shop',
  podSelector: { matchLabels: { app: 'db' } },
  ingress: [{ from: [{ podSelector: { matchLabels: { app: 'api' } } }] }],
};

test('a pod with extra labels is still selected and the allowed source gets in', () => {
  expect(canConnect({ policies: [allowApi] }, api, db)).toBe(true);
});

test('a source that is not allowed is denied', () => {
  expect(canConnect({ policies: [allowApi] }, web, db)).toBe(false);
});

test('an empty selector selects every pod of the namespace', () => {
  const denyAll = { name: 'deny-all', namespace: 'shop', podSelector: {} };
  expect(canConnect({ policies: [denyAll] }, api, db)).toBe(false);
  expect(canConnect({ policies: [denyAll] }, db, web)).toBe(false);
});

test('a policy of another namespace does not apply', () => {
  const other = { ...allowApi, namespace: 'ops' };
  expect(canConnect({ policies: [other] }, web, db)).toBe(true);
});

test('a podSelector peer only matches pods of the policy namespace', () => {
  const stranger = pod('api-9', 'lab', { app: 'api' });
  expect(canConnect({ policies: [allowApi] }, stranger, db)).toBe(false);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { canConnect } from '../src/netpol';

const pod = (name: string, namespace: string, labels: Record<string, string>) => ({ name, namespace, labels });
const db = pod('db-0', 'shop', { app: 'db' });
const api = pod('api-0', 'shop', { app: 'api' });
const batch = pod('batch-0', 'shop', { app: 'batch' });
const web = pod('web-0', 'shop', { app: 'web' });

const from = (app: string) => ({ from: [{ podSelector: { matchLabels: { app } } }] });
const dbPolicy = (name: string, app: string) => ({ name, namespace: 'shop', podSelector: { matchLabels: { app: 'db' } }, ingress: [from(app)] });

test('allows from several policies are additive', () => {
  const cluster = { policies: [dbPolicy('a', 'api'), dbPolicy('b', 'batch')] };
  expect(canConnect(cluster, api, db)).toBe(true);
  expect(canConnect(cluster, batch, db)).toBe(true);
  expect(canConnect(cluster, web, db)).toBe(false);
});

test('a deny-all policy does not hide the allows of a later one', () => {
  const denyAll = { name: 'deny', namespace: 'shop', podSelector: {} };
  expect(canConnect({ policies: [denyAll, dbPolicy('a', 'api')] }, api, db)).toBe(true);
  expect(canConnect({ policies: [denyAll, dbPolicy('a', 'api')] }, web, db)).toBe(false);
});

test('a pod no policy selects accepts any source', () => {
  expect(canConnect({ policies: [dbPolicy('a', 'api')] }, web, api)).toBe(true);
});

test('a rule without from allows any source', () => {
  const open = { name: 'open', namespace: 'shop', podSelector: { matchLabels: { app: 'db' } }, ingress: [{}] };
  expect(canConnect({ policies: [open] }, web, db)).toBe(true);
  expect(canConnect({ policies: [{ ...open, ingress: [{ from: [] }] }] }, web, db)).toBe(true);
});

test('a policy with an empty ingress list allows nothing', () => {
  const closed = { name: 'closed', namespace: 'shop', podSelector: { matchLabels: { app: 'db' } }, ingress: [] };
  expect(canConnect({ policies: [closed] }, api, db)).toBe(false);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { canConnect } from '../src/netpol';

const pod = (name: string, namespace: string, labels: Record<string, string>) => ({ name, namespace, labels });
const db = pod('db-0', 'data', { app: 'db' });
const payApi = pod('api-0', 'pay', { app: 'api' });
const payJob = pod('job-0', 'pay', { app: 'job' });
const labApi = pod('api-1', 'lab', { app: 'api' });
const dataApi = pod('api-2', 'data', { app: 'api' });

const namespaces = { data: { team: 'data' }, pay: { team: 'pay' }, lab: { team: 'lab' } };
const policy = (peers: any[], ports?: any[]) => ({
  name: 'p',
  namespace: 'data',
  podSelector: { matchLabels: { app: 'db' } },
  ingress: [{ from: peers, ports }],
});

test('a namespaceSelector alone allows any pod of the namespace', () => {
  const cluster = { namespaces, policies: [policy([{ namespaceSelector: { matchLabels: { team: 'pay' } } }])] };
  expect(canConnect(cluster, payApi, db)).toBe(true);
  expect(canConnect(cluster, payJob, db)).toBe(true);
  expect(canConnect(cluster, labApi, db)).toBe(false);
});

test('both selectors in one item mean AND', () => {
  const both = [{ namespaceSelector: { matchLabels: { team: 'pay' } }, podSelector: { matchLabels: { app: 'api' } } }];
  const cluster = { namespaces, policies: [policy(both)] };
  expect(canConnect(cluster, payApi, db)).toBe(true);
  expect(canConnect(cluster, payJob, db)).toBe(false);
  expect(canConnect(cluster, labApi, db)).toBe(false);
});

test('separate items mean OR', () => {
  const either = [{ namespaceSelector: { matchLabels: { team: 'pay' } } }, { podSelector: { matchLabels: { app: 'api' } } }];
  const cluster = { namespaces, policies: [policy(either)] };
  expect(canConnect(cluster, payJob, db)).toBe(true);
  expect(canConnect(cluster, dataApi, db)).toBe(true);
  expect(canConnect(cluster, labApi, db)).toBe(false);
});

test('ports restrict a rule', () => {
  const cluster = { namespaces, policies: [policy([{ podSelector: { matchLabels: { app: 'api' } } }], [{ port: 5432 }])] };
  expect(canConnect(cluster, dataApi, db, 5432)).toBe(true);
  expect(canConnect(cluster, dataApi, db, 3306)).toBe(false);
  expect(canConnect(cluster, dataApi, db)).toBe(true);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { canConnect, matches } from '../src/netpol';

const pod = (name: string, namespace: string, labels: Record<string, string>) => ({ name, namespace, labels });
const namespaces = { shop: { env: 'prod' }, pay: { team: 'pay', env: 'prod' }, lab: { env: 'dev' } };

test('matches is a subset test and an empty or missing selector matches everything', () => {
  expect(matches({ matchLabels: { app: 'db' } }, { app: 'db', tier: 'data' })).toBe(true);
  expect(matches({ matchLabels: { app: 'db', tier: 'cache' } }, { app: 'db', tier: 'data' })).toBe(false);
  expect(matches({ matchLabels: { app: 'db' } }, {})).toBe(false);
  expect(matches({}, { app: 'db' })).toBe(true);
  expect(matches(undefined, {})).toBe(true);
});

test('each rule keeps its own ports', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const api = pod('api-0', 'shop', { app: 'api' });
  const batch = pod('batch-0', 'shop', { app: 'batch' });
  const cluster = {
    namespaces,
    policies: [{
      name: 'p',
      namespace: 'shop',
      podSelector: { matchLabels: { app: 'db' } },
      ingress: [
        { from: [{ podSelector: { matchLabels: { app: 'api' } } }], ports: [{ port: 80 }] },
        { from: [{ podSelector: { matchLabels: { app: 'batch' } } }], ports: [{ port: 5432 }, { port: 5433 }] },
      ],
    }],
  };
  expect(canConnect(cluster, api, db, 80)).toBe(true);
  expect(canConnect(cluster, api, db, 5432)).toBe(false);
  expect(canConnect(cluster, batch, db, 5433)).toBe(true);
  expect(canConnect(cluster, batch, db, 80)).toBe(false);
});

test('an AND item needs the pod labels and the namespace labels, not just one', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const cluster = {
    namespaces,
    policies: [{
      name: 'p',
      namespace: 'shop',
      podSelector: { matchLabels: { app: 'db' } },
      ingress: [{ from: [{ namespaceSelector: { matchLabels: { team: 'pay' } }, podSelector: { matchLabels: { app: 'api' } } }] }],
    }],
  };
  expect(canConnect(cluster, pod('a', 'pay', { app: 'api' }), db)).toBe(true);
  expect(canConnect(cluster, pod('b', 'pay', { app: 'job' }), db)).toBe(false);
  expect(canConnect(cluster, pod('c', 'shop', { app: 'api' }), db)).toBe(false);
});

test('an empty namespaceSelector matches every namespace, even one missing from the map', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const cluster = {
    namespaces,
    policies: [{ name: 'p', namespace: 'shop', podSelector: {}, ingress: [{ from: [{ namespaceSelector: {} }] }] }],
  };
  expect(canConnect(cluster, pod('a', 'unknown', { app: 'x' }), db)).toBe(true);
  expect(canConnect(cluster, pod('b', 'lab', {}), db)).toBe(true);
});

test('a namespace missing from the map has no labels', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const cluster = {
    namespaces,
    policies: [{ name: 'p', namespace: 'shop', podSelector: {}, ingress: [{ from: [{ namespaceSelector: { matchLabels: { env: 'prod' } } }] }] }],
  };
  expect(canConnect(cluster, pod('a', 'unknown', {}), db)).toBe(false);
  expect(canConnect(cluster, pod('b', 'pay', {}), db)).toBe(true);
});

test('an item with no selector never matches and ports without a port argument are not checked', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const web = pod('web-0', 'shop', { app: 'web' });
  const empty = { namespaces, policies: [{ name: 'p', namespace: 'shop', podSelector: {}, ingress: [{ from: [{}] }] }] };
  expect(canConnect(empty, web, db)).toBe(false);
  const ported = { namespaces, policies: [{ name: 'p', namespace: 'shop', podSelector: {}, ingress: [{ ports: [{ port: 443 }] }] }] };
  expect(canConnect(ported, web, db)).toBe(true);
  expect(canConnect(ported, web, db, 443)).toBe(true);
  expect(canConnect(ported, web, db, 80)).toBe(false);
});

test('a policy in another namespace never selects the pod, labels notwithstanding', () => {
  const db = pod('db-0', 'shop', { app: 'db' });
  const cluster = { namespaces, policies: [{ name: 'p', namespace: 'lab', podSelector: { matchLabels: { app: 'db' } } }] };
  expect(canConnect(cluster, pod('x', 'lab', {}), db)).toBe(true);
});
`,
  },
  reference: {
    'src/netpol.ts': `export type Labels = Record<string, string>;
export interface Selector { matchLabels?: Labels }
export interface Pod { name: string; namespace: string; labels: Labels }
export interface Peer { podSelector?: Selector; namespaceSelector?: Selector }
export interface Rule { from?: Peer[]; ports?: { port: number }[] }
export interface Policy { name: string; namespace: string; podSelector: Selector; ingress?: Rule[] }
export interface Cluster { policies: Policy[]; namespaces?: Record<string, Labels> }

export function matches(selector: Selector | undefined, labels: Labels): boolean {
  const wanted = (selector && selector.matchLabels) || {};
  return Object.keys(wanted).every((key) => labels[key] === wanted[key]);
}

function peerMatches(cluster: Cluster, policy: Policy, peer: Peer, from: Pod): boolean {
  if (!peer.podSelector && !peer.namespaceSelector) return false;
  if (peer.namespaceSelector) {
    const namespaceLabels = (cluster.namespaces || {})[from.namespace] || {};
    if (!matches(peer.namespaceSelector, namespaceLabels)) return false;
  } else if (from.namespace !== policy.namespace) {
    return false;
  }
  return !peer.podSelector || matches(peer.podSelector, from.labels);
}

function ruleAllows(cluster: Cluster, policy: Policy, rule: Rule, from: Pod, port?: number): boolean {
  if (port !== undefined && rule.ports && !rule.ports.some((item) => item.port === port)) return false;
  if (!rule.from || rule.from.length === 0) return true;
  return rule.from.some((peer) => peerMatches(cluster, policy, peer, from));
}

export function canConnect(cluster: Cluster, from: Pod, to: Pod, port?: number): boolean {
  const selecting = cluster.policies.filter((policy) => policy.namespace === to.namespace && matches(policy.podSelector, to.labels));
  if (selecting.length === 0) return true;
  return selecting.some((policy) => (policy.ingress || []).some((rule) => ruleAllows(cluster, policy, rule, from, port)));
}
`,
  },
  questions: {
    orientation: l('Sem nenhuma NetworkPolicy, o que o Kubernetes faz com o tráfego entre pods? Por que isso é um risco de movimento lateral?', 'With no NetworkPolicy at all, what does Kubernetes do with pod-to-pod traffic? Why is that a lateral-movement risk?'),
    fix: l('Por que o seletor precisa ser um subconjunto dos rótulos do pod e não uma igualdade? O que o seletor vazio `{}` significa e por que isso é perigoso em uma regra de permissão?', 'Why must the selector be a subset of the pod labels and not an equality? What does the empty selector `{}` mean and why is that dangerous in an allow rule?'),
    extend: l('Por que um pod selecionado por qualquer política vira default-deny e as permissões se somam? Como você aplicaria um default-deny por namespace como linha de base?', 'Why does a pod selected by any policy become default-deny and the allows add up? How would you apply a per-namespace default-deny as a baseline?'),
    twist: l('Qual a diferença de segurança entre um item `from` com os dois seletores e dois itens separados? Que erro comum de YAML causa essa troca sem ninguém perceber?', 'What is the security difference between one `from` item with both selectors and two separate items? What common YAML mistake causes that swap without anyone noticing?'),
    debrief,
  },
};

export const terraformGuard: ProjectScenario = {
  id: 'terraform-guard',
  title: l('Guarda de plano Terraform', 'Terraform plan guard'),
  company: 'Cais Digital',
  summary: l('O guarda que analisa o JSON do plano do Terraform perde buckets públicos e quebra ao ver recursos destruídos. Corrija, adicione security groups abertos e finalize com criptografia e um resumo com bloqueio de recursos protegidos.', 'The guard that analyses the Terraform plan JSON misses public buckets and crashes on destroyed resources. Fix it, add open security groups and finish with encryption and a summary that blocks protected resources.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `check(plan)` percorre `plan.resource_changes` (`{ address, type, change: { actions, before, after } }`) e devolve violações `{ rule, address }` na ordem do plano. A regra `s3-public-bucket` deveria valer para: `aws_s3_bucket` e `aws_s3_bucket_acl` com `after.acl` igual a `public-read` ou `public-read-write`; e `aws_s3_bucket_public_access_block` em que qualquer um entre `block_public_acls`, `block_public_policy`, `ignore_public_acls`, `restrict_public_buckets` seja explicitamente `false`. Hoje só `public-read` em `aws_s3_bucket` é detectado, e a função quebra quando `after` é `null` (recurso destruído). Recursos com `after: null` são ignorados.', '**Bug.** `check(plan)` walks `plan.resource_changes` (`{ address, type, change: { actions, before, after } }`) and returns violations `{ rule, address }` in plan order. The `s3-public-bucket` rule should cover: `aws_s3_bucket` and `aws_s3_bucket_acl` with `after.acl` equal to `public-read` or `public-read-write`; and `aws_s3_bucket_public_access_block` where any of `block_public_acls`, `block_public_policy`, `ignore_public_acls`, `restrict_public_buckets` is explicitly `false`. Today only `public-read` on `aws_s3_bucket` is detected, and the function crashes when `after` is `null` (a destroyed resource). Resources with `after: null` are ignored.'),
    extend: l('**Pedido.** Nova regra `open-sensitive-port` para `aws_security_group`: `after.ingress` é uma lista de `{ protocol, from_port, to_port, cidr_blocks, ipv6_cidr_blocks }`. Uma regra de entrada é aberta quando `cidr_blocks` contém `0.0.0.0/0` ou `ipv6_cidr_blocks` contém `::/0`. Ela é violação se a faixa `from_port`..`to_port` (inclusive) contiver alguma porta sensível: 22, 3389, 3306, 5432, 6379, 27017, ou se `protocol` for `-1` (todas as portas). Uma única violação por security group, mesmo com várias regras abertas.', '**Request.** New rule `open-sensitive-port` for `aws_security_group`: `after.ingress` is a list of `{ protocol, from_port, to_port, cidr_blocks, ipv6_cidr_blocks }`. An ingress rule is open when `cidr_blocks` contains `0.0.0.0/0` or `ipv6_cidr_blocks` contains `::/0`. It is a violation if the `from_port`..`to_port` range (inclusive) contains a sensitive port: 22, 3389, 3306, 5432, 6379, 27017, or if `protocol` is `-1` (all ports). A single violation per security group, even with several open rules.'),
    twist: l('**Mudança.** Duas coisas. (1) `unencrypted-storage`: `aws_ebs_volume` com `after.encrypted` diferente de `true`, e `aws_db_instance` com `after.storage_encrypted` diferente de `true`. (2) Recursos protegidos: uma mudança cujas `actions` incluem `delete` e cujo `before.tags.protected` é a string `true` gera a violação `protected-destroy` (substituição `["delete","create"]` também conta). Ordem por recurso: `s3-public-bucket`, `open-sensitive-port`, `unencrypted-storage`, `protected-destroy`. Crie `summarize(plan)` que devolve `{ create, update, delete, blocked }`: cada ação `create`, `update` ou `delete` presente em `actions` soma 1 no seu contador (substituição soma em `create` e em `delete`; `no-op` e `read` são ignorados) e `blocked` conta as mudanças com `protected-destroy`.', '**Change.** Two things. (1) `unencrypted-storage`: `aws_ebs_volume` with `after.encrypted` not `true`, and `aws_db_instance` with `after.storage_encrypted` not `true`. (2) Protected resources: a change whose `actions` include `delete` and whose `before.tags.protected` is the string `true` yields the `protected-destroy` violation (a replacement `["delete","create"]` counts too). Order per resource: `s3-public-bucket`, `open-sensitive-port`, `unencrypted-storage`, `protected-destroy`. Create `summarize(plan)` returning `{ create, update, delete, blocked }`: each `create`, `update` or `delete` action present in `actions` adds 1 to its counter (a replacement adds to `create` and to `delete`; `no-op` and `read` are ignored) and `blocked` counts the changes with `protected-destroy`.'),
  },
  files: {
    'README.md': '# Cais Digital · terraform guard\n\nChecks a plan in the shape of `terraform show -json` before apply. The plans in the tests are small, hand-written and fictional.\n',
    'src/guard.ts': `export interface Change {
  actions: string[];
  before: Record<string, any> | null;
  after: Record<string, any> | null;
}
export interface ResourceChange { address: string; type: string; change: Change }
export interface Plan { resource_changes: ResourceChange[] }
export interface Violation { rule: string; address: string }

export function check(plan: Plan): Violation[] {
  const violations: Violation[] = [];
  for (const rc of plan.resource_changes) {
    if (rc.type === 'aws_s3_bucket' && rc.change.after.acl === 'public-read') {
      violations.push({ rule: 's3-public-bucket', address: rc.address });
    }
  }
  return violations;
}
`,
    'tests/guard.test.ts': `import { check } from '../src/guard';

const change = (address: string, type: string, after: any, actions: string[] = ['create'], before: any = null) => ({
  address,
  type,
  change: { actions, before, after },
});
const bucket = (acl: string) => change('aws_s3_bucket.assets', 'aws_s3_bucket', { acl });
const flagged = [{ rule: 's3-public-bucket', address: 'aws_s3_bucket.assets' }];

test('a public-read bucket is flagged', () => {
  expect(check({ resource_changes: [bucket('public-read')] })).toEqual(flagged);
});

test('public-read-write is flagged too', () => {
  expect(check({ resource_changes: [bucket('public-read-write')] })).toEqual(flagged);
});

test('a private bucket is fine', () => {
  expect(check({ resource_changes: [bucket('private')] })).toEqual([]);
});

test('a bucket being destroyed does not crash the check', () => {
  const gone = change('aws_s3_bucket.old', 'aws_s3_bucket', null, ['delete'], { acl: 'public-read' });
  expect(check({ resource_changes: [gone] })).toEqual([]);
});

test('turning a public access block flag off is flagged', () => {
  const block = change('aws_s3_bucket_public_access_block.assets', 'aws_s3_bucket_public_access_block', {
    block_public_acls: true,
    block_public_policy: false,
    ignore_public_acls: true,
    restrict_public_buckets: true,
  });
  expect(check({ resource_changes: [block] })).toEqual([{ rule: 's3-public-bucket', address: 'aws_s3_bucket_public_access_block.assets' }]);
});

test('a fully enabled access block and a public ACL resource', () => {
  const on = change('aws_s3_bucket_public_access_block.ok', 'aws_s3_bucket_public_access_block', {
    block_public_acls: true,
    block_public_policy: true,
    ignore_public_acls: true,
    restrict_public_buckets: true,
  });
  const acl = change('aws_s3_bucket_acl.site', 'aws_s3_bucket_acl', { acl: 'public-read' });
  expect(check({ resource_changes: [on, acl] })).toEqual([{ rule: 's3-public-bucket', address: 'aws_s3_bucket_acl.site' }]);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { check } from '../src/guard';

const group = (address: string, ingress: any[]) => ({
  address,
  type: 'aws_security_group',
  change: { actions: ['create'], before: null, after: { ingress } },
});
const rule = (from_port: number, to_port: number, cidr: string[] = ['0.0.0.0/0'], protocol = 'tcp') => ({
  protocol,
  from_port,
  to_port,
  cidr_blocks: cidr,
  ipv6_cidr_blocks: [] as string[],
});
const hit = (address: string) => [{ rule: 'open-sensitive-port', address }];

test('SSH open to the world is flagged', () => {
  expect(check({ resource_changes: [group('aws_security_group.bastion', [rule(22, 22)])] })).toEqual(hit('aws_security_group.bastion'));
});

test('HTTPS open to the world is fine', () => {
  expect(check({ resource_changes: [group('aws_security_group.web', [rule(443, 443)])] })).toEqual([]);
});

test('a private CIDR is fine for a sensitive port', () => {
  expect(check({ resource_changes: [group('aws_security_group.db', [rule(5432, 5432, ['10.0.0.0/8'])])] })).toEqual([]);
});

test('a port range that contains a sensitive port is flagged', () => {
  expect(check({ resource_changes: [group('aws_security_group.wide', [rule(20, 25)])] })).toEqual(hit('aws_security_group.wide'));
  expect(check({ resource_changes: [group('aws_security_group.apps', [rule(8000, 9000)])] })).toEqual([]);
});

test('several open rules still give one violation', () => {
  expect(check({ resource_changes: [group('aws_security_group.bad', [rule(22, 22), rule(3389, 3389)])] })).toEqual(hit('aws_security_group.bad'));
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { check, summarize } from '../src/guard';

const change = (address: string, type: string, after: any, actions: string[] = ['create'], before: any = null) => ({
  address,
  type,
  change: { actions, before, after },
});

test('an unencrypted EBS volume and RDS instance are flagged', () => {
  const plan = {
    resource_changes: [
      change('aws_ebs_volume.data', 'aws_ebs_volume', { encrypted: false }),
      change('aws_db_instance.main', 'aws_db_instance', { storage_encrypted: false }),
      change('aws_ebs_volume.ok', 'aws_ebs_volume', { encrypted: true }),
    ],
  };
  expect(check(plan)).toEqual([
    { rule: 'unencrypted-storage', address: 'aws_ebs_volume.data' },
    { rule: 'unencrypted-storage', address: 'aws_db_instance.main' },
  ]);
});

test('destroying a protected resource is a violation', () => {
  const plan = { resource_changes: [change('aws_db_instance.ledger', 'aws_db_instance', null, ['delete'], { tags: { protected: 'true' } })] };
  expect(check(plan)).toEqual([{ rule: 'protected-destroy', address: 'aws_db_instance.ledger' }]);
});

test('summarize counts the actions and the blocked changes', () => {
  const plan = {
    resource_changes: [
      change('a', 'aws_ebs_volume', { encrypted: true }, ['create']),
      change('b', 'aws_ebs_volume', { encrypted: true }, ['update'], { encrypted: true }),
      change('c', 'aws_db_instance', null, ['delete'], { tags: { protected: 'true' } }),
      change('d', 'aws_db_instance', null, ['delete'], { tags: {} }),
    ],
  };
  expect(summarize(plan)).toEqual({ create: 1, update: 1, delete: 2, blocked: 1 });
});

test('summarize of an empty plan is all zeros', () => {
  expect(summarize({ resource_changes: [] })).toEqual({ create: 0, update: 0, delete: 0, blocked: 0 });
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { check, summarize } from '../src/guard';

const change = (address: string, type: string, after: any, actions: string[] = ['create'], before: any = null) => ({
  address,
  type,
  change: { actions, before, after },
});
const group = (address: string, ingress: any[], actions: string[] = ['create'], before: any = null) => change(address, 'aws_security_group', { ingress }, actions, before);
const rule = (from_port: number, to_port: number, extra: any = {}) => ({
  protocol: 'tcp',
  from_port,
  to_port,
  cidr_blocks: [] as string[],
  ipv6_cidr_blocks: [] as string[],
  ...extra,
});

test('an access block flag that is missing is not a violation, only an explicit false is', () => {
  const missing = change('b1', 'aws_s3_bucket_public_access_block', { block_public_acls: true });
  const off = change('b2', 'aws_s3_bucket_public_access_block', { restrict_public_buckets: false });
  expect(check({ resource_changes: [missing, off] })).toEqual([{ rule: 's3-public-bucket', address: 'b2' }]);
});

test('IPv6 anywhere and the all-protocols rule are open', () => {
  const v6 = group('g1', [rule(5432, 5432, { ipv6_cidr_blocks: ['::/0'] })]);
  const all = group('g2', [rule(0, 0, { protocol: '-1', cidr_blocks: ['0.0.0.0/0'] })]);
  const narrow = group('g3', [rule(80, 80, { cidr_blocks: ['0.0.0.0/0'] })]);
  expect(check({ resource_changes: [v6, all, narrow] })).toEqual([
    { rule: 'open-sensitive-port', address: 'g1' },
    { rule: 'open-sensitive-port', address: 'g2' },
  ]);
});

test('range edges are inclusive and every sensitive port is covered', () => {
  const ports = [22, 3389, 3306, 5432, 6379, 27017];
  for (const port of ports) {
    const g = group('g', [rule(port, port, { cidr_blocks: ['0.0.0.0/0'] })]);
    expect(check({ resource_changes: [g] })).toEqual([{ rule: 'open-sensitive-port', address: 'g' }]);
  }
  expect(check({ resource_changes: [group('g', [rule(5433, 6000, { cidr_blocks: ['0.0.0.0/0'] })])] })).toEqual([]);
  expect(check({ resource_changes: [group('g', [rule(1, 22, { cidr_blocks: ['0.0.0.0/0'] })])] })).toEqual([{ rule: 'open-sensitive-port', address: 'g' }]);
});

test('missing encryption flags count as unencrypted and RDS uses storage_encrypted', () => {
  const plan = {
    resource_changes: [
      change('v', 'aws_ebs_volume', { size: 10 }),
      change('d1', 'aws_db_instance', { encrypted: true }),
      change('d2', 'aws_db_instance', { storage_encrypted: true }),
    ],
  };
  expect(check(plan)).toEqual([
    { rule: 'unencrypted-storage', address: 'v' },
    { rule: 'unencrypted-storage', address: 'd1' },
  ]);
});

test('a protected replacement is blocked and counted as a delete and a create', () => {
  const sg = group('g', [rule(22, 22, { cidr_blocks: ['0.0.0.0/0'] })], ['delete', 'create'], { tags: { protected: 'true' } });
  expect(check({ resource_changes: [sg] })).toEqual([
    { rule: 'open-sensitive-port', address: 'g' },
    { rule: 'protected-destroy', address: 'g' },
  ]);
  expect(summarize({ resource_changes: [sg] })).toEqual({ create: 1, update: 0, delete: 1, blocked: 1 });
});

test('only the string true protects a resource and only deletions are blocked', () => {
  const plan = {
    resource_changes: [
      change('a', 'aws_ebs_volume', null, ['delete'], { tags: { protected: 'false' } }),
      change('b', 'aws_ebs_volume', { encrypted: true, tags: { protected: 'true' } }, ['update'], { tags: { protected: 'true' } }),
      change('c', 'aws_ebs_volume', null, ['delete'], null),
    ],
  };
  expect(check(plan)).toEqual([]);
  expect(summarize(plan)).toEqual({ create: 0, update: 1, delete: 2, blocked: 0 });
});

test('no-op and read are ignored by the summary but still evaluated by the rules', () => {
  const plan = {
    resource_changes: [
      change('a', 'aws_ebs_volume', { encrypted: false }, ['no-op'], { encrypted: false }),
      change('b', 'aws_ebs_volume', { encrypted: true }, ['read']),
    ],
  };
  expect(summarize(plan)).toEqual({ create: 0, update: 0, delete: 0, blocked: 0 });
  expect(check(plan)).toEqual([{ rule: 'unencrypted-storage', address: 'a' }]);
});

test('violations follow the plan order', () => {
  const plan = {
    resource_changes: [
      change('z', 'aws_s3_bucket', { acl: 'public-read' }),
      change('a', 'aws_ebs_volume', { encrypted: false }),
    ],
  };
  expect(check(plan).map((violation) => violation.address)).toEqual(['z', 'a']);
});
`,
  },
  reference: {
    'src/guard.ts': `export interface Change {
  actions: string[];
  before: Record<string, any> | null;
  after: Record<string, any> | null;
}
export interface ResourceChange { address: string; type: string; change: Change }
export interface Plan { resource_changes: ResourceChange[] }
export interface Violation { rule: string; address: string }

const SENSITIVE_PORTS = [22, 3389, 3306, 5432, 6379, 27017];
const BLOCK_FLAGS = ['block_public_acls', 'block_public_policy', 'ignore_public_acls', 'restrict_public_buckets'];

function s3Public(type: string, after: Record<string, any>): boolean {
  if (type === 'aws_s3_bucket' || type === 'aws_s3_bucket_acl') return after.acl === 'public-read' || after.acl === 'public-read-write';
  if (type === 'aws_s3_bucket_public_access_block') return BLOCK_FLAGS.some((flag) => after[flag] === false);
  return false;
}

function openSensitivePort(after: Record<string, any>): boolean {
  return (after.ingress || []).some((rule: any) => {
    const open = (rule.cidr_blocks || []).includes('0.0.0.0/0') || (rule.ipv6_cidr_blocks || []).includes('::/0');
    if (!open) return false;
    if (rule.protocol === '-1') return true;
    return SENSITIVE_PORTS.some((port) => port >= rule.from_port && port <= rule.to_port);
  });
}

function unencrypted(type: string, after: Record<string, any>): boolean {
  if (type === 'aws_ebs_volume') return after.encrypted !== true;
  if (type === 'aws_db_instance') return after.storage_encrypted !== true;
  return false;
}

function protectedDestroy(rc: ResourceChange): boolean {
  const before = rc.change.before;
  return rc.change.actions.includes('delete') && !!before && !!before.tags && before.tags.protected === 'true';
}

export function check(plan: Plan): Violation[] {
  const violations: Violation[] = [];
  for (const rc of plan.resource_changes) {
    const add = (rule: string) => { violations.push({ rule, address: rc.address }); };
    const after = rc.change.after;
    if (after) {
      if (s3Public(rc.type, after)) add('s3-public-bucket');
      if (rc.type === 'aws_security_group' && openSensitivePort(after)) add('open-sensitive-port');
      if (unencrypted(rc.type, after)) add('unencrypted-storage');
    }
    if (protectedDestroy(rc)) add('protected-destroy');
  }
  return violations;
}

export function summarize(plan: Plan) {
  const summary = { create: 0, update: 0, delete: 0, blocked: 0 };
  for (const rc of plan.resource_changes) {
    if (rc.change.actions.includes('create')) summary.create += 1;
    if (rc.change.actions.includes('update')) summary.update += 1;
    if (rc.change.actions.includes('delete')) summary.delete += 1;
    if (protectedDestroy(rc)) summary.blocked += 1;
  }
  return summary;
}
`,
  },
  questions: {
    orientation: l('Por que analisar o plano do Terraform antes do apply é melhor do que escanear a infraestrutura depois? O que um plano não consegue dizer?', 'Why is analysing the Terraform plan before apply better than scanning the infrastructure afterwards? What can a plan not tell you?'),
    fix: l('Por que `after` é `null` quando um recurso é destruído e como isso quebra checagens ingênuas? Por que um bloqueio de acesso público desligado é tão grave quanto uma ACL pública?', 'Why is `after` `null` when a resource is destroyed and how does that break naive checks? Why is a disabled public access block as serious as a public ACL?'),
    extend: l('Por que `0.0.0.0/0` em SSH ou banco de dados é crítico, e que alternativas você usaria (bastion, SSM, VPN, private link)? Por que intervalos de portas precisam ser tratados?', 'Why is `0.0.0.0/0` on SSH or a database critical, and what alternatives would you use (bastion, SSM, VPN, private link)? Why do port ranges need handling?'),
    twist: l('Como tags `protected` funcionam como guarda-corpo, e como alguém poderia contorná-las? Compare essa checagem com `prevent_destroy`, políticas OPA/Sentinel e permissões de IAM.', 'How do `protected` tags work as a guardrail, and how could someone bypass them? Compare this check with `prevent_destroy`, OPA/Sentinel policies and IAM permissions.'),
    debrief,
  },
};

export const labsInfraScenarios: ProjectScenario[] = [dockerfileLint, k8sAuditor, netpolSimulator, terraformGuard];
