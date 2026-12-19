import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

const md = (...lines: string[]) => lines.join('\n');

export const devsecops: TrackModule = {
  id: 'devsecops-pipeline', area: 'security', level: 'mid',
  title: t('DevSecOps: segurança no pipeline', 'DevSecOps: security in the pipeline'),
  summary: t(
    'Leve a segurança para dentro do CI/CD: gates, varreduras, endurecimento de pipeline e segredos, IaC e contêineres, runtime e métricas.',
    'Bring security into CI/CD: gates, scanners, pipeline and secrets hardening, IaC and containers, runtime and metrics.',
  ),
  lessons: [
    lesson('devsecops-gates',
      t('Cultura DevSecOps e os gates do pipeline', 'DevSecOps culture and the pipeline gates'),
      t(md(
        '## Shift-left, mas sem largar o resto',
        '',
        'DevSecOps é a segurança tratada como parte do fluxo de entrega, não como uma auditoria no fim. **Shift-left** significa achar o problema onde ele é mais barato de corrigir: no editor e no pull request, não em produção.',
        '',
        'Cultura vem antes de ferramenta: o time dono do código é dono do risco, a equipe de segurança vira plataforma e consultoria, e o feedback chega em minutos, dentro da ferramenta que o dev já usa.',
        '',
        '## Os gates de um pipeline',
        '',
        '- **Pre-commit**: secret scanning local (Gitleaks), lint de segurança, hooks rápidos.',
        '- **Build**: SAST (Semgrep, CodeQL), SCA/dependências (Dependabot, Trivy), geração de SBOM.',
        '- **Test**: testes de segurança, DAST (OWASP ZAP) contra um ambiente efêmero, fuzzing.',
        '- **Deploy**: scan de IaC (checkov, tfsec), scan e assinatura de imagem, políticas de admissão.',
        '- **Runtime**: detecção de comportamento, monitoramento de vulnerabilidades novas, resposta.',
        '',
        '## Mapa de ferramentas',
        '',
        '| Categoria | Acha | Exemplos |',
        '|---|---|---|',
        '| SAST | falhas no código próprio | Semgrep, CodeQL |',
        '| SCA | CVEs em dependências | Dependabot, Trivy |',
        '| Secrets | chaves e tokens no repositório | Gitleaks |',
        '| DAST | falhas na aplicação rodando | ZAP |',
        '| IaC / contêiner | má configuração | checkov, tfsec, Trivy |',
        '',
        '## Triagem e fadiga de alertas',
        '',
        'Mil alertas viram zero atenção. Priorize por severidade, alcançabilidade (o código vulnerável é chamado?) e exposição. Comece com poucas regras de alta confiança, ajuste falsos positivos e meça a taxa de ruído.',
        '',
        '## Política de quebrar o build',
        '',
        'Comece em modo **informativo**, depois **bloqueie só o que é crítico e de alta confiança** (segredo vazado, CVE crítico explorável). Todo bloqueio precisa de caminho de exceção com dono e prazo.',
      ), md(
        '## Shift-left, without dropping the rest',
        '',
        'DevSecOps treats security as part of the delivery flow, not an audit at the end. **Shift-left** means finding the problem where it is cheapest to fix: in the editor and the pull request, not in production.',
        '',
        'Culture comes before tooling: the team that owns the code owns the risk, the security team becomes a platform and advisor, and feedback arrives in minutes, inside the tool the developer already uses.',
        '',
        '## The gates of a pipeline',
        '',
        '- **Pre-commit**: local secret scanning (Gitleaks), security lint, fast hooks.',
        '- **Build**: SAST (Semgrep, CodeQL), SCA/dependencies (Dependabot, Trivy), SBOM generation.',
        '- **Test**: security tests, DAST (OWASP ZAP) against an ephemeral environment, fuzzing.',
        '- **Deploy**: IaC scanning (checkov, tfsec), image scan and signing, admission policies.',
        '- **Runtime**: behaviour detection, monitoring for new vulnerabilities, response.',
        '',
        '## Tooling map',
        '',
        '| Category | Finds | Examples |',
        '|---|---|---|',
        '| SAST | flaws in your own code | Semgrep, CodeQL |',
        '| SCA | CVEs in dependencies | Dependabot, Trivy |',
        '| Secrets | keys and tokens in the repo | Gitleaks |',
        '| DAST | flaws in the running app | ZAP |',
        '| IaC / container | misconfiguration | checkov, tfsec, Trivy |',
        '',
        '## Triage and alert fatigue',
        '',
        'A thousand alerts become zero attention. Prioritise by severity, reachability (is the vulnerable code called?) and exposure. Start with few high-confidence rules, tune false positives and measure the noise rate.',
        '',
        '## Breaking-the-build policy',
        '',
        'Start in **informational** mode, then **block only what is critical and high-confidence** (a leaked secret, an exploitable critical CVE). Every block needs an exception path with an owner and an expiry.',
      )),
      [
        ask(t('O que significa shift-left em DevSecOps?', 'What does shift-left mean in DevSecOps?'),
          t('Achar e corrigir problemas de segurança o mais cedo possível, perto de quem escreve o código', 'Finding and fixing security problems as early as possible, close to whoever writes the code'),
          [t('Mover o time de segurança para o fim do projeto', 'Moving the security team to the end of the project'), t('Rodar todos os scans só em produção', 'Running every scan only in production'), t('Trocar o pentest por scanners automáticos', 'Replacing the pentest with automated scanners')],
          t('O custo de corrigir cresce ao longo do ciclo; feedback no PR é o mais barato.', 'The cost of fixing grows along the lifecycle; feedback in the PR is the cheapest.')),
        ask(t('Qual ferramenta acha segredos commitados por engano?', 'Which tool finds secrets committed by mistake?'),
          t('Gitleaks', 'Gitleaks'),
          [t('OWASP ZAP', 'OWASP ZAP'), t('checkov', 'checkov'), t('Falco', 'Falco')],
          t('Gitleaks é um secret scanner; ZAP é DAST, checkov é IaC e Falco é runtime.', 'Gitleaks is a secret scanner; ZAP is DAST, checkov is IaC and Falco is runtime.')),
        ask(t('Como evitar fadiga de alertas ao introduzir um scanner?', 'How do you avoid alert fatigue when introducing a scanner?'),
          t('Começar com poucas regras de alta confiança, ajustar falsos positivos e bloquear só o crítico', 'Start with few high-confidence rules, tune false positives and block only the critical'),
          [t('Ativar todas as regras bloqueando o build desde o dia um', 'Enable every rule blocking the build from day one'), t('Desligar o scanner quando houver ruído', 'Turn the scanner off when it is noisy'), t('Enviar todos os alertas por e-mail para o time inteiro', 'Email every alert to the whole team')],
          t('Confiança no sinal é o que mantém o gate ativo; ruído leva ao desligamento.', 'Trust in the signal is what keeps the gate on; noise leads to it being switched off.')),
      ]),

    lesson('devsecops-pipeline-secrets',
      t('Endurecendo o pipeline e os segredos', 'Hardening the pipeline and the secrets'),
      t(md(
        '## O pipeline é um alvo',
        '',
        'O CI/CD tem acesso a código, segredos e produção. Quem o compromete herda tudo isso. Os riscos mais comuns no GitHub Actions e no GitLab CI:',
        '',
        '- **Actions de terceiros por tag**: `uses: dono/acao@v3` pode mudar de conteúdo. Fixe por **SHA de commit** (40 hex) e deixe o Dependabot atualizar.',
        '- **Token com poder demais**: declare `permissions:` mínimas (`contents: read`) por job; evite `write-all`.',
        '- **Chaves de longa duração**: prefira **OIDC** para a nuvem. O job pede um token curto, sem segredo armazenado.',
        '- **Código não confiável**: `pull_request_target` roda com segredos no contexto do repositório base. Nunca faça checkout e execute código do PR nele.',
        '- **Injeção de script**: `run: echo "${{ github.event.pull_request.title }}"` deixa o título virar comando. Passe por variável de ambiente e use `"$TITLE"`.',
        '',
        '```yaml',
        'permissions:',
        '  contents: read',
        'steps:',
        '  - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4',
        '  - run: echo "$TITLE"',
        '    env:',
        '      TITLE: ${{ github.event.pull_request.title }}',
        '```',
        '',
        '## Controles da plataforma',
        '',
        '- **Branches protegidas**, revisão obrigatória, status checks obrigatórios.',
        '- **Commits assinados** e CODEOWNERS para arquivos de pipeline.',
        '- Runners efêmeros; ambientes de deploy com aprovação.',
        '',
        '## Gestão de segredos',
        '',
        '- Cofre (Vault, KMS, gerenciador da nuvem): o segredo é buscado na hora, com política e auditoria.',
        '- **Rotação** automática e curta; segredo estático é dívida.',
        '- **Nunca no git**: remover do histórico não basta. Um segredo que vazou está **comprometido** e deve ser **revogado e rotacionado**.',
      ), md(
        '## The pipeline is a target',
        '',
        'CI/CD has access to code, secrets and production. Whoever compromises it inherits all of that. The most common risks in GitHub Actions and GitLab CI:',
        '',
        '- **Third-party actions by tag**: `uses: owner/action@v3` can change content. Pin by **commit SHA** (40 hex) and let Dependabot update it.',
        '- **A token with too much power**: declare minimal `permissions:` per job; avoid `write-all`.',
        '- **Long-lived keys**: prefer **OIDC** for the cloud. The job asks for a short-lived token, with no stored secret.',
        '- **Untrusted code**: `pull_request_target` runs with secrets in the base repository context. Never check out and run PR code in it.',
        '- **Script injection**: `run: echo "${{ github.event.pull_request.title }}"` lets the title become a command. Pass it through an environment variable and use `"$TITLE"`.',
        '',
        '```yaml',
        'permissions:',
        '  contents: read',
        'steps:',
        '  - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4',
        '  - run: echo "$TITLE"',
        '    env:',
        '      TITLE: ${{ github.event.pull_request.title }}',
        '```',
        '',
        '## Platform controls',
        '',
        '- **Protected branches**, required reviews, required status checks.',
        '- **Signed commits** and CODEOWNERS for pipeline files.',
        '- Ephemeral runners; deploy environments with approval.',
        '',
        '## Secrets management',
        '',
        '- A vault (Vault, KMS, the cloud manager): the secret is fetched on demand, with policy and audit.',
        '- Automatic, short **rotation**; a static secret is debt.',
        '- **Never in git**: removing it from history is not enough. A leaked secret is **compromised** and must be **revoked and rotated**.',
      )),
      [
        ask(t('Por que fixar uma action por SHA de commit?', 'Why pin an action by commit SHA?'),
          t('Uma tag pode ser movida para código malicioso; o SHA é imutável', 'A tag can be moved to malicious code; the SHA is immutable'),
          [t('O SHA deixa o workflow mais rápido', 'The SHA makes the workflow faster'), t('Tags são proibidas pelo GitHub', 'Tags are forbidden by GitHub'), t('O SHA dispensa permissões no token', 'The SHA removes the need for token permissions')],
          t('Tags são ponteiros mutáveis; um SHA completo identifica exatamente um conteúdo.', 'Tags are mutable pointers; a full SHA identifies exactly one content.')),
        ask(t('Qual a melhor forma de o pipeline acessar a nuvem?', 'What is the best way for the pipeline to reach the cloud?'),
          t('OIDC com token de curta duração, sem chave armazenada', 'OIDC with a short-lived token, no stored key'),
          [t('Uma chave de acesso de longa duração em variável do CI', 'A long-lived access key in a CI variable'), t('Chave commitada em um arquivo criptografado simples', 'A key committed in a simply encrypted file'), t('Uma senha compartilhada pelo time no chat', 'A password shared by the team in chat')],
          t('OIDC elimina o segredo estático: não há o que vazar nem rotacionar.', 'OIDC removes the static secret: nothing to leak or rotate.')),
        ask(t('Uma chave de API foi commitada e depois apagada em outro commit. O que fazer?', 'An API key was committed and then deleted in a later commit. What to do?'),
          t('Revogar e rotacionar a chave, pois ela continua no histórico', 'Revoke and rotate the key, since it is still in the history'),
          [t('Nada, o commit de remoção resolve', 'Nothing, the removal commit fixes it'), t('Apenas avisar o time para não usá-la', 'Only tell the team not to use it'), t('Esperar a chave expirar sozinha', 'Wait for the key to expire on its own')],
          t('Quem clonou ou viu o histórico já tem a chave: trate como comprometida.', 'Anyone who cloned or saw the history already has the key: treat it as compromised.')),
      ]),

    lesson('devsecops-iac-containers',
      t('IaC, políticas como código e contêineres', 'IaC, policy as code and containers'),
      t(md(
        '## Infraestrutura como código também tem bugs',
        '',
        'Terraform, Bicep e CloudFormation descrevem a infraestrutura em arquivos revisáveis, então dá para **escanear antes de aplicar**. checkov e tfsec acham bucket público, security group aberto para o mundo, disco sem criptografia, banco sem backup.',
        '',
        '- Rode o scan no PR, em cima do **plano**, e comente o achado na linha.',
        '- Módulos internos aprovados valem mais do que corrigir cada recurso à mão.',
        '- **Drift**: a infraestrutura real diverge do código (mudança manual). Detecte com `plan` agendado e trate como incidente de processo.',
        '',
        '## Política como código',
        '',
        'Regras de conformidade viram código versionado e testável:',
        '',
        '- **OPA / Conftest**: políticas em Rego aplicadas a planos Terraform, manifests e pipelines.',
        '- **Kyverno**: políticas nativas do Kubernetes (YAML), que validam, mutam e geram recursos.',
        '- **Admission control**: o cluster recusa o que viola a política (imagem sem assinatura, pod privilegiado) no momento do deploy.',
        '',
        '## Contêineres mínimos e seguros',
        '',
        '- Imagem **mínima** (distroless, alpine, scratch): menos pacotes, menos CVEs e menos ferramentas para o atacante.',
        '- Rodar como **non-root**, com `readOnlyRootFilesystem`, sem `privileged` e sem capabilities extras.',
        '- Fixar a base por digest e reconstruir com frequência.',
        '- **Scan de imagem** (Trivy) no build e de novo periodicamente no registro.',
        '',
        '## Cadeia de suprimentos',
        '',
        '- **SBOM** (SPDX, CycloneDX): inventário do que está na imagem, para responder rápido a uma nova CVE.',
        '- **Assinatura** com cosign: o pipeline assina a imagem e o admission controller só aceita imagens assinadas.',
        '- Proveniência (SLSA): prova de onde e como o artefato foi construído.',
      ), md(
        '## Infrastructure as code has bugs too',
        '',
        'Terraform, Bicep and CloudFormation describe infrastructure in reviewable files, so you can **scan before applying**. checkov and tfsec find public buckets, security groups open to the world, unencrypted disks, databases without backup.',
        '',
        '- Run the scan in the PR, on top of the **plan**, and comment the finding on the line.',
        '- Approved internal modules beat fixing each resource by hand.',
        '- **Drift**: real infrastructure diverges from the code (a manual change). Detect it with a scheduled `plan` and treat it as a process incident.',
        '',
        '## Policy as code',
        '',
        'Compliance rules become versioned, testable code:',
        '',
        '- **OPA / Conftest**: Rego policies applied to Terraform plans, manifests and pipelines.',
        '- **Kyverno**: Kubernetes-native policies (YAML) that validate, mutate and generate resources.',
        '- **Admission control**: the cluster rejects what violates policy (an unsigned image, a privileged pod) at deploy time.',
        '',
        '## Minimal, safe containers',
        '',
        '- A **minimal** image (distroless, alpine, scratch): fewer packages, fewer CVEs and fewer tools for the attacker.',
        '- Run as **non-root**, with `readOnlyRootFilesystem`, no `privileged` and no extra capabilities.',
        '- Pin the base by digest and rebuild often.',
        '- **Image scan** (Trivy) at build and again periodically in the registry.',
        '',
        '## Supply chain',
        '',
        '- **SBOM** (SPDX, CycloneDX): an inventory of what is in the image, to answer a new CVE quickly.',
        '- **Signing** with cosign: the pipeline signs the image and the admission controller only accepts signed images.',
        '- Provenance (SLSA): proof of where and how the artifact was built.',
      )),
      [
        ask(t('Para que serve um SBOM?', 'What is an SBOM for?'),
          t('Inventariar os componentes de um artefato para saber rápido se uma nova CVE o afeta', 'Inventorying the components of an artifact to quickly know whether a new CVE affects it'),
          [t('Acelerar o build da imagem', 'Speeding up the image build'), t('Substituir a assinatura da imagem', 'Replacing the image signature'), t('Criptografar as dependências', 'Encrypting the dependencies')],
          t('Sem inventário, achar quais serviços usam a biblioteca afetada vira caça manual.', 'Without an inventory, finding which services use the affected library becomes a manual hunt.')),
        ask(t('Qual combinação endurece a execução de um contêiner?', 'Which combination hardens how a container runs?'),
          t('Non-root, sistema de arquivos somente leitura e imagem mínima', 'Non-root, read-only filesystem and a minimal image'),
          [t('Root, modo privilegiado e imagem completa', 'Root, privileged mode and a full image'), t('Montar o socket do Docker para facilitar o debug', 'Mounting the Docker socket to ease debugging'), t('Imagem com tag latest e shell instalado', 'An image with the latest tag and a shell installed')],
          t('Cada item reduz o que um atacante pode fazer se conseguir executar código no contêiner.', 'Each item reduces what an attacker can do if they get code execution in the container.')),
        ask(t('O que o admission control faz com uma imagem sem assinatura válida?', 'What does admission control do with an image without a valid signature?'),
          t('Recusa o deploy conforme a política (Kyverno, OPA)', 'Rejects the deploy according to policy (Kyverno, OPA)'),
          [t('Aceita e apenas registra um log', 'Accepts it and only writes a log line'), t('Assina a imagem automaticamente', 'Signs the image automatically'), t('Remove a imagem do registro', 'Removes the image from the registry')],
          t('É o último gate antes do runtime: o cluster só roda o que a política permite.', 'It is the last gate before runtime: the cluster only runs what policy allows.')),
      ]),

    lesson('devsecops-runtime-metrics',
      t('Runtime, gestão de vulnerabilidades e métricas', 'Runtime, vulnerability management and metrics'),
      t(md(
        '## Segurança não termina no deploy',
        '',
        'Vulnerabilidades novas surgem todo dia contra código que já está rodando. O runtime precisa de olhos próprios.',
        '',
        '- **Observabilidade para segurança**: logs de autenticação, auditoria de acesso, métricas de erros 401/403 e tráfego anômalo, tudo centralizado e correlacionável.',
        '- **Detecção em runtime** (Falco): regras sobre syscalls, como shell dentro de contêiner, leitura de `/etc/shadow`, conexão de saída inesperada.',
        '- Alertas ligados a um runbook e a um responsável, não a um canal ignorado.',
        '',
        '## Gestão de vulnerabilidades',
        '',
        'Defina **SLAs de correção por severidade**, por exemplo crítica 7 dias, alta 30, média 90, baixa 180. Meça atrasos e escale os que estouram.',
        '',
        '- **Exceções / waivers**: aceitar um risco exige justificativa, dono, controle compensatório e **data de expiração**. Sem expiração, a exceção vira permanente.',
        '- Priorize por exploração real (EPSS, KEV) e exposição, não só pelo CVSS.',
        '',
        '## Métricas que importam',
        '',
        '- **DORA**: frequência de deploy, lead time, taxa de falha de mudança, tempo de recuperação. Segurança forte não deve derrubá-las.',
        '- **MTTR de vulnerabilidades**: tempo médio entre achar e corrigir.',
        '- **% de pipelines com gates** e cobertura de scanners por repositório.',
        '- Vulnerabilidades abertas fora do SLA e idade média das exceções.',
        '',
        '## Pessoas e maturidade',
        '',
        '- **Security champions**: um dev em cada time que leva a pauta de segurança e fala com a equipe central.',
        '- **Modelos de maturidade** (OWASP SAMM, DSOMM) mostram onde você está e qual o próximo passo realista. Melhore um nível por vez.',
        '- Métrica é guia, não meta punitiva: ela mede o sistema, não as pessoas.',
      ), md(
        '## Security does not end at deploy',
        '',
        'New vulnerabilities appear every day against code that is already running. Runtime needs its own eyes.',
        '',
        '- **Observability for security**: authentication logs, access audit, 401/403 error metrics and anomalous traffic, all centralised and correlatable.',
        '- **Runtime detection** (Falco): rules over syscalls, such as a shell inside a container, a read of `/etc/shadow`, an unexpected outbound connection.',
        '- Alerts tied to a runbook and an owner, not to an ignored channel.',
        '',
        '## Vulnerability management',
        '',
        'Define **fix SLAs by severity**, for example critical 7 days, high 30, medium 90, low 180. Measure overdue items and escalate the ones that breach.',
        '',
        '- **Exceptions / waivers**: accepting a risk requires a justification, an owner, a compensating control and an **expiry date**. Without expiry, the exception becomes permanent.',
        '- Prioritise by real exploitation (EPSS, KEV) and exposure, not only CVSS.',
        '',
        '## Metrics that matter',
        '',
        '- **DORA**: deploy frequency, lead time, change failure rate, time to restore. Strong security should not wreck them.',
        '- **Vulnerability MTTR**: mean time between finding and fixing.',
        '- **% of pipelines with gates** and scanner coverage per repository.',
        '- Open vulnerabilities outside SLA and the average age of exceptions.',
        '',
        '## People and maturity',
        '',
        '- **Security champions**: a developer in each team who carries the security agenda and talks to the central team.',
        '- **Maturity models** (OWASP SAMM, DSOMM) show where you are and the next realistic step. Improve one level at a time.',
        '- A metric is a guide, not a punishment: it measures the system, not people.',
      )),
      [
        ask(t('Por que uma exceção (waiver) de vulnerabilidade deve ter data de expiração?', 'Why should a vulnerability exception (waiver) have an expiry date?'),
          t('Para o risco ser reavaliado e não virar uma aceitação permanente esquecida', 'So the risk is reassessed and does not become a forgotten permanent acceptance'),
          [t('Porque o scanner exige o campo', 'Because the scanner requires the field'), t('Para a vulnerabilidade sumir sozinha na data', 'So the vulnerability disappears on its own on that date'), t('Para reduzir o CVSS da falha', 'To lower the CVSS of the flaw')],
          t('A expiração força uma nova decisão consciente com o contexto atual.', 'Expiry forces a new conscious decision with the current context.')),
        ask(t('Qual destas é uma métrica de DevSecOps?', 'Which of these is a DevSecOps metric?'),
          t('MTTR de vulnerabilidades e % de pipelines com gates', 'Vulnerability MTTR and % of pipelines with gates'),
          [t('Número de linhas de código por dev', 'Lines of code per developer'), t('Quantidade de reuniões de segurança', 'Number of security meetings'), t('Total de alertas ignorados', 'Total of ignored alerts')],
          t('Elas medem velocidade de correção e cobertura de controles, o que reflete o sistema.', 'They measure fix speed and control coverage, which reflects the system.')),
        ask(t('O que o Falco faz?', 'What does Falco do?'),
          t('Detecta comportamento suspeito em runtime a partir de syscalls', 'Detects suspicious behaviour at runtime from syscalls'),
          [t('Escaneia o código-fonte em busca de SQL injection', 'Scans source code for SQL injection'), t('Gera o SBOM da imagem', 'Generates the image SBOM'), t('Assina artefatos no build', 'Signs artifacts at build time')],
          t('Falco observa o que acontece no host e nos contêineres e dispara alertas por regra.', 'Falco watches what happens on the host and in containers and raises alerts by rule.')),
      ]),
  ],
  challenges: [
    challenge({
      id: 'check-workflow', title: t('Auditor de workflow do GitHub Actions', 'GitHub Actions workflow auditor'),
      prompt: t(
        'Receba as linhas de um workflow YAML e devolva uma lista de achados `{ line, rule }` (linha começando em 1), na ordem das linhas. Regras: `unpinned-action` para `uses: dono/repo@ref` cujo ref não é um SHA de 40 hex (ignore ações locais `./` e `docker://`); `write-all` para `permissions: write-all`; `pr-target-checkout` para um `actions/checkout` quando o workflow usa `pull_request_target`; `script-injection` para `github.event` dentro de `${{ }}` em um `run:` (na mesma linha ou no bloco `|`).',
        'Take the lines of a workflow YAML and return a list of `{ line, rule }` findings (lines start at 1), in line order. Rules: `unpinned-action` for `uses: owner/repo@ref` whose ref is not a 40-hex SHA (ignore local `./` and `docker://` actions); `write-all` for `permissions: write-all`; `pr-target-checkout` for an `actions/checkout` when the workflow uses `pull_request_target`; `script-injection` for `github.event` inside `${{ }}` in a `run:` (on the same line or in the `|` block).',
      ),
      functionName: 'checkWorkflow', params: 'lines: string[]', returns: '{ line: number; rule: string }[]',
      cases: [
        { args: [['steps:', '  - uses: actions/checkout@v4']], expected: [{ line: 2, rule: 'unpinned-action' }] },
        { args: [['  - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11 # v4']], expected: [] },
        { args: [['name: ci', 'permissions: write-all']], expected: [{ line: 2, rule: 'write-all' }] },
        { args: [['on: pull_request_target', 'jobs:', '  build:', '    steps:', '      - uses: actions/checkout@b4ffde65f46336ab88eb53be808477a3936bae11']], expected: [{ line: 5, rule: 'pr-target-checkout' }] },
        { args: [['      - run: echo "${{ github.event.pull_request.title }}"']], expected: [{ line: 1, rule: 'script-injection' }] },
        { args: [['      - run: |', '          echo ${{ github.event.issue.body }}', '          echo done']], expected: [{ line: 2, rule: 'script-injection' }] },
        { args: [['- run: |', '    echo hi', '- name: x', '  env:', '    T: ${{ github.event.x }}']], expected: [] },
        { args: [['- uses: ./local-action', '- uses: docker://alpine:3.19']], expected: [] },
        { args: [['on: pull_request_target', '- uses: actions/checkout@v4']], expected: [{ line: 2, rule: 'unpinned-action' }, { line: 2, rule: 'pr-target-checkout' }] },
        { args: [[]], expected: [] },
      ],
      solution: `function checkWorkflow(lines) {
  const findings = [];
  const prTarget = lines.some(function (l) { return l.trim().charAt(0) !== '#' && l.indexOf('pull_request_target') !== -1; });
  let runCol = -1;
  for (let i = 0; i < lines.length; i++) {
    const text = lines[i];
    const indent = text.length - text.replace(/^ +/, '').length;
    if (runCol !== -1 && text.trim() !== '' && indent <= runCol) runCol = -1;
    const uses = /^\\s*(?:-\\s+)?uses:\\s*(\\S+)/.exec(text);
    if (uses) {
      const spec = uses[1];
      if (spec.indexOf('./') !== 0 && spec.indexOf('@') !== -1) {
        const ref = spec.slice(spec.lastIndexOf('@') + 1);
        if (!/^[0-9a-f]{40}$/.test(ref)) findings.push({ line: i + 1, rule: 'unpinned-action' });
      }
    }
    if (/^\\s*permissions:\\s*write-all\\s*(#.*)?$/.test(text)) findings.push({ line: i + 1, rule: 'write-all' });
    if (prTarget && uses && uses[1].indexOf('actions/checkout@') === 0) findings.push({ line: i + 1, rule: 'pr-target-checkout' });
    const run = /^\\s*(?:-\\s+)?run:\\s*(.*)$/.exec(text);
    let injected = false;
    if (run) {
      const rest = run[1].trim();
      if (rest === '|' || rest === '>' || rest === '|-' || rest === '>-') runCol = text.indexOf('run:');
      else injected = text.indexOf('github.event') !== -1 && text.indexOf('{{') !== -1;
    } else if (runCol !== -1) {
      injected = text.indexOf('github.event') !== -1 && text.indexOf('{{') !== -1;
    }
    if (injected) findings.push({ line: i + 1, rule: 'script-injection' });
  }
  return findings;
}`,
    }),
    challenge({
      id: 'gate-decision', title: t('Decisão do gate com waivers', 'Gate decision with waivers'),
      prompt: t(
        'Dado `findings` (`{ id, severity }` com severity `critical|high|medium|low`), uma `policy` `{ max: { critical?, high?, medium?, low? }, waivers?: { id, expires }[] }` e `today` (`YYYY-MM-DD`), devolva `{ pass, counts, exceeded }`. Um achado com waiver cujo `expires` é maior ou igual a `today` não conta. `counts` tem as 4 severidades; `exceeded` lista (na ordem critical, high, medium, low) as severidades cuja contagem passa do máximo definido. Severidade sem máximo é ilimitada. `pass` é true se nada estourou.',
        'Given `findings` (`{ id, severity }` with severity `critical|high|medium|low`), a `policy` `{ max: { critical?, high?, medium?, low? }, waivers?: { id, expires }[] }` and `today` (`YYYY-MM-DD`), return `{ pass, counts, exceeded }`. A finding with a waiver whose `expires` is greater than or equal to `today` does not count. `counts` has the 4 severities; `exceeded` lists (in the order critical, high, medium, low) the severities whose count is above the defined maximum. A severity with no maximum is unlimited. `pass` is true if nothing was exceeded.',
      ),
      functionName: 'gateDecision', params: 'findings: { id: string; severity: string }[], policy: { max: Record<string, number>; waivers?: { id: string; expires: string }[] }, today: string', returns: '{ pass: boolean; counts: Record<string, number>; exceeded: string[] }',
      cases: [
        { args: [[{ id: 'A', severity: 'critical' }], { max: { critical: 0 } }, '2026-01-10'], expected: { pass: false, counts: { critical: 1, high: 0, medium: 0, low: 0 }, exceeded: ['critical'] } },
        { args: [[{ id: 'A', severity: 'high' }, { id: 'B', severity: 'high' }], { max: { high: 2 } }, '2026-01-10'], expected: { pass: true, counts: { critical: 0, high: 2, medium: 0, low: 0 }, exceeded: [] } },
        { args: [[{ id: 'CVE-A', severity: 'critical' }], { max: { critical: 0 }, waivers: [{ id: 'CVE-A', expires: '2026-01-10' }] }, '2026-01-10'], expected: { pass: true, counts: { critical: 0, high: 0, medium: 0, low: 0 }, exceeded: [] } },
        { args: [[{ id: 'CVE-A', severity: 'critical' }], { max: { critical: 0 }, waivers: [{ id: 'CVE-A', expires: '2026-01-09' }] }, '2026-01-10'], expected: { pass: false, counts: { critical: 1, high: 0, medium: 0, low: 0 }, exceeded: ['critical'] } },
        { args: [[], { max: { critical: 0 } }, '2026-01-10'], expected: { pass: true, counts: { critical: 0, high: 0, medium: 0, low: 0 }, exceeded: [] } },
        { args: [[{ id: 'A', severity: 'critical' }, { id: 'M1', severity: 'medium' }, { id: 'M2', severity: 'medium' }, { id: 'M3', severity: 'medium' }], { max: { critical: 0, medium: 2 } }, '2026-01-10'], expected: { pass: false, counts: { critical: 1, high: 0, medium: 3, low: 0 }, exceeded: ['critical', 'medium'] } },
        { args: [[{ id: 'L1', severity: 'low' }, { id: 'L2', severity: 'low' }, { id: 'L3', severity: 'low' }], { max: {} }, '2026-01-10'], expected: { pass: true, counts: { critical: 0, high: 0, medium: 0, low: 3 }, exceeded: [] } },
      ],
      solution: `function gateDecision(findings, policy, today) {
  const levels = ['critical', 'high', 'medium', 'low'];
  const waivers = policy.waivers || [];
  const counts = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const f of findings) {
    const waived = waivers.some(function (w) { return w.id === f.id && w.expires >= today; });
    if (!waived && counts[f.severity] !== undefined) counts[f.severity] += 1;
  }
  const exceeded = levels.filter(function (level) {
    return policy.max[level] !== undefined && counts[level] > policy.max[level];
  });
  return { pass: exceeded.length === 0, counts: counts, exceeded: exceeded };
}`,
    }),
    challenge({
      id: 'sla-breaches', title: t('Vulnerabilidades fora do SLA', 'Vulnerabilities outside SLA'),
      prompt: t(
        'Cada vulnerabilidade é `{ id, severity, found, fixed }` com datas `YYYY-MM-DD` e `fixed` nulo se ainda aberta. SLA em dias: critical 7, high 30, medium 90, low 180. A duração é `fixed - found` (ou `today - found` se aberta). Devolva `{ id, daysOverdue }` para as que passam do SLA (estritamente), com `daysOverdue = duração - SLA`, ordenadas por `daysOverdue` decrescente e depois por `id`. Calcule a diferença de dias à mão, sem `Date`, considerando anos bissextos.',
        'Each vulnerability is `{ id, severity, found, fixed }` with `YYYY-MM-DD` dates and `fixed` null if still open. SLA in days: critical 7, high 30, medium 90, low 180. The duration is `fixed - found` (or `today - found` if open). Return `{ id, daysOverdue }` for those strictly over the SLA, with `daysOverdue = duration - SLA`, sorted by `daysOverdue` descending and then by `id`. Compute the day difference by hand, without `Date`, accounting for leap years.',
      ),
      functionName: 'slaBreaches', params: 'vulns: { id: string; severity: string; found: string; fixed: string | null }[], today: string', returns: '{ id: string; daysOverdue: number }[]',
      cases: [
        { args: [[{ id: 'A', severity: 'critical', found: '2026-02-20', fixed: null }, { id: 'B', severity: 'high', found: '2026-01-30', fixed: null }], '2026-03-01'], expected: [{ id: 'A', daysOverdue: 2 }] },
        { args: [[{ id: 'A', severity: 'critical', found: '2026-02-20', fixed: null }, { id: 'C', severity: 'medium', found: '2025-11-01', fixed: null }, { id: 'E', severity: 'critical', found: '2024-02-01', fixed: '2024-03-01' }], '2026-03-01'], expected: [{ id: 'C', daysOverdue: 30 }, { id: 'E', daysOverdue: 22 }, { id: 'A', daysOverdue: 2 }] },
        { args: [[], '2026-03-01'], expected: [] },
        { args: [[{ id: 'B', severity: 'high', found: '2026-01-30', fixed: null }, { id: 'D', severity: 'low', found: '2025-01-01', fixed: '2025-06-01' }], '2026-03-01'], expected: [] },
        { args: [[{ id: 'L', severity: 'critical', found: '2024-02-28', fixed: null }], '2024-03-07'], expected: [{ id: 'L', daysOverdue: 1 }] },
        { args: [[{ id: 'Z', severity: 'critical', found: '2026-02-01', fixed: null }, { id: 'Y', severity: 'critical', found: '2026-02-01', fixed: null }], '2026-02-20'], expected: [{ id: 'Y', daysOverdue: 12 }, { id: 'Z', daysOverdue: 12 }] },
      ],
      solution: `function slaBreaches(vulns, today) {
  const sla = { critical: 7, high: 30, medium: 90, low: 180 };
  function toDays(s) {
    const y0 = Number(s.slice(0, 4));
    const m = Number(s.slice(5, 7));
    const d = Number(s.slice(8, 10));
    const y = m <= 2 ? y0 - 1 : y0;
    const era = Math.floor(y / 400);
    const yoe = y - era * 400;
    const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe;
  }
  const out = [];
  for (const v of vulns) {
    const limit = sla[v.severity];
    if (limit === undefined) continue;
    const end = v.fixed ? v.fixed : today;
    const over = toDays(end) - toDays(v.found) - limit;
    if (over > 0) out.push({ id: v.id, daysOverdue: over });
  }
  out.sort(function (a, b) {
    if (b.daysOverdue !== a.daysOverdue) return b.daysOverdue - a.daysOverdue;
    return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  });
  return out;
}`,
    }),
    challenge({
      id: 'rotation-due', title: t('Segredos com rotação vencida', 'Secrets overdue for rotation'),
      prompt: t(
        'Cada segredo é `{ name, rotated }` com `rotated` em `YYYY-MM-DD`. Devolva os nomes cuja idade (`today - rotated`, em dias) é estritamente maior que `maxAgeDays`, do mais antigo para o mais novo e, em empate, por nome. Datas futuras têm idade negativa e nunca vencem. Calcule os dias à mão, sem `Date`.',
        'Each secret is `{ name, rotated }` with `rotated` in `YYYY-MM-DD`. Return the names whose age (`today - rotated`, in days) is strictly greater than `maxAgeDays`, oldest first and, on a tie, by name. Future dates have a negative age and never expire. Compute the days by hand, without `Date`.',
      ),
      functionName: 'rotationDue', params: 'secrets: { name: string; rotated: string }[], today: string, maxAgeDays: number', returns: 'string[]',
      cases: [
        { args: [[{ name: 'db', rotated: '2026-03-03' }, { name: 'api', rotated: '2026-03-02' }, { name: 'ssh', rotated: '2025-06-01' }], '2026-06-01', 90], expected: ['ssh', 'api'] },
        { args: [[], '2026-06-01', 90], expected: [] },
        { args: [[{ name: 'db', rotated: '2026-03-03' }], '2026-06-01', 90], expected: [] },
        { args: [[{ name: 'b', rotated: '2026-01-01' }, { name: 'a', rotated: '2026-01-01' }], '2026-06-01', 30], expected: ['a', 'b'] },
        { args: [[{ name: 'x', rotated: '2026-06-01' }], '2026-06-01', 0], expected: [] },
        { args: [[{ name: 'x', rotated: '2026-05-31' }], '2026-06-01', 0], expected: ['x'] },
        { args: [[{ name: 'f', rotated: '2026-07-01' }], '2026-06-01', 30], expected: [] },
      ],
      solution: `function rotationDue(secrets, today, maxAgeDays) {
  function toDays(s) {
    const y0 = Number(s.slice(0, 4));
    const m = Number(s.slice(5, 7));
    const d = Number(s.slice(8, 10));
    const y = m <= 2 ? y0 - 1 : y0;
    const era = Math.floor(y / 400);
    const yoe = y - era * 400;
    const doy = Math.floor((153 * (m > 2 ? m - 3 : m + 9) + 2) / 5) + d - 1;
    const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
    return era * 146097 + doe;
  }
  const now = toDays(today);
  const due = [];
  for (const s of secrets) {
    const age = now - toDays(s.rotated);
    if (age > maxAgeDays) due.push({ name: s.name, age: age });
  }
  due.sort(function (a, b) {
    if (b.age !== a.age) return b.age - a.age;
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
  });
  return due.map(function (x) { return x.name; });
}`,
    }),
  ],
  projects: ['pipeline-gate'],
  designProblems: ['secure-cicd-platform', 'supply-chain-security'],
};
