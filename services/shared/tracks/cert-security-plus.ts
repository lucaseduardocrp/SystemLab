import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const certSecurityPlus: TrackModule = {
  id: 'cert-security-plus', area: 'security', level: 'junior', certifications: ['CompTIA Security+'],
  title: t('Preparatório CompTIA Security+ (SY0-701)', 'CompTIA Security+ prep (SY0-701)'),
  summary: t(
    'Estratégia de prova e uma aula por domínio do SY0-701, com questões originais no estilo da prova e exercícios de código (ALE, CIDR, logs). Material de estudo próprio, sem questões reais. Confirme sempre os objetivos oficiais vigentes no site da CompTIA.',
    'Exam strategy and one lesson per SY0-701 domain, with original exam-style questions and coding exercises (ALE, CIDR, logs). Original study material, no real exam questions. Always confirm the current official objectives on the CompTIA website.'),
  lessons: [
    lesson('sp-prepare', t('Como se preparar para a Security+', 'How to prepare for Security+'), t(
      `> **Importante:** formato, pesos e objetivos mudam entre versões. Antes de estudar, baixe os **objetivos oficiais vigentes** no site da CompTIA e use-os como checklist. Os números abaixo são uma referência da versão SY0-701 e podem estar desatualizados.

## Formato (referência SY0-701)
- Até ~90 questões em ~90 minutos: **múltipla escolha** e **PBQs** (questões baseadas em desempenho: arrastar, configurar regras, interpretar logs).
- Nota de corte na escala 100–900 (referência: 750).
- Sem penalidade por chute: **nunca deixe em branco**.

## Domínios (SY0-701, pesos aproximados)
| Domínio | Peso |
|---|---|
| 1. Conceitos gerais de segurança | ~12% |
| 2. Ameaças, vulnerabilidades e mitigações | ~22% |
| 3. Arquitetura de segurança | ~18% |
| 4. Operações de segurança | ~28% |
| 5. Gestão e supervisão do programa | ~20% |

## Plano de estudo (6 a 8 semanas)
1. Semana 1: leia os objetivos e faça um diagnóstico sem pressão.
2. Semanas 2–6: um domínio por vez, dando mais tempo a operações (28%).
3. Faça **flashcards** de siglas (a prova é cheia delas).
4. Últimas 2 semanas: simulados cronometrados e revisão dos erros.

## Técnicas de prova
- **PBQs primeiro ou por último?** Marque-as para revisar e faça as de múltipla escolha antes; volte com o tempo que sobrar.
- **Eliminação**: descarte as opções claramente erradas; quase sempre sobram duas.
- Procure palavras-chave: *MAIS provável*, *MELHOR*, *PRIMEIRO*, *menor custo*.
- A resposta certa costuma ser a que resolve a **causa**, não o sintoma.

## Laboratórios sugeridos
Monte uma VM com Wireshark, nmap (só no seu lab), um servidor Linux com logs de SSH, e pratique regras de firewall, hashing e leitura de logs.

## No dia da prova
Durma bem, leve dois documentos, chegue cedo, leia a pergunta inteira duas vezes e gerencie o relógio (~1 minuto por questão).

## Armadilha comum
Decorar respostas de "dumps" viola o código de ética da certificação e não ensina nada: use o material para **entender o porquê**.`,
      `> **Important:** format, weights and objectives change between versions. Before studying, download the **current official objectives** from the CompTIA website and use them as your checklist. The numbers below are a reference for SY0-701 and may be out of date.

## Format (SY0-701 reference)
- Up to ~90 questions in ~90 minutes: **multiple choice** and **PBQs** (performance-based questions: drag and drop, configure rules, read logs).
- Pass mark on a 100–900 scale (reference: 750).
- No penalty for guessing: **never leave a question blank**.

## Domains (SY0-701, approximate weights)
| Domain | Weight |
|---|---|
| 1. General security concepts | ~12% |
| 2. Threats, vulnerabilities and mitigations | ~22% |
| 3. Security architecture | ~18% |
| 4. Security operations | ~28% |
| 5. Program management and oversight | ~20% |

## Study plan (6 to 8 weeks)
1. Week 1: read the objectives and take a no-pressure diagnostic.
2. Weeks 2–6: one domain at a time, giving more time to operations (28%).
3. Build **flashcards** for acronyms (the exam is full of them).
4. Last 2 weeks: timed practice exams and review of every mistake.

## Exam technique
- **PBQs first or last?** Flag them and do the multiple choice first; come back with the time left.
- **Elimination**: discard clearly wrong options; usually two remain.
- Watch for keywords: *MOST likely*, *BEST*, *FIRST*, *lowest cost*.
- The right answer usually fixes the **cause**, not the symptom.

## Suggested labs
Build a VM with Wireshark, nmap (only in your own lab), a Linux server with SSH logs, and practise firewall rules, hashing and log reading.

## Exam day
Sleep well, bring two IDs, arrive early, read each question twice and manage the clock (~1 minute per question).

## Common trap
Memorising "dump" answers breaks the certification code of ethics and teaches nothing: use your material to understand **why**.`), [
      ask(t('Você tem 3 semanas e erra muito em operações de segurança. Qual é a melhor decisão de estudo?', 'You have 3 weeks and keep missing security operations questions. What is the best study decision?'),
        t('Priorizar operações, que tem o maior peso, usando labs de logs e resposta a incidentes', 'Prioritise operations, the heaviest domain, using log and incident response labs'),
        [t('Reler só o domínio mais leve para ganhar confiança', 'Re-read only the lightest domain to build confidence'), t('Decorar respostas de um dump de questões', 'Memorise answers from a question dump'), t('Estudar siglas por duas semanas e simular só no último dia', 'Study acronyms for two weeks and only practise on the last day')],
        t('Dar tempo proporcional ao peso e às suas fraquezas rende mais. Dumps violam a ética e não ensinam; reler o mais leve ou deixar simulados para o fim não ataca a lacuna.', 'Time proportional to weight and weakness pays off most. Dumps breach ethics and teach nothing; rereading the lightest domain or leaving practice to the end does not attack the gap.')),
      ask(t('Numa PBQ longa que consome seus minutos, o que fazer?', 'A long PBQ is eating your minutes. What should you do?'),
        t('Marcar para revisão, fazer as de múltipla escolha e voltar com o tempo restante', 'Flag it for review, do the multiple choice questions and return with the remaining time'),
        [t('Ficar nela até terminar, pois vale mais que as outras', 'Stay until finished, since it is worth more than the others'), t('Deixá-la em branco para não perder tempo', 'Leave it blank to save time'), t('Pedir mais tempo ao fiscal', 'Ask the proctor for more time')],
        t('Gerir o relógio é parte da prova. Deixar em branco desperdiça pontos e não há tempo extra por pedido.', 'Managing the clock is part of the exam. Leaving it blank wastes points and there is no extra time on request.')),
      ask(t('Por que baixar os objetivos oficiais vigentes antes de estudar?', 'Why download the current official objectives before studying?'),
        t('Porque domínios, pesos e tópicos mudam entre versões e o checklist oficial é a referência', 'Because domains, weights and topics change between versions and the official checklist is the reference'),
        [t('Porque contêm as questões reais da prova', 'Because they contain the real exam questions'), t('Porque dispensam o uso de qualquer outro material', 'Because they remove the need for any other material'), t('Porque a nota de corte nunca muda', 'Because the pass mark never changes')],
        t('Objetivos listam o que pode cair, não perguntas reais. Qualquer material de terceiros pode estar desatualizado.', 'Objectives list what may be tested, not real questions. Any third-party material can be out of date.')),
      ask(t('Uma pergunta diz "qual é a PRIMEIRA ação". Como ler?', 'A question says "what is the FIRST action". How do you read it?'),
        t('Procurar o passo inicial lógico do processo, mesmo que outras opções também sejam válidas depois', 'Look for the logical initial step of the process, even if other options are also valid later'),
        [t('Escolher a ação mais cara e completa', 'Pick the most expensive and complete action'), t('Escolher sempre a opção mais longa', 'Always pick the longest option'), t('Ignorar a palavra PRIMEIRA e escolher a mais técnica', 'Ignore the word FIRST and choose the most technical one')],
        t('Palavras como PRIMEIRO e MELHOR definem a ordem ou o critério. Tamanho ou custo da opção não é critério.', 'Words like FIRST and BEST set the order or the criterion. Option length or cost is not a criterion.')),
      ask(t('Qual é a melhor forma de usar simulados?', 'What is the best way to use practice exams?'),
        t('Cronometrados, revisando cada erro e o porquê de cada distrator estar errado', 'Timed, reviewing every mistake and why each distractor is wrong'),
        [t('Repetir o mesmo simulado até decorar as respostas', 'Repeating the same exam until the answers are memorised'), t('Só ler as respostas certas sem tentar', 'Just reading the right answers without attempting'), t('Fazê-los uma única vez no dia anterior à prova', 'Doing them once the day before the exam')],
        t('O valor do simulado está no diagnóstico e na explicação. Decorar o mesmo teste só mede memória.', 'The value of a practice test is diagnosis and explanation. Memorising the same test only measures memory.')),
    ]),
    lesson('sp-general-concepts', t('Domínio 1: conceitos gerais de segurança', 'Domain 1: general security concepts'), t(
      `> Confirme os objetivos vigentes no site da CompTIA; o peso deste domínio é pequeno (~12% no SY0-701), mas as ideias aparecem em todos os outros.

## Controles
| Categoria | Exemplos |
|---|---|
| **Técnicos** | firewall, criptografia, ACL |
| **Gerenciais** | políticas, avaliação de risco |
| **Operacionais** | treinamento, guardas |
| **Físicos** | cercas, câmeras, travas |

| Tipo (função) | Objetivo |
|---|---|
| **Preventivo** | impedir (firewall, MFA) |
| **Detectivo** | notar (IDS, logs, câmeras) |
| **Corretivo** | consertar (restore, patch) |
| **Dissuasivo** | desencorajar (placas, avisos) |
| **Compensatório** | substituir um controle inviável |
| **Diretivo** | orientar (política) |

## CIA e não repúdio
Confidencialidade, Integridade, Disponibilidade. **Não repúdio**: provar quem fez (assinatura digital + logs).

## AAA e Zero Trust
Autenticação, autorização, auditoria. **Zero Trust**: "nunca confie, sempre verifique": política decide por requisição, com plano de controle e plano de dados.

## Criptografia (visão geral)
- **Simétrica** (AES): rápida, uma chave. **Assimétrica** (RSA, ECC): par de chaves, troca de chaves e assinatura.
- **Hash** (SHA-256): integridade, sem volta. Use **salt** em senhas.
- **PKI**: CA emite certificados; CRL/OCSP revogam.

## Gestão de mudanças
Aprovação, análise de impacto, plano de rollback, janela de manutenção, documentação.

## Mnemônico
**P-D-C-D-C-D**: Preventivo, Detectivo, Corretivo, Dissuasivo, Compensatório, Diretivo.

## Armadilhas
- Câmera é **detectiva** (e dissuasiva), não preventiva.
- Hash não é criptografia reversível.
- Assinatura digital dá integridade, autenticidade e não repúdio, **não** confidencialidade.`,
      `> Confirm the current objectives on the CompTIA website; this domain has a small weight (~12% in SY0-701), but its ideas show up in every other domain.

## Controls
| Category | Examples |
|---|---|
| **Technical** | firewall, encryption, ACL |
| **Managerial** | policies, risk assessment |
| **Operational** | training, guards |
| **Physical** | fences, cameras, locks |

| Type (function) | Goal |
|---|---|
| **Preventive** | stop it (firewall, MFA) |
| **Detective** | notice it (IDS, logs, cameras) |
| **Corrective** | fix it (restore, patch) |
| **Deterrent** | discourage (signs, warnings) |
| **Compensating** | stand in for an unfeasible control |
| **Directive** | guide (policy) |

## CIA and non-repudiation
Confidentiality, Integrity, Availability. **Non-repudiation**: proving who did it (digital signature + logs).

## AAA and Zero Trust
Authentication, authorisation, accounting. **Zero Trust**: "never trust, always verify": a policy decides per request, with a control plane and a data plane.

## Cryptography (overview)
- **Symmetric** (AES): fast, one key. **Asymmetric** (RSA, ECC): key pair, key exchange and signatures.
- **Hash** (SHA-256): integrity, one-way. Use a **salt** for passwords.
- **PKI**: a CA issues certificates; CRL/OCSP revoke them.

## Change management
Approval, impact analysis, rollback plan, maintenance window, documentation.

## Mnemonic
**P-D-C-D-C-D**: Preventive, Detective, Corrective, Deterrent, Compensating, Directive.

## Traps
- A camera is **detective** (and deterrent), not preventive.
- A hash is not reversible encryption.
- A digital signature gives integrity, authenticity and non-repudiation, **not** confidentiality.`), [
      ask(t('Uma empresa instala câmeras na entrada do datacenter. Qual é a melhor classificação?', 'A company installs cameras at the datacenter entrance. What is the best classification?'),
        t('Controle físico detectivo (e dissuasivo)', 'Physical detective (and deterrent) control'),
        [t('Controle técnico preventivo', 'Technical preventive control'), t('Controle gerencial corretivo', 'Managerial corrective control'), t('Controle compensatório', 'Compensating control')],
        t('Câmeras registram e desencorajam, mas não impedem a entrada. Não são técnicas nem gerenciais; compensatório exigiria substituir outro controle.', 'Cameras record and discourage but do not stop entry. They are not technical or managerial; compensating would require replacing another control.')),
      ask(t('Que garantia uma assinatura digital NÃO oferece?', 'Which guarantee does a digital signature NOT provide?'),
        t('Confidencialidade do conteúdo', 'Confidentiality of the content'),
        [t('Integridade', 'Integrity'), t('Autenticidade do remetente', 'Sender authenticity'), t('Não repúdio', 'Non-repudiation')],
        t('Assinar não esconde o conteúdo; para sigilo é preciso criptografar. As outras três decorrem da assinatura com a chave privada.', 'Signing does not hide the content; secrecy requires encryption. The other three follow from signing with the private key.')),
      ask(t('Em Zero Trust, o que acontece quando um dispositivo já está dentro da rede corporativa?', 'In Zero Trust, what happens when a device is already inside the corporate network?'),
        t('Continua sujeito a verificação de identidade e postura a cada acesso', 'It is still subject to identity and posture checks on each access'),
        [t('É confiável por estar na rede interna', 'It is trusted because it is on the internal network'), t('Ganha acesso total após o primeiro login', 'It gets full access after the first login'), t('Dispensa MFA porque a rede é segura', 'It skips MFA because the network is safe')],
        t('Zero Trust remove a confiança implícita por localização. As demais opções descrevem o modelo de perímetro.', 'Zero Trust removes implicit trust by location. The other options describe the perimeter model.')),
      ask(t('Qual algoritmo é mais adequado para criptografar um grande volume de dados rapidamente?', 'Which algorithm best encrypts a large volume of data quickly?'),
        t('AES (simétrico)', 'AES (symmetric)'),
        [t('RSA (assimétrico)', 'RSA (asymmetric)'), t('SHA-256 (hash)', 'SHA-256 (hash)'), t('Diffie-Hellman', 'Diffie-Hellman')],
        t('Algoritmos simétricos são muito mais rápidos. RSA é lento para volume; SHA-256 não criptografa; DH só acorda chaves.', 'Symmetric algorithms are much faster. RSA is slow for bulk data; SHA-256 does not encrypt; DH only agrees on keys.')),
      ask(t('Antes de aplicar um patch em produção, o que a gestão de mudanças exige que exista?', 'Before applying a patch in production, what does change management require to exist?'),
        t('Plano de rollback e aprovação com análise de impacto', 'A rollback plan and approval with impact analysis'),
        [t('Apenas o aval verbal do administrador', 'Only the administrator verbal approval'), t('Aplicar primeiro e documentar depois', 'Apply first and document later'), t('Desativar os logs durante a mudança', 'Disabling logs during the change')],
        t('Mudança controlada reduz risco de indisponibilidade. Mudar sem registro ou desligar logs enfraquece a auditoria.', 'Controlled change reduces downtime risk. Changing without a record or disabling logs weakens auditing.')),
    ]),
    lesson('sp-threats', t('Domínio 2: ameaças, vulnerabilidades e mitigações', 'Domain 2: threats, vulnerabilities and mitigations'), t(
      `> Domínio de peso alto (~22% no SY0-701). Confirme os objetivos vigentes no site da CompTIA.

## Atores e motivações
Estados-nação (espionagem), cibercriminosos (dinheiro), hacktivistas (ideologia), insiders (vingança, descuido), **shadow IT** (sem aprovação da TI).

## Engenharia social
| Técnica | Como funciona |
|---|---|
| **Phishing** | e-mail em massa enganoso |
| **Spear phishing** | alvo específico |
| **Whaling** | executivos |
| **Vishing / Smishing** | voz / SMS |
| **Pretexting** | história inventada |
| **BEC** | fingir um executivo ou fornecedor para pedir pagamento |
| **Tailgating** | entrar atrás de alguém autorizado |

## Malware
- **Ransomware** (cifra e cobra), **trojan** (disfarçado), **worm** (se propaga sozinho), **vírus** (precisa de hospedeiro), **rootkit** (esconde-se no SO), **keylogger**, **bomba lógica**, **spyware**.

## Ataques de aplicação e rede
- **SQL injection**, **XSS**, **CSRF**, **buffer overflow**, **race condition (TOCTOU)**.
- **DDoS**, **ARP poisoning**, **DNS poisoning**, **on-path (MITM)**, **replay**, **password spraying** (uma senha comum em muitas contas) vs **brute force** (muitas senhas em uma conta).

## Vulnerabilidades
Zero-day, configuração padrão, software sem patch, TLS fraco, dispositivos IoT/legados, **supply chain** (fornecedor comprometido).

## Mitigações
Segmentação, patching, **privilégio mínimo**, EDR, **hardening**, filtragem de e-mail, treinamento, MFA, validação de entrada.

## Mnemônicos
- Spraying = **S**eparadas contas, **S**enha única.
- Vírus precisa de **V**ítima (hospedeiro); worm **W**anders (viaja sozinho).

## Armadilhas
- Whaling ≠ spear phishing genérico: o alvo é a alta gestão.
- Um worm **não** precisa de ação do usuário para se espalhar.`,
      `> A high-weight domain (~22% in SY0-701). Confirm the current objectives on the CompTIA website.

## Actors and motivations
Nation-states (espionage), cybercriminals (money), hacktivists (ideology), insiders (revenge, carelessness), **shadow IT** (not approved by IT).

## Social engineering
| Technique | How it works |
|---|---|
| **Phishing** | mass deceptive email |
| **Spear phishing** | a specific target |
| **Whaling** | executives |
| **Vishing / Smishing** | voice / SMS |
| **Pretexting** | an invented story |
| **BEC** | impersonate an executive or vendor to ask for payment |
| **Tailgating** | walk in behind an authorised person |

## Malware
- **Ransomware** (encrypts and charges), **trojan** (disguised), **worm** (spreads by itself), **virus** (needs a host), **rootkit** (hides in the OS), **keylogger**, **logic bomb**, **spyware**.

## Application and network attacks
- **SQL injection**, **XSS**, **CSRF**, **buffer overflow**, **race condition (TOCTOU)**.
- **DDoS**, **ARP poisoning**, **DNS poisoning**, **on-path (MITM)**, **replay**, **password spraying** (one common password across many accounts) vs **brute force** (many passwords against one account).

## Vulnerabilities
Zero-day, default configuration, unpatched software, weak TLS, IoT/legacy devices, **supply chain** (a compromised supplier).

## Mitigations
Segmentation, patching, **least privilege**, EDR, **hardening**, email filtering, training, MFA, input validation.

## Mnemonics
- Spraying = **S**pread across accounts, **S**ingle password.
- A virus needs a **V**ictim (host); a worm **W**anders (travels alone).

## Traps
- Whaling is not generic spear phishing: the target is senior management.
- A worm does **not** need user action to spread.`), [
      ask(t('O SOC vê uma única senha comum tentada contra centenas de contas, sem bloquear nenhuma. Qual ataque é esse?', 'The SOC sees one common password tried against hundreds of accounts without locking any. What attack is this?'),
        t('Password spraying', 'Password spraying'),
        [t('Brute force clássico contra uma conta', 'Classic brute force against one account'), t('Credential stuffing com senhas vazadas por usuário', 'Credential stuffing with leaked per-user passwords'), t('Ataque de dicionário offline', 'Offline dictionary attack')],
        t('Spraying usa poucas senhas em muitas contas para evitar lockout. Brute force foca uma conta; stuffing reutiliza pares vazados; offline não gera logins.', 'Spraying uses few passwords across many accounts to avoid lockout. Brute force targets one account; stuffing replays leaked pairs; offline attacks create no logins.')),
      ask(t('Um e-mail "do CEO" pede uma transferência urgente ao financeiro. Qual a melhor classificação e defesa?', 'An email "from the CEO" asks finance for an urgent transfer. What is the best classification and defence?'),
        t('BEC; exigir verificação fora de banda e dupla aprovação', 'BEC; require out-of-band verification and dual approval'),
        [t('Ransomware; restaurar de backup', 'Ransomware; restore from backup'), t('Vishing; bloquear chamadas', 'Vishing; block calls'), t('Worm; segmentar a rede', 'Worm; segment the network')],
        t('É fraude por falsificação de identidade executiva; processo e verificação humana mitigam. Os demais não descrevem o cenário.', 'It is fraud by executive impersonation; process and human verification mitigate it. The others do not describe the scenario.')),
      ask(t('Que malware se propaga pela rede sem precisar que o usuário execute algo?', 'Which malware spreads across the network without the user running anything?'),
        t('Worm', 'Worm'),
        [t('Vírus', 'Virus'), t('Trojan', 'Trojan'), t('Keylogger', 'Keylogger')],
        t('O worm se auto-replica. Vírus precisa de hospedeiro; trojan depende de o usuário instalar; keylogger só captura teclas.', 'A worm self-replicates. A virus needs a host; a trojan depends on the user installing it; a keylogger only records keystrokes.')),
      ask(t('Uma aplicação concatena a entrada do usuário numa consulta e retorna dados de outras tabelas. Qual é a mitigação principal?', 'An application concatenates user input into a query and returns data from other tables. What is the main mitigation?'),
        t('Consultas parametrizadas e validação de entrada', 'Parameterised queries and input validation'),
        [t('Aumentar o tamanho da senha do banco', 'Increase the database password length'), t('Adicionar um segundo firewall de rede', 'Add a second network firewall'), t('Criptografar o disco do servidor', 'Encrypt the server disk')],
        t('O problema é injeção na camada de aplicação. Senha forte, firewall e criptografia em repouso não impedem a consulta maliciosa.', 'The issue is injection at the application layer. A strong password, firewall and encryption at rest do not stop the malicious query.')),
      ask(t('Um fornecedor de software é comprometido e uma atualização legítima instala um backdoor. Que categoria de risco é essa?', 'A software vendor is compromised and a legitimate update installs a backdoor. What risk category is this?'),
        t('Ataque à cadeia de suprimentos', 'Supply chain attack'),
        [t('Ataque de rede on-path', 'On-path network attack'), t('Engenharia social física', 'Physical social engineering'), t('Negação de serviço distribuída', 'Distributed denial of service')],
        t('A confiança no fornecedor foi explorada. Mitigue com verificação de assinatura, SBOM e monitoramento; os outros vetores são diferentes.', 'Trust in the vendor was exploited. Mitigate with signature verification, SBOM and monitoring; the other vectors are different.')),
    ]),
    lesson('sp-architecture', t('Domínio 3: arquitetura de segurança', 'Domain 3: security architecture'), t(
      `> Confirme os objetivos vigentes no site da CompTIA (~18% no SY0-701).

## Modelos de implantação
- **On-premises**, **nuvem** (IaaS/PaaS/SaaS), **híbrida**. **Modelo de responsabilidade compartilhada**: o provedor protege a nuvem; você protege o que coloca nela.
- **IaaS**: você cuida do SO para cima. **SaaS**: você cuida de dados e acessos.

## Segmentação de rede
- **VLANs**, **DMZ** (serviços públicos isolados), **microssegmentação**, **air gap**.
- **Firewall**: regras por IP/porta/estado; **WAF** protege aplicações web; **IDS** detecta, **IPS** bloqueia (em linha).
- **Proxy**, **balanceador**, **VPN** (site-to-site, acesso remoto), **ZTNA**.

## Princípios
Defesa em profundidade, menor privilégio, falhar de forma segura, separação de funções.

## Proteção de dados
| Estado | Proteção |
|---|---|
| Em repouso | criptografia de disco/banco (AES) |
| Em trânsito | TLS, IPsec |
| Em uso | enclaves, memória protegida |

- **Classificação**: pública, interna, confidencial, restrita. **DLP**, mascaramento, tokenização.

## Resiliência
- **Alta disponibilidade**, **RAID**, clustering, multi-zona; **backups** (3-2-1: 3 cópias, 2 mídias, 1 fora do local).
- **Site quente, morno, frio**; **RTO** (tempo para voltar) e **RPO** (perda de dados aceitável).

## Segurança de dispositivos
Hardening, **TPM**, boot seguro, **EDR**, gestão de dispositivos móveis (MDM), IoT segregada, **SCADA/ICS** isolado.

## Mnemônico
**Q**uente = **Q**uase imediato; **F**rio = **F**alta equipamento.

## Armadilhas
- IDS **não** bloqueia; IPS sim.
- RPO fala de **dados**; RTO fala de **tempo**.
- Backups no mesmo local não resistem a um desastre.`,
      `> Confirm the current objectives on the CompTIA website (~18% in SY0-701).

## Deployment models
- **On-premises**, **cloud** (IaaS/PaaS/SaaS), **hybrid**. **Shared responsibility model**: the provider secures the cloud; you secure what you put in it.
- **IaaS**: you handle the OS upward. **SaaS**: you handle data and access.

## Network segmentation
- **VLANs**, **DMZ** (isolated public services), **microsegmentation**, **air gap**.
- **Firewall**: rules by IP/port/state; **WAF** protects web apps; **IDS** detects, **IPS** blocks (inline).
- **Proxy**, **load balancer**, **VPN** (site-to-site, remote access), **ZTNA**.

## Principles
Defence in depth, least privilege, fail securely, separation of duties.

## Data protection
| State | Protection |
|---|---|
| At rest | disk/database encryption (AES) |
| In transit | TLS, IPsec |
| In use | enclaves, protected memory |

- **Classification**: public, internal, confidential, restricted. **DLP**, masking, tokenisation.

## Resilience
- **High availability**, **RAID**, clustering, multi-zone; **backups** (3-2-1: 3 copies, 2 media, 1 offsite).
- **Hot, warm, cold site**; **RTO** (time to recover) and **RPO** (acceptable data loss).

## Device security
Hardening, **TPM**, secure boot, **EDR**, mobile device management (MDM), segregated IoT, isolated **SCADA/ICS**.

## Mnemonic
**H**ot = **H**ours away at most (almost immediate); **C**old = **C**ables and hardware missing.

## Traps
- An IDS does **not** block; an IPS does.
- RPO is about **data**; RTO is about **time**.
- Backups in the same location do not survive a site disaster.`), [
      ask(t('Uma empresa usa SaaS para e-mail. Qual responsabilidade continua sendo dela?', 'A company uses SaaS for email. Which responsibility remains theirs?'),
        t('Gerenciar contas, acessos e a classificação dos dados', 'Managing accounts, access and data classification'),
        [t('Aplicar patches no hipervisor', 'Patching the hypervisor'), t('Manter a energia do datacenter', 'Keeping datacenter power running'), t('Atualizar o firmware dos servidores físicos', 'Updating the physical servers firmware')],
        t('No SaaS o provedor cuida da infraestrutura e da aplicação; dados e acessos são do cliente.', 'In SaaS the provider handles infrastructure and application; data and access belong to the customer.')),
      ask(t('Serviços públicos (web e DNS) devem ficar acessíveis sem expor a LAN interna. Qual desenho?', 'Public services (web and DNS) must be reachable without exposing the internal LAN. Which design?'),
        t('Colocá-los numa DMZ entre dois firewalls ou zonas', 'Place them in a DMZ between two firewalls or zones'),
        [t('Na mesma VLAN dos servidores de banco', 'On the same VLAN as the database servers'), t('Direto na LAN com regra any-any', 'Directly on the LAN with an any-any rule'), t('Em uma rede sem nenhum firewall', 'On a network with no firewall at all')],
        t('A DMZ limita o impacto de um comprometimento. As outras opções ampliam a exposição.', 'A DMZ limits the impact of a compromise. The other options widen exposure.')),
      ask(t('Um datacenter alternativo com equipamentos e dados prontos, que assume em minutos, é qual tipo de site?', 'An alternate datacenter with equipment and data ready that takes over in minutes is which site type?'),
        t('Hot site', 'Hot site'),
        [t('Warm site', 'Warm site'), t('Cold site', 'Cold site'), t('Air-gapped site', 'Air-gapped site')],
        t('Hot site é o mais rápido e caro. Warm precisa de dados e configuração; cold só tem o espaço; air gap é isolamento, não recuperação.', 'A hot site is the fastest and costliest. Warm needs data and setup; cold is just space; air gap is isolation, not recovery.')),
      ask(t('A empresa pode perder no máximo 15 minutos de transações. Qual métrica descreve isso?', 'The company can lose at most 15 minutes of transactions. Which metric describes that?'),
        t('RPO de 15 minutos', 'An RPO of 15 minutes'),
        [t('RTO de 15 minutos', 'An RTO of 15 minutes'), t('MTBF de 15 minutos', 'An MTBF of 15 minutes'), t('SLE de 15 minutos', 'An SLE of 15 minutes')],
        t('RPO mede a perda de dados tolerada; RTO mede o tempo de recuperação; MTBF é tempo entre falhas; SLE é valor monetário.', 'RPO measures tolerated data loss; RTO measures recovery time; MTBF is time between failures; SLE is a monetary value.')),
      ask(t('Qual dispositivo, instalado em linha, descarta pacotes que casam com assinaturas de ataque?', 'Which device, deployed inline, drops packets that match attack signatures?'),
        t('IPS', 'IPS'),
        [t('IDS', 'IDS'), t('Switch de camada 2', 'Layer 2 switch'), t('Servidor de log', 'Log server')],
        t('O IPS atua em linha e bloqueia; o IDS só alerta, geralmente fora do caminho do tráfego.', 'An IPS is inline and blocks; an IDS only alerts, usually out of the traffic path.')),
    ]),
    lesson('sp-operations', t('Domínio 4: operações de segurança', 'Domain 4: security operations'), t(
      `> O maior domínio (~28% no SY0-701). Confirme os objetivos vigentes no site da CompTIA.

## Gestão de vulnerabilidades
Descoberta, **varredura** (com ou sem credencial), priorização por **CVSS** + contexto (exposição, ativo), correção, **reteste**. Falso positivo (alerta sem problema) vs falso negativo (problema não detectado).

## Monitoramento
- **SIEM** correlaciona logs; **SOAR** automatiza respostas; **EDR/XDR** nos endpoints; **NetFlow**, **packet capture**.
- Fontes: logs de SO, firewall, proxy, DNS, autenticação. Sincronize os relógios (**NTP**).

## Resposta a incidentes
1. **Preparação** 2. **Detecção e análise** 3. **Contenção** 4. **Erradicação** 5. **Recuperação** 6. **Lições aprendidas**
- Preserve evidências: **cadeia de custódia**, ordem de volatilidade (memória antes do disco), hash das imagens.

## Identidade e acesso
**MFA**, SSO, **RBAC**, **ABAC**, privilégio mínimo, **PAM**, revisão periódica de acessos, **provisionamento e desprovisionamento** ágeis.

## Automação e hardening
IaC, baselines, **patch management**, scripts de remediação, listas de permissão de aplicações.

## Investigação
Análise de logs, **forense digital**, **threat hunting**, indicadores de comprometimento (IoC).

## Mnemônico
**P-D-C-E-R-L**: Preparar, Detectar, Conter, Erradicar, Recuperar, Lições.

## Armadilhas
- **Contenha antes de erradicar**; não desligue a máquina sem pensar (perde memória volátil).
- Desprovisionar acessos no desligamento é **imediato**.
- Falso negativo é pior que falso positivo para segurança.`,
      `> The largest domain (~28% in SY0-701). Confirm the current objectives on the CompTIA website.

## Vulnerability management
Discovery, **scanning** (credentialed or not), prioritisation by **CVSS** + context (exposure, asset), remediation, **rescan**. False positive (alert with no problem) vs false negative (undetected problem).

## Monitoring
- **SIEM** correlates logs; **SOAR** automates responses; **EDR/XDR** on endpoints; **NetFlow**, **packet capture**.
- Sources: OS, firewall, proxy, DNS and authentication logs. Synchronise clocks (**NTP**).

## Incident response
1. **Preparation** 2. **Detection and analysis** 3. **Containment** 4. **Eradication** 5. **Recovery** 6. **Lessons learned**
- Preserve evidence: **chain of custody**, order of volatility (memory before disk), hash the images.

## Identity and access
**MFA**, SSO, **RBAC**, **ABAC**, least privilege, **PAM**, periodic access reviews, prompt **provisioning and deprovisioning**.

## Automation and hardening
IaC, baselines, **patch management**, remediation scripts, application allow lists.

## Investigation
Log analysis, **digital forensics**, **threat hunting**, indicators of compromise (IoC).

## Mnemonic
**P-D-C-E-R-L**: Prepare, Detect, Contain, Eradicate, Recover, Lessons.

## Traps
- **Contain before eradicating**; do not power off without thinking (you lose volatile memory).
- Deprovisioning access at termination is **immediate**.
- A false negative is worse than a false positive for security.`), [
      ask(t('Você confirma que um servidor está comprometido e ainda ativo. Qual é a melhor próxima ação?', 'You confirm a server is compromised and still running. What is the best next action?'),
        t('Isolar da rede (contenção) preservando a memória e as evidências', 'Isolate it from the network (containment) while preserving memory and evidence'),
        [t('Reinstalar o SO imediatamente', 'Reinstall the OS immediately'), t('Desligar o cabo de energia e descartar o disco', 'Pull the power cable and discard the disk'), t('Esperar para ver o que o atacante faz', 'Wait to see what the attacker does')],
        t('Contenção vem antes da erradicação e a evidência deve ser preservada. Reinstalar ou descartar destrói provas; esperar amplia o dano.', 'Containment comes before eradication and evidence must be preserved. Reinstalling or discarding destroys proof; waiting widens the damage.')),
      ask(t('Pela ordem de volatilidade, o que coletar primeiro?', 'By order of volatility, what should you collect first?'),
        t('Conteúdo da memória RAM', 'RAM contents'),
        [t('Imagem do disco rígido', 'Hard disk image'), t('Backups em fita', 'Tape backups'), t('Logs arquivados off-line', 'Archived offline logs')],
        t('A RAM se perde ao desligar; disco, fitas e arquivos são mais persistentes.', 'RAM is lost on shutdown; disk, tape and archives are more persistent.')),
      ask(t('Um scanner relata uma falha crítica num servidor que, na verdade, não tem o serviço afetado. Como se chama?', 'A scanner reports a critical flaw on a server that does not actually run the affected service. What is it called?'),
        t('Falso positivo', 'False positive'),
        [t('Falso negativo', 'False negative'), t('Verdadeiro positivo', 'True positive'), t('Zero-day', 'Zero-day')],
        t('O alerta existe sem problema real. Falso negativo seria não alertar um problema existente.', 'The alert exists without a real problem. A false negative would be failing to alert on a real problem.')),
      ask(t('Uma pessoa foi desligada da empresa. Qual ação é a mais urgente?', 'An employee has been terminated. Which action is most urgent?'),
        t('Desativar imediatamente as contas e credenciais dela', 'Immediately disable their accounts and credentials'),
        [t('Esperar o fim do mês para revisar acessos', 'Wait until month end to review access'), t('Apenas apagar o e-mail da pessoa', 'Only delete the person mailbox'), t('Trocar o papel de parede da estação', 'Change the workstation wallpaper')],
        t('Desprovisionamento imediato evita uso indevido (insider). Revisão mensal é tarde demais.', 'Immediate deprovisioning prevents misuse (insider). A monthly review is too late.')),
      ask(t('Qual ferramenta centraliza e correlaciona logs de várias fontes para gerar alertas?', 'Which tool centralises and correlates logs from many sources to raise alerts?'),
        t('SIEM', 'SIEM'),
        [t('DNS recursivo', 'Recursive DNS'), t('Balanceador de carga', 'Load balancer'), t('Gerenciador de senhas', 'Password manager')],
        t('SIEM agrega e correlaciona eventos. Os demais têm outras funções.', 'A SIEM aggregates and correlates events. The others serve other functions.')),
    ]),
    lesson('sp-program-management', t('Domínio 5: gestão e supervisão do programa de segurança', 'Domain 5: security program management and oversight'), t(
      `> Confirme os objetivos vigentes no site da CompTIA (~20% no SY0-701).

## Governança
- **Políticas** (obrigatórias, alto nível), **padrões** (requisitos mensuráveis), **procedimentos** (passo a passo), **diretrizes** (recomendações).
- **Uso aceitável**, resposta a incidentes, senhas, BYOD, retenção.

## Risco
- **Identificar, analisar, tratar, monitorar.**
- **Qualitativo** (alto/médio/baixo) vs **quantitativo**:
  - **SLE** = valor do ativo × fator de exposição (EF)
  - **ARO** = ocorrências por ano
  - **ALE** = SLE × ARO
- Tratamento: **mitigar**, **transferir** (seguro), **aceitar**, **evitar**.
- Apetite e tolerância a risco; **registro de riscos**; **risco residual**.

## Terceiros
Due diligence, **SLA**, **MOU/MSA/NDA**, direito de auditar, avaliação contínua de fornecedores.

## Conformidade e privacidade
- **GDPR**, **LGPD**, **HIPAA**, **PCI DSS**, **SOX**; frameworks **NIST CSF**, **ISO 27001**, **CIS Controls**.
- **Controlador** decide o uso dos dados; **operador/processador** trata em nome dele; **DPO** supervisiona.
- Notificação de violação nos prazos legais.

## Auditoria e avaliação
Auditoria interna vs externa, **testes de penetração** (escopo e RoE por escrito), avaliações de conformidade, evidências.

## Conscientização
Treinamento regular, simulação de phishing, cultura de relatar incidentes.

## Mnemônico de tratamento de risco
**M-T-A-E**: Mitigar, Transferir, Aceitar, Evitar.

## Armadilhas
- Política ≠ procedimento: a política diz **o quê**; o procedimento diz **como**.
- Seguro **transfere** o impacto financeiro, não elimina o risco.
- Aceitar um risco exige decisão formal de quem tem autoridade.`,
      `> Confirm the current objectives on the CompTIA website (~20% in SY0-701).

## Governance
- **Policies** (mandatory, high level), **standards** (measurable requirements), **procedures** (step by step), **guidelines** (recommendations).
- **Acceptable use**, incident response, passwords, BYOD, retention.

## Risk
- **Identify, analyse, treat, monitor.**
- **Qualitative** (high/medium/low) vs **quantitative**:
  - **SLE** = asset value × exposure factor (EF)
  - **ARO** = occurrences per year
  - **ALE** = SLE × ARO
- Treatment: **mitigate**, **transfer** (insurance), **accept**, **avoid**.
- Risk appetite and tolerance; **risk register**; **residual risk**.

## Third parties
Due diligence, **SLA**, **MOU/MSA/NDA**, right to audit, continuous vendor assessment.

## Compliance and privacy
- **GDPR**, **LGPD**, **HIPAA**, **PCI DSS**, **SOX**; frameworks **NIST CSF**, **ISO 27001**, **CIS Controls**.
- The **controller** decides how data is used; the **processor** handles it on its behalf; the **DPO** oversees.
- Breach notification within legal deadlines.

## Audit and assessment
Internal vs external audit, **penetration tests** (scope and RoE in writing), compliance assessments, evidence.

## Awareness
Regular training, phishing simulations, a culture of reporting incidents.

## Risk treatment mnemonic
**M-T-A-A**: Mitigate, Transfer, Accept, Avoid.

## Traps
- Policy is not procedure: the policy says **what**; the procedure says **how**.
- Insurance **transfers** the financial impact; it does not remove the risk.
- Accepting a risk requires a formal decision from someone with authority.`), [
      ask(t('Um ativo vale R$ 200.000, um incidente destrói 50% dele e ocorre 2 vezes ao ano. Qual é o ALE?', 'An asset is worth 200,000, an incident destroys 50% of it and happens twice a year. What is the ALE?'),
        t('200.000 por ano (SLE 100.000 × ARO 2)', '200,000 per year (SLE 100,000 × ARO 2)'),
        [t('100.000 por ano', '100,000 per year'), t('400.000 por ano', '400,000 per year'), t('50.000 por ano', '50,000 per year')],
        t('SLE = 200.000 × 0,5 = 100.000; ALE = 100.000 × 2. Os outros valores esquecem o ARO ou o fator de exposição.', 'SLE = 200,000 × 0.5 = 100,000; ALE = 100,000 × 2. The other values forget the ARO or the exposure factor.')),
      ask(t('A empresa contrata um seguro cibernético para cobrir perdas por ransomware. Qual estratégia de tratamento é essa?', 'The company buys cyber insurance to cover ransomware losses. Which treatment strategy is this?'),
        t('Transferência de risco', 'Risk transfer'),
        [t('Mitigação do risco', 'Risk mitigation'), t('Evitação do risco', 'Risk avoidance'), t('Aceitação do risco', 'Risk acceptance')],
        t('O impacto financeiro é repassado ao segurador. Mitigação reduz probabilidade/impacto com controles; evitar elimina a atividade.', 'The financial impact is passed to the insurer. Mitigation reduces likelihood/impact with controls; avoidance eliminates the activity.')),
      ask(t('Qual documento descreve, passo a passo, como restaurar um servidor a partir do backup?', 'Which document describes, step by step, how to restore a server from backup?'),
        t('Procedimento', 'Procedure'),
        [t('Política', 'Policy'), t('Padrão', 'Standard'), t('Diretriz', 'Guideline')],
        t('Procedimentos dão passos operacionais. Política declara intenção; padrão define requisito mensurável; diretriz é recomendação.', 'Procedures give operational steps. A policy states intent; a standard defines a measurable requirement; a guideline is a recommendation.')),
      ask(t('Sob a LGPD/GDPR, quem decide as finalidades e os meios do tratamento de dados pessoais?', 'Under LGPD/GDPR, who decides the purposes and means of processing personal data?'),
        t('O controlador', 'The controller'),
        [t('O operador/processador', 'The processor'), t('O titular dos dados', 'The data subject'), t('O provedor de nuvem', 'The cloud provider')],
        t('O controlador define finalidade e meios; o operador trata em nome dele; o titular é a pessoa dona dos dados.', 'The controller sets purpose and means; the processor acts on its behalf; the subject is the person the data is about.')),
      ask(t('Antes de um pentest contratado, o que deve estar documentado?', 'Before a contracted pentest, what must be documented?'),
        t('Escopo, regras de engajamento e autorização por escrito', 'Scope, rules of engagement and written authorisation'),
        [t('Somente o preço do serviço', 'Only the price of the service'), t('Os logins pessoais dos funcionários', 'The employees personal logins'), t('A lista de falhas que serão encontradas', 'The list of flaws that will be found')],
        t('Autorização e limites tornam o teste legal e seguro. Não se sabe de antemão o que será achado.', 'Authorisation and limits make the test legal and safe. What will be found is not known in advance.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'sp-ale', title: t('Cálculo de risco: SLE e ALE', 'Risk math: SLE and ALE'),
      prompt: t('Implemente `ale(assetValue, exposureFactor, aroPerYear)`. Devolva `{ sle, ale }`, com `sle = assetValue × exposureFactor` e `ale = sle × aroPerYear`, arredondados a 2 casas. Se algum valor for negativo ou o fator de exposição passar de 1, devolva `null`.', 'Implement `ale(assetValue, exposureFactor, aroPerYear)`. Return `{ sle, ale }`, where `sle = assetValue × exposureFactor` and `ale = sle × aroPerYear`, rounded to 2 decimals. If any value is negative or the exposure factor is above 1, return `null`.'),
      functionName: 'ale', params: 'assetValue: number, exposureFactor: number, aroPerYear: number', returns: '{ sle: number; ale: number } | null',
      cases: [
        { args: [100000, 0.25, 2], expected: { sle: 25000, ale: 50000 } },
        { args: [0, 0.5, 3], expected: { sle: 0, ale: 0 } },
        { args: [200000, 1, 0.5], expected: { sle: 200000, ale: 100000 } },
        { args: [80000, 0.3, 0.25], expected: { sle: 24000, ale: 6000 } },
        { args: [1000, 1.5, 1], expected: null },
        { args: [-10, 0.5, 1], expected: null },
        { args: [1000, 0, 5], expected: { sle: 0, ale: 0 } },
      ],
      solution: `function ale(assetValue, exposureFactor, aroPerYear) {
  if (assetValue < 0 || exposureFactor < 0 || exposureFactor > 1 || aroPerYear < 0) return null;
  const round = (x) => Math.round(x * 100) / 100 + 0;
  const sle = assetValue * exposureFactor;
  return { sle: round(sle), ale: round(sle * aroPerYear) };
}`,
    }),
    challenge({
      id: 'sp-cidr', title: t('Máscara e hosts de um CIDR', 'CIDR mask and hosts'),
      prompt: t('Dado `cidr` como `"192.168.1.0/24"`, devolva `{ mask, usableHosts }`. `mask` é a máscara em decimal pontuado. `usableHosts` = 2^(32−prefixo) − 2, exceto `/31` (2) e `/32` (1). Se o IP não tiver 4 octetos de 0 a 255 ou o prefixo não estiver entre 0 e 32, devolva `null`.', 'Given `cidr` such as `"192.168.1.0/24"`, return `{ mask, usableHosts }`. `mask` is the dotted-decimal mask. `usableHosts` = 2^(32−prefix) − 2, except `/31` (2) and `/32` (1). If the IP does not have 4 octets from 0 to 255 or the prefix is outside 0–32, return `null`.'),
      functionName: 'cidrInfo', params: 'cidr: string', returns: '{ mask: string; usableHosts: number } | null',
      cases: [
        { args: ['192.168.1.0/24'], expected: { mask: '255.255.255.0', usableHosts: 254 } },
        { args: ['10.0.0.0/8'], expected: { mask: '255.0.0.0', usableHosts: 16777214 } },
        { args: ['172.16.0.0/26'], expected: { mask: '255.255.255.192', usableHosts: 62 } },
        { args: ['10.0.0.1/32'], expected: { mask: '255.255.255.255', usableHosts: 1 } },
        { args: ['10.0.0.0/31'], expected: { mask: '255.255.255.254', usableHosts: 2 } },
        { args: ['10.0.0.0/0'], expected: { mask: '0.0.0.0', usableHosts: 4294967294 } },
        { args: ['10.0.0.0/33'], expected: null },
        { args: ['300.1.1.1/24'], expected: null },
        { args: ['abc'], expected: null },
      ],
      solution: `function cidrInfo(cidr) {
  if (typeof cidr !== 'string') return null;
  const parts = cidr.split('/');
  if (parts.length !== 2) return null;
  const octets = parts[0].split('.');
  if (octets.length !== 4) return null;
  for (const o of octets) {
    if (!/^[0-9]{1,3}$/.test(o) || Number(o) > 255) return null;
  }
  if (!/^[0-9]{1,2}$/.test(parts[1])) return null;
  const prefix = Number(parts[1]);
  if (prefix > 32) return null;
  const mask = [0, 1, 2, 3].map((i) => {
    const bits = Math.max(0, Math.min(8, prefix - 8 * i));
    return 256 - Math.pow(2, 8 - bits);
  }).join('.');
  const total = Math.pow(2, 32 - prefix);
  const usableHosts = prefix === 32 ? 1 : prefix === 31 ? 2 : total - 2;
  return { mask, usableHosts };
}`,
    }),
    challenge({
      id: 'sp-log-classify', title: t('Classificar eventos de login', 'Classify login events'),
      prompt: t('Cada evento é `{ user, success }`, processado em ordem, com um `threshold` de falhas consecutivas. Falha que ainda não atinge o limite: `"fail"`. A falha que atinge o limite bloqueia o usuário: `"locked"`, e todo evento seguinte desse usuário (mesmo com sucesso) também é `"locked"`. Sucesso de usuário não bloqueado: `"ok"` e zera as falhas. Devolva a lista de classificações.', 'Each event is `{ user, success }`, processed in order, with a `threshold` of consecutive failures. A failure that has not reached the limit: `"fail"`. The failure that reaches the limit locks the user: `"locked"`, and every later event for that user (even a success) is also `"locked"`. A success from an unlocked user: `"ok"` and it resets the failures. Return the list of classifications.'),
      functionName: 'classifyEvents', params: 'events: object[], threshold: number', returns: 'string[]',
      cases: [
        { args: [[{ user: 'a', success: false }, { user: 'a', success: false }, { user: 'a', success: false }, { user: 'a', success: true }], 3], expected: ['fail', 'fail', 'locked', 'locked'] },
        { args: [[], 3], expected: [] },
        { args: [[{ user: 'a', success: false }, { user: 'a', success: true }, { user: 'a', success: false }, { user: 'a', success: false }], 3], expected: ['fail', 'ok', 'fail', 'fail'] },
        { args: [[{ user: 'a', success: false }, { user: 'b', success: false }, { user: 'a', success: false }, { user: 'b', success: true }, { user: 'a', success: false }], 3], expected: ['fail', 'fail', 'fail', 'ok', 'locked'] },
        { args: [[{ user: 'a', success: false }, { user: 'a', success: true }], 1], expected: ['locked', 'locked'] },
        { args: [[{ user: 'x', success: true }, { user: 'x', success: true }], 2], expected: ['ok', 'ok'] },
      ],
      solution: `function classifyEvents(events, threshold) {
  const fails = {};
  const locked = {};
  return events.map((e) => {
    if (locked[e.user]) return 'locked';
    if (e.success) {
      fails[e.user] = 0;
      return 'ok';
    }
    fails[e.user] = (fails[e.user] || 0) + 1;
    if (fails[e.user] >= threshold) {
      locked[e.user] = true;
      return 'locked';
    }
    return 'fail';
  });
}`,
    }),
  ],
  projects: [], designProblems: ['secrets-management-platform'],
};
