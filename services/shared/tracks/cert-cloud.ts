import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const certCloud: TrackModule = {
  id: 'cert-cloud-security', area: 'security', level: 'mid', certifications: ['AWS Security Specialty', 'AZ-500', 'CCSK'],
  title: t('Preparatório de segurança em nuvem (AWS Security, AZ-500, CCSK)', 'Cloud security certification prep (AWS Security, AZ-500, CCSK)'),
  summary: t(
    'Identidade, rede, proteção de dados, detecção e resposta, governança e segurança de workloads na AWS e no Azure, mais o referencial neutro da CSA — com cenários "escolha o melhor controle". Os objetivos mudam: confirme sempre no guia oficial atual de cada exame.',
    'Identity, network, data protection, detection and response, governance and workload security on AWS and Azure, plus the vendor-neutral CSA framework — with "choose the best control" scenarios. Objectives change: always confirm against each exam\'s current official guide.'),
  lessons: [
    lesson('certcl-prepare', t('Como se preparar: formatos, domínios e estilo das questões', 'How to prepare: formats, domains and question style'), t(
      `> **Aviso:** domínios, duração, preço e serviços cobrados mudam com as versões. **Confirme no guia oficial atual** (AWS Certified Security – Specialty, Microsoft AZ-500, CSA CCSK) antes de estudar. Material original, sem questões reais.

## Os três exames
| Exame | Foco | Formato típico |
|---|---|---|
| **AWS Security – Specialty** | Segurança profunda na AWS: identidade, rede, dados, logging, resposta a incidentes, governança | Múltipla escolha e múltipla seleção, cenários longos |
| **AZ-500** | Azure: identidade e acesso, plataforma, dados/aplicações, operações de segurança | Múltipla escolha, estudos de caso; pode incluir laboratórios (confirme) |
| **CCSK** | Conhecimento neutro de fornecedor: guia de segurança da CSA, CCM, ENISA | Prova online com consulta permitida (confirme as regras) |

## Responsabilidade compartilhada
O provedor protege **da nuvem** (instalações, hardware, hipervisor, serviços gerenciados). Você protege **na nuvem** (identidades, dados, configuração, rede virtual, SO em IaaS). Quanto mais gerenciado o serviço (IaaS → PaaS → SaaS), mais o provedor assume — mas **dados e identidades continuam sendo seus**.

## Plano de estudo (8 a 16 semanas)
- Semanas 1-2: fundamentos de nuvem e responsabilidade compartilhada.
- Semanas 3-10: um domínio por semana com **laboratório** (identidade, rede, dados, logging, governança).
- Semanas 11+: simulados, revisão de erros e leitura da documentação oficial.

## Laboratórios e sandboxes
Camada gratuita da AWS e crédito/assinatura gratuita do Azure (com **alertas de orçamento** e remoção de recursos ao final), Microsoft Learn sandboxes e laboratórios oficiais. **Nunca** teste em contas de produção.

## O que ler
Documentação oficial dos serviços, **Well-Architected (pilar segurança)**, whitepapers de segurança do provedor, FAQs e, para o CCSK, o guia de segurança da CSA e a CCM.

## Estilo das questões
- **"Mais seguro"**: menor privilégio, criptografia, sem exposição pública. - **"Menor esforço operacional"**: serviço gerenciado/nativo, automação. - **"Mais econômico"**: atende ao requisito sem excesso.
- Leia o **requisito decisivo** (ex.: "sem alterar o código", "auditável") e elimine opções que o violam.

## Armadilhas
- Memorizar serviços sem entender o motivo. - Ignorar custos e limpeza do laboratório. - Escolher a opção "mais completa" quando a pergunta pede a de menor esforço.`,
      `> **Notice:** domains, duration, price and covered services change with versions. **Confirm against the current official guide** (AWS Certified Security – Specialty, Microsoft AZ-500, CSA CCSK) before studying. Original material, no real questions.

## The three exams
| Exam | Focus | Typical format |
|---|---|---|
| **AWS Security – Specialty** | Deep AWS security: identity, network, data, logging, incident response, governance | Multiple choice and multiple response, long scenarios |
| **AZ-500** | Azure: identity and access, platform, data/apps, security operations | Multiple choice, case studies; may include labs (confirm) |
| **CCSK** | Vendor-neutral knowledge: CSA security guidance, CCM, ENISA | Online exam with reference allowed (confirm rules) |

## Shared responsibility
The provider secures the **cloud itself** (facilities, hardware, hypervisor, managed services). You secure **what you put in it** (identities, data, configuration, virtual network, OS on IaaS). The more managed the service (IaaS → PaaS → SaaS), the more the provider takes on — but **data and identities remain yours**.

## Study plan (8 to 16 weeks)
- Weeks 1-2: cloud fundamentals and shared responsibility.
- Weeks 3-10: one domain per week with a **lab** (identity, network, data, logging, governance).
- Weeks 11+: mock exams, error review and reading the official docs.

## Labs and sandboxes
AWS free tier and the Azure free account/credit (with **budget alerts** and teardown at the end), Microsoft Learn sandboxes and official labs. **Never** test in production accounts.

## What to read
Official service docs, **Well-Architected (security pillar)**, provider security whitepapers, FAQs and, for CCSK, the CSA security guidance and the CCM.

## Question style
- **"Most secure"**: least privilege, encryption, no public exposure. - **"Least operational effort"**: managed/native service, automation. - **"Most cost-effective"**: meets the requirement without excess.
- Find the **deciding requirement** (e.g. "without changing code", "auditable") and eliminate options that violate it.

## Traps
- Memorising services without understanding why. - Ignoring costs and lab cleanup. - Picking the "most complete" option when the question asks for least effort.`), [
        ask(t('No modelo de responsabilidade compartilhada, o que é sempre do cliente?', 'In the shared responsibility model, what always belongs to the customer?'),
          t('Os dados e a gestão de identidades e acessos', 'The data and identity and access management'),
          [t('A segurança física do datacenter', 'Physical datacenter security'), t('O firmware dos servidores do provedor', 'The provider\'s server firmware'), t('O hipervisor do provedor', 'The provider\'s hypervisor')],
          t('Mesmo no SaaS, dados e identidades dependem do cliente; as demais opções são do provedor.', 'Even in SaaS, data and identities are on the customer; the other options belong to the provider.')),
        ask(t('Uma questão pede a solução "com menor esforço operacional". O que priorizar?', 'A question asks for the solution "with least operational effort". What to prioritise?'),
          t('Serviço gerenciado/nativo com automação', 'A managed/native service with automation'),
          [t('Montar uma solução própria em instâncias', 'Building your own solution on instances'), t('Scripts manuais executados semanalmente', 'Manual scripts run weekly'), t('Contratar uma ferramenta externa sem integração', 'Buying an external tool with no integration')],
          t('Esforço operacional baixo vem de gerenciamento e automação nativos.', 'Low operational effort comes from native management and automation.')),
        ask(t('Qual prática protege você de cobranças inesperadas ao estudar com laboratórios?', 'Which practice protects you from unexpected charges while studying with labs?'),
          t('Alertas de orçamento e remover os recursos ao final', 'Budget alerts and removing resources at the end'),
          [t('Deixar tudo ligado para estudar depois', 'Leaving everything on to study later'), t('Usar a conta de produção da empresa', 'Using the company production account'), t('Desativar o faturamento', 'Disabling billing')],
          t('Recursos esquecidos geram custo; produção nunca é ambiente de estudo.', 'Forgotten resources cost money; production is never a study environment.')),
        ask(t('Por que conferir o guia oficial do exame?', 'Why check the official exam guide?'),
          t('Domínios e serviços cobrados mudam entre versões', 'Domains and covered services change between versions'),
          [t('Porque contém as respostas', 'Because it contains the answers'), t('Porque dispensa laboratórios', 'Because it replaces labs'), t('Porque o conteúdo nunca muda', 'Because the content never changes')],
          t('O guia define o escopo atual; ele não contém questões reais.', 'The guide defines the current scope; it contains no real questions.')),
        ask(t('Qual exame é neutro em relação a fornecedor?', 'Which exam is vendor-neutral?'),
          t('CCSK', 'CCSK'),
          [t('AZ-500', 'AZ-500'), t('AWS Security – Specialty', 'AWS Security – Specialty'), t('Todos são neutros', 'All are neutral')],
          t('O CCSK cobre o guia da CSA e a CCM; os outros são específicos de um provedor.', 'CCSK covers the CSA guidance and CCM; the others are provider-specific.')),
      ]),
    lesson('certcl-iam', t('Identidade e acesso: AWS e Azure', 'Identity and access: AWS and Azure'), t(
      `> Identidade é o novo perímetro: a maioria das questões gira em torno de **menor privilégio**.

## AWS IAM
**Avaliação de políticas (simplificada):**
1. Tudo começa em **negado** (negação implícita).
2. Um **Deny explícito** em qualquer política vence sempre.
3. Para permitir, é preciso um **Allow** e **nenhum limite** (SCP, permission boundary, política de sessão) bloqueando.
| Camada | Papel |
|---|---|
| **Política de identidade** | O que um usuário/role pode fazer |
| **Política de recurso** | Quem acessa o recurso (inclui outras contas) |
| **SCP** (Organizations) | **Teto** para todas as contas/OUs; não concede, só limita |
| **Permission boundary** | Teto de permissões de um usuário/role |
| **STS** | Credenciais **temporárias** via AssumeRole |
- **Cross-account:** a role de destino confia na conta de origem (trust policy) e a origem tem permissão para assumir.
- **Condições:** MFA, IP de origem, tags, org id.
- **Identity Center (SSO):** acesso federado a várias contas com conjuntos de permissões; prefira a usuários IAM de longo prazo.
- Evite chaves de acesso permanentes; **usuário root** com MFA e sem uso diário.

## Azure
- **Microsoft Entra ID:** diretório de identidades. **Funções do Entra** administram o diretório; **RBAC do Azure** controla recursos (escopo: grupo de gerenciamento → assinatura → grupo de recursos → recurso).
- **PIM:** elevação **just-in-time** de funções, com aprovação e auditoria.
- **Acesso Condicional:** decide por sinais (usuário, local, dispositivo, risco) — exigir MFA, bloquear, dispositivo em conformidade.
- **Identidades gerenciadas:** aplicações obtêm tokens sem guardar segredos (atribuída pelo sistema ou pelo usuário).
- **Proteção de identidade:** risco de usuário/entrada, MFA resistente a phishing (FIDO2).

## Mnemônico
**Deny ganha, limite restringe, allow concede**.

## Armadilhas
- Achar que SCP concede permissões. - Confundir funções do Entra com RBAC do Azure. - Usar chaves permanentes quando uma role/identidade gerenciada resolve.`,
      `> Identity is the new perimeter: most questions revolve around **least privilege**.

## AWS IAM
**Policy evaluation (simplified):**
1. Everything starts **denied** (implicit deny).
2. An **explicit Deny** in any policy always wins.
3. To allow, you need an **Allow** and **no boundary** (SCP, permission boundary, session policy) blocking it.
| Layer | Role |
|---|---|
| **Identity policy** | What a user/role can do |
| **Resource policy** | Who accesses the resource (includes other accounts) |
| **SCP** (Organizations) | **Ceiling** for all accounts/OUs; does not grant, only limits |
| **Permission boundary** | Ceiling of a user/role's permissions |
| **STS** | **Temporary** credentials via AssumeRole |
- **Cross-account:** the target role trusts the source account (trust policy) and the source has permission to assume it.
- **Conditions:** MFA, source IP, tags, org id.
- **Identity Center (SSO):** federated access to multiple accounts with permission sets; prefer it over long-lived IAM users.
- Avoid permanent access keys; **root user** with MFA and no daily use.

## Azure
- **Microsoft Entra ID:** identity directory. **Entra roles** administer the directory; **Azure RBAC** controls resources (scope: management group → subscription → resource group → resource).
- **PIM:** **just-in-time** role elevation, with approval and audit.
- **Conditional Access:** decides by signals (user, location, device, risk) — require MFA, block, compliant device.
- **Managed identities:** applications get tokens without storing secrets (system- or user-assigned).
- **Identity protection:** user/sign-in risk, phishing-resistant MFA (FIDO2).

## Mnemonic
**Deny wins, boundary restricts, allow grants**.

## Traps
- Thinking SCPs grant permissions. - Confusing Entra roles with Azure RBAC. - Using permanent keys when a role/managed identity solves it.`), [
        ask(t('Uma política concede s3:GetObject e outra nega explicitamente o mesmo. Qual o resultado na AWS?', 'One policy allows s3:GetObject and another explicitly denies it. What is the AWS result?'),
          t('Negado: o Deny explícito sempre vence', 'Denied: the explicit Deny always wins'),
          [t('Permitido: o Allow vence por vir primeiro', 'Allowed: the Allow wins for coming first'), t('Permitido se o usuário for administrador', 'Allowed if the user is an administrator'), t('Depende da ordem alfabética das políticas', 'Depends on the alphabetical order of policies')],
          t('A ordem não importa; Deny explícito tem precedência absoluta.', 'Order does not matter; explicit Deny has absolute precedence.')),
        ask(t('O que uma SCP faz?', 'What does an SCP do?'),
          t('Define o teto de permissões das contas, sem conceder permissões', 'Sets the ceiling of permissions for accounts without granting any'),
          [t('Concede acesso administrativo às contas', 'Grants administrative access to accounts'), t('Criptografa os dados das contas', 'Encrypts account data'), t('Substitui o MFA', 'Replaces MFA')],
          t('SCPs só limitam; ainda é preciso um Allow em IAM ou recurso.', 'SCPs only limit; an Allow in IAM or the resource is still needed.')),
        ask(t('Uma aplicação no Azure precisa acessar um Key Vault sem guardar segredo no código. O que usar?', 'An Azure application must access a Key Vault without storing a secret in code. What to use?'),
          t('Identidade gerenciada com a função RBAC adequada', 'A managed identity with the right RBAC role'),
          [t('Senha de administrador no arquivo de configuração', 'Administrator password in the config file'), t('Chave de conta compartilhada no repositório', 'Shared account key in the repository'), t('Acesso anônimo ao cofre', 'Anonymous access to the vault')],
          t('Identidades gerenciadas eliminam segredos armazenados e são auditáveis.', 'Managed identities eliminate stored secrets and are auditable.')),
        ask(t('Qual recurso do Azure dá privilégios de administrador apenas por tempo limitado, com aprovação?', 'Which Azure feature gives admin privileges only for limited time, with approval?'),
          t('Privileged Identity Management (PIM)', 'Privileged Identity Management (PIM)'),
          [t('Acesso Condicional apenas', 'Conditional Access alone'), t('Grupos estáticos de administradores permanentes', 'Static groups of permanent administrators'), t('Contas compartilhadas', 'Shared accounts')],
          t('PIM implementa elevação just-in-time e auditoria; Acesso Condicional decide condições de acesso, não elevação.', 'PIM implements just-in-time elevation and audit; Conditional Access decides access conditions, not elevation.')),
        ask(t('Qual é a forma recomendada de dar acesso entre contas AWS?', 'What is the recommended way to give access across AWS accounts?'),
          t('Uma role assumida via STS com trust policy e permissões mínimas', 'A role assumed via STS with a trust policy and minimal permissions'),
          [t('Compartilhar as chaves de acesso por e-mail', 'Sharing access keys by email'), t('Criar um usuário IAM igual em todas as contas', 'Creating the same IAM user in every account'), t('Usar o usuário root da conta de destino', 'Using the target account root user')],
          t('Credenciais temporárias e confiança explícita reduzem o risco de vazamento.', 'Temporary credentials and explicit trust reduce leak risk.')),
      ]),
    lesson('certcl-network', t('Rede e perímetro em nuvem', 'Cloud network and perimeter'), t(
      `> Camadas de defesa: **identidade, rede, dados**. Aqui, a rede.

## Desenho de VPC/VNet
- **Sub-redes públicas** (balanceadores, NAT) e **privadas** (aplicações, bancos); bancos **nunca** com IP público sem necessidade.
- Várias zonas de disponibilidade; segmentação por camada e por ambiente (contas/assinaturas separadas).
- **Saída controlada:** NAT gateway/Firewall com regras; bloqueie saída desnecessária.

## Filtros de tráfego
| Controle | AWS | Azure | Características |
|---|---|---|---|
| Filtro por recurso | **Security Group** | **NSG** | **Stateful**; só regras de permissão (SG); referência a outros grupos |
| Filtro por sub-rede | **NACL** | NSG na sub-rede | NACL é **stateless**, com regras de permitir e negar e ordem numérica |
| Firewall gerenciado | **Network Firewall** | **Azure Firewall** | Inspeção central, FQDN, IDS/IPS (confirme recursos) |

## Acesso privado a serviços
- **AWS:** endpoints de gateway (S3/DynamoDB) e **PrivateLink** (interface); políticas de endpoint.
- **Azure:** **Private Endpoint/Private Link** e endpoints de serviço; DNS privado.
- Objetivo: o tráfego **não sai pela internet**.

## Proteção de aplicações e DDoS
- **WAF** (AWS WAF, Azure WAF no Application Gateway/Front Door): regras gerenciadas, limite de taxa.
- **Shield (Standard/Advanced)** e **Azure DDoS Protection**: mitigam ataques volumétricos; combine com CDN e escalabilidade.
- **Bastions:** acesso administrativo sem IP público (Systems Manager Session Manager, Azure Bastion), com registro de sessão.

## Conectividade híbrida
**VPN site a site** (criptografada, rápida de implantar) e **conexão dedicada** (Direct Connect/ExpressRoute; privada, mas não criptografada por padrão — combine com VPN/MACsec se exigido).

## Mnemônico
**SG = stateful, NACL = stateless**.

## Armadilhas
- Abrir 0.0.0.0/0 para SSH/RDP. - Esquecer que NACL é stateless (retorno precisa de regra). - Achar que Direct Connect já criptografa.`,
      `> Layers of defence: **identity, network, data**. Here, the network.

## VPC/VNet design
- **Public subnets** (load balancers, NAT) and **private** (apps, databases); databases **never** with a public IP without need.
- Multiple availability zones; segmentation by tier and environment (separate accounts/subscriptions).
- **Controlled egress:** NAT gateway/Firewall with rules; block unneeded outbound traffic.

## Traffic filters
| Control | AWS | Azure | Traits |
|---|---|---|---|
| Per-resource filter | **Security Group** | **NSG** | **Stateful**; allow rules only (SG); can reference other groups |
| Per-subnet filter | **NACL** | NSG on subnet | NACL is **stateless**, with allow and deny rules in numeric order |
| Managed firewall | **Network Firewall** | **Azure Firewall** | Central inspection, FQDN, IDS/IPS (confirm features) |

## Private access to services
- **AWS:** gateway endpoints (S3/DynamoDB) and **PrivateLink** (interface); endpoint policies.
- **Azure:** **Private Endpoint/Private Link** and service endpoints; private DNS.
- Goal: traffic **does not traverse the internet**.

## Application protection and DDoS
- **WAF** (AWS WAF, Azure WAF on Application Gateway/Front Door): managed rules, rate limiting.
- **Shield (Standard/Advanced)** and **Azure DDoS Protection**: mitigate volumetric attacks; combine with CDN and scaling.
- **Bastions:** administrative access without public IP (Systems Manager Session Manager, Azure Bastion), with session logging.

## Hybrid connectivity
**Site-to-site VPN** (encrypted, quick to deploy) and **dedicated connection** (Direct Connect/ExpressRoute; private but not encrypted by default — add VPN/MACsec if required).

## Mnemonic
**SG = stateful, NACL = stateless**.

## Traps
- Opening 0.0.0.0/0 for SSH/RDP. - Forgetting NACL is stateless (return traffic needs a rule). - Assuming Direct Connect already encrypts.`), [
        ask(t('Qual a diferença chave entre Security Group e NACL na AWS?', 'What is the key difference between a Security Group and a NACL in AWS?'),
          t('SG é stateful; NACL é stateless e permite regras de negar', 'SG is stateful; NACL is stateless and supports deny rules'),
          [t('SG é stateless e NACL é stateful', 'SG is stateless and NACL is stateful'), t('Ambos são idênticos', 'Both are identical'), t('NACL se aplica só à instância e SG à sub-rede', 'NACL applies only to the instance and SG to the subnet')],
          t('SG aplica-se à interface do recurso, rastreia conexão e só permite; NACL atua na sub-rede e é sem estado.', 'SG applies to the resource interface, tracks connections and only allows; NACL acts on the subnet and is stateless.')),
        ask(t('Como acessar o S3 de instâncias privadas sem passar pela internet?', 'How to reach S3 from private instances without crossing the internet?'),
          t('Um endpoint de gateway/VPC para o S3', 'A gateway/VPC endpoint for S3'),
          [t('Atribuir IPs públicos às instâncias', 'Assign public IPs to the instances'), t('Abrir todas as portas de saída', 'Open all outbound ports'), t('Desativar a criptografia em trânsito', 'Disable encryption in transit')],
          t('Endpoints mantêm o tráfego na rede do provedor e permitem políticas de restrição.', 'Endpoints keep traffic on the provider network and allow restricting policies.')),
        ask(t('Qual solução oferece acesso administrativo a VMs sem IP público e com registro de sessão?', 'Which solution gives administrative access to VMs without a public IP and with session logging?'),
          t('Session Manager (AWS) ou Azure Bastion', 'Session Manager (AWS) or Azure Bastion'),
          [t('Abrir RDP/SSH para a internet', 'Open RDP/SSH to the internet'), t('Compartilhar uma chave SSH por chat', 'Share an SSH key by chat'), t('Reduzir o tamanho da VM', 'Reduce the VM size')],
          t('Bastions removem a exposição e adicionam auditoria.', 'Bastions remove exposure and add auditing.')),
        ask(t('O Direct Connect/ExpressRoute criptografa o tráfego por padrão?', 'Does Direct Connect/ExpressRoute encrypt traffic by default?'),
          t('Não; é privado, mas exige VPN/MACsec ou TLS para criptografar', 'No; it is private, but needs VPN/MACsec or TLS to encrypt'),
          [t('Sim, sempre com AES-256 fim a fim', 'Yes, always with end-to-end AES-256'), t('Sim, apenas se for Azure', 'Yes, only if Azure'), t('Não, e também não é privado', 'No, and it is not private either')],
          t('Privado não é sinônimo de criptografado.', 'Private does not mean encrypted.')),
        ask(t('Qual controle mitiga ataques de aplicação web como injeções e bots por regras gerenciadas?', 'Which control mitigates web application attacks such as injections and bots via managed rules?'),
          t('WAF', 'WAF'),
          [t('NACL', 'NACL'), t('Peering de VPC', 'VPC peering'), t('Snapshot do volume', 'Volume snapshot')],
          t('NACL filtra por IP/porta, não por conteúdo HTTP; WAF inspeciona requisições da camada 7.', 'NACLs filter by IP/port, not HTTP content; a WAF inspects layer 7 requests.')),
      ]),
    lesson('certcl-data', t('Proteção de dados', 'Data protection'), t(
      `> Criptografe **em repouso**, **em trânsito** e controle **quem usa as chaves**.

## Gestão de chaves
| Serviço | AWS | Azure |
|---|---|---|
| Chaves gerenciadas | **KMS** (chaves gerenciadas pela AWS ou pelo cliente - CMK) | **Key Vault** (chaves, segredos, certificados) |
| Hardware dedicado (HSM) | **CloudHSM** | Key Vault **Managed HSM** |
- **Criptografia de envelope:** uma **chave de dados** cifra os dados; ela própria é cifrada por uma **chave mestra** (KMS/Key Vault). Vantagem: troca/controle da mestra sem recifrar tudo.
- **Rotação:** automática para CMKs (confirme o período atual); registre uso em logs.
- **Política de chave** = quem administra e quem usa; separe as duas funções. **BYOK/HYOK** quando houver exigência regulatória.

## Armazenamento
- **S3:** bloqueio de acesso público (conta e bucket), políticas mínimas, criptografia por padrão, versionamento, **Object Lock** para imutabilidade, logs de acesso.
- **Azure Storage:** acesso anônimo desativado, **SAS** de curta duração, chaves de conta rotacionadas ou desativadas (use Entra ID), firewall de rede, imutabilidade.
- **Bancos:** RDS/Azure SQL com criptografia em repouso (TDE), TLS obrigatório, sem acesso público, autenticação por identidade/IAM.

## Segredos
**Secrets Manager**/**Parameter Store** e **Key Vault**: sem segredos em código; rotação automática e controle de acesso.

## Descoberta e classificação
**Macie** (S3), **Microsoft Purview** (classificação, rótulos, DLP) encontram dados sensíveis; combine com rótulos e políticas de prevenção de perda.

## Backup e resiliência
Regra **3-2-1**, backups imutáveis e em outra conta/região, teste de restauração, proteção contra exclusão.

## Mnemônico
**Chave ≠ dado**: quem administra a chave não precisa ler o dado.

## Armadilhas
- Bucket público "só para teste". - Chave de conta de armazenamento em código. - Backup sem teste de restauração.`,
      `> Encrypt **at rest**, **in transit** and control **who uses the keys**.

## Key management
| Service | AWS | Azure |
|---|---|---|
| Managed keys | **KMS** (AWS-managed or customer-managed keys - CMK) | **Key Vault** (keys, secrets, certificates) |
| Dedicated hardware (HSM) | **CloudHSM** | Key Vault **Managed HSM** |
- **Envelope encryption:** a **data key** encrypts the data; the data key itself is encrypted by a **master key** (KMS/Key Vault). Benefit: control/rotate the master without re-encrypting everything.
- **Rotation:** automatic for CMKs (confirm the current period); log key usage.
- **Key policy** = who administers and who uses; separate the two duties. **BYOK/HYOK** where regulation requires.

## Storage
- **S3:** block public access (account and bucket), minimal policies, default encryption, versioning, **Object Lock** for immutability, access logs.
- **Azure Storage:** anonymous access disabled, short-lived **SAS**, account keys rotated or disabled (use Entra ID), network firewall, immutability.
- **Databases:** RDS/Azure SQL with encryption at rest (TDE), mandatory TLS, no public access, identity/IAM authentication.

## Secrets
**Secrets Manager**/**Parameter Store** and **Key Vault**: no secrets in code; automatic rotation and access control.

## Discovery and classification
**Macie** (S3), **Microsoft Purview** (classification, labels, DLP) find sensitive data; combine with labels and loss-prevention policies.

## Backup and resilience
**3-2-1** rule, immutable backups in another account/region, restore testing, deletion protection.

## Mnemonic
**Key ≠ data**: whoever administers the key need not read the data.

## Traps
- A public bucket "just for testing". - Storage account key in code. - Backup without restore testing.`), [
        ask(t('O que é criptografia de envelope?', 'What is envelope encryption?'),
          t('Cifrar os dados com uma chave de dados que é cifrada por uma chave mestra', 'Encrypting data with a data key that is itself encrypted by a master key'),
          [t('Cifrar apenas o cabeçalho HTTP', 'Encrypting only the HTTP header'), t('Guardar a chave junto aos dados em texto claro', 'Storing the key with the data in cleartext'), t('Usar a mesma senha em todos os arquivos', 'Using the same password for all files')],
          t('A mestra fica no KMS/Key Vault; trocá-la não exige recifrar todos os dados.', 'The master stays in KMS/Key Vault; changing it does not require re-encrypting all the data.')),
        ask(t('Como impedir exposição acidental pública de buckets S3 em toda a conta?', 'How to prevent accidental public exposure of S3 buckets across the account?'),
          t('Ativar o bloqueio de acesso público no nível da conta', 'Enable account-level block public access'),
          [t('Pedir que cada desenvolvedor lembre de proteger', 'Ask each developer to remember to protect them'), t('Usar nomes de bucket difíceis de adivinhar', 'Use hard-to-guess bucket names'), t('Desativar os logs de acesso', 'Disable access logs')],
          t('Controle preventivo central é mais confiável que atenção humana ou obscuridade.', 'A central preventive control is more reliable than human attention or obscurity.')),
        ask(t('Qual serviço descobre dados sensíveis (como dados pessoais) armazenados no S3?', 'Which service discovers sensitive data (such as personal data) stored in S3?'),
          t('Amazon Macie', 'Amazon Macie'),
          [t('AWS Shield', 'AWS Shield'), t('NAT gateway', 'NAT gateway'), t('Route 53', 'Route 53')],
          t('Macie classifica dados; Shield é anti-DDoS; NAT e Route 53 são de rede/DNS.', 'Macie classifies data; Shield is anti-DDoS; NAT and Route 53 are network/DNS.')),
        ask(t('Quando escolher CloudHSM/Managed HSM em vez de KMS/Key Vault padrão?', 'When to choose CloudHSM/Managed HSM over standard KMS/Key Vault?'),
          t('Quando há exigência de hardware dedicado e controle exclusivo das chaves', 'When dedicated hardware and exclusive key control are required'),
          [t('Quando se quer menor custo possível', 'When the lowest possible cost is wanted'), t('Quando não se usa criptografia', 'When no encryption is used'), t('Quando se quer menos controle', 'When less control is wanted')],
          t('HSM dedicado atende a requisitos regulatórios rígidos, com mais custo e operação.', 'A dedicated HSM meets strict regulatory requirements, at more cost and operation.')),
        ask(t('Qual prática melhora a proteção de backups contra ransomware?', 'Which practice improves backup protection against ransomware?'),
          t('Backups imutáveis em outra conta/região com testes de restauração', 'Immutable backups in another account/region with restore tests'),
          [t('Guardar os backups no mesmo volume', 'Keeping backups on the same volume'), t('Permitir exclusão por qualquer usuário', 'Letting any user delete them'), t('Nunca testar a restauração', 'Never testing restore')],
          t('Isolamento e imutabilidade evitam que o atacante apague as cópias.', 'Isolation and immutability stop the attacker from deleting the copies.')),
      ]),
    lesson('certcl-detect-ir', t('Detecção, logging e resposta a incidentes', 'Detection, logging and incident response'), t(
      `> **Sem log não há investigação.** Habilite cedo, centralize e proteja.

## AWS
| Serviço | Função |
|---|---|
| **CloudTrail** | Registra chamadas de API (quem fez o quê); trilha organizacional, validação de integridade |
| **Config** | Inventário e histórico de configuração; **regras** de conformidade |
| **GuardDuty** | Detecção de ameaças por logs/telemetria (anomalias, comprometimento) |
| **Security Hub** | Painel e agregação de achados, padrões de conformidade |
| **Inspector** | Varredura de vulnerabilidades em instâncias, imagens e funções |
| **Detective** | Investigação: grafo de relações entre eventos |
| **CloudWatch / EventBridge** | Métricas, alarmes e **automação** de respostas |

## Azure
- **Azure Monitor / Log Analytics:** coleta de logs e consultas.
- **Microsoft Sentinel:** SIEM/SOAR nativo (regras, incidentes, playbooks).
- **Microsoft Defender for Cloud:** CSPM e proteção de workloads, recomendações e pontuação de segurança.
- **Log de atividade** e **logs de recurso** (diagnóstico).

## Forense na nuvem
1. **Contenha:** isole o recurso (grupo de segurança/sub-rede restrita) em vez de desligar de imediato.
2. **Preserve:** **snapshot** de discos, captura de memória quando possível, copie logs para conta forense imutável.
3. **Revogue:** credenciais e sessões comprometidas (chaves, tokens); aplique política de negação.
4. **Analise** em ambiente isolado, **erradique** e **recupere**; registre a linha do tempo.

## Runbook de IR (resumo)
Preparar → Detectar/Analisar → Conter → Erradicar → Recuperar → Lições aprendidas. Automatize o conhecido (isolamento, rotação de chave) e mantenha **contas de resposta** e contatos prontos.

## Mnemônico
**P-D-C-E-R-L**: Preparar, Detectar, Conter, Erradicar, Recuperar, Lições.

## Armadilhas
- Desligar a instância e perder a memória. - Logs na mesma conta que o atacante comprometeu. - Confundir GuardDuty (detecta) com Inspector (vulnerabilidades).`,
      `> **No log, no investigation.** Enable early, centralise and protect.

## AWS
| Service | Role |
|---|---|
| **CloudTrail** | Records API calls (who did what); organisation trail, integrity validation |
| **Config** | Inventory and configuration history; compliance **rules** |
| **GuardDuty** | Threat detection from logs/telemetry (anomalies, compromise) |
| **Security Hub** | Dashboard and aggregation of findings, compliance standards |
| **Inspector** | Vulnerability scanning of instances, images and functions |
| **Detective** | Investigation: graph of relationships between events |
| **CloudWatch / EventBridge** | Metrics, alarms and response **automation** |

## Azure
- **Azure Monitor / Log Analytics:** log collection and queries.
- **Microsoft Sentinel:** native SIEM/SOAR (rules, incidents, playbooks).
- **Microsoft Defender for Cloud:** CSPM and workload protection, recommendations and secure score.
- **Activity log** and **resource logs** (diagnostics).

## Cloud forensics
1. **Contain:** isolate the resource (security group/restricted subnet) rather than shutting it down at once.
2. **Preserve:** disk **snapshots**, memory capture where possible, copy logs to an immutable forensic account.
3. **Revoke:** compromised credentials and sessions (keys, tokens); apply a deny policy.
4. **Analyse** in an isolated environment, **eradicate** and **recover**; record the timeline.

## IR runbook (summary)
Prepare → Detect/Analyse → Contain → Eradicate → Recover → Lessons learned. Automate the known (isolation, key rotation) and keep **response accounts** and contacts ready.

## Mnemonic
**P-D-C-E-R-L**: Prepare, Detect, Contain, Eradicate, Recover, Lessons.

## Traps
- Powering off the instance and losing memory. - Logs in the same account the attacker compromised. - Confusing GuardDuty (detects) with Inspector (vulnerabilities).`), [
        ask(t('Qual serviço registra "quem fez qual chamada de API" na AWS?', 'Which service records "who made which API call" in AWS?'),
          t('CloudTrail', 'CloudTrail'),
          [t('Inspector', 'Inspector'), t('Shield', 'Shield'), t('Macie', 'Macie')],
          t('Inspector varre vulnerabilidades, Shield é anti-DDoS e Macie descobre dados sensíveis.', 'Inspector scans vulnerabilities, Shield is anti-DDoS and Macie finds sensitive data.')),
        ask(t('Uma instância EC2 foi possivelmente comprometida. Qual é a melhor primeira ação de contenção que preserva evidências?', 'An EC2 instance may be compromised. What is the best first containment action that preserves evidence?'),
          t('Isolar com um security group restritivo e tirar snapshot dos volumes', 'Isolate with a restrictive security group and snapshot the volumes'),
          [t('Terminar a instância imediatamente', 'Terminate the instance immediately'), t('Reiniciar até o problema sumir', 'Reboot until the problem disappears'), t('Apagar os logs para evitar confusão', 'Delete the logs to avoid confusion')],
          t('Isolar mantém o estado; terminar ou reiniciar destrói evidências.', 'Isolating keeps the state; terminating or rebooting destroys evidence.')),
        ask(t('No Azure, qual serviço atua como SIEM/SOAR nativo?', 'In Azure, which service acts as the native SIEM/SOAR?'),
          t('Microsoft Sentinel', 'Microsoft Sentinel'),
          [t('Azure Bastion', 'Azure Bastion'), t('Azure DNS', 'Azure DNS'), t('Azure Firewall', 'Azure Firewall')],
          t('Sentinel correlaciona logs e automatiza resposta com playbooks.', 'Sentinel correlates logs and automates response with playbooks.')),
        ask(t('Por que centralizar logs em uma conta separada e protegida?', 'Why centralise logs in a separate, protected account?'),
          t('Para que o atacante que comprometer uma conta não consiga apagar a evidência', 'So an attacker who compromises one account cannot erase the evidence'),
          [t('Para reduzir o número de eventos', 'To reduce the number of events'), t('Porque logs não podem ficar na nuvem', 'Because logs cannot stay in the cloud'), t('Para deixar de usar o CloudTrail', 'To stop using CloudTrail')],
          t('Separação e imutabilidade preservam a integridade dos registros.', 'Separation and immutability preserve record integrity.')),
        ask(t('Qual serviço agrega achados de segurança e verifica padrões de conformidade na AWS?', 'Which service aggregates security findings and checks compliance standards in AWS?'),
          t('Security Hub', 'Security Hub'),
          [t('Route 53', 'Route 53'), t('CloudFront', 'CloudFront'), t('Lambda', 'Lambda')],
          t('O Security Hub é o painel central; os demais são DNS, CDN e computação.', 'Security Hub is the central dashboard; the others are DNS, CDN and compute.')),
      ]),
    lesson('certcl-governance', t('Governança, conformidade e segurança de workloads', 'Governance, compliance and workload security'), t(
      `> Em escala, segurança é **política automatizada** e **guarda-corpos**, não revisão manual.

## Estrutura multiconta
- **AWS Organizations:** contas por ambiente/equipe, OUs, **SCPs**, faturamento e logs centralizados. **Control Tower:** landing zone com guarda-corpos (preventivos e detectivos) e contas de log/auditoria.
- **Azure:** **grupos de gerenciamento** → assinaturas → grupos de recursos; **Azure Policy** (auditar, negar, implantar se não existir) e **Blueprints/landing zones** (confirme o estado atual).
- **AWS Config rules / Conformance packs:** verificam e remediam desvios.
| Tipo | Quando age | Exemplo |
|---|---|---|
| **Preventivo** | Antes de criar | SCP/Policy negando região proibida |
| **Detectivo** | Depois, detecta | Regra do Config, alerta do Defender |
| **Corretivo** | Corrige | Remediação automática |

## CSA e CCSK
- **CSA Cloud Controls Matrix (CCM):** controles organizados por domínios, mapeados a normas.
- **Guia de segurança da CSA:** domínios como arquitetura, governança e risco, conformidade e auditoria, gestão de identidades, segurança de dados, virtualização/contêineres, resposta a incidentes, aplicações, entre outros (confirme a versão).
- Modelos: IaaS/PaaS/SaaS; implantação: pública, privada, híbrida, comunidade.

## Workloads
- **Contêineres:** imagens mínimas e verificadas, varredura no registro, usuário não root, políticas de rede, segredos fora da imagem, admissão por política.
- **Serverless:** permissões mínimas por função, validar entradas, limitar tempo/memória, dependências verificadas, sem segredos em variáveis em texto claro.
- **CSPM:** postura contínua — Defender for Cloud, Security Hub, Config; prioriza erros de configuração.

## Mnemônico
**Prevenir > Detectar > Corrigir**, nessa ordem de custo.

## Armadilhas
- Aplicar política só em uma conta. - Confundir CCM (controles) com o guia (domínios de conhecimento). - Imagem de contêiner com "latest" sem verificação.`,
      `> At scale, security is **automated policy** and **guardrails**, not manual review.

## Multi-account structure
- **AWS Organizations:** accounts per environment/team, OUs, **SCPs**, centralised billing and logs. **Control Tower:** landing zone with guardrails (preventive and detective) and log/audit accounts.
- **Azure:** **management groups** → subscriptions → resource groups; **Azure Policy** (audit, deny, deploy if not exists) and **Blueprints/landing zones** (confirm current state).
- **AWS Config rules / Conformance packs:** check and remediate drift.
| Type | When it acts | Example |
|---|---|---|
| **Preventive** | Before creation | SCP/Policy denying a forbidden region |
| **Detective** | After, detects | Config rule, Defender alert |
| **Corrective** | Fixes | Automatic remediation |

## CSA and CCSK
- **CSA Cloud Controls Matrix (CCM):** controls organised by domains, mapped to standards.
- **CSA security guidance:** domains such as architecture, governance and risk, compliance and audit, identity management, data security, virtualisation/containers, incident response, applications, among others (confirm the version).
- Models: IaaS/PaaS/SaaS; deployment: public, private, hybrid, community.

## Workloads
- **Containers:** minimal verified images, registry scanning, non-root user, network policies, secrets outside the image, policy admission.
- **Serverless:** least permissions per function, input validation, time/memory limits, verified dependencies, no cleartext secrets in variables.
- **CSPM:** continuous posture — Defender for Cloud, Security Hub, Config; prioritises misconfigurations.

## Mnemonic
**Prevent > Detect > Correct**, in that order of cost.

## Traps
- Applying policy to only one account. - Confusing CCM (controls) with the guidance (knowledge domains). - Container image on "latest" without verification.`), [
        ask(t('Qual controle impede, antes da criação, o uso de uma região não autorizada em todas as contas?', 'Which control prevents, before creation, the use of an unauthorised region across all accounts?'),
          t('Uma SCP (AWS) ou Azure Policy com efeito de negação aplicada na raiz/grupo de gerenciamento', 'An SCP (AWS) or deny-effect Azure Policy applied at the root/management group'),
          [t('Um relatório mensal por e-mail', 'A monthly email report'), t('Uma regra do Config apenas alertando', 'A Config rule that only alerts'), t('Treinamento dos desenvolvedores', 'Developer training')],
          t('Somente controles preventivos bloqueiam a criação; alertas e treino são detectivos/indiretos.', 'Only preventive controls block creation; alerts and training are detective/indirect.')),
        ask(t('O que é CSPM?', 'What is CSPM?'),
          t('Gestão contínua da postura de segurança, detectando erros de configuração', 'Continuous security posture management that detects misconfigurations'),
          [t('Um algoritmo de criptografia', 'An encryption algorithm'), t('Um tipo de VPN', 'A type of VPN'), t('Uma linguagem de consulta de logs', 'A log query language')],
          t('Exemplos: Defender for Cloud, Security Hub, Config.', 'Examples: Defender for Cloud, Security Hub, Config.')),
        ask(t('O que é a CCM da CSA?', 'What is the CSA CCM?'),
          t('Uma matriz de controles de segurança em nuvem mapeada a normas', 'A matrix of cloud security controls mapped to standards'),
          [t('Um serviço de DNS', 'A DNS service'), t('Um tipo de contêiner', 'A type of container'), t('Um certificado TLS', 'A TLS certificate')],
          t('A CCM orienta e audita controles; não é serviço técnico.', 'The CCM guides and audits controls; it is not a technical service.')),
        ask(t('Qual prática de segurança para contêineres é correta?', 'Which container security practice is correct?'),
          t('Imagens mínimas verificadas, rodar sem root e varrer o registro', 'Minimal verified images, running as non-root and scanning the registry'),
          [t('Embutir segredos na imagem', 'Embedding secrets in the image'), t('Rodar tudo como root por simplicidade', 'Running everything as root for simplicity'), t('Usar a tag latest sem verificação', 'Using the latest tag without verification')],
          t('Segredos e root ampliam o impacto de uma falha; verificação reduz risco de cadeia de suprimentos.', 'Secrets and root widen a flaw\'s impact; verification reduces supply chain risk.')),
        ask(t('Qual é a vantagem de uma landing zone/Control Tower?', 'What is the advantage of a landing zone/Control Tower?'),
          t('Contas novas já nascem com guarda-corpos, logs e identidade padronizados', 'New accounts are born with standardised guardrails, logs and identity'),
          [t('Remove a necessidade de IAM', 'Removes the need for IAM'), t('Elimina a responsabilidade do cliente', 'Eliminates customer responsibility'), t('Dispensa o uso de múltiplas contas', 'Removes the need for multiple accounts')],
          t('Padronização em escala reduz erros; o cliente continua responsável por identidades e dados.', 'Standardisation at scale reduces errors; the customer remains responsible for identities and data.')),
      ]),
    lesson('certcl-scenarios', t('Treino de cenários: escolha o melhor controle', 'Scenario drills: choose the best control'), t(
      `> Cada cenário: **1)** ache o requisito decisivo, **2)** classifique o domínio, **3)** elimine opções que violam o requisito, **4)** entre as restantes, escolha pelo critério da pergunta (seguro, menor esforço, econômico).

## Método de eliminação
| Palavra-chave | Pense em |
|---|---|
| "sem expor à internet" | Endpoints privados, Private Link |
| "credenciais temporárias" | STS, identidade gerenciada, Identity Center |
| "auditar mudanças de API" | CloudTrail / log de atividade |
| "detectar comportamento anômalo" | GuardDuty / Defender / Sentinel |
| "controlar chaves" | KMS CMK, Key Vault, HSM |
| "impedir em toda a organização" | SCP / Azure Policy na raiz |
| "conformidade contínua" | Config / Policy / CSPM |
| "menor esforço" | Serviço gerenciado e nativo |

## Mini-cenários resolvidos
1. **Aplicação em instâncias privadas precisa chamar S3** → endpoint VPC + role da instância com permissões mínimas (sem chaves, sem IP público).
2. **Desenvolvedores precisam de admin ocasional no Azure** → PIM com aprovação e MFA, não função permanente.
3. **Vazamento de chave de acesso detectado** → desativar a chave, revisar CloudTrail, rotacionar, restringir com política e investigar uso.
4. **Dados regulados em S3 com chaves próprias** → SSE-KMS com CMK, política de chave separando administradores e usuários, logs de uso.
5. **Exigir criptografia em todos os discos novos** → política/Config preventiva + remediação automática.

## Armadilhas de enunciado
- A opção com mais serviços raramente é a melhor. - "Imediatamente" favorece automação e contenção, não investigação longa. - "Sem alterar a aplicação" exclui refatorações. - Atenção a absolutos ("sempre", "nunca").

## Mnemônico
**R-D-E-C**: **R**equisito, **D**omínio, **E**liminar, **C**ritério.`,
      `> For each scenario: **1)** find the deciding requirement, **2)** classify the domain, **3)** eliminate options that violate the requirement, **4)** among the rest, choose by the question's criterion (secure, least effort, cost-effective).

## Elimination method
| Keyword | Think of |
|---|---|
| "without exposing to the internet" | Private endpoints, Private Link |
| "temporary credentials" | STS, managed identity, Identity Center |
| "audit API changes" | CloudTrail / activity log |
| "detect anomalous behaviour" | GuardDuty / Defender / Sentinel |
| "control keys" | KMS CMK, Key Vault, HSM |
| "prevent across the organisation" | SCP / Azure Policy at the root |
| "continuous compliance" | Config / Policy / CSPM |
| "least effort" | Managed, native service |

## Worked mini-scenarios
1. **App on private instances must call S3** → VPC endpoint + instance role with minimal permissions (no keys, no public IP).
2. **Developers need occasional admin in Azure** → PIM with approval and MFA, not a permanent role.
3. **Access key leak detected** → disable the key, review CloudTrail, rotate, restrict with policy and investigate usage.
4. **Regulated data in S3 with own keys** → SSE-KMS with a CMK, key policy separating administrators and users, usage logs.
5. **Require encryption on all new disks** → preventive policy/Config + automatic remediation.

## Wording traps
- The option with the most services is rarely the best. - "Immediately" favours automation and containment, not long investigation. - "Without changing the application" rules out refactoring. - Watch absolutes ("always", "never").

## Mnemonic
**R-D-E-C**: **R**equirement, **D**omain, **E**liminate, **C**riterion.`), [
        ask(t('Uma equipe precisa que um deploy automático use credenciais que expiram sozinhas. Qual a melhor opção?', 'A team needs automated deploys to use credentials that expire on their own. Best option?'),
          t('Assumir uma role via STS (ou identidade gerenciada/federada) com permissões mínimas', 'Assume a role via STS (or managed/federated identity) with minimal permissions'),
          [t('Chave de acesso permanente guardada no repositório', 'A permanent access key stored in the repository'), t('Compartilhar a senha de um usuário administrador', 'Sharing an administrator user\'s password'), t('Usar o usuário root da conta', 'Using the account root user')],
          t('Credenciais temporárias e menor privilégio atendem segurança e auditoria.', 'Temporary credentials and least privilege satisfy security and audit.')),
        ask(t('Vazamento de uma chave de acesso foi detectado. Qual é a ação imediata correta?', 'A leaked access key was detected. What is the correct immediate action?'),
          t('Desativar a chave, investigar o uso no CloudTrail e rotacionar', 'Disable the key, investigate its use in CloudTrail and rotate it'),
          [t('Aguardar até o fim do mês para decidir', 'Wait until month end to decide'), t('Apenas avisar a equipe por chat', 'Only tell the team by chat'), t('Apagar o CloudTrail', 'Delete CloudTrail')],
          t('Contenção rápida e investigação; apagar o log destrói a evidência.', 'Quick containment and investigation; deleting the log destroys evidence.')),
        ask(t('Requisito: impedir que qualquer conta da organização crie recursos sem criptografia, com menor esforço contínuo. Melhor solução?', 'Requirement: prevent any organisation account from creating unencrypted resources, with least ongoing effort. Best solution?'),
          t('Controle preventivo central (SCP/Policy) mais remediação automática', 'Central preventive control (SCP/Policy) plus automatic remediation'),
          [t('Auditoria manual trimestral', 'Quarterly manual audit'), t('E-mail pedindo para criptografar', 'An email asking to encrypt'), t('Cada equipe decide sozinha', 'Each team decides on its own')],
          t('Controles automáticos e centrais escalam; manuais falham.', 'Automatic central controls scale; manual ones fail.')),
        ask(t('Uma aplicação privada precisa acessar um PaaS do Azure sem sair pela internet. O que usar?', 'A private application must reach an Azure PaaS without leaving through the internet. What to use?'),
          t('Private Endpoint com DNS privado', 'A Private Endpoint with private DNS'),
          [t('IP público no PaaS com regra aberta', 'Public IP on the PaaS with an open rule'), t('Desativar o firewall do serviço', 'Disable the service firewall'), t('Chave compartilhada em texto claro', 'Shared key in cleartext')],
          t('Private Endpoint mantém o tráfego na rede privada.', 'A Private Endpoint keeps traffic on the private network.')),
        ask(t('A questão diz "sem alterar o código da aplicação". Qual alternativa fica automaticamente descartada?', 'The question says "without changing the application code". Which alternative is automatically ruled out?'),
          t('Reescrever a aplicação para usar um novo SDK', 'Rewriting the application to use a new SDK'),
          [t('Adicionar um WAF na frente', 'Adding a WAF in front'), t('Aplicar uma política de rede', 'Applying a network policy'), t('Habilitar criptografia em repouso no serviço', 'Enabling at-rest encryption on the service')],
          t('As demais opções são mudanças de infraestrutura que não tocam o código.', 'The others are infrastructure changes that do not touch the code.')),
      ]),
  ],
  challenges: [
    challenge({
      id: 'evaluate-iam', title: t('Avaliar uma política IAM simplificada', 'Evaluate a simplified IAM policy'),
      prompt: t(
        'Cada política é `{ effect: "Allow"|"Deny", actions, resources, condition? }`, onde `condition` é `{ key, equals }`. A requisição é `{ action, resource, context? }`. Um padrão corresponde com `*` casando qualquer sequência (inclusive vazia); **ações** ignoram maiúsculas/minúsculas, **recursos** não. Uma política se aplica se alguma ação e algum recurso casam **e** a condição (se houver) é satisfeita: `context[key] === equals`. Resultado: `"deny"` se alguma política `Deny` se aplica; senão `"allow"` se alguma `Allow` se aplica; senão `"deny"` (negação implícita).',
        'Each policy is `{ effect: "Allow"|"Deny", actions, resources, condition? }`, where `condition` is `{ key, equals }`. The request is `{ action, resource, context? }`. A pattern matches with `*` matching any sequence (including empty); **actions** are case-insensitive, **resources** are not. A policy applies if some action and some resource match **and** the condition (if any) holds: `context[key] === equals`. Result: `"deny"` if any `Deny` policy applies; else `"allow"` if any `Allow` applies; else `"deny"` (implicit deny).'),
      functionName: 'evaluateIam', params: 'policies: { effect: string; actions: string[]; resources: string[]; condition?: { key: string; equals: string } }[], request: { action: string; resource: string; context?: Record<string, string> }', returns: 'string',
      cases: [
        { args: [[{ effect: 'Allow', actions: ['s3:GetObject'], resources: ['arn:aws:s3:::logs/*'] }], { action: 's3:GetObject', resource: 'arn:aws:s3:::logs/a.txt' }], expected: 'allow' },
        { args: [[], { action: 's3:GetObject', resource: 'arn:aws:s3:::logs/a.txt' }], expected: 'deny' },
        { args: [[{ effect: 'Allow', actions: ['s3:*'], resources: ['*'] }, { effect: 'Deny', actions: ['s3:DeleteObject'], resources: ['*'] }], { action: 's3:DeleteObject', resource: 'arn:aws:s3:::b/k' }], expected: 'deny' },
        { args: [[{ effect: 'Allow', actions: ['ec2:StartInstances'], resources: ['*'], condition: { key: 'aws:SourceIp', equals: '10.0.0.1' } }], { action: 'ec2:StartInstances', resource: 'i-1', context: { 'aws:SourceIp': '10.0.0.1' } }], expected: 'allow' },
        { args: [[{ effect: 'Allow', actions: ['ec2:StartInstances'], resources: ['*'], condition: { key: 'aws:SourceIp', equals: '10.0.0.1' } }], { action: 'ec2:StartInstances', resource: 'i-1', context: { 'aws:SourceIp': '8.8.8.8' } }], expected: 'deny' },
        { args: [[{ effect: 'Allow', actions: ['ec2:StartInstances'], resources: ['*'], condition: { key: 'aws:SourceIp', equals: '10.0.0.1' } }], { action: 'ec2:StartInstances', resource: 'i-1' }], expected: 'deny' },
        { args: [[{ effect: 'Allow', actions: ['s3:*'], resources: ['*'] }, { effect: 'Deny', actions: ['s3:*'], resources: ['*'], condition: { key: 'aws:MultiFactorAuthPresent', equals: 'false' } }], { action: 's3:PutObject', resource: 'arn:aws:s3:::b/k', context: { 'aws:MultiFactorAuthPresent': 'true' } }], expected: 'allow' },
        { args: [[{ effect: 'Allow', actions: ['S3:getobject'], resources: ['arn:aws:s3:::Logs/*'] }], { action: 's3:GetObject', resource: 'arn:aws:s3:::logs/a.txt' }], expected: 'deny' },
        { args: [[{ effect: 'Allow', actions: ['S3:getobject'], resources: ['arn:aws:s3:::logs/*'] }], { action: 's3:GetObject', resource: 'arn:aws:s3:::logs/a.txt' }], expected: 'allow' },
      ],
      solution: `function evaluateIam(policies, request) {
  function wild(pattern, text) {
    if (pattern === '') return text === '';
    if (pattern[0] === '*') return wild(pattern.slice(1), text) || (text !== '' && wild(pattern, text.slice(1)));
    return text !== '' && pattern[0] === text[0] && wild(pattern.slice(1), text.slice(1));
  }
  const context = request.context || {};
  let allowed = false;
  for (const policy of policies) {
    const actionHit = policy.actions.some(function (a) { return wild(a.toLowerCase(), request.action.toLowerCase()); });
    const resourceHit = policy.resources.some(function (r) { return wild(r, request.resource); });
    const conditionHit = !policy.condition || context[policy.condition.key] === policy.condition.equals;
    if (actionHit && resourceHit && conditionHit) {
      if (policy.effect === 'Deny') return 'deny';
      allowed = true;
    }
  }
  return allowed ? 'allow' : 'deny';
}`,
    }),
    challenge({
      id: 'find-public-exposure', title: t('Achar recursos expostos publicamente', 'Find publicly exposed resources'),
      prompt: t(
        'Cada recurso é `{ id, type, acl?, blockPublicAccess?, publiclyAccessible?, ingress? }` com `ingress` = lista de `{ cidr, port }`. Está exposto se: (a) `type` é `"bucket"`, `acl` é `"public-read"` ou `"public-read-write"` e `blockPublicAccess` não é `true`; (b) `type` é `"db"` e `publiclyAccessible === true`; ou (c) qualquer recurso tem uma regra de entrada com `cidr` `"0.0.0.0/0"` ou `"::/0"` e `port` em `0` (todas), 22, 3389, 3306, 5432, 1433, 6379 ou 27017. Devolva os `id` expostos, sem repetição, em ordem alfabética (`<`/`>`).',
        'Each resource is `{ id, type, acl?, blockPublicAccess?, publiclyAccessible?, ingress? }` with `ingress` = list of `{ cidr, port }`. It is exposed if: (a) `type` is `"bucket"`, `acl` is `"public-read"` or `"public-read-write"` and `blockPublicAccess` is not `true`; (b) `type` is `"db"` and `publiclyAccessible === true`; or (c) any resource has an ingress rule with `cidr` `"0.0.0.0/0"` or `"::/0"` and `port` in `0` (all), 22, 3389, 3306, 5432, 1433, 6379 or 27017. Return the exposed `id`s, without repeats, alphabetical (`<`/`>`).'),
      functionName: 'findPublicExposure', params: 'resources: { id: string; type: string; acl?: string; blockPublicAccess?: boolean; publiclyAccessible?: boolean; ingress?: { cidr: string; port: number }[] }[]', returns: 'string[]',
      cases: [
        { args: [[{ id: 'b1', type: 'bucket', acl: 'public-read' }]], expected: ['b1'] },
        { args: [[{ id: 'b1', type: 'bucket', acl: 'public-read', blockPublicAccess: true }, { id: 'b2', type: 'bucket', acl: 'private' }]], expected: [] },
        { args: [[{ id: 'vm1', type: 'vm', ingress: [{ cidr: '0.0.0.0/0', port: 22 }] }, { id: 'vm2', type: 'vm', ingress: [{ cidr: '10.0.0.0/8', port: 22 }] }, { id: 'vm3', type: 'vm', ingress: [{ cidr: '0.0.0.0/0', port: 443 }] }]], expected: ['vm1'] },
        { args: [[{ id: 'vm4', type: 'vm', ingress: [{ cidr: '::/0', port: 0 }] }]], expected: ['vm4'] },
        { args: [[{ id: 'db2', type: 'db', publiclyAccessible: true }, { id: 'db1', type: 'db', publiclyAccessible: true }, { id: 'db3', type: 'db' }]], expected: ['db1', 'db2'] },
        { args: [[]], expected: [] },
        { args: [[{ id: 'x', type: 'vm', publiclyAccessible: true, ingress: [{ cidr: '0.0.0.0/0', port: 3306 }, { cidr: '0.0.0.0/0', port: 22 }] }]], expected: ['x'] },
      ],
      solution: `function findPublicExposure(resources) {
  const sensitive = [0, 22, 3389, 3306, 5432, 1433, 6379, 27017];
  const found = {};
  for (const resource of resources) {
    let exposed = false;
    if (resource.type === 'bucket' && (resource.acl === 'public-read' || resource.acl === 'public-read-write') && resource.blockPublicAccess !== true) exposed = true;
    if (resource.type === 'db' && resource.publiclyAccessible === true) exposed = true;
    for (const rule of resource.ingress || []) {
      if ((rule.cidr === '0.0.0.0/0' || rule.cidr === '::/0') && sensitive.indexOf(rule.port) >= 0) exposed = true;
    }
    if (exposed) found[resource.id] = true;
  }
  return Object.keys(found).sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
}`,
    }),
    challenge({
      id: 'least-privilege-diff', title: t('Permissões concedidas e não usadas', 'Granted but unused permissions'),
      prompt: t(
        'Recebe `granted` (permissões concedidas, podem ter `*`) e `used` (ações realmente usadas). Devolva as permissões concedidas que **nenhuma** ação usada satisfaz, sem repetição, em ordem alfabética (`<`/`>`). `*` casa qualquer sequência; a comparação ignora maiúsculas/minúsculas, mas devolve o texto original. Ex.: `s3:*` é considerada usada se houver qualquer ação `s3:...` usada.',
        'Receives `granted` (granted permissions, may contain `*`) and `used` (actions really used). Return the granted permissions that **no** used action satisfies, without repeats, alphabetical (`<`/`>`). `*` matches any sequence; comparison is case-insensitive but the original text is returned. E.g. `s3:*` counts as used if any `s3:...` action was used.'),
      functionName: 'leastPrivilegeDiff', params: 'granted: string[], used: string[]', returns: 'string[]',
      cases: [
        { args: [['s3:GetObject', 's3:PutObject'], ['s3:GetObject']], expected: ['s3:PutObject'] },
        { args: [['s3:*'], ['s3:GetObject']], expected: [] },
        { args: [['ec2:*', 'iam:CreateUser'], []], expected: ['ec2:*', 'iam:CreateUser'] },
        { args: [[], ['x:y']], expected: [] },
        { args: [['b:x', 'a:y', 'b:x'], []], expected: ['a:y', 'b:x'] },
        { args: [['*'], ['s3:GetObject']], expected: [] },
        { args: [['*'], []], expected: ['*'] },
        { args: [['S3:GETOBJECT'], ['s3:getobject']], expected: [] },
        { args: [['s3:Get*', 's3:Put*'], ['s3:GetObject', 'ec2:Describe']], expected: ['s3:Put*'] },
      ],
      solution: `function leastPrivilegeDiff(granted, used) {
  function wild(pattern, text) {
    if (pattern === '') return text === '';
    if (pattern[0] === '*') return wild(pattern.slice(1), text) || (text !== '' && wild(pattern, text.slice(1)));
    return text !== '' && pattern[0] === text[0] && wild(pattern.slice(1), text.slice(1));
  }
  const seen = {};
  const unused = [];
  for (const permission of granted) {
    if (seen[permission]) continue;
    seen[permission] = true;
    const isUsed = used.some(function (action) { return wild(permission.toLowerCase(), action.toLowerCase()); });
    if (!isUsed) unused.push(permission);
  }
  return unused.sort(function (a, b) { return a < b ? -1 : a > b ? 1 : 0; });
}`,
    }),
  ],
  projects: [],
  designProblems: ['cloud-landing-zone', 'zero-trust-k8s-platform'],
};
