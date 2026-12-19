import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const foundations: TrackModule = {
  id: 'security-foundations', area: 'security', level: 'junior',
  title: t('Fundamentos de segurança', 'Security fundamentals'),
  summary: t('O vocabulário, a ética, a modelagem de ameaças e o básico de Linux e redes que toda pessoa de segurança precisa antes de qualquer pentest.', 'The vocabulary, ethics, threat modeling and Linux/networking basics every security person needs before any pentest.'),
  lessons: [
    lesson('cia-vocabulary', t('Tríade CIA, AAA e vocabulário', 'CIA triad, AAA and vocabulary'), t(
      `Segurança da informação protege três propriedades, a **tríade CIA**:

- **Confidencialidade**: só quem deve acessa (criptografia, controle de acesso).
- **Integridade**: os dados não são alterados sem autorização (hashes, assinaturas, controle de versão).
- **Disponibilidade**: o sistema funciona quando preciso (redundância, backups, proteção contra DoS).

## AAA
- **Autenticação**: quem é você? (senha, MFA, certificado)
- **Autorização**: o que você pode fazer?
- **Auditoria (accounting)**: o que você fez? (logs)

## Vocabulário
- **Ativo**: o que tem valor (dados, servidor, reputação).
- **Ameaça**: algo que pode causar dano (um atacante, um ransomware, um incêndio).
- **Vulnerabilidade**: fraqueza que a ameaça pode explorar.
- **Exploit**: técnica ou código que aproveita a vulnerabilidade.
- **Risco**: probabilidade × impacto de uma ameaça explorar uma vulnerabilidade.
- **Superfície de ataque**: todos os pontos por onde alguém pode tentar entrar (portas, APIs, usuários, fornecedores).

## Quem ataca
- **Script kiddies**: usam ferramentas prontas, sem entender.
- **Cibercriminosos**: motivação financeira (ransomware, fraude).
- **Hacktivistas**: motivação ideológica.
- **Insiders**: gente de dentro, maliciosa ou descuidada.
- **Estados / APTs**: persistentes, bem financiados.

Os chapéus (*white*, *grey*, *black hat*) descrevem principalmente a **autorização**, não a habilidade.`,
      `Information security protects three properties, the **CIA triad**:

- **Confidentiality**: only those who should, get access (encryption, access control).
- **Integrity**: data is not changed without authorisation (hashes, signatures, version control).
- **Availability**: the system works when needed (redundancy, backups, DoS protection).

## AAA
- **Authentication**: who are you? (password, MFA, certificate)
- **Authorisation**: what may you do?
- **Accounting (auditing)**: what did you do? (logs)

## Vocabulary
- **Asset**: anything of value (data, a server, reputation).
- **Threat**: something that can cause harm (an attacker, ransomware, a fire).
- **Vulnerability**: a weakness a threat can exploit.
- **Exploit**: a technique or code that takes advantage of a vulnerability.
- **Risk**: likelihood × impact of a threat exploiting a vulnerability.
- **Attack surface**: every point where someone can try to get in (ports, APIs, users, suppliers).

## Who attacks
- **Script kiddies**: run ready-made tools without understanding them.
- **Cybercriminals**: financially motivated (ransomware, fraud).
- **Hacktivists**: ideologically motivated.
- **Insiders**: people inside, malicious or careless.
- **Nation-states / APTs**: persistent and well funded.

The hat colours (*white*, *grey*, *black hat*) describe mostly **authorisation**, not skill.`), [
      ask(t('Um atacante altera o valor de uma transferência em trânsito. Qual propriedade da CIA foi violada?', 'An attacker changes the amount of a transfer in transit. Which CIA property was violated?'),
        t('Integridade', 'Integrity'),
        [t('Confidencialidade', 'Confidentiality'), t('Disponibilidade', 'Availability'), t('Autenticação', 'Authentication')],
        t('Os dados foram modificados sem autorização: isso é integridade.', 'The data was modified without authorisation: that is integrity.')),
      ask(t('Qual é a diferença entre vulnerabilidade e ameaça?', 'What is the difference between a vulnerability and a threat?'),
        t('Vulnerabilidade é a fraqueza; ameaça é quem ou o que pode explorá-la', 'A vulnerability is the weakness; a threat is who or what can exploit it'),
        [t('São sinônimos', 'They are synonyms'), t('Ameaça é a fraqueza; vulnerabilidade é o atacante', 'A threat is the weakness; a vulnerability is the attacker'), t('Vulnerabilidade só existe em software livre', 'Vulnerabilities only exist in open source software')],
        t('O risco nasce quando uma ameaça encontra uma vulnerabilidade com impacto.', 'Risk appears when a threat meets a vulnerability with impact.')),
      ask(t('O que define principalmente um "white hat"?', 'What mainly defines a "white hat"?'),
        t('Atuar com autorização e dentro do escopo', 'Acting with authorisation and within scope'),
        [t('Usar apenas ferramentas gratuitas', 'Using only free tools'), t('Nunca encontrar vulnerabilidades graves', 'Never finding serious vulnerabilities'), t('Trabalhar apenas em empresas grandes', 'Working only at large companies')],
        t('A diferença é ética e legal: autorização.', 'The difference is ethical and legal: authorisation.')),
    ]),
    lesson('ethics-law-scope', t('Ética, lei e escopo', 'Ethics, law and scope'), t(
      `Testar sistemas sem permissão é **crime** em quase todo país (no Brasil, a Lei 12.737/2012 e o art. 154-A do Código Penal; nos EUA, o CFAA). "Era só curiosidade" não é defesa.

## Autorização por escrito
Um pentest legítimo começa com um **contrato** e regras claras:
- **Escopo**: quais IPs, domínios, apps e horários podem ser testados (e o que está **fora**).
- **Rules of Engagement (RoE)**: técnicas permitidas, proibição de DoS, contato de emergência, tratamento de dados.
- **Cláusula de sigilo** e entrega de relatório.

Se você achou algo fora do escopo, **pare e avise**; não "só olhe um pouquinho".

## Divulgação responsável
1. Reporte em privado ao dono (\`security.txt\`, e-mail de segurança, programa de bug bounty).
2. Dê prazo razoável para correção (ex.: 90 dias).
3. Não acesse, copie nem publique dados de terceiros além do mínimo para provar o problema.

## Bug bounty e labs legais
Programas (HackerOne, Bugcrowd, programas próprios) publicam um escopo e autorizam testes dentro dele. Para treinar sem risco: **DVWA**, **OWASP Juice Shop**, **TryHackMe**, **HackTheBox**, **picoCTF**, CTFs.

## Privacidade
**LGPD** (Brasil) e **GDPR** (UE) tratam dados pessoais: vazamentos exigem notificação e geram multas. Em testes, minimize o acesso a dados reais e proteja evidências.`,
      `Testing systems without permission is a **crime** in almost every country (in Brazil, Law 12.737/2012 and art. 154-A of the Penal Code; in the US, the CFAA). "I was just curious" is not a defence.

## Written authorisation
A legitimate pentest starts with a **contract** and clear rules:
- **Scope**: which IPs, domains, apps and times may be tested (and what is **out** of scope).
- **Rules of Engagement (RoE)**: allowed techniques, no DoS, emergency contact, data handling.
- **Confidentiality clause** and report delivery.

If you find something out of scope, **stop and tell someone**; do not "just take a little look".

## Responsible disclosure
1. Report privately to the owner (\`security.txt\`, a security email, a bug bounty programme).
2. Allow a reasonable time to fix (e.g. 90 days).
3. Do not access, copy or publish third-party data beyond the minimum needed to prove the issue.

## Bug bounty and legal labs
Programmes (HackerOne, Bugcrowd, in-house programmes) publish a scope and authorise testing inside it. To practise safely: **DVWA**, **OWASP Juice Shop**, **TryHackMe**, **HackTheBox**, **picoCTF**, CTFs.

## Privacy
**LGPD** (Brazil) and **GDPR** (EU) regulate personal data: breaches require notification and bring fines. In tests, minimise access to real data and protect your evidence.`), [
      ask(t('Você está num pentest autorizado e encontra um servidor fora do escopo com uma falha óbvia. O que fazer?', 'You are on an authorised pentest and find an out-of-scope server with an obvious flaw. What do you do?'),
        t('Não testar e comunicar ao contratante', 'Not test it and tell the client'),
        [t('Explorar rapidamente para provar o impacto', 'Exploit it quickly to prove the impact'), t('Ignorar e nunca mencionar', 'Ignore it and never mention it'), t('Publicar o achado para pressionar a correção', 'Publish the finding to pressure a fix')],
        t('O escopo é o limite legal da autorização; fora dele, só comunicar.', 'Scope is the legal limit of the authorisation; outside it, only report.')),
      ask(t('Qual documento define técnicas permitidas, contatos de emergência e horários de um teste?', 'Which document defines allowed techniques, emergency contacts and times for a test?'),
        t('As Rules of Engagement (RoE)', 'The Rules of Engagement (RoE)'),
        [t('O changelog do sistema', 'The system changelog'), t('A política de privacidade do site', 'The site privacy policy'), t('O relatório final', 'The final report')],
        t('Ele complementa o contrato e o escopo.', 'It complements the contract and the scope.')),
      ask(t('O que é divulgação responsável?', 'What is responsible disclosure?'),
        t('Reportar em privado ao dono e dar prazo para corrigir antes de publicar', 'Reporting privately to the owner and allowing time to fix before publishing'),
        [t('Publicar a falha imediatamente em redes sociais', 'Posting the flaw on social media immediately'), t('Vender a falha ao maior lance', 'Selling the flaw to the highest bidder'), t('Corrigir o sistema do dono sem avisar', 'Fixing the owner system without telling them')],
        t('O objetivo é reduzir o dano a usuários.', 'The goal is to reduce harm to users.')),
    ]),
    lesson('threat-modeling', t('Modelagem de ameaças e princípios de projeto', 'Threat modeling and design principles'), t(
      `**Modelagem de ameaças** é pensar como o atacante *durante o projeto*, quando corrigir é barato. Pergunte: o que estamos construindo? o que pode dar errado? o que faremos a respeito? funcionou?

## STRIDE
| Letra | Ameaça | Propriedade violada |
|---|---|---|
| **S**poofing | Fingir ser outro | Autenticação |
| **T**ampering | Alterar dados | Integridade |
| **R**epudiation | Negar ter feito algo | Não repúdio (logs) |
| **I**nformation disclosure | Vazar dados | Confidencialidade |
| **D**enial of service | Derrubar o serviço | Disponibilidade |
| **E**levation of privilege | Ganhar mais poder | Autorização |

Aplique STRIDE a cada elemento e **fronteira de confiança** de um diagrama de fluxo de dados (DFD).

## Árvores de ataque
Raiz = objetivo do atacante ("roubar dados do cliente"); filhos = caminhos alternativos (OU) ou passos necessários (E), com custo e probabilidade em cada folha.

## Risco
\`risco = probabilidade × impacto\`. Priorize o que tem os maiores valores e trate: **mitigar**, **transferir** (seguro), **aceitar** ou **evitar**.

## Princípios
- **Menor privilégio**: cada conta só o que precisa.
- **Defesa em profundidade**: várias camadas independentes (rede, host, app, dados).
- **Falhar de forma segura** e **negar por padrão**.
- **Segurança não vem de obscuridade** (princípio de Kerckhoffs).`,
      `**Threat modeling** means thinking like the attacker *during design*, when fixes are cheap. Ask: what are we building? what can go wrong? what will we do about it? did it work?

## STRIDE
| Letter | Threat | Property violated |
|---|---|---|
| **S**poofing | Pretending to be someone else | Authentication |
| **T**ampering | Changing data | Integrity |
| **R**epudiation | Denying an action | Non-repudiation (logs) |
| **I**nformation disclosure | Leaking data | Confidentiality |
| **D**enial of service | Taking the service down | Availability |
| **E**levation of privilege | Gaining more power | Authorisation |

Apply STRIDE to each element and **trust boundary** of a data-flow diagram (DFD).

## Attack trees
Root = attacker goal ("steal customer data"); children = alternative paths (OR) or required steps (AND), with cost and likelihood at each leaf.

## Risk
\`risk = likelihood × impact\`. Prioritise the highest values and handle them: **mitigate**, **transfer** (insurance), **accept** or **avoid**.

## Principles
- **Least privilege**: each account gets only what it needs.
- **Defence in depth**: several independent layers (network, host, app, data).
- **Fail securely** and **deny by default**.
- **Security is not obscurity** (Kerckhoffs's principle).`), [
      ask(t('Um usuário nega ter feito uma compra e não há registro. Qual ameaça STRIDE é essa?', 'A user denies making a purchase and there is no record. Which STRIDE threat is this?'),
        t('Repudiation', 'Repudiation'),
        [t('Spoofing', 'Spoofing'), t('Tampering', 'Tampering'), t('Denial of service', 'Denial of service')],
        t('Logs de auditoria imutáveis combatem o repúdio.', 'Immutable audit logs counter repudiation.')),
      ask(t('Uma falha com probabilidade 4 e impacto 5 (escala 1–5) tem qual risco?', 'A flaw with likelihood 4 and impact 5 (1–5 scale) has what risk?'),
        t('20', '20'), [t('9', '9'), t('5', '5'), t('45', '45')],
        t('Risco = probabilidade × impacto = 4 × 5.', 'Risk = likelihood × impact = 4 × 5.')),
      ask(t('O que significa defesa em profundidade?', 'What does defence in depth mean?'),
        t('Várias camadas de controle independentes, de modo que uma falha não derrube tudo', 'Several independent control layers so one failure does not bring everything down'),
        [t('Um único firewall muito forte', 'One very strong firewall'), t('Esconder o código-fonte', 'Hiding the source code'), t('Dar acesso admin só a pessoas confiáveis', 'Giving admin access only to trusted people')],
        t('Se uma camada cai, as outras ainda protegem.', 'If one layer fails, the others still protect.')),
    ]),
    lesson('linux-network-lab', t('Linux, redes e um laboratório seguro', 'Linux, networking and a safe lab'), t(
      `## Linux na prática
Permissões aparecem como \`rwxr-x---\`: dono, grupo, outros. Em octal, r=4, w=2, x=1, então \`rwxr-x---\` = **750**.

\`\`\`bash
ls -l /etc/passwd        # permissões
id                       # usuário e grupos
ps aux | grep ssh        # processos
ss -tlnp                 # portas em escuta (TCP)
find / -perm -4000 2>/dev/null   # binários SUID (revisão defensiva)
\`\`\`

Arquivos world-writable e binários **SUID** mal configurados são achados comuns em auditorias.

## Redes
- **IP e portas**: um serviço escuta num socket \`IP:porta\` (22 SSH, 80 HTTP, 443 HTTPS, 53 DNS).
- **TCP** (orientado a conexão, handshake SYN/SYN-ACK/ACK) e **UDP** (sem conexão).
- **DNS** traduz nomes em IPs. **HTTP** é texto: método, caminho, cabeçalhos, corpo, código de status.
- **CIDR**: \`10.0.0.0/24\` = 256 endereços (a máscara indica quantos bits são da rede).

## Laboratório doméstico seguro
1. Use **VMs** (VirtualBox/VMware) ou **contêineres**.
2. Rede **isolada** (host-only/NAT interna), sem expor alvos vulneráveis à internet.
3. Tire **snapshots** antes de testar.
4. Alvos propositalmente vulneráveis: DVWA, Juice Shop, Metasploitable, VulnHub.
5. Ataque **somente** o que é seu.`,
      `## Linux in practice
Permissions look like \`rwxr-x---\`: owner, group, others. In octal r=4, w=2, x=1, so \`rwxr-x---\` = **750**.

\`\`\`bash
ls -l /etc/passwd        # permissions
id                       # user and groups
ps aux | grep ssh        # processes
ss -tlnp                 # listening TCP ports
find / -perm -4000 2>/dev/null   # SUID binaries (defensive review)
\`\`\`

World-writable files and badly configured **SUID** binaries are common audit findings.

## Networking
- **IP and ports**: a service listens on a socket \`IP:port\` (22 SSH, 80 HTTP, 443 HTTPS, 53 DNS).
- **TCP** (connection-oriented, SYN/SYN-ACK/ACK handshake) and **UDP** (connectionless).
- **DNS** turns names into IPs. **HTTP** is text: method, path, headers, body, status code.
- **CIDR**: \`10.0.0.0/24\` = 256 addresses (the mask says how many bits belong to the network).

## A safe home lab
1. Use **VMs** (VirtualBox/VMware) or **containers**.
2. An **isolated** network (host-only/internal NAT); never expose vulnerable targets to the internet.
3. Take **snapshots** before testing.
4. Intentionally vulnerable targets: DVWA, Juice Shop, Metasploitable, VulnHub.
5. Attack **only** what is yours.`), [
      ask(t('Qual é o valor octal de rwxr-x---?', 'What is the octal value of rwxr-x---?'),
        t('750', '750'), [t('755', '755'), t('640', '640'), t('705', '705')],
        t('rwx=7, r-x=5, ---=0.', 'rwx=7, r-x=5, ---=0.')),
      ask(t('Qual comando lista as portas TCP em escuta no Linux?', 'Which command lists listening TCP ports on Linux?'),
        t('ss -tlnp', 'ss -tlnp'), [t('ls -l', 'ls -l'), t('chmod 750', 'chmod 750'), t('id', 'id')],
        t('ss (ou netstat) mostra sockets e os processos donos.', 'ss (or netstat) shows sockets and their owning processes.')),
      ask(t('Por que o laboratório deve ficar numa rede isolada?', 'Why should the lab live on an isolated network?'),
        t('Para que alvos vulneráveis e suas ferramentas não alcancem a internet nem a rede real', 'So vulnerable targets and your tools cannot reach the internet or your real network'),
        [t('Para a internet ficar mais rápida', 'To make the internet faster'), t('Porque VMs não funcionam em rede normal', 'Because VMs do not work on a normal network'), t('Para dispensar snapshots', 'To avoid needing snapshots')],
        t('Alvos propositalmente vulneráveis são perigosos se expostos.', 'Intentionally vulnerable targets are dangerous if exposed.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'risk-ranking', title: t('Ranking de riscos', 'Risk ranking'),
      prompt: t('Cada achado é `{ name, likelihood, impact }` (1 a 5). O score é `likelihood × impact`. Devolva uma lista `"nome:nível"` ordenada por score decrescente (empate: nome em ordem alfabética). Níveis: 20–25 `critical`, 12–19 `high`, 6–11 `medium`, 1–5 `low`.', 'Each finding is `{ name, likelihood, impact }` (1 to 5). The score is `likelihood × impact`. Return a list of `"name:level"` ordered by score descending (ties: name alphabetical). Levels: 20–25 `critical`, 12–19 `high`, 6–11 `medium`, 1–5 `low`.'),
      functionName: 'rankFindings', params: 'findings: object[]', returns: 'string[]',
      cases: [
        { args: [[{ name: 'sqli', likelihood: 4, impact: 5 }, { name: 'verbose-errors', likelihood: 3, impact: 1 }, { name: 'xss', likelihood: 3, impact: 4 }]], expected: ['sqli:critical', 'xss:high', 'verbose-errors:low'] },
        { args: [[]], expected: [] },
        { args: [[{ name: 'b', likelihood: 3, impact: 2 }, { name: 'a', likelihood: 2, impact: 3 }]], expected: ['a:medium', 'b:medium'] },
        { args: [[{ name: 'y', likelihood: 1, impact: 1 }, { name: 'z', likelihood: 5, impact: 5 }, { name: 'x', likelihood: 4, impact: 3 }, { name: 'w', likelihood: 5, impact: 1 }]], expected: ['z:critical', 'x:high', 'w:low', 'y:low'] },
        { args: [[{ name: 'c', likelihood: 2, impact: 2 }, { name: 'b', likelihood: 2, impact: 5 }, { name: 'a', likelihood: 4, impact: 5 }]], expected: ['a:critical', 'b:medium', 'c:low'] },
      ],
      solution: `function rankFindings(findings) {
  const level = (score) => score >= 20 ? 'critical' : score >= 12 ? 'high' : score >= 6 ? 'medium' : 'low';
  return findings
    .map((f) => ({ name: f.name, score: f.likelihood * f.impact }))
    .sort((a, b) => b.score - a.score || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
    .map((f) => f.name + ':' + level(f.score));
}`,
    }),
    challenge({
      id: 'unix-permissions', title: t('Analisador de permissões Unix', 'Unix permission analyzer'),
      prompt: t('Dada uma string de permissões como `rwxr-x---` (9 caracteres), devolva `{ octal, risk }`. `octal` é uma string de 3 dígitos. `risk`: `high` se "outros" têm escrita, `medium` se "outros" têm qualquer permissão, `low` caso contrário. Se a string for inválida (tamanho ou caracteres errados em cada posição), devolva `{ octal: null, risk: "invalid" }`.', 'Given a permission string like `rwxr-x---` (9 characters), return `{ octal, risk }`. `octal` is a 3-digit string. `risk`: `high` if "others" can write, `medium` if "others" have any permission, `low` otherwise. If the string is invalid (wrong length or wrong character at a position), return `{ octal: null, risk: "invalid" }`.'),
      functionName: 'analyzePermissions', params: 'mode: string', returns: '{ octal: string | null; risk: string }',
      cases: [
        { args: ['rwxr-x---'], expected: { octal: '750', risk: 'low' } },
        { args: ['rw-r--r--'], expected: { octal: '644', risk: 'medium' } },
        { args: ['rwxrwxrwx'], expected: { octal: '777', risk: 'high' } },
        { args: ['rw-rw--w-'], expected: { octal: '662', risk: 'high' } },
        { args: ['---------'], expected: { octal: '000', risk: 'low' } },
        { args: ['rwx'], expected: { octal: null, risk: 'invalid' } },
        { args: ['rwxr-x--z'], expected: { octal: null, risk: 'invalid' } },
        { args: ['rw-r-----'], expected: { octal: '640', risk: 'low' } },
      ],
      solution: `function analyzePermissions(mode) {
  const invalid = { octal: null, risk: 'invalid' };
  if (typeof mode !== 'string' || mode.length !== 9) return invalid;
  const letters = 'rwx';
  let octal = '';
  for (let group = 0; group < 3; group++) {
    let digit = 0;
    for (let i = 0; i < 3; i++) {
      const c = mode[group * 3 + i];
      if (c === letters[i]) digit += [4, 2, 1][i];
      else if (c !== '-') return invalid;
    }
    octal += digit;
  }
  const other = Number(octal[2]);
  const risk = (other & 2) ? 'high' : other > 0 ? 'medium' : 'low';
  return { octal, risk };
}`,
    }),
  ],
  projects: [], designProblems: [],
};
