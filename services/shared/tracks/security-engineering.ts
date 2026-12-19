import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const secureEngineering: TrackModule = {
  id: 'secure-engineering', area: 'security', level: 'senior',
  title: t('Engenharia segura, DevSecOps e nuvem', 'Secure engineering, DevSecOps and cloud'),
  summary: t(
    'Segurança desde o design: SDLC seguro, cadeia de suprimentos, nuvem e contêineres, governança e arquitetura de segurança em escala.',
    'Security from the design stage: secure SDLC, supply chain, cloud and containers, governance and security architecture at scale.'),
  lessons: [
    lesson('secure-sdlc', t('SDLC seguro e testes de segurança', 'Secure SDLC and security testing'), t(
      `Segurança é mais barata quando entra **cedo** (*shift left*): corrigir uma falha de design em produção custa muito mais do que em um desenho.

## Modelagem de ameaças
Ainda no design, pergunte: **o que estamos construindo? o que pode dar errado? o que faremos a respeito? fizemos um bom trabalho?** O método **STRIDE** ajuda a listar ameaças: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. Desenhe um diagrama de fluxo de dados e marque as **fronteiras de confiança**.

## Codificação segura e revisão
- Valide entradas, codifique saídas, use consultas parametrizadas, falhe de forma segura.
- Na revisão de código, procure: autorização ausente, segredos no código, desserialização insegura, logs com dados sensíveis.
- Use checklists (OWASP ASVS, Top 10).

## Ferramentas automatizadas
- **SAST**: analisa o código-fonte sem executar (rápido, falsos positivos).
- **DAST**: ataca a aplicação em execução, de fora.
- **IAST**: instrumenta a aplicação durante testes.
- **SCA**: encontra dependências vulneráveis e licenças.
- **Secret scanning**: detecta chaves e tokens em commits (pre-commit e CI).
- **Fuzzing**: gera entradas inesperadas em massa para achar travamentos e falhas de parsing.

## Pipeline
\`\`\`
commit -> secret scan -> SAST + SCA -> build -> DAST em staging -> aprovação
\`\`\`
Bloqueie por severidade, mas mantenha um processo de exceção com prazo. Ferramentas sem dono viram ruído.`,
      `Security is cheaper when it comes in **early** (*shift left*): fixing a design flaw in production costs far more than fixing it on a diagram.

## Threat modelling
During design ask: **what are we building? what can go wrong? what will we do about it? did we do a good job?** The **STRIDE** method helps list threats: Spoofing, Tampering, Repudiation, Information disclosure, Denial of service, Elevation of privilege. Draw a data-flow diagram and mark the **trust boundaries**.

## Secure coding and review
- Validate input, encode output, use parameterised queries, fail safe.
- In code review look for: missing authorisation, secrets in code, unsafe deserialisation, logs with sensitive data.
- Use checklists (OWASP ASVS, Top 10).

## Automated tools
- **SAST**: analyses source code without running it (fast, false positives).
- **DAST**: attacks the running application from outside.
- **IAST**: instruments the application during tests.
- **SCA**: finds vulnerable dependencies and licences.
- **Secret scanning**: detects keys and tokens in commits (pre-commit and CI).
- **Fuzzing**: generates unexpected input in bulk to find crashes and parsing flaws.

## Pipeline
\`\`\`
commit -> secret scan -> SAST + SCA -> build -> DAST on staging -> approval
\`\`\`
Block by severity, but keep an exception process with an expiry. Tools nobody owns become noise.`), [
      ask(t('Qual ferramenta analisa o código-fonte sem executá-lo?', 'Which tool analyses source code without running it?'),
        t('SAST', 'SAST'),
        [t('DAST', 'DAST'), t('Load testing', 'Load testing'), t('Port scanning', 'Port scanning')],
        t('SAST é análise estática; DAST testa a aplicação em execução.', 'SAST is static analysis; DAST tests the running application.')),
      ask(t('Em STRIDE, o que significa o "T"?', 'In STRIDE, what does the "T" stand for?'),
        t('Tampering (adulteração)', 'Tampering'),
        [t('Throttling', 'Throttling'), t('Tokenization', 'Tokenization'), t('Tracing', 'Tracing')],
        t('Tampering é a alteração indevida de dados ou código.', 'Tampering is the unauthorised modification of data or code.')),
      ask(t('Quando a modelagem de ameaças rende mais?', 'When does threat modelling pay off most?'),
        t('Na fase de design, antes de escrever o código', 'In the design phase, before writing code'),
        [t('Somente após um incidente', 'Only after an incident'), t('Depois do lançamento', 'After the release'), t('Na auditoria anual', 'During the annual audit')],
        t('Falhas de design são as mais caras de corrigir depois.', 'Design flaws are the most expensive to fix later.')),
    ]),
    lesson('supply-chain', t('Cadeia de suprimentos e segredos', 'Supply chain and secrets'), t(
      `Seu software é, em grande parte, **código de terceiros**. Atacantes miram a cadeia porque um único pacote comprometido alcança milhares de vítimas.

## Ameaças comuns
- **Typosquatting**: pacote com nome parecido (reqeusts vs requests).
- **Dependency confusion**: um pacote público com o nome de um pacote interno e versão maior é instalado no lugar do privado → configure escopos/registries privados e reserve nomes.
- **Conta de mantenedor comprometida** ou pipeline adulterado.

## Controles
- **Lockfiles** e versões fixas; instale com o comando que respeita o lock (npm ci).
- **SBOM** (SPDX, CycloneDX): inventário de componentes para responder "estamos afetados?" em minutos.
- **Artefatos assinados**: Sigstore/cosign assinam imagens e builds; verifique antes de implantar. Busque **proveniência** (SLSA).
- **SCA** contínuo e atualizações automatizadas com revisão.

## Endurecendo CI/CD
- Runners efêmeros, permissões mínimas no token do pipeline, proteção de branch, revisão obrigatória.
- Ações de terceiros fixadas por hash do commit.
- Separe build de deploy; aprovações para produção.

## Gestão de segredos
- Nunca em código ou imagem. Use **Vault**, KMS e gerenciadores de segredos da nuvem.
- Segredos **de curta duração** e dinâmicos; rotação automática.
- Se um segredo vazou, **revogue primeiro** — apagar o commit não basta.`,
      `Your software is largely **third-party code**. Attackers target the chain because one compromised package reaches thousands of victims.

## Common threats
- **Typosquatting**: a package with a lookalike name (reqeusts vs requests).
- **Dependency confusion**: a public package named like an internal one, with a higher version, is installed instead of the private one → configure private scopes/registries and reserve names.
- **Compromised maintainer account** or tampered pipeline.

## Controls
- **Lockfiles** and pinned versions; install with the lock-respecting command (npm ci).
- **SBOM** (SPDX, CycloneDX): a component inventory to answer "are we affected?" in minutes.
- **Signed artefacts**: Sigstore/cosign sign images and builds; verify before deploying. Look for **provenance** (SLSA).
- Continuous **SCA** and automated updates with review.

## Hardening CI/CD
- Ephemeral runners, minimal permissions on the pipeline token, branch protection, mandatory review.
- Third-party actions pinned by commit hash.
- Separate build from deploy; approvals for production.

## Secrets management
- Never in code or images. Use **Vault**, KMS and cloud secret managers.
- **Short-lived**, dynamic secrets; automatic rotation.
- If a secret leaked, **revoke first** — deleting the commit is not enough.`), [
      ask(t('O que é dependency confusion?', 'What is dependency confusion?'),
        t('Instalar um pacote público malicioso com o nome de um pacote interno', 'Installing a malicious public package named like an internal one'),
        [t('Uma dependência circular entre módulos', 'A circular dependency between modules'), t('Conflito de versões no lockfile', 'A version conflict in the lockfile'), t('Um erro de licença', 'A licence error')],
        t('O gerenciador escolhe a versão mais alta, que vem do registro público.', 'The manager picks the highest version, which comes from the public registry.')),
      ask(t('Para que serve um SBOM?', 'What is an SBOM for?'),
        t('Inventariar componentes para saber rapidamente se uma falha nos afeta', 'Inventorying components to quickly know if a flaw affects us'),
        [t('Acelerar o build', 'Speeding up the build'), t('Criptografar o código', 'Encrypting the code'), t('Substituir testes automatizados', 'Replacing automated tests')],
        t('Quando surge uma CVE, o SBOM responde onde o componente é usado.', 'When a CVE appears, the SBOM tells where the component is used.')),
      ask(t('Um segredo foi commitado por engano. Qual o primeiro passo?', 'A secret was committed by mistake. What is the first step?'),
        t('Revogar e rotacionar o segredo', 'Revoke and rotate the secret'),
        [t('Apagar o commit e seguir em frente', 'Delete the commit and move on'), t('Renomear o repositório', 'Rename the repository'), t('Mover o segredo para um comentário', 'Move the secret into a comment')],
        t('O histórico e clones já podem ter copiado o valor; só a revogação o invalida.', 'History and clones may already hold the value; only revocation invalidates it.')),
    ]),
    lesson('cloud-containers', t('Nuvem e contêineres', 'Cloud and containers'), t(
      `## Responsabilidade compartilhada
O provedor protege a **nuvem** (hardware, hypervisor, instalações); você protege **o que coloca nela**: identidades, dados, configuração, aplicações e, em IaaS, o sistema operacional.

## Falhas típicas de nuvem
- **IAM permissivo**: políticas com Action e Resource "*". Aplique **mínimo privilégio**, funções temporárias em vez de chaves de longa duração, MFA.
- **Buckets públicos** por engano → bloqueio de acesso público no nível da conta, criptografia, logs de acesso.
- **Serviço de metadados e SSRF**: uma aplicação que busca URLs do usuário pode ser induzida a acessar o endpoint interno de metadados e vazar credenciais temporárias → use IMDSv2, filtre destinos e limite a rede de saída.
- **CSPM** monitora configurações e desvios continuamente.

## Contêineres e Kubernetes
- Imagens mínimas, de origem confiável, sem tag "latest"; escaneie vulnerabilidades.
- Rode como **usuário não root**, sistema de arquivos somente leitura, remova capabilities, nunca use contêineres privilegiados.
- **RBAC** mínimo, **Pod Security** (restricted), segredos via mecanismo próprio e não em variáveis de imagem.
- **Network policies**: negue tudo por padrão e libere só o necessário.

## IaC
Terraform/CloudFormation permitem revisar infraestrutura como código. Escaneie com ferramentas de IaC (checkov, tfsec) no pull request, antes de criar o recurso.`,
      `## Shared responsibility
The provider secures the **cloud** (hardware, hypervisor, facilities); you secure **what you put in it**: identities, data, configuration, applications and, on IaaS, the operating system.

## Typical cloud flaws
- **Permissive IAM**: policies with Action and Resource "*". Apply **least privilege**, temporary roles instead of long-lived keys, MFA.
- **Public buckets** by mistake → account-level public access block, encryption, access logs.
- **Metadata service and SSRF**: an application that fetches user-supplied URLs can be tricked into hitting the internal metadata endpoint and leaking temporary credentials → use IMDSv2, filter destinations and restrict egress.
- **CSPM** monitors configuration and drift continuously.

## Containers and Kubernetes
- Minimal images from trusted sources, no "latest" tag; scan for vulnerabilities.
- Run as a **non-root user**, read-only filesystem, drop capabilities, never use privileged containers.
- Minimal **RBAC**, **Pod Security** (restricted), secrets via the proper mechanism and not baked into images.
- **Network policies**: deny everything by default and allow only what is needed.

## IaC
Terraform/CloudFormation let you review infrastructure as code. Scan with IaC tools (checkov, tfsec) on the pull request, before the resource exists.`), [
      ask(t('Quem é responsável pela configuração dos buckets de armazenamento?', 'Who is responsible for configuring storage buckets?'),
        t('O cliente da nuvem', 'The cloud customer'),
        [t('Apenas o provedor', 'Only the provider'), t('O fabricante do hardware', 'The hardware manufacturer'), t('O provedor de DNS', 'The DNS provider')],
        t('No modelo de responsabilidade compartilhada, configuração e dados são do cliente.', 'In the shared responsibility model, configuration and data belong to the customer.')),
      ask(t('Por que SSRF é perigoso em nuvem?', 'Why is SSRF dangerous in the cloud?'),
        t('Pode alcançar o serviço de metadados e vazar credenciais temporárias', 'It can reach the metadata service and leak temporary credentials'),
        [t('Apaga automaticamente os buckets', 'It automatically deletes buckets'), t('Desliga o balanceador', 'It shuts down the load balancer'), t('Troca a região da conta', 'It changes the account region')],
        t('O servidor da aplicação é confiável para a rede interna, e o atacante o usa como proxy.', 'The application server is trusted by the internal network, and the attacker uses it as a proxy.')),
      ask(t('Qual postura de network policy é a recomendada?', 'Which network policy posture is recommended?'),
        t('Negar tudo por padrão e permitir apenas o necessário', 'Deny everything by default and allow only what is needed'),
        [t('Permitir tudo e bloquear o que der problema', 'Allow everything and block what causes problems'), t('Liberar apenas a porta 80', 'Open only port 80'), t('Desativar políticas em produção', 'Disable policies in production')],
        t('Default deny reduz a superfície de movimento lateral.', 'Default deny reduces the lateral movement surface.')),
    ]),
    lesson('governance-architecture', t('Governança e arquitetura de segurança', 'Governance and security architecture'), t(
      `## Princípios de arquitetura
- **Defesa em profundidade**: várias camadas independentes (rede, identidade, aplicação, dados, monitoramento) — a falha de uma não derruba tudo.
- **Zero trust**: "nunca confie, sempre verifique". Autentique e autorize cada requisição por identidade, dispositivo e contexto, sem confiar na rede interna.
- **Mínimo privilégio** e **segurança por padrão**.

## Conformidade
- **ISO 27001**: sistema de gestão de segurança da informação certificável.
- **SOC 2**: relatório de controles (segurança, disponibilidade, confidencialidade...) para clientes.
- **PCI DSS**: obrigatório para quem trata dados de cartão.
- **LGPD**: lei brasileira de proteção de dados pessoais — base legal, direitos do titular, notificação de incidentes à ANPD.
Conformidade **não é** segurança: é o mínimo documentado e auditável.

## Cultura e pessoas
- **Security champions**: engenheiros dentro dos times que levam práticas seguras.
- **Programas de bug bounty** e **política de divulgação responsável (VDP)**: pesquisadores reportam dentro de regras claras de escopo e safe harbor.
- **Prontidão para incidentes**: plano, papéis, exercícios (*tabletop*), contatos e backups testados.

## Métricas
Tempo de correção por severidade, cobertura de MFA, % de ativos escaneados, MTTD/MTTR. Meça resultados, não volume de alertas.

## Carreira
Caminhos: AppSec, cloud security, blue team/SOC, red team, GRC, arquitetura. Base comum: redes, sistemas, programação, comunicação de risco. Certificações (Security+, OSCP, CISSP) ajudam, mas portfólio e prática pesam.`,
      `## Architecture principles
- **Defence in depth**: several independent layers (network, identity, application, data, monitoring) — one failing does not bring everything down.
- **Zero trust**: "never trust, always verify". Authenticate and authorise every request by identity, device and context, without trusting the internal network.
- **Least privilege** and **secure by default**.

## Compliance
- **ISO 27001**: a certifiable information security management system.
- **SOC 2**: a controls report (security, availability, confidentiality...) for customers.
- **PCI DSS**: mandatory for anyone handling card data.
- **LGPD**: Brazil's personal data protection law — legal basis, data subject rights, incident notification to the ANPD.
Compliance **is not** security: it is the documented, auditable minimum.

## Culture and people
- **Security champions**: engineers inside teams who carry secure practices.
- **Bug bounty programmes** and **vulnerability disclosure policies (VDP)**: researchers report within clear scope and safe-harbour rules.
- **Incident readiness**: plan, roles, tabletop exercises, contacts and tested backups.

## Metrics
Time to fix by severity, MFA coverage, % of assets scanned, MTTD/MTTR. Measure outcomes, not alert volume.

## Career
Paths: AppSec, cloud security, blue team/SOC, red team, GRC, architecture. Common base: networking, systems, programming, risk communication. Certifications (Security+, OSCP, CISSP) help, but portfolio and practice weigh more.`), [
      ask(t('O que significa zero trust?', 'What does zero trust mean?'),
        t('Verificar cada requisição, sem confiar na rede interna por padrão', 'Verifying every request, without trusting the internal network by default'),
        [t('Não usar senhas em lugar nenhum', 'Using no passwords anywhere'), t('Confiar em tudo dentro da VPN', 'Trusting everything inside the VPN'), t('Bloquear todo acesso externo', 'Blocking all external access')],
        t('A localização na rede não concede confiança; identidade e contexto sim.', 'Network location grants no trust; identity and context do.')),
      ask(t('Qual padrão é obrigatório para quem processa dados de cartão?', 'Which standard is mandatory for those who process card data?'),
        t('PCI DSS', 'PCI DSS'),
        [t('ISO 9001', 'ISO 9001'), t('SOC 1 apenas', 'SOC 1 only'), t('WCAG', 'WCAG')],
        t('O PCI DSS é exigido pelas bandeiras de cartão.', 'PCI DSS is required by the card brands.')),
      ask(t('O que é um security champion?', 'What is a security champion?'),
        t('Um engenheiro de um time de produto que promove práticas seguras', 'An engineer in a product team who promotes secure practices'),
        [t('O responsável por assinar contratos', 'The person who signs contracts'), t('Um robô de varredura', 'A scanning robot'), t('O fornecedor de firewall', 'The firewall vendor')],
        t('Escala a segurança levando-a para dentro dos times.', 'It scales security by bringing it into the teams.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'iam-wildcards', title: t('Auditoria de política IAM', 'IAM policy audit'),
      prompt: t('A política tem `Statement` (lista, ou um único objeto) com `Effect`, `Action` e `Resource` (texto ou lista). Para cada statement `Allow` de índice `i`, gere `"i:action"` se alguma ação for `"*"` ou terminar em `":*"`, e `"i:resource"` se algum recurso for exatamente `"*"`. Ação vem antes de recurso; ordem dos statements preservada. Statements `Deny` são ignorados.', 'The policy has `Statement` (a list, or a single object) with `Effect`, `Action` and `Resource` (string or list). For each `Allow` statement at index `i`, emit `"i:action"` if any action is `"*"` or ends with `":*"`, and `"i:resource"` if any resource is exactly `"*"`. Action comes before resource; statement order is kept. `Deny` statements are ignored.'),
      functionName: 'auditPolicy', params: 'policy: object', returns: 'string[]',
      cases: [
        { args: [{ Statement: [{ Effect: 'Allow', Action: '*', Resource: '*' }] }], expected: ['0:action', '0:resource'] },
        { args: [{ Statement: [{ Effect: 'Allow', Action: ['s3:GetObject', 's3:*'], Resource: 'arn:aws:s3:::bucket/*' }] }], expected: ['0:action'] },
        { args: [{ Statement: [{ Effect: 'Deny', Action: '*', Resource: '*' }] }], expected: [] },
        { args: [{ Statement: { Effect: 'Allow', Action: 'iam:*', Resource: ['*'] } }], expected: ['0:action', '0:resource'] },
        { args: [{ Statement: [{ Effect: 'Allow', Action: 's3:GetObject', Resource: 'arn:aws:s3:::b/x' }, { Effect: 'Allow', Action: ['ec2:Describe*'], Resource: '*' }] }], expected: ['1:resource'] },
      ],
      solution: `function auditPolicy(policy) {
  const list = (value) => (Array.isArray(value) ? value : [value]);
  const statements = list(policy.Statement);
  const findings = [];
  statements.forEach((statement, i) => {
    if (statement.Effect !== 'Allow') return;
    const actions = list(statement.Action);
    const resources = list(statement.Resource);
    if (actions.some((action) => action === '*' || action.endsWith(':*'))) findings.push(i + ':action');
    if (resources.some((resource) => resource === '*')) findings.push(i + ':resource');
  });
  return findings;
}`,
    }),
    challenge({
      id: 'advisory-ranges', title: t('Dependências vs avisos de segurança', 'Dependencies vs security advisories'),
      prompt: t('`deps` tem itens `"pacote@1.2.3"`; `advisories` tem itens `"pacote >=1.0.0 <1.4.2"` (restrições separadas por espaço, operadores `<`, `<=`, `>`, `>=`, `=`). Devolva, na ordem de `deps`, as dependências que satisfazem **todas** as restrições de algum aviso do mesmo pacote. Compare versões numericamente (1.10.0 > 1.9.0).', '`deps` has items `"package@1.2.3"`; `advisories` has items `"package >=1.0.0 <1.4.2"` (space-separated constraints, operators `<`, `<=`, `>`, `>=`, `=`). Return, in `deps` order, the dependencies that satisfy **all** the constraints of some advisory for the same package. Compare versions numerically (1.10.0 > 1.9.0).'),
      functionName: 'findVulnerable', params: 'deps: string[], advisories: string[]', returns: 'string[]',
      cases: [
        { args: [['lodash@4.17.15', 'express@4.18.2', 'lodash@4.17.21'], ['lodash >=4.0.0 <4.17.21']], expected: ['lodash@4.17.15'] },
        { args: [['a@1.10.0'], ['a <1.9.0']], expected: [] },
        { args: [['a@1.2.3'], ['a <=1.2.3']], expected: ['a@1.2.3'] },
        { args: [['a@2.0.0', 'b@0.1.0'], ['a <2.0.0', 'b <1.0.0']], expected: ['b@0.1.0'] },
        { args: [['a@1.2.3'], ['a >1.2.3']], expected: [] },
        { args: [['a@1.0.0'], ['a =1.0.0', 'a >5.0.0']], expected: ['a@1.0.0'] },
        { args: [[], ['a <1.0.0']], expected: [] },
      ],
      solution: `function findVulnerable(deps, advisories) {
  const cmp = (x, y) => {
    const a = x.split('.').map(Number);
    const b = y.split('.').map(Number);
    for (let i = 0; i < 3; i++) {
      const d = (a[i] || 0) - (b[i] || 0);
      if (d !== 0) return d;
    }
    return 0;
  };
  const ok = (version, rule) => {
    const m = /^(<=|>=|<|>|=)(.+)$/.exec(rule);
    const c = cmp(version, m[2]);
    if (m[1] === '<') return c < 0;
    if (m[1] === '<=') return c <= 0;
    if (m[1] === '>') return c > 0;
    if (m[1] === '>=') return c >= 0;
    return c === 0;
  };
  return deps.filter((dep) => {
    const at = dep.lastIndexOf('@');
    const name = dep.slice(0, at);
    const version = dep.slice(at + 1);
    return advisories.some((advisory) => {
      const parts = advisory.split(' ');
      return parts[0] === name && parts.slice(1).every((rule) => ok(version, rule));
    });
  });
}`,
    }),
    challenge({
      id: 'secret-scan', title: t('Detector de segredos', 'Secret detector'),
      prompt: t('Devolva os números de linha (a partir de 1) que parecem conter segredos: uma chave de acesso `AKIA` seguida de 16 letras maiúsculas/dígitos, um cabeçalho `-----BEGIN ... PRIVATE KEY-----`, ou `password`/`secret`/`token` (qualquer caixa) atribuído com `=` ou `:` a um texto entre aspas de pelo menos 8 caracteres. Os valores dos testes são falsos.', 'Return the line numbers (starting at 1) that look like they contain secrets: an `AKIA` access key followed by 16 uppercase letters/digits, a `-----BEGIN ... PRIVATE KEY-----` header, or `password`/`secret`/`token` (any case) assigned with `=` or `:` to a quoted string of at least 8 characters. The values in the tests are fake.'),
      functionName: 'scanSecrets', params: 'lines: string[]', returns: 'number[]',
      cases: [
        { args: [['key = AKIAIOSFODNN7EXAMPLE', 'hello', '-----BEGIN RSA PRIVATE KEY-----', 'password: "hunter2hunter2"']], expected: [1, 3, 4] },
        { args: [['AKIA123', 'password = "short"', 'token=abc']], expected: [] },
        { args: [['DB_PASSWORD="supersecret1"', "const Secret = 'abcdefgh'"]], expected: [1, 2] },
        { args: [[]], expected: [] },
        { args: [['x', '-----BEGIN PRIVATE KEY-----', 'AKIAABCDEFGHIJKLMNOP']], expected: [2, 3] },
      ],
      solution: `function scanSecrets(lines) {
  const patterns = [
    /AKIA[0-9A-Z]{16}/,
    /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
    /(password|secret|token) *[=:] *["'][^"']{8,}["']/i,
  ];
  const found = [];
  lines.forEach((line, index) => {
    if (patterns.some((pattern) => pattern.test(line))) found.push(index + 1);
  });
  return found;
}`,
    }),
    challenge({
      id: 'dockerfile-risks', title: t('Práticas arriscadas em Dockerfile', 'Risky Dockerfile practices'),
      prompt: t('Cada item é uma instrução (`"FROM node:latest"`). Gere, em ordem de linha (a partir de 1), `"N:latest-tag"` para FROM sem tag ou com `:latest` (ignore `scratch` e imagens com `@digest`; o apelido `AS x` é ignorado), `"N:add-url"` para ADD com `http://` ou `https://`, e `"N:root-user"` para `USER root` ou `USER 0`. Ao final, se não houver nenhuma instrução USER, acrescente `"0:no-user"`. Instruções não diferenciam maiúsculas.', 'Each item is an instruction (`"FROM node:latest"`). Emit, in line order (from 1), `"N:latest-tag"` for FROM with no tag or `:latest` (ignore `scratch` and images with an `@digest`; the `AS x` alias is ignored), `"N:add-url"` for ADD with `http://` or `https://`, and `"N:root-user"` for `USER root` or `USER 0`. At the end, if there is no USER instruction, append `"0:no-user"`. Instructions are case-insensitive.'),
      functionName: 'dockerRisks', params: 'lines: string[]', returns: 'string[]',
      cases: [
        { args: [['FROM node:latest', 'ADD https://x.test/a.tgz /a', 'USER root']], expected: ['1:latest-tag', '2:add-url', '3:root-user'] },
        { args: [['FROM node:20-alpine', 'COPY . .', 'USER app']], expected: [] },
        { args: [['FROM ubuntu', 'RUN apt-get update']], expected: ['1:latest-tag', '0:no-user'] },
        { args: [['FROM scratch', 'from alpine@sha256:abc AS build', 'USER 1000']], expected: [] },
        { args: [[]], expected: ['0:no-user'] },
        { args: [['FROM registry.local:5000/app', 'ADD local.tgz /a', 'USER 0']], expected: ['1:latest-tag', '3:root-user'] },
      ],
      solution: `function dockerRisks(lines) {
  const found = [];
  let hasUser = false;
  lines.forEach((line, index) => {
    const parts = line.trim().split(/ +/);
    const op = parts[0].toUpperCase();
    const n = index + 1;
    if (op === 'FROM') {
      const image = parts[1];
      if (image === 'scratch' || image.includes('@')) return;
      const last = image.slice(image.lastIndexOf('/') + 1);
      const colon = last.indexOf(':');
      if (colon === -1 || last.slice(colon + 1) === 'latest') found.push(n + ':latest-tag');
    } else if (op === 'ADD') {
      if (parts.slice(1).some((part) => part.startsWith('http://') || part.startsWith('https://'))) found.push(n + ':add-url');
    } else if (op === 'USER') {
      hasUser = true;
      if (parts[1] === 'root' || parts[1] === '0') found.push(n + ':root-user');
    }
  });
  if (!hasUser) found.push('0:no-user');
  return found;
}`,
    }),
  ],
  projects: [], designProblems: ['secrets-management-platform'],
};
