import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const certCissp: TrackModule = {
  id: 'cert-cissp', area: 'security', level: 'senior', certifications: ['CISSP', 'CISM'],
  title: t('Preparatório CISSP (8 domínios do CBK)', 'CISSP prep (the 8 CBK domains)'),
  summary: t(
    'Estratégia de prova ("pense como gestor") e uma aula por domínio do CBK da (ISC)², com questões originais de cenário e exercícios de código (ROI de controles, RTO/RPO/MTD, Bell-LaPadula/Biba). Material de estudo próprio, sem questões reais. Confirme sempre os objetivos e pesos vigentes no site da (ISC)².',
    'Exam strategy ("think like a manager") and one lesson per (ISC)² CBK domain, with original scenario questions and coding exercises (control ROI, RTO/RPO/MTD, Bell-LaPadula/Biba). Original study material, no real exam questions. Always confirm the current objectives and weights on the (ISC)² website.'),
  lessons: [
    lesson('cissp-prepare', t('Como se preparar para o CISSP', 'How to prepare for the CISSP'), t(
      `> **Importante:** a (ISC)² atualiza o exame periodicamente. Confirme no site oficial o outline vigente, o formato, a duração e os pré-requisitos (experiência profissional e endosso). Os números abaixo são referência e podem ter mudado.

## Formato (referência)
- Exame **adaptativo (CAT)** em inglês: de ~100 a ~150 questões, até ~3 horas; o sistema ajusta a dificuldade e encerra quando tem confiança no resultado.
- Pontuação 0–1000, corte de referência 700. Não há como voltar a questões anteriores.
- Itens de múltipla escolha e alguns itens avançados (arrastar, hotspot).

## Domínios (referência, pesos aproximados)
| # | Domínio | Peso |
|---|---|---|
| 1 | Segurança e gestão de risco | ~16% |
| 2 | Segurança de ativos | ~10% |
| 3 | Arquitetura e engenharia de segurança | ~13% |
| 4 | Comunicação e segurança de rede | ~13% |
| 5 | Gestão de identidade e acesso | ~13% |
| 6 | Avaliação e testes de segurança | ~12% |
| 7 | Operações de segurança | ~13% |
| 8 | Segurança no desenvolvimento de software | ~10% |

## "Pense como um gestor"
O CISSP não é um exame de configuração. Pergunte: **qual opção protege a vida humana primeiro, depois o negócio?** Prefira: obter autorização, envolver as partes, basear decisões em **risco e custo-benefício**, seguir processo e política, e delegar detalhes técnicos. Evite respostas "faça tudo agora" sem avaliar.

## Prioridades recorrentes
1. **Segurança de pessoas** antes de tudo.
2. Preserve o **valor para o negócio**; controle custa menos que o ativo.
3. Processo antes de ferramenta; **prevenção antes de detecção** antes de correção.

## Eliminação
Descarte opções técnicas demais ou imediatistas, as que violam a ética ou a lei, e as que ignoram a gestão. Sobram duas: escolha a mais abrangente e alinhada ao negócio. Leia o último trecho da pergunta (MELHOR, PRIMEIRO, MAIS).

## Plano de estudo (3 a 4 meses)
Leia o outline, escolha um livro-guia e um banco de questões, estude um domínio por semana, **explique em voz alta**, faça mapas mentais e simulados de 100 questões revisando cada distrator.

## Labs
Monte um lab de PKI, um SIEM simples com logs, um fluxo de resposta a incidentes e um mini plano de continuidade para consolidar.

## No dia da prova
Descanse, chegue cedo, aceite que algumas questões serão incertas e **não gaste tempo demais**: responda, siga em frente. Não tente adivinhar a dificuldade do que vem.

## Armadilha
Responder como o técnico que você é (corrigir o servidor agora) em vez de como o gestor (avaliar, comunicar, seguir o processo).`,
      `> **Important:** (ISC)² updates the exam periodically. Confirm on the official website the current outline, format, duration and prerequisites (professional experience and endorsement). The numbers below are a reference and may have changed.

## Format (reference)
- **Computerised adaptive (CAT)** exam in English: ~100 to ~150 questions, up to ~3 hours; the system adjusts difficulty and ends when it is confident of the result.
- Score 0–1000, reference pass mark 700. You cannot return to earlier questions.
- Multiple choice plus some advanced items (drag and drop, hotspot).

## Domains (reference, approximate weights)
| # | Domain | Weight |
|---|---|---|
| 1 | Security and risk management | ~16% |
| 2 | Asset security | ~10% |
| 3 | Security architecture and engineering | ~13% |
| 4 | Communication and network security | ~13% |
| 5 | Identity and access management | ~13% |
| 6 | Security assessment and testing | ~12% |
| 7 | Security operations | ~13% |
| 8 | Software development security | ~10% |

## "Think like a manager"
The CISSP is not a configuration exam. Ask: **which option protects human life first, then the business?** Prefer: getting authorisation, involving stakeholders, basing decisions on **risk and cost-benefit**, following process and policy, and delegating technical detail. Avoid "do everything now" answers without assessment.

## Recurring priorities
1. **People safety** above all.
2. Preserve **business value**; a control should cost less than the asset.
3. Process before tools; **prevention before detection** before correction.

## Elimination
Discard options that are too technical or hasty, that break ethics or law, and that ignore management. Two remain: choose the broadest, business-aligned one. Read the end of the question (BEST, FIRST, MOST).

## Study plan (3 to 4 months)
Read the outline, pick a guide book and a question bank, study one domain per week, **explain aloud**, make mind maps and 100-question practice exams, reviewing each distractor.

## Labs
Build a PKI lab, a simple SIEM with logs, an incident response workflow and a mini continuity plan to consolidate.

## Exam day
Rest, arrive early, accept that some questions will be uncertain and **do not spend too long**: answer and move on. Do not try to guess the difficulty of what comes next.

## Trap
Answering as the technician you are (fix the server now) instead of as the manager (assess, communicate, follow process).`), [
      ask(t('Um servidor crítico é invadido e há risco para a segurança de pessoas. Qual é a melhor primeira prioridade?', 'A critical server is breached and there is a risk to people safety. What is the best first priority?'),
        t('Proteger a segurança das pessoas e acionar o plano de incidentes', 'Protect people safety and trigger the incident plan'),
        [t('Restaurar o serviço o mais rápido possível', 'Restore the service as fast as possible'), t('Coletar todas as evidências antes de qualquer ação', 'Collect all evidence before any action'), t('Identificar o atacante para processá-lo', 'Identify the attacker to prosecute them')],
        t('Vida humana vem antes de negócio e de evidência. Restaurar ou perseguir o atacante vêm depois.', 'Human life comes before business and evidence. Restoring or pursuing the attacker come later.')),
      ask(t('No CAT, o que é verdade?', 'On a CAT exam, which statement is true?'),
        t('Você não pode voltar a questões já respondidas, então gerencie o tempo e siga em frente', 'You cannot return to answered questions, so manage time and move on'),
        [t('É possível marcar tudo e revisar no fim', 'You can flag everything and review at the end'), t('Todas as questões têm a mesma dificuldade', 'All questions have the same difficulty'), t('O número de questões é sempre fixo em 250', 'The number of questions is always fixed at 250')],
        t('O formato adaptativo não permite revisão e varia o número de itens. Confirme o formato vigente no site oficial.', 'The adaptive format does not allow review and varies the item count. Confirm the current format on the official site.')),
      ask(t('Duas opções técnicas e duas de processo. A pergunta pede a MELHOR ação de um gestor. O que priorizar?', 'Two technical options and two process options. The question asks for a manager BEST action. What should you prioritise?'),
        t('A opção de processo alinhada a risco, política e negócio', 'The process option aligned with risk, policy and business'),
        [t('A opção mais técnica e detalhada', 'The most technical and detailed option'), t('A que usa a ferramenta mais cara', 'The one using the most expensive tool'), t('A que age sem consultar ninguém', 'The one that acts without consulting anyone')],
        t('O CISSP testa julgamento gerencial. Ferramentas e ação unilateral raramente são a melhor resposta.', 'The CISSP tests managerial judgment. Tools and unilateral action are rarely the best answer.')),
      ask(t('Um controle custaria R$ 300 mil por ano para proteger um ativo cuja perda anual esperada é R$ 40 mil. Qual conclusão de gestor?', 'A control would cost 300k per year to protect an asset whose annual expected loss is 40k. What is the manager conclusion?'),
        t('O custo supera o benefício; buscar alternativa mais barata ou aceitar/transferir o risco', 'The cost exceeds the benefit; seek a cheaper alternative or accept/transfer the risk'),
        [t('Implementar assim mesmo, pois segurança não tem preço', 'Implement it anyway, since security has no price'), t('Ignorar o risco e não registrar', 'Ignore the risk and not record it'), t('Dobrar o orçamento do controle', 'Double the control budget')],
        t('Controle deve custar menos que a perda que evita. Aceitar deve ser decisão formal, não omissão.', 'A control should cost less than the loss it prevents. Acceptance must be a formal decision, not an omission.')),
      ask(t('Qual é a melhor forma de usar um banco de questões de simulado?', 'What is the best way to use a practice question bank?'),
        t('Resolver, entender por que cada alternativa está certa ou errada e voltar ao conteúdo fraco', 'Solve, understand why each option is right or wrong and return to the weak content'),
        [t('Decorar as respostas até acertar 100%', 'Memorise the answers until you score 100%'), t('Usar apenas questões obtidas de forma não autorizada', 'Use only questions obtained without authorisation'), t('Evitar simulados para não ficar ansioso', 'Avoid practice exams to avoid anxiety')],
        t('Compreender o raciocínio é o objetivo. Material vazado viola o código de ética da (ISC)².', 'Understanding the reasoning is the goal. Leaked material violates the (ISC)² code of ethics.')),
    ]),
    lesson('cissp-d1-risk', t('Domínio 1: segurança e gestão de risco', 'Domain 1: security and risk management'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)². O peso é historicamente o maior (~16%).

## Conceitos
- **CIA** + **autenticidade** e **não repúdio**. **Governança**: direção e supervisão; **gestão**: execução.
- **Alinhamento** da segurança aos objetivos do negócio; apoio da alta direção (**tone at the top**).
- **Due care** (agir com prudência, fazer o certo) vs **due diligence** (investigar antes, continuamente).

## Ética e leis
Código de ética da (ISC)²: proteger a sociedade, agir com honra, prover serviço diligente, avançar a profissão. Propriedade intelectual (copyright, patente, segredo industrial, marca), privacidade (**GDPR**, **LGPD**), crimes cibernéticos e jurisdição transfronteiriça.

## Documentos
| Tipo | Natureza |
|---|---|
| **Política** | obrigatória, alto nível |
| **Padrão** | requisito mensurável |
| **Procedimento** | passo a passo |
| **Diretriz** | recomendação |
| **Baseline** | configuração mínima |

## Risco
- Identificar → avaliar → tratar → monitorar. Frameworks: **NIST RMF/800-30**, **ISO 27005**, **FAIR**.
- Quantitativo: **SLE = AV × EF**, **ALE = SLE × ARO**; **valor de um controle = ALE antes − ALE depois − custo anual**.
- Tratamento: **mitigar, transferir, aceitar, evitar** (rejeitar o risco ≠ tratar).
- **Risco residual** = o que sobra após controles; **risco total** = sem controles. Quem aceita o risco é o **dono do risco** (negócio), não a TI.

## Continuidade (BCP/DRP)
**BIA** define criticidade; **MTD/MTPD** (máximo de indisponibilidade tolerável) > **RTO** (meta de recuperação) ; **RPO** (perda de dados tolerada); **WRT** = MTD − RTO.

## Pessoal e terceiros
Verificação de antecedentes, **separação de funções**, rodízio, férias obrigatórias, **NDA**, desligamento (revogar acessos), **SLA** e direito de auditar fornecedores. Treinamento e conscientização.

## Modelagem de ameaças
STRIDE, PASTA, DREAD (obsoleto em muitos contextos).

## Mnemônico
**ALE**: **A**nnual **L**oss **E**xpectancy = SLE **×** ARO.

## Armadilhas
- A **alta direção** aprova a política e assume a responsabilidade final.
- Risco não é eliminado, é **gerenciado**.
- Nunca gaste mais no controle do que o valor do ativo.`,
      `> Confirm current objectives and weights on the (ISC)² website. Historically this is the heaviest domain (~16%).

## Concepts
- **CIA** plus **authenticity** and **non-repudiation**. **Governance**: direction and oversight; **management**: execution.
- **Alignment** of security with business goals; senior management support (**tone at the top**).
- **Due care** (acting prudently, doing the right thing) vs **due diligence** (investigating beforehand, continuously).

## Ethics and law
(ISC)² code of ethics: protect society, act honourably, provide diligent service, advance the profession. Intellectual property (copyright, patent, trade secret, trademark), privacy (**GDPR**, **LGPD**), cybercrime and cross-border jurisdiction.

## Documents
| Type | Nature |
|---|---|
| **Policy** | mandatory, high level |
| **Standard** | measurable requirement |
| **Procedure** | step by step |
| **Guideline** | recommendation |
| **Baseline** | minimum configuration |

## Risk
- Identify → assess → treat → monitor. Frameworks: **NIST RMF/800-30**, **ISO 27005**, **FAIR**.
- Quantitative: **SLE = AV × EF**, **ALE = SLE × ARO**; **control value = ALE before − ALE after − annual cost**.
- Treatment: **mitigate, transfer, accept, avoid** (rejecting the risk ≠ treating it).
- **Residual risk** = what remains after controls; **total risk** = without controls. The **risk owner** (business) accepts risk, not IT.

## Continuity (BCP/DRP)
**BIA** sets criticality; **MTD/MTPD** (maximum tolerable downtime) > **RTO** (recovery target); **RPO** (tolerated data loss); **WRT** = MTD − RTO.

## Personnel and third parties
Background checks, **separation of duties**, rotation, mandatory vacations, **NDA**, termination (revoke access), **SLA** and the right to audit suppliers. Training and awareness.

## Threat modelling
STRIDE, PASTA, DREAD (obsolete in many contexts).

## Mnemonic
**ALE**: **A**nnual **L**oss **E**xpectancy = SLE **×** ARO.

## Traps
- **Senior management** approves the policy and holds final responsibility.
- Risk is not eliminated, it is **managed**.
- Never spend more on a control than the asset is worth.`), [
      ask(t('Um diretor de TI aceita sozinho um risco alto para cumprir um prazo. Qual é o problema?', 'An IT director alone accepts a high risk to meet a deadline. What is the problem?'),
        t('O risco deve ser aceito formalmente pelo dono do risco no negócio, com ciência da alta direção', 'The risk must be formally accepted by the business risk owner, with senior management awareness'),
        [t('Nenhum: a TI sempre decide sobre riscos', 'None: IT always decides on risks'), t('O risco deveria ser ignorado e não documentado', 'The risk should be ignored and undocumented'), t('Só o auditor externo pode aceitar riscos', 'Only the external auditor can accept risks')],
        t('Aceitação exige autoridade e registro. Ignorar não é tratamento; o auditor avalia, não aceita.', 'Acceptance requires authority and a record. Ignoring is not treatment; the auditor assesses, does not accept.')),
      ask(t('Um ativo vale R$ 1 milhão, EF 20%, ARO 0,5. Um controle de R$ 30 mil/ano reduz o ARO para 0,1. Qual é o valor líquido anual do controle?', 'An asset is worth 1 million, EF 20%, ARO 0.5. A 30k/year control reduces the ARO to 0.1. What is the control net annual value?'),
        t('R$ 50.000', '50,000'),
        [t('R$ 80.000', '80,000'), t('R$ 20.000', '20,000'), t('R$ 30.000', '30,000')],
        t('SLE 200 mil; ALE antes 100 mil; depois 20 mil; redução 80 mil − custo 30 mil = 50 mil. 80 mil esquece o custo; 20 mil é o ALE residual; 30 mil é só o custo.', 'SLE 200k; ALE before 100k; after 20k; reduction 80k − cost 30k = 50k. 80k forgets the cost; 20k is the residual ALE; 30k is only the cost.')),
      ask(t('Qual relação deve valer entre MTD, RTO e RPO num plano de continuidade coerente?', 'Which relationship must hold among MTD, RTO and RPO in a coherent continuity plan?'),
        t('O RTO deve ser menor ou igual ao MTD, e a estratégia de backup deve respeitar o RPO', 'The RTO must be less than or equal to the MTD, and the backup strategy must respect the RPO'),
        [t('O RTO pode exceder o MTD se o RPO for zero', 'The RTO may exceed the MTD if the RPO is zero'), t('O RPO deve sempre ser maior que o MTD', 'The RPO must always exceed the MTD'), t('MTD e RPO medem o mesmo tempo', 'MTD and RPO measure the same time')],
        t('Se recuperar demora mais que o tolerável, o negócio é ameaçado. RPO é perda de dados, MTD é indisponibilidade.', 'If recovery takes longer than tolerable, the business is threatened. RPO is data loss, MTD is downtime.')),
      ask(t('Qual termo descreve "fazer o que uma pessoa prudente faria, de forma contínua"?', 'Which term describes "doing what a prudent person would do, continuously"?'),
        t('Due care', 'Due care'),
        [t('Due diligence', 'Due diligence'), t('Defesa em profundidade', 'Defence in depth'), t('Segregação de funções', 'Segregation of duties')],
        t('Due care é agir; due diligence é a investigação prévia. Os outros dois são princípios de controle.', 'Due care is acting; due diligence is the prior investigation. The other two are control principles.')),
      ask(t('Para reduzir fraudes por uma única pessoa que cria e aprova pagamentos, qual controle é o mais adequado?', 'To reduce fraud by one person who both creates and approves payments, which control is most suitable?'),
        t('Separação de funções', 'Separation of duties'),
        [t('Criptografia do banco de dados', 'Database encryption'), t('Aumentar a complexidade da senha', 'Increase password complexity'), t('Firewall de nova geração', 'Next-generation firewall')],
        t('Dividir criação e aprovação exige conluio para fraudar. Os outros não tratam o conflito de funções.', 'Splitting creation and approval requires collusion to commit fraud. The others do not address the conflict of duties.')),
    ]),
    lesson('cissp-d2-assets', t('Domínio 2: segurança de ativos', 'Domain 2: asset security'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~10%).

## Inventário e classificação
- Ative o inventário: **não se protege o que não se conhece**.
- **Classificação** (pública, interna, confidencial, restrita; no governo: ostensivo, confidencial, secreto, ultrassecreto) conforme o **impacto de divulgação**.
- O **proprietário (data owner)** classifica; o **custodiante** implementa os controles; o **usuário** segue as regras; o **data steward** cuida da qualidade.

## Ciclo de vida dos dados
Criar → armazenar → usar → compartilhar → arquivar → **destruir**.

## Estados dos dados
| Estado | Controles |
|---|---|
| Em repouso | AES, TDE, controle de acesso |
| Em trânsito | TLS, IPsec, VPN |
| Em uso | acesso restrito, enclaves |

## Privacidade
Minimização, limitação de finalidade, retenção, consentimento, direitos do titular. **Controlador** vs **operador**. **Anonimização**, **pseudonimização**, **mascaramento**, **tokenização**.

## Retenção e descarte (sanitização)
| Método | Efeito |
|---|---|
| **Clear** (sobrescrever) | protege contra recuperação simples |
| **Purge** (degauss, apagamento criptográfico) | resiste a laboratório |
| **Destroy** (trituração, incineração) | mídia inutilizada |

SSD: **apagamento criptográfico** ou destruição (sobrescrever não é confiável). Nuvem: **crypto-shredding**.

## Remanência de dados
Dados persistem após "excluir". **Degauss** só vale para mídia magnética.

## Controles
DLP, rotulagem (labels), **baselines** e **scoping/tailoring** (NIST SP 800-53), criptografia, gestão de chaves.

## Mnemônico
Papéis: **O**wner decide, **C**ustodian opera, **U**ser usa (**OCU**).

## Armadilhas
- Formatar ou deletar ≠ sanitizar.
- Quem define a classificação é o **proprietário**, não o custodiante.
- Retenha apenas o necessário (e o exigido por lei): guardar demais é risco.`,
      `> Confirm current objectives and weights on the (ISC)² website (~10%).

## Inventory and classification
- Keep the inventory current: **you cannot protect what you do not know**.
- **Classification** (public, internal, confidential, restricted; in government: unclassified, confidential, secret, top secret) by **disclosure impact**.
- The **data owner** classifies; the **custodian** implements controls; the **user** follows the rules; the **data steward** looks after quality.

## Data lifecycle
Create → store → use → share → archive → **destroy**.

## Data states
| State | Controls |
|---|---|
| At rest | AES, TDE, access control |
| In transit | TLS, IPsec, VPN |
| In use | restricted access, enclaves |

## Privacy
Minimisation, purpose limitation, retention, consent, data-subject rights. **Controller** vs **processor**. **Anonymisation**, **pseudonymisation**, **masking**, **tokenisation**.

## Retention and disposal (sanitisation)
| Method | Effect |
|---|---|
| **Clear** (overwrite) | protects against simple recovery |
| **Purge** (degauss, cryptographic erase) | resists lab recovery |
| **Destroy** (shredding, incineration) | media unusable |

SSD: **cryptographic erase** or destruction (overwriting is unreliable). Cloud: **crypto-shredding**.

## Data remanence
Data persists after "delete". **Degaussing** only works on magnetic media.

## Controls
DLP, labelling, **baselines** and **scoping/tailoring** (NIST SP 800-53), encryption, key management.

## Mnemonic
Roles: **O**wner decides, **C**ustodian operates, **U**ser uses (**OCU**).

## Traps
- Formatting or deleting ≠ sanitising.
- The **owner** defines classification, not the custodian.
- Keep only what is needed (and what the law requires): over-retention is a risk.`), [
      ask(t('Quem é responsável por definir o nível de classificação de um conjunto de dados?', 'Who is responsible for setting the classification level of a data set?'),
        t('O proprietário dos dados (data owner)', 'The data owner'),
        [t('O custodiante de TI que armazena', 'The IT custodian who stores it'), t('O usuário que o consulta com mais frequência', 'The user who queries it most often'), t('O fornecedor do disco', 'The disk vendor')],
        t('O proprietário responde pelo valor e pelo impacto; o custodiante apenas implementa os controles.', 'The owner answers for value and impact; the custodian only implements controls.')),
      ask(t('Discos SSD com dados confidenciais serão descartados. Qual é o método mais confiável?', 'SSDs holding confidential data will be disposed of. What is the most reliable method?'),
        t('Apagamento criptográfico seguido de destruição física, se exigido', 'Cryptographic erase followed by physical destruction where required'),
        [t('Formatação rápida', 'Quick format'), t('Degauss', 'Degaussing'), t('Apagar os arquivos pelo sistema operacional', 'Deleting the files through the operating system')],
        t('Degauss não afeta memória flash; formatação e exclusão deixam dados recuperáveis. SSDs têm áreas inacessíveis ao sobrescrever.', 'Degaussing does not affect flash memory; formatting and deletion leave data recoverable. SSDs have areas overwriting cannot reach.')),
      ask(t('Para usar dados de clientes em testes sem expor identidades diretas e mantendo a possibilidade de reversão controlada, qual técnica?', 'To use customer data in tests without exposing direct identities while keeping controlled reversibility, which technique?'),
        t('Pseudonimização ou tokenização', 'Pseudonymisation or tokenisation'),
        [t('Compressão dos dados', 'Data compression'), t('Anonimização irreversível apenas', 'Irreversible anonymisation only'), t('Renomear as colunas da tabela', 'Renaming the table columns')],
        t('Tokens substituem identificadores e permitem mapeamento sob controle. Compressão e renomear colunas não protegem; anonimização irreversível não oferece reversão.', 'Tokens replace identifiers and allow mapping under control. Compression and renaming columns do not protect; irreversible anonymisation offers no reversal.')),
      ask(t('Qual é o primeiro passo para proteger adequadamente os ativos de informação?', 'What is the first step to properly protect information assets?'),
        t('Inventariar e classificar os ativos', 'Inventory and classify the assets'),
        [t('Comprar uma solução de DLP', 'Buy a DLP solution'), t('Criptografar tudo igualmente', 'Encrypt everything equally'), t('Contratar um pentest', 'Hire a pentest')],
        t('Sem inventário e classificação, os controles não são proporcionais ao valor. Ferramentas vêm depois.', 'Without inventory and classification, controls are not proportional to value. Tools come later.')),
      ask(t('Qual conceito exige coletar e reter apenas os dados necessários para a finalidade declarada?', 'Which concept requires collecting and keeping only the data needed for the stated purpose?'),
        t('Minimização de dados', 'Data minimisation'),
        [t('Remanência de dados', 'Data remanence'), t('Rotulagem de dados', 'Data labelling'), t('Redundância de dados', 'Data redundancy')],
        t('Minimização reduz exposição e obrigações. Remanência é dados que sobram; rotulagem e redundância são outros assuntos.', 'Minimisation reduces exposure and obligations. Remanence is leftover data; labelling and redundancy are different topics.')),
    ]),
    lesson('cissp-d3-architecture', t('Domínio 3: arquitetura e engenharia de segurança', 'Domain 3: security architecture and engineering'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~13%).

## Princípios de projeto
Secure by design/default, **menor privilégio**, defesa em profundidade, **fail-safe/fail-secure**, **economia de mecanismo**, **mediação completa**, **design aberto** (Kerckhoffs), **separação de privilégios**, **zero trust**.

## Modelos de segurança
| Modelo | Foco | Regras |
|---|---|---|
| **Bell-LaPadula** | confidencialidade | sem leitura para cima, sem escrita para baixo |
| **Biba** | integridade | sem leitura para baixo, sem escrita para cima |
| **Clark-Wilson** | integridade | transações bem formadas, separação de funções |
| **Brewer-Nash** | conflito de interesses | "muralha chinesa" |

Mnemônico: **BLP = "no Read Up, no Write Down"**; **Biba é o inverso**.
Propriedade simples vs propriedade estrela (*) vs forte-estrela.

## Avaliação
**TCSEC**, **Common Criteria** (EAL1–7), **ISO 27001**. **Certificação** (técnica) vs **acreditação** (autorização formal da gestão).

## Hardware e sistemas
Anéis de proteção, **TPM**, **HSM**, boot seguro, **kernel**, hipervisores (tipo 1/2), contêineres, sistemas embarcados e **ICS/SCADA**, IoT. Canais ocultos e **side-channel**.

## Criptografia
| Tipo | Exemplos | Uso |
|---|---|---|
| Simétrica | AES, ChaCha20 | volume, confidencialidade |
| Assimétrica | RSA, ECC | troca de chaves, assinatura |
| Hash | SHA-2/3 | integridade |
| MAC/HMAC | HMAC-SHA256 | integridade + autenticidade |

- Modos de bloco: preferir **GCM** (autenticado); **ECB** vaza padrões.
- **PKI**: CA, RA, certificado X.509, CRL/OCSP. Ciclo de vida de chaves: gerar, distribuir, armazenar, rotacionar, revogar, destruir.
- Ataques: força bruta, **birthday** (colisões), **rainbow tables** (mitigado por salt), **man-in-the-middle**, **downgrade**.

## Segurança física
Perímetro, controle de acesso, **CPTED**, detecção de incêndio (classes A, B, C, D, K), supressão (gás vs água), **HVAC**, energia (UPS, gerador).

## Armadilhas
- Bell-LaPadula **não** protege integridade.
- Certificação ≠ acreditação.
- A segurança física protege a vida primeiro (saídas e supressão seguras).`,
      `> Confirm current objectives and weights on the (ISC)² website (~13%).

## Design principles
Secure by design/default, **least privilege**, defence in depth, **fail-safe/fail-secure**, **economy of mechanism**, **complete mediation**, **open design** (Kerckhoffs), **separation of privilege**, **zero trust**.

## Security models
| Model | Focus | Rules |
|---|---|---|
| **Bell-LaPadula** | confidentiality | no read up, no write down |
| **Biba** | integrity | no read down, no write up |
| **Clark-Wilson** | integrity | well-formed transactions, separation of duties |
| **Brewer-Nash** | conflict of interest | "Chinese wall" |

Mnemonic: **BLP = "no Read Up, no Write Down"**; **Biba is the inverse**.
Simple property vs star (*) property vs strong star.

## Evaluation
**TCSEC**, **Common Criteria** (EAL1–7), **ISO 27001**. **Certification** (technical) vs **accreditation** (formal management authorisation).

## Hardware and systems
Protection rings, **TPM**, **HSM**, secure boot, **kernel**, hypervisors (type 1/2), containers, embedded systems and **ICS/SCADA**, IoT. Covert channels and **side-channels**.

## Cryptography
| Type | Examples | Use |
|---|---|---|
| Symmetric | AES, ChaCha20 | bulk, confidentiality |
| Asymmetric | RSA, ECC | key exchange, signatures |
| Hash | SHA-2/3 | integrity |
| MAC/HMAC | HMAC-SHA256 | integrity + authenticity |

- Block modes: prefer **GCM** (authenticated); **ECB** leaks patterns.
- **PKI**: CA, RA, X.509 certificate, CRL/OCSP. Key lifecycle: generate, distribute, store, rotate, revoke, destroy.
- Attacks: brute force, **birthday** (collisions), **rainbow tables** (mitigated by salt), **man-in-the-middle**, **downgrade**.

## Physical security
Perimeter, access control, **CPTED**, fire detection (classes A, B, C, D, K), suppression (gas vs water), **HVAC**, power (UPS, generator).

## Traps
- Bell-LaPadula does **not** protect integrity.
- Certification ≠ accreditation.
- Physical security protects life first (safe exits and suppression).`), [
      ask(t('Um sistema militar impede que um analista de nível Secreto leia documentos Ultrassecretos e escreva em documentos Confidenciais. Qual modelo é esse?', 'A military system prevents a Secret-level analyst from reading Top Secret documents and writing to Confidential ones. Which model is this?'),
        t('Bell-LaPadula', 'Bell-LaPadula'),
        [t('Biba', 'Biba'), t('Clark-Wilson', 'Clark-Wilson'), t('Brewer-Nash', 'Brewer-Nash')],
        t('Sem leitura para cima e sem escrita para baixo é confidencialidade (BLP). Biba é o inverso para integridade; os outros tratam transações e conflito de interesses.', 'No read up and no write down is confidentiality (BLP). Biba is the inverse for integrity; the others deal with transactions and conflicts of interest.')),
      ask(t('Qual modo de operação de cifra de bloco é desaconselhado por revelar padrões do texto claro?', 'Which block cipher mode is discouraged because it reveals plaintext patterns?'),
        t('ECB', 'ECB'),
        [t('GCM', 'GCM'), t('CTR', 'CTR'), t('CBC com IV aleatório', 'CBC with a random IV')],
        t('Blocos iguais viram blocos cifrados iguais no ECB. Os outros usam IV, contador ou autenticação.', 'Identical blocks become identical ciphertext blocks in ECB. The others use an IV, counter or authentication.')),
      ask(t('Qual é a diferença entre certificação e acreditação?', 'What is the difference between certification and accreditation?'),
        t('Certificação é a avaliação técnica; acreditação é a decisão formal da gestão de aceitar o risco e operar', 'Certification is the technical evaluation; accreditation is the formal management decision to accept the risk and operate'),
        [t('São sinônimos', 'They are synonyms'), t('Acreditação é técnica e certificação é um curso', 'Accreditation is technical and certification is a course'), t('Certificação ocorre depois da acreditação sempre', 'Certification always occurs after accreditation')],
        t('Primeiro avalia-se (certificação), depois a autoridade aprova (acreditação).', 'First you evaluate (certification), then the authority approves (accreditation).')),
      ask(t('Para armazenar chaves de CA de modo resistente a adulteração, qual é a melhor opção?', 'To store CA keys in a tamper-resistant way, which is the best option?'),
        t('Um módulo de segurança de hardware (HSM)', 'A hardware security module (HSM)'),
        [t('Um arquivo protegido por senha no servidor', 'A password-protected file on the server'), t('Um repositório Git privado', 'A private Git repository'), t('Variáveis de ambiente da aplicação', 'Application environment variables')],
        t('HSMs protegem chaves em hardware certificado. As demais opções expõem a chave a software comprometido.', 'HSMs protect keys in certified hardware. The other options expose the key to compromised software.')),
      ask(t('Um incêndio em sala de servidores com pessoas dentro. O que priorizar no projeto do sistema de supressão?', 'A fire in a server room with people inside. What should the suppression design prioritise?'),
        t('A segurança das pessoas, com alarme, saídas e agentes seguros, antes de proteger equipamentos', 'People safety, with alarm, exits and safe agents, before protecting equipment'),
        [t('Proteger o equipamento mesmo que o ambiente fique tóxico', 'Protecting equipment even if the environment becomes toxic'), t('Trancar a sala para conter o fogo', 'Locking the room to contain the fire'), t('Desligar todos os alarmes para evitar pânico', 'Turning off all alarms to avoid panic')],
        t('Vida humana vem primeiro. Trancar pessoas ou calar alarmes é inaceitável.', 'Human life comes first. Locking people in or silencing alarms is unacceptable.')),
    ]),
    lesson('cissp-d4-network', t('Domínio 4: comunicação e segurança de rede', 'Domain 4: communication and network security'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~13%).

## Modelo OSI
| Camada | Nome | Exemplos | Ataques/controles |
|---|---|---|---|
| 7 | Aplicação | HTTP, DNS, SMTP | WAF, validação |
| 6 | Apresentação | TLS, codificação | criptografia |
| 5 | Sessão | RPC, NetBIOS | sequestro de sessão |
| 4 | Transporte | TCP, UDP | SYN flood, firewall |
| 3 | Rede | IP, ICMP, IPsec | spoofing, roteadores |
| 2 | Enlace | Ethernet, ARP, VLAN | ARP spoofing, 802.1X |
| 1 | Física | cabos, rádio | grampo, jamming |

Mnemônico (7→1): **A**ll **P**eople **S**eem **T**o **N**eed **D**ata **P**rocessing.

## TCP/IP e IPv6
Handshake de três vias; UDP sem conexão. IPv6 traz IPsec nativo, mas também novas superfícies.

## Dispositivos e arquitetura
Switch (L2), roteador (L3), **firewall** (filtro de pacotes → stateful → proxy/aplicação → NGFW), **IDS/IPS**, **WAF**, **DMZ**, **NAC**, segmentação, **SDN**, **SD-WAN**, microssegmentação.

## Protocolos seguros
| Inseguro | Seguro |
|---|---|
| Telnet, rlogin | **SSH** |
| FTP | **SFTP / FTPS** |
| HTTP | **HTTPS (TLS)** |
| SNMPv1/2 | **SNMPv3** |
| DNS | **DNSSEC** (integridade), DoH/DoT |

## VPN e acesso remoto
**IPsec** (AH: integridade; ESP: confidencialidade e integridade; modos transporte e túnel), **TLS VPN**, **RADIUS/TACACS+**, **ZTNA**.

## Sem fio
WEP (quebrado) → WPA2 (AES-CCMP) → **WPA3**; **802.1X/EAP** corporativo; ataques evil twin, deauth, rogue AP.

## Comunicações e voz
**VoIP** (SIP, RTP) sujeito a escuta e fraude; **e-mail**: SPF, DKIM, DMARC; **PBX**, vishing.

## Armadilhas
- **Stateful** acompanha a conexão; filtro de pacotes não.
- **AH** não criptografa.
- Remover protocolos legados é melhor que tentar protegê-los.`,
      `> Confirm current objectives and weights on the (ISC)² website (~13%).

## OSI model
| Layer | Name | Examples | Attacks/controls |
|---|---|---|---|
| 7 | Application | HTTP, DNS, SMTP | WAF, validation |
| 6 | Presentation | TLS, encoding | encryption |
| 5 | Session | RPC, NetBIOS | session hijacking |
| 4 | Transport | TCP, UDP | SYN flood, firewall |
| 3 | Network | IP, ICMP, IPsec | spoofing, routers |
| 2 | Data link | Ethernet, ARP, VLAN | ARP spoofing, 802.1X |
| 1 | Physical | cables, radio | tapping, jamming |

Mnemonic (7→1): **A**ll **P**eople **S**eem **T**o **N**eed **D**ata **P**rocessing.

## TCP/IP and IPv6
Three-way handshake; UDP is connectionless. IPv6 has native IPsec support, but also new attack surface.

## Devices and architecture
Switch (L2), router (L3), **firewall** (packet filter → stateful → proxy/application → NGFW), **IDS/IPS**, **WAF**, **DMZ**, **NAC**, segmentation, **SDN**, **SD-WAN**, microsegmentation.

## Secure protocols
| Insecure | Secure |
|---|---|
| Telnet, rlogin | **SSH** |
| FTP | **SFTP / FTPS** |
| HTTP | **HTTPS (TLS)** |
| SNMPv1/2 | **SNMPv3** |
| DNS | **DNSSEC** (integrity), DoH/DoT |

## VPN and remote access
**IPsec** (AH: integrity; ESP: confidentiality and integrity; transport and tunnel modes), **TLS VPN**, **RADIUS/TACACS+**, **ZTNA**.

## Wireless
WEP (broken) → WPA2 (AES-CCMP) → **WPA3**; enterprise **802.1X/EAP**; evil twin, deauth and rogue AP attacks.

## Communications and voice
**VoIP** (SIP, RTP) is exposed to eavesdropping and fraud; **email**: SPF, DKIM, DMARC; **PBX**, vishing.

## Traps
- **Stateful** tracks the connection; a packet filter does not.
- **AH** does not encrypt.
- Removing legacy protocols beats trying to protect them.`), [
      ask(t('Em qual camada do OSI atua um switch comum e qual ataque é típico ali?', 'At which OSI layer does a regular switch operate and which attack is typical there?'),
        t('Camada 2; ARP spoofing / MAC flooding', 'Layer 2; ARP spoofing / MAC flooding'),
        [t('Camada 3; spoofing de rota BGP', 'Layer 3; BGP route spoofing'), t('Camada 4; SYN flood', 'Layer 4; SYN flood'), t('Camada 7; injeção de SQL', 'Layer 7; SQL injection')],
        t('Switches encaminham quadros (enlace). As outras opções pertencem a outras camadas.', 'Switches forward frames (data link). The other options belong to other layers.')),
      ask(t('Uma VPN IPsec precisa de confidencialidade e integridade dos dados. Qual protocolo do conjunto escolher?', 'An IPsec VPN needs confidentiality and integrity of the data. Which protocol of the suite should you choose?'),
        t('ESP', 'ESP'),
        [t('AH', 'AH'), t('ICMP', 'ICMP'), t('ARP', 'ARP')],
        t('ESP cifra e autentica o payload; AH só autentica; ICMP e ARP não fazem parte do IPsec.', 'ESP encrypts and authenticates the payload; AH only authenticates; ICMP and ARP are not part of IPsec.')),
      ask(t('Para impedir que terceiros falsifiquem e-mails com o domínio da empresa, qual combinação é a mais adequada?', 'To stop third parties spoofing emails with the company domain, which combination is most suitable?'),
        t('SPF, DKIM e DMARC', 'SPF, DKIM and DMARC'),
        [t('Apenas um antivírus no cliente de e-mail', 'Only an antivirus on the email client'), t('Bloquear a porta 80', 'Blocking port 80'), t('Trocar o servidor DNS', 'Changing the DNS server')],
        t('Esses três autenticam remetentes e definem a política de rejeição. Antivírus e bloqueio de portas não validam a origem.', 'These three authenticate senders and set the rejection policy. Antivirus and port blocking do not validate origin.')),
      ask(t('Qual a principal vantagem de um firewall stateful sobre um filtro de pacotes simples?', 'What is the main advantage of a stateful firewall over a simple packet filter?'),
        t('Acompanha o estado das conexões e aceita respostas só de sessões legítimas', 'It tracks connection state and accepts replies only from legitimate sessions'),
        [t('Inspeciona o conteúdo criptografado sem chaves', 'It inspects encrypted content without keys'), t('Substitui a necessidade de segmentação', 'It replaces the need for segmentation'), t('Funciona só na camada física', 'It works only at the physical layer')],
        t('Estado permite correlacionar pacotes com sessões. Nenhum firewall inspeciona tráfego cifrado sem as chaves, e segmentação continua necessária.', 'State lets it match packets to sessions. No firewall inspects encrypted traffic without the keys, and segmentation is still required.')),
      ask(t('A rede Wi-Fi corporativa deve autenticar cada pessoa individualmente. Qual é a melhor abordagem?', 'The corporate Wi-Fi must authenticate each person individually. What is the best approach?'),
        t('WPA2/WPA3-Enterprise com 802.1X/EAP e RADIUS', 'WPA2/WPA3-Enterprise with 802.1X/EAP and RADIUS'),
        [t('WPA2-Personal com uma senha compartilhada', 'WPA2-Personal with a shared password'), t('Ocultar o SSID', 'Hiding the SSID'), t('Filtro de endereços MAC apenas', 'MAC address filtering only')],
        t('Credenciais individuais permitem revogação e auditoria. Senha compartilhada, SSID oculto e filtro de MAC são fracos.', 'Individual credentials allow revocation and auditing. A shared password, hidden SSID and MAC filter are weak.')),
    ]),
    lesson('cissp-d5-iam', t('Domínio 5: gestão de identidade e acesso (IAM)', 'Domain 5: identity and access management (IAM)'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~13%).

## Conceitos
Identificação (declarar quem), **autenticação** (provar), **autorização** (permitir), **auditoria/accountability** (registrar). Sujeito vs objeto.

## Fatores de autenticação
| Fator | Exemplo |
|---|---|
| Conhece | senha, PIN |
| Possui | token, smartcard, app |
| É | biometria |
| Onde / Quando | localização, horário |

MFA exige **fatores diferentes**: duas senhas **não** é MFA.

## Biometria
**FRR** (falsa rejeição, tipo I), **FAR** (falsa aceitação, tipo II), **CER/EER** (ponto em que se igualam). Para alta segurança, minimize a FAR.

## Modelos de controle de acesso
| Modelo | Quem decide |
|---|---|
| **DAC** | o dono do recurso |
| **MAC** | o sistema, por rótulos |
| **RBAC** | papéis |
| **ABAC** | atributos e contexto |
| **Rule-based** | regras globais |

## Federação e SSO
**SAML** (empresa, XML), **OAuth 2.0** (autorização delegada), **OpenID Connect** (autenticação sobre OAuth), **Kerberos** (tickets, tempo sincronizado, KDC), **LDAP/AD**. **IdP** vs **SP**.

## Gestão do ciclo de vida
Provisionamento, **revisão periódica de acessos (recertificação)**, desprovisionamento imediato, **PAM** (cofre, sessão gravada, just-in-time), contas de serviço, **privilégio mínimo**, **need-to-know**.

## Ataques
Credential stuffing, **pass-the-hash**, **Kerberoasting**, **golden ticket**, phishing de MFA (fadiga), força bruta, rainbow table. Mitigações: bloqueio, rate limiting, **hash lento com salt** (bcrypt, Argon2), MFA resistente a phishing (FIDO2).

## Mnemônico
Fatores: **S**abe, **T**em, **S**ou (**STS**).

## Armadilhas
- Senha + PIN = ainda um fator (conhecimento).
- SAML/OIDC **autenticam e transmitem** identidade; OAuth **autoriza**.
- O **acúmulo de privilégios** (privilege creep) exige recertificação.`,
      `> Confirm current objectives and weights on the (ISC)² website (~13%).

## Concepts
Identification (claim who you are), **authentication** (prove it), **authorisation** (permit), **accountability/auditing** (record). Subject vs object.

## Authentication factors
| Factor | Example |
|---|---|
| Know | password, PIN |
| Have | token, smartcard, app |
| Are | biometrics |
| Where / When | location, time |

MFA requires **different factors**: two passwords is **not** MFA.

## Biometrics
**FRR** (false rejection, type I), **FAR** (false acceptance, type II), **CER/EER** (where they are equal). For high security, minimise the FAR.

## Access control models
| Model | Who decides |
|---|---|
| **DAC** | the resource owner |
| **MAC** | the system, by labels |
| **RBAC** | roles |
| **ABAC** | attributes and context |
| **Rule-based** | global rules |

## Federation and SSO
**SAML** (enterprise, XML), **OAuth 2.0** (delegated authorisation), **OpenID Connect** (authentication on top of OAuth), **Kerberos** (tickets, synchronised time, KDC), **LDAP/AD**. **IdP** vs **SP**.

## Lifecycle management
Provisioning, **periodic access review (recertification)**, immediate deprovisioning, **PAM** (vault, recorded sessions, just-in-time), service accounts, **least privilege**, **need-to-know**.

## Attacks
Credential stuffing, **pass-the-hash**, **Kerberoasting**, **golden ticket**, MFA phishing (fatigue), brute force, rainbow tables. Mitigations: lockout, rate limiting, **slow salted hashing** (bcrypt, Argon2), phishing-resistant MFA (FIDO2).

## Mnemonic
Factors: **K**now, **H**ave, **A**re (**KHA**).

## Traps
- Password + PIN is still one factor (knowledge).
- SAML/OIDC **authenticate and convey** identity; OAuth **authorises**.
- **Privilege creep** demands recertification.`), [
      ask(t('Um sistema exige senha e uma pergunta secreta. É MFA?', 'A system requires a password and a secret question. Is it MFA?'),
        t('Não: ambos são fatores de conhecimento', 'No: both are knowledge factors'),
        [t('Sim: são dois passos', 'Yes: there are two steps'), t('Sim, pois a pergunta é biometria', 'Yes, because the question is biometric'), t('Sim, se a senha for longa', 'Yes, if the password is long')],
        t('MFA combina categorias diferentes de fatores. Dois itens do mesmo tipo são autenticação em duas etapas, não multifator.', 'MFA combines different categories of factors. Two items of the same type are two-step authentication, not multifactor.')),
      ask(t('Uma instalação de alta segurança quer evitar a entrada de impostores. Qual métrica biométrica deve ser minimizada?', 'A high-security site wants to prevent impostors getting in. Which biometric metric should be minimised?'),
        t('FAR (falsa aceitação)', 'FAR (false acceptance rate)'),
        [t('FRR (falsa rejeição)', 'FRR (false rejection rate)'), t('Custo do leitor', 'Reader cost'), t('Tempo de cadastro', 'Enrolment time')],
        t('FAR é quando um impostor é aceito. Reduzi-la aumenta a FRR, o que é aceitável em alta segurança.', 'FAR is when an impostor is accepted. Reducing it raises the FRR, which is acceptable in high security.')),
      ask(t('Um app de terceiros precisa acessar fotos do usuário sem receber a senha dele. Qual padrão?', 'A third-party app needs access to a user photos without receiving the password. Which standard?'),
        t('OAuth 2.0', 'OAuth 2.0'),
        [t('LDAP simples', 'Plain LDAP'), t('Telnet', 'Telnet'), t('RADIUS', 'RADIUS')],
        t('OAuth emite tokens com escopo limitado. Os outros transmitem credenciais ou autenticam acesso à rede.', 'OAuth issues limited-scope tokens. The others transmit credentials or authenticate network access.')),
      ask(t('Uma auditoria acha pessoas com permissões de cargos anteriores. Qual controle é o mais indicado?', 'An audit finds people with permissions from previous roles. Which control is most suitable?'),
        t('Recertificação periódica de acessos e revisão ao mudar de função', 'Periodic access recertification and review on role change'),
        [t('Aumentar a complexidade das senhas', 'Increase password complexity'), t('Instalar mais câmeras', 'Install more cameras'), t('Bloquear o acesso remoto a todos', 'Block remote access for everyone')],
        t('É acúmulo de privilégios (privilege creep). Só a revisão e a remoção resolvem a causa.', 'It is privilege creep. Only review and removal address the cause.')),
      ask(t('Qual modelo faz o próprio sistema decidir o acesso com base em rótulos de sensibilidade e autorização do sujeito?', 'Which model makes the system itself decide access based on sensitivity labels and subject clearance?'),
        t('MAC (controle de acesso obrigatório)', 'MAC (mandatory access control)'),
        [t('DAC', 'DAC'), t('RBAC', 'RBAC'), t('Rule-based com listas manuais', 'Rule-based with manual lists')],
        t('No MAC o dono não pode alterar a política. No DAC o dono decide; no RBAC os papéis definem o acesso.', 'In MAC the owner cannot change the policy. In DAC the owner decides; in RBAC roles define access.')),
    ]),
    lesson('cissp-d6-assessment', t('Domínio 6: avaliação e testes de segurança', 'Domain 6: security assessment and testing'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~12%).

## Objetivo
Verificar se os controles funcionam e o risco está dentro do apetite. Parte de um **programa** contínuo, não evento único.

## Tipos de avaliação
| Tipo | Quem | Característica |
|---|---|---|
| **Interna** | equipe própria | conhece o ambiente |
| **Externa** | terceiros | independência, mais credibilidade |
| **De terceiros (SOC 2, ISO)** | auditor | confiança em fornecedores |

**SOC 1** (controles financeiros), **SOC 2** (segurança, disponibilidade, confidencialidade...; **Type I** = em um momento, **Type II** = ao longo do tempo), **SOC 3** (público).

## Testes técnicos
- **Varredura de vulnerabilidades** (autenticada vs não autenticada) identifica; **pentest** explora com autorização, escopo e RoE.
- Caixa preta, cinza e branca. Red team, blue team, **purple team**.
- **Revisão de código** (SAST), **DAST**, fuzzing, **teste de regressão**, análise de configuração.
- **Simulações**: phishing, exercícios de mesa (tabletop), testes de DR.

## Métricas e monitoramento
**KPI/KRI**, monitoramento contínuo, **SIEM**, dashboards de risco, **CVSS** (gravidade) + contexto. Gestão de vulnerabilidades: descobrir → priorizar → corrigir → verificar.

## Relatórios
Para a gestão: impacto no negócio e recomendações priorizadas; para técnicos: evidências e passos de reprodução. **Divulgação responsável**.

## Auditoria
Independência e **separação** entre quem opera e quem audita. Frameworks: **COBIT**, **ISO 27001**, **NIST**.

## Mnemônico
**SOC 2 Type I = Instante; Type II = Intervalo**.

## Armadilhas
- Varredura **não** é pentest (não explora).
- Teste sem **autorização escrita** é ilegal.
- Em produção, prefira horários e técnicas com baixo risco de indisponibilidade.`,
      `> Confirm current objectives and weights on the (ISC)² website (~12%).

## Purpose
Verify that controls work and risk is within appetite. Part of an ongoing **programme**, not a one-off event.

## Assessment types
| Type | Who | Trait |
|---|---|---|
| **Internal** | own team | knows the environment |
| **External** | third parties | independence, more credibility |
| **Third-party (SOC 2, ISO)** | auditor | trust in suppliers |

**SOC 1** (financial controls), **SOC 2** (security, availability, confidentiality...; **Type I** = a point in time, **Type II** = over a period), **SOC 3** (public).

## Technical tests
- **Vulnerability scans** (authenticated vs unauthenticated) identify; a **pentest** exploits with authorisation, scope and RoE.
- Black, grey and white box. Red team, blue team, **purple team**.
- **Code review** (SAST), **DAST**, fuzzing, **regression testing**, configuration analysis.
- **Simulations**: phishing, tabletop exercises, DR tests.

## Metrics and monitoring
**KPIs/KRIs**, continuous monitoring, **SIEM**, risk dashboards, **CVSS** (severity) + context. Vulnerability management: discover → prioritise → fix → verify.

## Reporting
For management: business impact and prioritised recommendations; for technical staff: evidence and reproduction steps. **Responsible disclosure**.

## Auditing
Independence and **separation** between those who operate and those who audit. Frameworks: **COBIT**, **ISO 27001**, **NIST**.

## Mnemonic
**SOC 2 Type I = Instant; Type II = Interval**.

## Traps
- A scan is **not** a pentest (it does not exploit).
- Testing without **written authorisation** is illegal.
- In production, prefer times and techniques with low downtime risk.`), [
      ask(t('Um cliente exige evidência de que os controles do fornecedor operaram eficazmente ao longo de 12 meses. O que pedir?', 'A customer requires evidence that the supplier controls operated effectively over 12 months. What should they ask for?'),
        t('Um relatório SOC 2 Type II', 'A SOC 2 Type II report'),
        [t('Um relatório SOC 2 Type I', 'A SOC 2 Type I report'), t('Uma varredura de vulnerabilidades pontual', 'A one-off vulnerability scan'), t('Uma carta assinada pelo CEO', 'A letter signed by the CEO')],
        t('O Type II avalia a operação ao longo do tempo; o Type I só descreve o desenho num instante. Carta e varredura única não comprovam eficácia contínua.', 'Type II tests operation over time; Type I only describes the design at a point in time. A letter and a single scan do not prove continuing effectiveness.')),
      ask(t('Qual é a diferença essencial entre varredura de vulnerabilidades e pentest?', 'What is the essential difference between a vulnerability scan and a pentest?'),
        t('A varredura identifica falhas; o pentest tenta explorá-las dentro de escopo autorizado', 'A scan identifies flaws; a pentest attempts to exploit them within an authorised scope'),
        [t('São a mesma atividade', 'They are the same activity'), t('O pentest dispensa autorização', 'A pentest needs no authorisation'), t('A varredura sempre derruba o sistema', 'A scan always takes the system down')],
        t('Explorar exige autorização e regras. Varreduras normalmente não derrubam sistemas.', 'Exploitation requires authorisation and rules. Scans normally do not take systems down.')),
      ask(t('Quem deve realizar a auditoria para garantir independência e objetividade?', 'Who should perform the audit to ensure independence and objectivity?'),
        t('Auditores sem responsabilidade operacional pelos controles avaliados', 'Auditors with no operational responsibility for the controls being assessed'),
        [t('A equipe que administra os controles', 'The team that administers the controls'), t('O gerente do projeto auditado', 'The audited project manager'), t('O fornecedor da ferramenta auditada', 'The vendor of the audited tool')],
        t('Quem opera o controle não deve avaliá-lo: há conflito de interesse.', 'Whoever operates a control should not evaluate it: there is a conflict of interest.')),
      ask(t('Uma varredura encontra uma falha crítica de baixa explorabilidade em um sistema isolado e outra média em um servidor público. Como priorizar?', 'A scan finds a critical but hard-to-exploit flaw on an isolated system and a medium one on a public server. How do you prioritise?'),
        t('Combinando CVSS com exposição, valor do ativo e explorabilidade, o que pode priorizar o servidor público', 'Combining CVSS with exposure, asset value and exploitability, which may prioritise the public server'),
        [t('Apenas pelo número de CVSS mais alto', 'Only by the highest CVSS number'), t('Corrigir em ordem alfabética de host', 'Fixing in alphabetical order of host'), t('Ignorar as de gravidade média', 'Ignoring medium-severity ones')],
        t('Risco depende de contexto, não só da pontuação base. As demais abordagens não refletem risco real.', 'Risk depends on context, not just the base score. The other approaches do not reflect real risk.')),
      ask(t('Para exercitar o plano de resposta a incidentes sem impacto na produção, qual é o ponto de partida?', 'To exercise the incident response plan without production impact, what is the starting point?'),
        t('Um exercício de mesa (tabletop) com os envolvidos', 'A tabletop exercise with those involved'),
        [t('Derrubar o datacenter sem aviso', 'Taking the datacenter down without warning'), t('Aguardar um incidente real', 'Waiting for a real incident'), t('Apenas revisar o plano uma vez por ano em silêncio', 'Just reviewing the plan quietly once a year')],
        t('Tabletop valida papéis e comunicação com risco baixo. Derrubar sem aviso é irresponsável; esperar um incidente é tarde.', 'A tabletop validates roles and communication at low risk. Taking things down unannounced is irresponsible; waiting for an incident is too late.')),
    ]),
    lesson('cissp-d7-operations', t('Domínio 7: operações de segurança', 'Domain 7: security operations'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~13%).

## Fundamentos operacionais
**Need-to-know**, **menor privilégio**, **separação de funções**, rodízio de funções, férias obrigatórias, gestão de contas privilegiadas, SLAs.

## Investigações e forense
- Escopo, **cadeia de custódia**, ordem de volatilidade (RAM → rede → disco → mídia), imagem forense com **hash**, trabalhar na **cópia**.
- Tipos: administrativa, criminal (prova **além da dúvida razoável**), civil (preponderância), regulatória.
- Coleta legal: autorização, privacidade, **armadilha** (entrapment) vs **isca** (enticement).

## Registro e monitoramento
Centralização de logs, **SIEM**, **UEBA**, retenção, integridade dos logs, **NTP**, IDS/IPS, **EDR**.

## Gestão de configuração, patches e mudanças
**Baselines**, imagens padrão, **gestão de mudanças** (solicitar → avaliar → aprovar → testar → implementar → documentar), inventário, **CMDB**, patching por criticidade.

## Resposta a incidentes
**Preparar → detectar → responder → mitigar → reportar → recuperar → remediar → lições aprendidas.** Defina papéis, canais, critérios de severidade e quando acionar **jurídico**, **comunicação** e **autoridades**.

## Continuidade e recuperação
- **BIA**: identifica processos críticos, MTD, RTO, RPO e dependências.
- Estratégias de site: **hot, warm, cold**, espelhado; backups (completo, incremental, diferencial) com **teste de restauração**; replicação, RAID, **3-2-1**.
- Testes: leitura, **walkthrough**, simulação, paralelo, **interrupção total** (o mais arriscado).
- **BCP** mantém o negócio; **DRP** restaura a TI.

## Segurança física e pessoal
Controle de acessos, visitantes, **coação** (duress), viagens, **segurança de pessoas**.

## Mnemônico de backup
**C**ompleto copia tudo; **D**iferencial = desde o último completo; **I**ncremental = desde o último backup de qualquer tipo.

## Armadilhas
- Trabalhe sempre na **cópia** forense; nunca no original.
- Um backup nunca testado não é um backup.
- BCP ≠ DRP.`,
      `> Confirm current objectives and weights on the (ISC)² website (~13%).

## Operational fundamentals
**Need-to-know**, **least privilege**, **separation of duties**, job rotation, mandatory vacations, privileged account management, SLAs.

## Investigations and forensics
- Scope, **chain of custody**, order of volatility (RAM → network → disk → media), forensic image with a **hash**, work on the **copy**.
- Types: administrative, criminal (proof **beyond reasonable doubt**), civil (preponderance), regulatory.
- Lawful collection: authorisation, privacy, **entrapment** vs **enticement**.

## Logging and monitoring
Central logging, **SIEM**, **UEBA**, retention, log integrity, **NTP**, IDS/IPS, **EDR**.

## Configuration, patch and change management
**Baselines**, standard images, **change management** (request → assess → approve → test → implement → document), inventory, **CMDB**, patching by criticality.

## Incident response
**Prepare → detect → respond → mitigate → report → recover → remediate → lessons learned.** Define roles, channels, severity criteria and when to involve **legal**, **communications** and **authorities**.

## Continuity and recovery
- **BIA**: identifies critical processes, MTD, RTO, RPO and dependencies.
- Site strategies: **hot, warm, cold**, mirrored; backups (full, incremental, differential) with **restore testing**; replication, RAID, **3-2-1**.
- Tests: read-through, **walkthrough**, simulation, parallel, **full interruption** (the riskiest).
- **BCP** keeps the business running; **DRP** restores IT.

## Physical and personnel security
Access control, visitors, **duress**, travel, **people safety**.

## Backup mnemonic
**F**ull copies everything; **D**ifferential = since the last full; **I**ncremental = since the last backup of any type.

## Traps
- Always work on the forensic **copy**; never the original.
- A backup never tested is not a backup.
- BCP ≠ DRP.`), [
      ask(t('Um backup completo foi feito no domingo; na quarta, foi feito um backup diferencial. Para restaurar na quinta, o que é necessário?', 'A full backup was made on Sunday; on Wednesday a differential backup was made. To restore on Thursday, what is needed?'),
        t('O completo de domingo e o diferencial de quarta', 'The Sunday full and the Wednesday differential'),
        [t('Apenas o diferencial de quarta', 'Only the Wednesday differential'), t('O completo e todos os incrementais intermediários', 'The full and all intermediate incrementals'), t('Só o completo de domingo', 'Only the Sunday full')],
        t('Diferencial contém o que mudou desde o último completo, então basta o par. Sozinho ele não restaura tudo; incrementais não foram usados.', 'A differential holds what changed since the last full, so the pair suffices. Alone it does not restore everything; no incrementals were used.')),
      ask(t('Durante uma investigação, qual prática preserva a admissibilidade da evidência?', 'During an investigation, which practice preserves the admissibility of evidence?'),
        t('Criar uma imagem forense com hash e analisar a cópia, mantendo a cadeia de custódia', 'Create a forensic image with a hash and analyse the copy while maintaining chain of custody'),
        [t('Analisar diretamente o disco original', 'Analysing the original disk directly'), t('Reiniciar o servidor para ver o estado normal', 'Rebooting the server to see the normal state'), t('Compartilhar o disco com toda a equipe', 'Sharing the disk with the whole team')],
        t('O hash prova integridade e a cadeia de custódia prova quem manuseou. As outras ações alteram ou comprometem a prova.', 'The hash proves integrity and chain of custody proves who handled it. The other actions alter or compromise the proof.')),
      ask(t('Qual teste de continuidade tem maior risco de interromper a produção?', 'Which continuity test carries the highest risk of interrupting production?'),
        t('Interrupção total', 'Full interruption'),
        [t('Tabletop (leitura)', 'Tabletop (read-through)'), t('Walkthrough', 'Walkthrough'), t('Simulação em ambiente isolado', 'Simulation in an isolated environment')],
        t('Interrupção total desliga a produção real para testar a recuperação. Os outros não afetam o ambiente produtivo.', 'Full interruption shuts down real production to test recovery. The others do not affect the production environment.')),
      ask(t('Qual é a diferença entre BCP e DRP?', 'What is the difference between a BCP and a DRP?'),
        t('O BCP mantém os processos de negócio em funcionamento; o DRP restaura a infraestrutura de TI', 'The BCP keeps business processes running; the DRP restores IT infrastructure'),
        [t('São o mesmo plano com nomes diferentes', 'They are the same plan with different names'), t('O DRP cobre pessoas e o BCP só servidores', 'The DRP covers people and the BCP only servers'), t('O BCP é só técnico e o DRP é só jurídico', 'The BCP is purely technical and the DRP purely legal')],
        t('O BCP é mais amplo (inclui pessoas, locais, processos); o DRP é um subconjunto focado em TI.', 'The BCP is broader (people, sites, processes); the DRP is an IT-focused subset.')),
      ask(t('Na resposta a um incidente de ransomware, qual é a sequência mais adequada?', 'In responding to a ransomware incident, which sequence is most suitable?'),
        t('Detectar, conter, erradicar, recuperar a partir de backups testados e registrar lições aprendidas', 'Detect, contain, eradicate, recover from tested backups and record lessons learned'),
        [t('Pagar o resgate e restaurar sem análise', 'Pay the ransom and restore without analysis'), t('Reinstalar tudo e esquecer o incidente', 'Reinstall everything and forget the incident'), t('Apagar os logs para evitar vazamento de informações', 'Delete the logs to avoid information leakage')],
        t('Processo estruturado preserva evidência e reduz reincidência. Pagar sem análise e apagar logs agravam o problema.', 'A structured process preserves evidence and reduces recurrence. Paying without analysis and deleting logs worsen the problem.')),
    ]),
    lesson('cissp-d8-software', t('Domínio 8: segurança no desenvolvimento de software', 'Domain 8: software development security'), t(
      `> Confirme objetivos e pesos vigentes no site da (ISC)² (~10%).

## Segurança no ciclo de vida
Segurança desde o **requisito** (shift left): requisitos, **modelagem de ameaças**, design seguro, codificação segura, revisão, teste, implantação, operação, descarte. Modelos: cascata, ágil, **DevSecOps**, espiral, **CMMI** (maturidade), **SAMM/BSIMM**.

## Principais falhas (OWASP)
Injeção (SQL, comando), **XSS**, **CSRF**, controle de acesso quebrado, falhas criptográficas, configuração insegura, componentes vulneráveis, **SSRF**, desserialização insegura, logging insuficiente.

## Práticas seguras
- **Validação de entrada** (lista de permissão), codificação de saída, **consultas parametrizadas**, tratamento de erros sem vazar detalhes.
- **Menor privilégio** para contas de aplicação, **segredos fora do código** (cofre), gestão de sessão segura.
- **Criptografia padrão**, nunca "feita em casa".

## Testes
| Técnica | Quando | O que vê |
|---|---|---|
| **SAST** | código-fonte | falhas estáticas |
| **DAST** | app em execução | falhas de runtime |
| **IAST** | instrumentado | ambos |
| **SCA** | dependências | componentes vulneráveis, licenças |
| **Fuzzing** | entradas aleatórias | travamentos |

## Cadeia de suprimentos e ambiente
**SBOM**, assinatura de artefatos, repositórios confiáveis, **CI/CD** protegido, segregação dev/test/prod, **controle de versão** e revisão por pares, IaC verificado.

## Banco de dados e APIs
Normalização, **integridade** (ACID), controle de concorrência, **mascaramento**, **inferência** e **agregação**, autenticação e limitação de taxa em APIs, **OAuth/JWT** com validação.

## Eficácia
Aceitação formal de risco para software, **auditoria** de código, medição de defeitos de segurança, gerenciamento de mudanças e **dívida técnica**.

## Mnemônico
**S**AST **s**ees **s**ource; **D**AST **d**oes the **d**eployed app.

## Armadilhas
- Validar só no cliente não é segurança; **valide no servidor**.
- Ferramenta automática não substitui revisão e modelagem.
- Falha segura: erro não deve conceder acesso.`,
      `> Confirm current objectives and weights on the (ISC)² website (~10%).

## Security in the lifecycle
Security from the **requirements** stage (shift left): requirements, **threat modelling**, secure design, secure coding, review, testing, deployment, operations, disposal. Models: waterfall, agile, **DevSecOps**, spiral, **CMMI** (maturity), **SAMM/BSIMM**.

## Top flaws (OWASP)
Injection (SQL, command), **XSS**, **CSRF**, broken access control, cryptographic failures, insecure configuration, vulnerable components, **SSRF**, insecure deserialisation, insufficient logging.

## Secure practices
- **Input validation** (allow list), output encoding, **parameterised queries**, error handling that does not leak details.
- **Least privilege** for application accounts, **secrets out of code** (vault), secure session management.
- **Standard cryptography**, never "homemade".

## Testing
| Technique | When | What it sees |
|---|---|---|
| **SAST** | source code | static flaws |
| **DAST** | running app | runtime flaws |
| **IAST** | instrumented | both |
| **SCA** | dependencies | vulnerable components, licences |
| **Fuzzing** | random inputs | crashes |

## Supply chain and environment
**SBOM**, artefact signing, trusted repositories, protected **CI/CD**, dev/test/prod segregation, **version control** and peer review, verified IaC.

## Databases and APIs
Normalisation, **integrity** (ACID), concurrency control, **masking**, **inference** and **aggregation**, API authentication and rate limiting, **OAuth/JWT** with validation.

## Effectiveness
Formal risk acceptance for software, code **audits**, measuring security defects, change management and **technical debt**.

## Mnemonic
**S**AST **s**ees **s**ource; **D**AST **d**oes the **d**eployed app.

## Traps
- Client-side only validation is not security; **validate on the server**.
- An automated tool does not replace review and modelling.
- Fail securely: an error must not grant access.`), [
      ask(t('Uma equipe quer achar falhas de injeção no código-fonte antes de compilar. Qual técnica usar?', 'A team wants to find injection flaws in source code before building. Which technique should they use?'),
        t('SAST', 'SAST'),
        [t('DAST', 'DAST'), t('Teste de carga', 'Load testing'), t('Reconhecimento de rede', 'Network reconnaissance')],
        t('SAST analisa o código sem executá-lo. DAST exige o app rodando; carga e reconhecimento não buscam falhas de código.', 'SAST analyses code without running it. DAST needs the app running; load and recon do not look for code flaws.')),
      ask(t('Um formulário valida entradas apenas em JavaScript no navegador. Qual é a avaliação correta?', 'A form validates inputs only in browser JavaScript. What is the correct assessment?'),
        t('Insuficiente: o atacante contorna o cliente, então é preciso validar no servidor', 'Insufficient: an attacker bypasses the client, so validation is needed on the server'),
        [t('Suficiente, pois o navegador é confiável', 'Sufficient, since the browser is trusted'), t('Suficiente se o JavaScript for ofuscado', 'Sufficient if the JavaScript is obfuscated'), t('Desnecessária em qualquer caso', 'Unnecessary in any case')],
        t('O cliente está sob controle do atacante. Ofuscação não é controle de segurança.', 'The client is under attacker control. Obfuscation is not a security control.')),
      ask(t('Qual medida reduz o risco de usar bibliotecas open source vulneráveis?', 'Which measure reduces the risk of using vulnerable open source libraries?'),
        t('SCA com SBOM e atualização contínua das dependências', 'SCA with an SBOM and continuous dependency updates'),
        [t('Copiar as bibliotecas para o repositório e nunca atualizar', 'Copying the libraries into the repository and never updating'), t('Usar apenas a versão mais antiga', 'Using only the oldest version'), t('Remover os testes automáticos', 'Removing automated tests')],
        t('Visibilidade e atualização tratam componentes conhecidos vulneráveis. Congelar versões antigas as mantém vulneráveis.', 'Visibility and updating handle known vulnerable components. Freezing old versions keeps them vulnerable.')),
      ask(t('Uma aplicação trata uma exceção retornando a stack trace completa ao usuário. Qual é o risco?', 'An application handles an exception by returning the full stack trace to the user. What is the risk?'),
        t('Vazamento de informação que facilita ataques subsequentes', 'Information leakage that facilitates follow-on attacks'),
        [t('Nenhum, pois ajuda o suporte', 'None, since it helps support'), t('Apenas uma questão estética', 'Merely a cosmetic issue'), t('Melhora a segurança por transparência', 'It improves security through transparency')],
        t('Detalhes internos devem ir ao log, e o usuário recebe mensagem genérica.', 'Internal details belong in the log, and the user gets a generic message.')),
      ask(t('Qual prática mantém credenciais de banco de dados fora do repositório de código?', 'Which practice keeps database credentials out of the code repository?'),
        t('Armazená-las em um cofre de segredos e injetá-las em tempo de execução', 'Store them in a secrets vault and inject them at runtime'),
        [t('Escrevê-las em um arquivo de configuração versionado', 'Write them in a versioned configuration file'), t('Colocá-las em comentários do código', 'Put them in code comments'), t('Enviá-las por e-mail à equipe', 'Email them to the team')],
        t('Cofres centralizam, rotacionam e auditam o acesso. Versionar segredos os expõe no histórico.', 'Vaults centralise, rotate and audit access. Versioning secrets exposes them in history.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'cissp-control-roi', title: t('ROI de um controle de segurança', 'Security control ROI'),
      prompt: t('Implemente `controlRoi(assetValue, exposureFactor, aroBefore, aroAfter, annualCost)`. Devolva `{ aleBefore, aleAfter, netBenefit, roiPercent, worthIt }`. `ALE = assetValue × exposureFactor × ARO`. `netBenefit = aleBefore − aleAfter − annualCost`. `roiPercent = netBenefit / annualCost × 100` (ou `null` se o custo for 0). `worthIt` é `true` somente se `netBenefit > 0`. Arredonde tudo a 2 casas (sem `-0`).', 'Implement `controlRoi(assetValue, exposureFactor, aroBefore, aroAfter, annualCost)`. Return `{ aleBefore, aleAfter, netBenefit, roiPercent, worthIt }`. `ALE = assetValue × exposureFactor × ARO`. `netBenefit = aleBefore − aleAfter − annualCost`. `roiPercent = netBenefit / annualCost × 100` (or `null` if the cost is 0). `worthIt` is `true` only if `netBenefit > 0`. Round everything to 2 decimals (no `-0`).'),
      functionName: 'controlRoi', params: 'assetValue: number, exposureFactor: number, aroBefore: number, aroAfter: number, annualCost: number', returns: '{ aleBefore: number; aleAfter: number; netBenefit: number; roiPercent: number | null; worthIt: boolean }',
      cases: [
        { args: [500000, 0.4, 0.5, 0.1, 20000], expected: { aleBefore: 100000, aleAfter: 20000, netBenefit: 60000, roiPercent: 300, worthIt: true } },
        { args: [100000, 0.5, 0.2, 0.1, 10000], expected: { aleBefore: 10000, aleAfter: 5000, netBenefit: -5000, roiPercent: -50, worthIt: false } },
        { args: [1000, 1, 1, 0, 0], expected: { aleBefore: 1000, aleAfter: 0, netBenefit: 1000, roiPercent: null, worthIt: true } },
        { args: [200000, 0.25, 1, 1, 5000], expected: { aleBefore: 50000, aleAfter: 50000, netBenefit: -5000, roiPercent: -100, worthIt: false } },
        { args: [1000000, 0.1, 2, 0.5, 50000], expected: { aleBefore: 200000, aleAfter: 50000, netBenefit: 100000, roiPercent: 200, worthIt: true } },
        { args: [100000, 0.3, 0.1, 0.05, 1500], expected: { aleBefore: 3000, aleAfter: 1500, netBenefit: 0, roiPercent: 0, worthIt: false } },
      ],
      solution: `function controlRoi(assetValue, exposureFactor, aroBefore, aroAfter, annualCost) {
  const round = (x) => Math.round(x * 100) / 100 + 0;
  const sle = assetValue * exposureFactor;
  const aleBefore = round(sle * aroBefore);
  const aleAfter = round(sle * aroAfter);
  const netBenefit = round(aleBefore - aleAfter - annualCost);
  const roiPercent = annualCost === 0 ? null : round(netBenefit / annualCost * 100);
  return { aleBefore, aleAfter, netBenefit, roiPercent, worthIt: netBenefit > 0 };
}`,
    }),
    challenge({
      id: 'cissp-recovery-check', title: t('Consistência de RTO, RPO e MTD', 'RTO, RPO and MTD consistency'),
      prompt: t('Cada serviço é `{ name, mtd, rto, rpo, backupIntervalHours }`, tudo em horas. Devolva a lista de problemas, na ordem dos serviços: `"nome:rto-exceeds-mtd"` se `rto > mtd` e depois `"nome:backup-gap"` se `backupIntervalHours > rpo`. `rto === mtd` e `backupIntervalHours === rpo` são aceitos. Sem problemas, devolva `[]`.', 'Each service is `{ name, mtd, rto, rpo, backupIntervalHours }`, all in hours. Return the list of problems in service order: `"name:rto-exceeds-mtd"` if `rto > mtd`, then `"name:backup-gap"` if `backupIntervalHours > rpo`. `rto === mtd` and `backupIntervalHours === rpo` are accepted. With no problems, return `[]`.'),
      functionName: 'validateRecovery', params: 'services: object[]', returns: 'string[]',
      cases: [
        { args: [[{ name: 'erp', mtd: 24, rto: 8, rpo: 4, backupIntervalHours: 4 }]], expected: [] },
        { args: [[{ name: 'web', mtd: 4, rto: 6, rpo: 1, backupIntervalHours: 1 }]], expected: ['web:rto-exceeds-mtd'] },
        { args: [[{ name: 'db', mtd: 48, rto: 12, rpo: 1, backupIntervalHours: 24 }]], expected: ['db:backup-gap'] },
        { args: [[{ name: 'a', mtd: 2, rto: 2, rpo: 0, backupIntervalHours: 0 }]], expected: [] },
        { args: [[{ name: 'x', mtd: 1, rto: 3, rpo: 1, backupIntervalHours: 2 }]], expected: ['x:rto-exceeds-mtd', 'x:backup-gap'] },
        { args: [[]], expected: [] },
        { args: [[{ name: 'ok', mtd: 10, rto: 5, rpo: 5, backupIntervalHours: 5 }, { name: 'bad', mtd: 3, rto: 4, rpo: 2, backupIntervalHours: 1 }]], expected: ['bad:rto-exceeds-mtd'] },
      ],
      solution: `function validateRecovery(services) {
  const issues = [];
  for (const s of services) {
    if (s.rto > s.mtd) issues.push(s.name + ':rto-exceeds-mtd');
    if (s.backupIntervalHours > s.rpo) issues.push(s.name + ':backup-gap');
  }
  return issues;
}`,
    }),
    challenge({
      id: 'cissp-blp-biba', title: t('Verificador Bell-LaPadula / Biba', 'Bell-LaPadula / Biba checker'),
      prompt: t('Implemente `canAccess(model, subjectLevel, objectLevel, action)`. Níveis são inteiros (maior = mais sensível ou íntegro). `model` é `"blp"` ou `"biba"`; `action` é `"read"` ou `"write"`. **BLP**: leitura permitida se `subject >= object` (sem leitura para cima); escrita se `subject <= object` (sem escrita para baixo). **Biba**: leitura se `subject <= object` (sem leitura para baixo); escrita se `subject >= object` (sem escrita para cima). Qualquer modelo ou ação desconhecidos: `false`.', 'Implement `canAccess(model, subjectLevel, objectLevel, action)`. Levels are integers (higher = more sensitive or higher integrity). `model` is `"blp"` or `"biba"`; `action` is `"read"` or `"write"`. **BLP**: read allowed if `subject >= object` (no read up); write if `subject <= object` (no write down). **Biba**: read if `subject <= object` (no read down); write if `subject >= object` (no write up). Any unknown model or action: `false`.'),
      functionName: 'canAccess', params: 'model: string, subjectLevel: number, objectLevel: number, action: string', returns: 'boolean',
      cases: [
        { args: ['blp', 2, 1, 'read'], expected: true },
        { args: ['blp', 1, 2, 'read'], expected: false },
        { args: ['blp', 2, 1, 'write'], expected: false },
        { args: ['blp', 1, 2, 'write'], expected: true },
        { args: ['blp', 2, 2, 'write'], expected: true },
        { args: ['biba', 1, 2, 'read'], expected: true },
        { args: ['biba', 2, 1, 'read'], expected: false },
        { args: ['biba', 2, 1, 'write'], expected: true },
        { args: ['biba', 1, 2, 'write'], expected: false },
        { args: ['clark', 1, 1, 'read'], expected: false },
        { args: ['blp', 1, 1, 'delete'], expected: false },
      ],
      solution: `function canAccess(model, subjectLevel, objectLevel, action) {
  if (action !== 'read' && action !== 'write') return false;
  if (model === 'blp') {
    return action === 'read' ? subjectLevel >= objectLevel : subjectLevel <= objectLevel;
  }
  if (model === 'biba') {
    return action === 'read' ? subjectLevel <= objectLevel : subjectLevel >= objectLevel;
  }
  return false;
}`,
    }),
  ],
  projects: [], designProblems: [],
};
