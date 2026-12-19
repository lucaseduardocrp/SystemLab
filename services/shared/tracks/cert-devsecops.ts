import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const certDevsecops: TrackModule = {
  id: 'cert-devsecops', area: 'security', level: 'senior', certifications: ['CKS', 'CSSLP', 'AZ-400', 'Terraform Associate'],
  title: t('Preparação para certificações DevSecOps', 'DevSecOps certification prep'),
  summary: t(
    'Roteiro para CKS, CSSLP, AZ-400 e Terraform Associate: hardening de Kubernetes, cadeia de suprimentos, ciclo de vida seguro, Azure DevOps, Terraform, simulados de cenário e análise de lacunas. Material original, alinhado aos objetivos publicados; os objetivos mudam entre versões, então confirme sempre no guia oficial e atual do exame de cada fornecedor.',
    'Roadmap for CKS, CSSLP, AZ-400 and Terraform Associate: Kubernetes hardening, supply chain, secure lifecycle, Azure DevOps, Terraform, scenario drills and gap analysis. Original material aligned to the published objectives; objectives change between versions, so always confirm against each vendor\'s current official exam guide.'),
  lessons: [
    lesson('cert-devsecops-prepare', t('Como se preparar: os quatro exames', 'How to prepare: the four exams'), t(
      `Este módulo é **material de estudo original**, não um "dump" de questões reais. Os objetivos dos exames **mudam entre versões**: antes de estudar, abra o **guia oficial e atual** de cada exame (Linux Foundation, ISC2, Microsoft, HashiCorp) e compare com os tópicos daqui.

## Os quatro exames
| Exame | Formato | Foco |
|---|---|---|
| **CKS** (Certified Kubernetes Security Specialist) | Prático, no terminal, cerca de 2 h | Segurança de Kubernetes; exige **CKA** válida |
| **CSSLP** (ISC2) | Múltipla escolha | 8 domínios de ciclo de vida seguro de software |
| **AZ-400** (Microsoft) | Questões, estudos de caso | Soluções DevOps no Azure |
| **Terraform Associate** (HashiCorp) | Múltipla escolha | IaC, fluxo de trabalho, estado, módulos, HCP Terraform |

Domínios do CKS: configuração do cluster, hardening do cluster, hardening do sistema, minimizar vulnerabilidades de microsserviços, segurança da cadeia de suprimentos, monitoramento/logging/segurança em runtime.

## Plano de estudo (8 semanas, exemplo)
1. Semanas 1-2: Terraform Associate (mais curto) + base de IaC.
2. Semanas 3-5: CKS (ou CKA antes, se não tiver).
3. Semana 6: CSSLP (conceitos) e AZ-400 (pipelines).
4. Semanas 7-8: simulados, revisão das lacunas.
Ajuste à sua experiência: quem vive Kubernetes precisa de menos tempo no CKS.

## Ambientes de prática
- **kind** ou **minikube** para clusters locais; **killer.sh** (simulador incluso no voucher do CKS) para o ritmo real.
- Conta gratuita do **Azure** e do **HCP Terraform** para os outros exames.

## Velocidade no terminal (CKS)
\`\`\`bash
alias k=kubectl
export do="--dry-run=client -o yaml"
k run web --image=nginx $do > pod.yaml
k explain pod.spec.securityContext --recursive | less
# vim: set expandtab tabstop=2 shiftwidth=2
\`\`\`
Gere YAML com \`--dry-run\` em vez de digitar; use \`kubectl explain\`; a documentação oficial é permitida no CKS.

## Armadilhas de exame
- Estudar só teoria para um exame **prático**: treine o relógio.
- Memorizar versões: o que vale é o guia atual do exame.
- Não ler o contexto (cluster/namespace) pedido na questão: use \`kubectl config use-context\`.`,
      `This module is **original study material**, not a brain-dump of real questions. Exam objectives **change between versions**: before studying, open each exam's **current official guide** (Linux Foundation, ISC2, Microsoft, HashiCorp) and compare it with the topics here.

## The four exams
| Exam | Format | Focus |
|---|---|---|
| **CKS** (Certified Kubernetes Security Specialist) | Hands-on, in a terminal, about 2 h | Kubernetes security; requires a valid **CKA** |
| **CSSLP** (ISC2) | Multiple choice | 8 secure-software-lifecycle domains |
| **AZ-400** (Microsoft) | Questions, case studies | DevOps solutions on Azure |
| **Terraform Associate** (HashiCorp) | Multiple choice | IaC, workflow, state, modules, HCP Terraform |

CKS domains: cluster setup, cluster hardening, system hardening, minimise microservice vulnerabilities, supply chain security, monitoring/logging/runtime security.

## Study plan (8 weeks, example)
1. Weeks 1-2: Terraform Associate (shortest) + IaC basics.
2. Weeks 3-5: CKS (or CKA first, if you do not hold it).
3. Week 6: CSSLP (concepts) and AZ-400 (pipelines).
4. Weeks 7-8: mock exams, closing gaps.
Adjust to your experience: if you live in Kubernetes, you need less time on CKS.

## Practice environments
- **kind** or **minikube** for local clusters; **killer.sh** (simulator bundled with the CKS voucher) for the real pace.
- A free **Azure** account and **HCP Terraform** account for the other exams.

## Terminal speed (CKS)
\`\`\`bash
alias k=kubectl
export do="--dry-run=client -o yaml"
k run web --image=nginx $do > pod.yaml
k explain pod.spec.securityContext --recursive | less
# vim: set expandtab tabstop=2 shiftwidth=2
\`\`\`
Generate YAML with \`--dry-run\` instead of typing it; use \`kubectl explain\`; the official docs are allowed in the CKS.

## Exam traps
- Studying only theory for a **hands-on** exam: practise against the clock.
- Memorising versions: the current exam guide is what counts.
- Ignoring the context (cluster/namespace) named in the task: use \`kubectl config use-context\`.`), [
      ask(t('Qual é o formato do CKS?', 'What is the CKS format?'),
        t('Prático, em terminal, com tempo limitado (cerca de 2 horas)', 'Hands-on, in a terminal, time-limited (about 2 hours)'),
        [t('Somente múltipla escolha online', 'Multiple choice only'), t('Um projeto de código entregue em uma semana', 'A coding project delivered over a week'), t('Uma entrevista oral com um examinador', 'An oral interview with an examiner')],
        t('O CKS é um exame baseado em desempenho: você resolve tarefas em clusters reais, sob relógio. Por isso o treino prático pesa mais que a leitura.', 'The CKS is performance-based: you solve tasks on live clusters against the clock. That is why practice outweighs reading.')),
      ask(t('O que é pré-requisito para se registrar no CKS?', 'What is a prerequisite to sit the CKS?'),
        t('Uma certificação CKA válida', 'A valid CKA certification'),
        [t('Uma certificação CSSLP', 'A CSSLP certification'), t('Dois anos como auditor', 'Two years as an auditor'), t('Nenhum pré-requisito existe', 'There is no prerequisite')],
        t('O CKS exige CKA ativa, porque pressupõe domínio da administração de Kubernetes antes de endurecê-lo. Confirme no guia atual, pois regras mudam.', 'The CKS requires an active CKA because it assumes Kubernetes administration before hardening it. Confirm in the current guide, as rules change.')),
      ask(t('Qual fonte deve guiar o que estudar em cada exame?', 'Which source should drive what you study for each exam?'),
        t('O guia oficial e atual de objetivos do fornecedor', 'The vendor\'s current official objectives guide'),
        [t('Dumps de questões de fóruns', 'Question dumps from forums'), t('Posts antigos com a lista de tópicos', 'Old posts listing the topics'), t('Apenas o que você já sabe', 'Only what you already know')],
        t('Objetivos mudam entre versões. Dumps violam o acordo do exame e não ensinam; o guia oficial é a única fonte confiável do escopo.', 'Objectives change between versions. Dumps break the exam agreement and teach nothing; the official guide is the only reliable source of scope.')),
      ask(t('Qual hábito acelera mais a criação de manifests no CKS?', 'Which habit speeds up creating manifests most in the CKS?'),
        t('Gerar YAML com kubectl --dry-run=client -o yaml e editar', 'Generate YAML with kubectl --dry-run=client -o yaml and edit'),
        [t('Digitar todo o YAML do zero', 'Type all YAML from scratch'), t('Copiar de blogs durante a prova', 'Copy from blogs during the exam'), t('Usar só o editor gráfico', 'Use only a graphical editor')],
        t('Geradores imperativos com dry-run dão a estrutura correta em segundos; você só ajusta campos de segurança. Blogs de terceiros não são permitidos, a documentação oficial sim.', 'Imperative generators with dry-run give the right structure in seconds; you only tweak security fields. Third-party blogs are not allowed, official docs are.')),
      ask(t('Uma questão do CKS cita o contexto "cluster2". O que fazer primeiro?', 'A CKS task names context "cluster2". What do you do first?'),
        t('Rodar kubectl config use-context cluster2', 'Run kubectl config use-context cluster2'),
        [t('Aplicar direto no cluster atual', 'Apply directly to the current cluster'), t('Reiniciar o terminal', 'Restart the terminal'), t('Criar um cluster novo com kind', 'Create a new cluster with kind')],
        t('Trabalhar no contexto errado é erro clássico: a solução correta no cluster errado vale zero. Sempre copie o comando de contexto fornecido na questão.', 'Working in the wrong context is a classic error: a correct solution on the wrong cluster scores zero. Always copy the context command given in the task.')),
    ]),

    lesson('cert-devsecops-cks-cluster', t('CKS: configuração e hardening do cluster', 'CKS: cluster setup and hardening'), t(
      `Esta lição cobre os domínios de **configuração** e **hardening do cluster**. Confirme os pesos no guia atual do CKS.

## Benchmark CIS e kube-bench
O **CIS Kubernetes Benchmark** lista configurações seguras. O **kube-bench** roda as checagens no nó:
\`\`\`bash
kube-bench run --targets master
kube-bench run --targets node --check 4.2.1
\`\`\`
A saída traz FAIL/WARN e a **remediação**; corrija o manifest e valide de novo.

## API server (flags relevantes)
\`\`\`yaml
# /etc/kubernetes/manifests/kube-apiserver.yaml (static pod)
- --anonymous-auth=false
- --authorization-mode=Node,RBAC
- --enable-admission-plugins=NodeRestriction
- --audit-log-path=/var/log/kubernetes/audit.log
\`\`\`
O kubelet recarrega o static pod ao salvar; se errar, o API server cai: **faça backup do arquivo**.

## RBAC e service accounts
\`\`\`bash
kubectl create role pod-reader --verb=get,list --resource=pods -n app
kubectl create rolebinding rb --role=pod-reader --user=ana -n app
kubectl auth can-i delete pods --as ana -n app
\`\`\`
- Princípio do menor privilégio; evite \`cluster-admin\` e curingas.
- Pods sem necessidade: \`automountServiceAccountToken: false\`.

## NetworkPolicy
\`\`\`yaml
kind: NetworkPolicy
metadata: { name: default-deny, namespace: app }
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
\`\`\`
Comece com **default deny** e libere o necessário (inclusive DNS no egress).

## TLS no Ingress e upgrade
- Segredo \`kubernetes.io/tls\` + \`spec.tls\` no Ingress.
- Upgrade: \`kubeadm upgrade plan\`/\`apply\`, depois kubelet; mantenha o cluster em versões suportadas.

## Armadilhas de exame
- Permitir \`system:anonymous\` por engano ao editar o API server.
- NetworkPolicy só funciona se o **CNI a implementa**.
- Role é do namespace; ClusterRole + RoleBinding continua limitado ao namespace.`,
      `This lesson covers the **cluster setup** and **cluster hardening** domains. Confirm weights in the current CKS guide.

## CIS benchmark and kube-bench
The **CIS Kubernetes Benchmark** lists secure settings. **kube-bench** runs the checks on a node:
\`\`\`bash
kube-bench run --targets master
kube-bench run --targets node --check 4.2.1
\`\`\`
Output shows FAIL/WARN and the **remediation**; fix the manifest and validate again.

## API server (relevant flags)
\`\`\`yaml
# /etc/kubernetes/manifests/kube-apiserver.yaml (static pod)
- --anonymous-auth=false
- --authorization-mode=Node,RBAC
- --enable-admission-plugins=NodeRestriction
- --audit-log-path=/var/log/kubernetes/audit.log
\`\`\`
The kubelet reloads the static pod on save; if you get it wrong the API server goes down: **back the file up**.

## RBAC and service accounts
\`\`\`bash
kubectl create role pod-reader --verb=get,list --resource=pods -n app
kubectl create rolebinding rb --role=pod-reader --user=ana -n app
kubectl auth can-i delete pods --as ana -n app
\`\`\`
- Least privilege; avoid \`cluster-admin\` and wildcards.
- Pods that do not need it: \`automountServiceAccountToken: false\`.

## NetworkPolicy
\`\`\`yaml
kind: NetworkPolicy
metadata: { name: default-deny, namespace: app }
spec:
  podSelector: {}
  policyTypes: [Ingress, Egress]
\`\`\`
Start with **default deny** and allow what is needed (including DNS on egress).

## TLS on Ingress and upgrade
- A \`kubernetes.io/tls\` secret + \`spec.tls\` on the Ingress.
- Upgrade: \`kubeadm upgrade plan\`/\`apply\`, then the kubelet; stay on supported versions.

## Exam traps
- Allowing \`system:anonymous\` by mistake while editing the API server.
- A NetworkPolicy only works if the **CNI implements it**.
- A Role is namespaced; a ClusterRole + RoleBinding is still limited to that namespace.`), [
      ask(t('Para que serve o kube-bench?', 'What is kube-bench for?'),
        t('Checar a configuração do cluster contra o CIS Benchmark', 'Check cluster configuration against the CIS Benchmark'),
        [t('Escanear imagens em busca de CVEs', 'Scan images for CVEs'), t('Fazer benchmark de desempenho de pods', 'Benchmark pod performance'), t('Detectar syscalls em runtime', 'Detect syscalls at runtime')],
        t('kube-bench automatiza as checagens do CIS Kubernetes Benchmark e sugere remediações. Imagens são Trivy; syscalls em runtime são Falco.', 'kube-bench automates the CIS Kubernetes Benchmark checks and suggests remediations. Images are Trivy; runtime syscalls are Falco.')),
      ask(t('Qual flag do API server bloqueia requisições não autenticadas?', 'Which API server flag blocks unauthenticated requests?'),
        t('--anonymous-auth=false', '--anonymous-auth=false'),
        [t('--insecure-port=8080', '--insecure-port=8080'), t('--authorization-mode=AlwaysAllow', '--authorization-mode=AlwaysAllow'), t('--enable-admission-plugins=AlwaysPullImages', '--enable-admission-plugins=AlwaysPullImages')],
        t('Com anonymous-auth=false, requisições sem credenciais são rejeitadas. AlwaysAllow seria o oposto: autoriza tudo.', 'With anonymous-auth=false, requests without credentials are rejected. AlwaysAllow would be the opposite: it authorises everything.')),
      ask(t('Uma Role no namespace "app" permite deletar pods. Ana tem RoleBinding nela em "app". Ela consegue deletar pods em "prod"?', 'A Role in namespace "app" allows deleting pods. Ana has a RoleBinding to it in "app". Can she delete pods in "prod"?'),
        t('Não: a Role e o RoleBinding valem apenas no namespace "app"', 'No: the Role and RoleBinding only apply in namespace "app"'),
        [t('Sim, RoleBinding vale no cluster todo', 'Yes, a RoleBinding applies cluster-wide'), t('Sim, se o pod tiver label admin', 'Yes, if the pod has an admin label'), t('Só se o service account for default', 'Only if the service account is default')],
        t('Roles e RoleBindings são namespaced. Para efeito cluster-wide seria preciso ClusterRoleBinding, o que viola o menor privilégio sem necessidade.', 'Roles and RoleBindings are namespaced. Cluster-wide effect would need a ClusterRoleBinding, which breaks least privilege needlessly.')),
      ask(t('Você aplicou uma NetworkPolicy default-deny e o cluster não bloqueou nada. Qual a causa provável?', 'You applied a default-deny NetworkPolicy and nothing was blocked. Likely cause?'),
        t('O plugin CNI em uso não implementa NetworkPolicy', 'The CNI plugin in use does not implement NetworkPolicy'),
        [t('O YAML precisa de uma label security=true', 'The YAML needs a security=true label'), t('NetworkPolicy só vale para Services', 'NetworkPolicy only applies to Services'), t('O kubelet precisa ser reiniciado', 'The kubelet must be restarted')],
        t('NetworkPolicy é apenas uma API: quem impõe é o CNI (Calico, Cilium...). Flannel puro, por exemplo, ignora as políticas.', 'NetworkPolicy is just an API: the CNI (Calico, Cilium...) enforces it. Plain Flannel, for example, ignores policies.')),
      ask(t('Qual configuração reduz o risco de um pod comprometido usar a API do Kubernetes?', 'Which setting reduces the risk of a compromised pod using the Kubernetes API?'),
        t('automountServiceAccountToken: false quando o pod não precisa da API', 'automountServiceAccountToken: false when the pod does not need the API'),
        [t('Conceder cluster-admin ao service account default', 'Grant cluster-admin to the default service account'), t('Expor o API server na internet', 'Expose the API server to the internet'), t('Desativar o RBAC', 'Disable RBAC')],
        t('Sem o token montado, o atacante dentro do pod não tem credencial para falar com o API server. As demais opções ampliam a superfície.', 'Without the mounted token, an attacker inside the pod has no credential to talk to the API server. The other options widen the surface.')),
    ]),

    lesson('cert-devsecops-cks-system', t('CKS: hardening do sistema e isolamento de microsserviços', 'CKS: system hardening and microservice isolation'), t(
      `Aqui o foco é reduzir o que o contêiner e o nó **podem fazer** e isolar cargas de trabalho.

## Minimizar o SO do host
- Remova pacotes e serviços desnecessários; feche portas; desative acesso SSH por senha.
- Verifique: \`ss -tlnp\`, \`systemctl list-units --type=service\`.

## AppArmor e seccomp
\`\`\`bash
apparmor_parser -q /etc/apparmor.d/k8s-deny-write
aa-status
\`\`\`
\`\`\`yaml
metadata:
  annotations:
    container.apparmor.security.beta.kubernetes.io/app: localhost/k8s-deny-write
spec:
  securityContext:
    seccompProfile: { type: RuntimeDefault }
\`\`\`
O perfil AppArmor precisa estar **carregado no nó** onde o pod roda. \`RuntimeDefault\` é um bom ponto de partida para seccomp.

## securityContext
\`\`\`yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
\`\`\`
Evite \`privileged: true\`, \`hostPID\`, \`hostNetwork\` e montagens de \`hostPath\`.

## Pod Security Admission e Gatekeeper
\`\`\`bash
kubectl label ns app pod-security.kubernetes.io/enforce=restricted
\`\`\`
Perfis: **privileged**, **baseline**, **restricted**. Para regras próprias use **OPA Gatekeeper** (ConstraintTemplate + Constraint).

## Runtime classes e mTLS
- **gVisor** (runsc) e **Kata Containers** dão isolamento mais forte via \`runtimeClassName\`.
- **mTLS** entre serviços (service mesh como Istio/Linkerd, ou Cilium) cifra e autentica o tráfego leste-oeste.

## Armadilhas de exame
- \`enforce\` bloqueia; \`warn\` e \`audit\` só avisam/registram.
- Secrets em base64 **não são criptografados**: habilite criptografia em repouso no etcd.
- \`readOnlyRootFilesystem\` exige \`emptyDir\` para diretórios que precisam de escrita.`,
      `The focus here is reducing what the container and node **can do** and isolating workloads.

## Minimise the host OS
- Remove unneeded packages and services; close ports; disable SSH password access.
- Check: \`ss -tlnp\`, \`systemctl list-units --type=service\`.

## AppArmor and seccomp
\`\`\`bash
apparmor_parser -q /etc/apparmor.d/k8s-deny-write
aa-status
\`\`\`
\`\`\`yaml
metadata:
  annotations:
    container.apparmor.security.beta.kubernetes.io/app: localhost/k8s-deny-write
spec:
  securityContext:
    seccompProfile: { type: RuntimeDefault }
\`\`\`
The AppArmor profile must be **loaded on the node** where the pod runs. \`RuntimeDefault\` is a good seccomp starting point.

## securityContext
\`\`\`yaml
securityContext:
  runAsNonRoot: true
  runAsUser: 10001
  allowPrivilegeEscalation: false
  readOnlyRootFilesystem: true
  capabilities: { drop: ["ALL"] }
\`\`\`
Avoid \`privileged: true\`, \`hostPID\`, \`hostNetwork\` and \`hostPath\` mounts.

## Pod Security Admission and Gatekeeper
\`\`\`bash
kubectl label ns app pod-security.kubernetes.io/enforce=restricted
\`\`\`
Profiles: **privileged**, **baseline**, **restricted**. For custom rules use **OPA Gatekeeper** (ConstraintTemplate + Constraint).

## Runtime classes and mTLS
- **gVisor** (runsc) and **Kata Containers** give stronger isolation via \`runtimeClassName\`.
- **mTLS** between services (a mesh such as Istio/Linkerd, or Cilium) encrypts and authenticates east-west traffic.

## Exam traps
- \`enforce\` blocks; \`warn\` and \`audit\` only warn/log.
- Base64 secrets are **not encrypted**: enable encryption at rest in etcd.
- \`readOnlyRootFilesystem\` needs an \`emptyDir\` for directories that must be writable.`), [
      ask(t('Qual modo do Pod Security Admission realmente rejeita pods fora do perfil?', 'Which Pod Security Admission mode actually rejects pods outside the profile?'),
        t('enforce', 'enforce'),
        [t('warn', 'warn'), t('audit', 'audit'), t('ignore', 'ignore')],
        t('enforce nega a criação. warn mostra aviso ao usuário e audit grava no log de auditoria, mas ambos deixam o pod passar.', 'enforce denies creation. warn shows the user a warning and audit writes to the audit log, but both let the pod through.')),
      ask(t('Qual combinação de securityContext é mais restritiva?', 'Which securityContext combination is most restrictive?'),
        t('runAsNonRoot, allowPrivilegeEscalation false, capabilities drop ALL, rootfs somente leitura', 'runAsNonRoot, allowPrivilegeEscalation false, capabilities drop ALL, read-only rootfs'),
        [t('privileged true com runAsUser 0', 'privileged true with runAsUser 0'), t('hostPID true e capabilities add ALL', 'hostPID true and capabilities add ALL'), t('allowPrivilegeEscalation true com hostPath /', 'allowPrivilegeEscalation true with hostPath /')],
        t('A primeira remove privilégios, capabilities e escrita no sistema de arquivos. As demais entregam ao atacante acesso ao host.', 'The first removes privileges, capabilities and root filesystem writes. The others hand the attacker host access.')),
      ask(t('Um pod com annotation AppArmor "localhost/perfil" fica bloqueado. Qual a causa mais provável?', 'A pod with AppArmor annotation "localhost/profile" is blocked. Most likely cause?'),
        t('O perfil não está carregado no nó onde o pod foi agendado', 'The profile is not loaded on the node where the pod was scheduled'),
        [t('O pod precisa de um Ingress', 'The pod needs an Ingress'), t('AppArmor só funciona com Windows', 'AppArmor only works on Windows'), t('A imagem está em cache', 'The image is cached')],
        t('Perfis AppArmor são do nó, não do cluster. Carregue com apparmor_parser em cada nó candidato ou use nodeSelector.', 'AppArmor profiles belong to the node, not the cluster. Load them with apparmor_parser on each candidate node or use a nodeSelector.')),
      ask(t('Qual recurso dá isolamento mais forte que contêineres comuns, escolhido por pod?', 'Which feature gives stronger isolation than plain containers, chosen per pod?'),
        t('RuntimeClass apontando para gVisor ou Kata Containers', 'A RuntimeClass pointing to gVisor or Kata Containers'),
        [t('Um LimitRange', 'A LimitRange'), t('Uma label de prioridade', 'A priority label'), t('Um ConfigMap com perfil', 'A ConfigMap with a profile')],
        t('gVisor intercepta syscalls em user space e Kata usa micro-VMs, reduzindo a exposição ao kernel do host. LimitRange trata de recursos, não de isolamento.', 'gVisor intercepts syscalls in user space and Kata uses micro-VMs, reducing host kernel exposure. LimitRange deals with resources, not isolation.')),
      ask(t('Secrets do Kubernetes em base64 no etcd são seguros em repouso?', 'Are Kubernetes Secrets stored as base64 in etcd safe at rest?'),
        t('Não: base64 é só codificação; habilite EncryptionConfiguration no API server', 'No: base64 is only encoding; enable EncryptionConfiguration on the API server'),
        [t('Sim, base64 é criptografia forte', 'Yes, base64 is strong encryption'), t('Sim, se o namespace for privado', 'Yes, if the namespace is private'), t('Sim, o kubelet cifra tudo por padrão', 'Yes, the kubelet encrypts everything by default')],
        t('Base64 é reversível por qualquer um. A criptografia em repouso usa um provedor (aescbc, KMS) configurado no API server.', 'Base64 is reversible by anyone. Encryption at rest uses a provider (aescbc, KMS) configured on the API server.')),
    ]),

    lesson('cert-devsecops-cks-supply', t('CKS: cadeia de suprimentos e runtime', 'CKS: supply chain and runtime'), t(
      `Dois domínios do CKS: **segurança da cadeia de suprimentos** e **monitoramento, logging e segurança em runtime**.

## Escaneamento e análise estática
\`\`\`bash
trivy image --severity HIGH,CRITICAL --exit-code 1 nginx:1.25
kubesec scan pod.yaml
\`\`\`
**Trivy** acha CVEs em imagens; **kubesec** pontua riscos no YAML. Fixe versões e, melhor, **digests** (\`image@sha256:...\`).

## Dockerfile endurecido
\`\`\`dockerfile
FROM golang:1.22 AS build
RUN CGO_ENABLED=0 go build -o /app ./cmd/app
FROM gcr.io/distroless/static:nonroot
COPY --from=build /app /app
USER 65532:65532
ENTRYPOINT ["/app"]
\`\`\`
Multi-stage, base mínima, usuário não-root, sem \`latest\`, sem segredos em camadas.

## Admissão de imagens
- **ImagePolicyWebhook** consulta um serviço externo para aprovar imagens.
- Restrinja registries permitidos com Gatekeeper; assine com **cosign**.

## Falco (runtime)
\`\`\`yaml
- rule: Shell in container
  desc: A shell was started in a container
  condition: evt.type = execve and container.id != host and proc.name in (bash, sh)
  output: "Shell (user=%user.name container=%container.name)"
  priority: WARNING
\`\`\`
Falco observa syscalls e dispara alertas conforme regras.

## Auditoria e imutabilidade
\`\`\`yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: RequestResponse
    resources: [{ group: "", resources: ["secrets"] }]
  - level: Metadata
\`\`\`
Passe a política com \`--audit-policy-file\`. Contêineres **imutáveis**: rootfs somente leitura, sem \`kubectl exec\` para corrigir, redeploy ao mudar.

## Armadilhas de exame
- Regras de auditoria são avaliadas **na ordem**; a primeira que casa vale.
- Registrar o corpo de secrets em \`RequestResponse\` expõe dados: prefira \`Metadata\` para secrets.
- Tag mutável (\`:1.25\`) pode mudar; digest não.`,
      `Two CKS domains: **supply chain security** and **monitoring, logging and runtime security**.

## Scanning and static analysis
\`\`\`bash
trivy image --severity HIGH,CRITICAL --exit-code 1 nginx:1.25
kubesec scan pod.yaml
\`\`\`
**Trivy** finds CVEs in images; **kubesec** scores risks in YAML. Pin versions and, better, **digests** (\`image@sha256:...\`).

## Hardened Dockerfile
\`\`\`dockerfile
FROM golang:1.22 AS build
RUN CGO_ENABLED=0 go build -o /app ./cmd/app
FROM gcr.io/distroless/static:nonroot
COPY --from=build /app /app
USER 65532:65532
ENTRYPOINT ["/app"]
\`\`\`
Multi-stage, minimal base, non-root user, no \`latest\`, no secrets in layers.

## Image admission
- **ImagePolicyWebhook** asks an external service to approve images.
- Restrict allowed registries with Gatekeeper; sign with **cosign**.

## Falco (runtime)
\`\`\`yaml
- rule: Shell in container
  desc: A shell was started in a container
  condition: evt.type = execve and container.id != host and proc.name in (bash, sh)
  output: "Shell (user=%user.name container=%container.name)"
  priority: WARNING
\`\`\`
Falco watches syscalls and raises alerts according to rules.

## Audit and immutability
\`\`\`yaml
apiVersion: audit.k8s.io/v1
kind: Policy
rules:
  - level: RequestResponse
    resources: [{ group: "", resources: ["secrets"] }]
  - level: Metadata
\`\`\`
Pass the policy with \`--audit-policy-file\`. **Immutable** containers: read-only rootfs, no \`kubectl exec\` to patch, redeploy to change.

## Exam traps
- Audit rules are evaluated **in order**; the first match wins.
- Logging secret bodies at \`RequestResponse\` leaks data: prefer \`Metadata\` for secrets.
- A mutable tag (\`:1.25\`) can change; a digest cannot.`), [
      ask(t('Qual ferramenta escaneia imagens de contêiner em busca de CVEs?', 'Which tool scans container images for CVEs?'),
        t('Trivy', 'Trivy'),
        [t('Falco', 'Falco'), t('kube-bench', 'kube-bench'), t('kubeadm', 'kubeadm')],
        t('Trivy analisa pacotes da imagem contra bases de vulnerabilidades. Falco age em runtime e kube-bench checa o CIS do cluster.', 'Trivy checks image packages against vulnerability databases. Falco acts at runtime and kube-bench checks the cluster against CIS.')),
      ask(t('Qual referência de imagem é a mais imutável?', 'Which image reference is the most immutable?'),
        t('registry/app@sha256:<digest>', 'registry/app@sha256:<digest>'),
        [t('registry/app:latest', 'registry/app:latest'), t('registry/app:1', 'registry/app:1'), t('registry/app:stable', 'registry/app:stable')],
        t('Tags podem ser reapontadas para outro conteúdo; o digest identifica o conteúdo exato e garante o que foi escaneado e aprovado.', 'Tags can be re-pointed to other content; the digest identifies the exact content and guarantees what was scanned and approved.')),
      ask(t('Para que serve o Falco?', 'What is Falco for?'),
        t('Detectar comportamento suspeito em runtime a partir de syscalls', 'Detect suspicious runtime behaviour from syscalls'),
        [t('Gerar SBOM no build', 'Generate an SBOM at build time'), t('Assinar imagens', 'Sign images'), t('Rotacionar certificados do cluster', 'Rotate cluster certificates')],
        t('Falco compara eventos do kernel com regras (shell em contêiner, escrita em /etc...). SBOM e assinatura são cadeia de suprimentos; rotação é operação do cluster.', 'Falco compares kernel events to rules (shell in container, write to /etc...). SBOM and signing are supply chain; rotation is cluster operations.')),
      ask(t('Numa audit Policy, qual nível evita registrar o conteúdo de secrets mas mantém quem acessou?', 'In an audit Policy, which level avoids logging secret contents but records who accessed them?'),
        t('Metadata', 'Metadata'),
        [t('RequestResponse', 'RequestResponse'), t('Request', 'Request'), t('Nenhum nível existe para isso', 'No level exists for that')],
        t('Metadata grava usuário, verbo e recurso, sem corpos. Request e RequestResponse incluiriam os dados do secret no log.', 'Metadata records user, verb and resource without bodies. Request and RequestResponse would put the secret data in the log.')),
      ask(t('Qual prática do Dockerfile reduz a superfície de ataque da imagem final?', 'Which Dockerfile practice reduces the final image\'s attack surface?'),
        t('Multi-stage build com base mínima (distroless) e USER não-root', 'Multi-stage build with a minimal (distroless) base and non-root USER'),
        [t('Instalar ferramentas de debug na imagem final', 'Install debug tools in the final image'), t('Rodar como root para evitar erros de permissão', 'Run as root to avoid permission errors'), t('Gravar o token da API em uma camada ENV', 'Write the API token into an ENV layer')],
        t('Menos binários e pacotes significam menos CVEs e menos ferramentas para o atacante. Segredos em camadas ficam recuperáveis no histórico da imagem.', 'Fewer binaries and packages mean fewer CVEs and fewer tools for the attacker. Secrets in layers stay recoverable from the image history.')),
    ]),

    lesson('cert-devsecops-csslp', t('CSSLP: ciclo de vida seguro de software', 'CSSLP: secure software lifecycle'), t(
      `O **CSSLP** (ISC2) valida segurança em **todo** o ciclo de software. Os domínios (confirme os pesos no guia atual):

| # | Domínio | Ideia central |
|---|---|---|
| 1 | Conceitos de software seguro | CIA, autenticação, autorização, privacidade, risco |
| 2 | Requisitos | Requisitos de segurança, classificação de dados, abuse cases |
| 3 | Design | Modelagem de ameaças, superfície de ataque, princípios de design |
| 4 | Implementação | Codificação segura, revisão, gestão de erros |
| 5 | Testes | SAST/DAST, fuzzing, pentest, testes de regressão |
| 6 | Gestão do ciclo de vida | Governança, métricas, maturidade (SAMM, BSIMM) |
| 7 | Implantação, operações e manutenção | Hardening, gestão de patches, resposta a incidentes |
| 8 | Cadeia de suprimentos e aquisição | Risco de terceiros, SBOM, contratos |

## Princípios de design que caem
- **Menor privilégio**, **defesa em profundidade**, **falha segura** (fail-secure), **mediação completa**, **separação de deveres**, **economia de mecanismo**, **design aberto**, **padrões seguros**.

## Exemplo de requisito testável
\`\`\`
SEC-12  O sistema deve bloquear a conta após 5 falhas de login em 10 min.
Teste:  6 tentativas inválidas -> conta bloqueada; log gerado (evento AUTH_LOCK).
Abuse case: atacante tenta enumerar usuários pela mensagem de erro.
\`\`\`

## Modelagem de ameaças
STRIDE para classificar; DREAD ou CVSS para priorizar; árvore de ataque para detalhar.

## Armadilhas de exame
- A pergunta quase sempre quer a ação **mais cedo e mais barata** no ciclo (requisito/design antes de teste).
- **Risco residual** é aceito formalmente por quem tem autoridade; não "some".
- Testes de segurança complementam, **não substituem**, requisitos e design.
- Em dúvida entre corrigir sintoma e tratar causa-raiz, escolha a causa-raiz.`,
      `The **CSSLP** (ISC2) validates security across the **whole** software lifecycle. The domains (confirm weights in the current guide):

| # | Domain | Core idea |
|---|---|---|
| 1 | Secure software concepts | CIA, authentication, authorisation, privacy, risk |
| 2 | Requirements | Security requirements, data classification, abuse cases |
| 3 | Design | Threat modelling, attack surface, design principles |
| 4 | Implementation | Secure coding, review, error handling |
| 5 | Testing | SAST/DAST, fuzzing, pentest, regression tests |
| 6 | Lifecycle management | Governance, metrics, maturity (SAMM, BSIMM) |
| 7 | Deployment, operations and maintenance | Hardening, patch management, incident response |
| 8 | Supply chain and acquisition | Third-party risk, SBOM, contracts |

## Design principles that show up
- **Least privilege**, **defence in depth**, **fail secure**, **complete mediation**, **separation of duties**, **economy of mechanism**, **open design**, **secure defaults**.

## Example of a testable requirement
\`\`\`
SEC-12  The system must lock the account after 5 failed logins in 10 min.
Test:   6 invalid attempts -> account locked; log generated (event AUTH_LOCK).
Abuse case: attacker tries to enumerate users via the error message.
\`\`\`

## Threat modelling
STRIDE to classify; DREAD or CVSS to prioritise; attack trees to detail.

## Exam traps
- The question usually wants the **earliest, cheapest** action in the lifecycle (requirements/design before testing).
- **Residual risk** is formally accepted by someone with authority; it does not "vanish".
- Security testing complements, **does not replace**, requirements and design.
- When torn between fixing a symptom and the root cause, pick the root cause.`), [
      ask(t('Quantos domínios o CSSLP organiza (conforme o guia vigente na criação deste material)?', 'How many domains does the CSSLP organise (per the guide current when this was written)?'),
        t('Oito', 'Eight'),
        [t('Três', 'Three'), t('Cinco', 'Five'), t('Doze', 'Twelve')],
        t('Os domínios vão de conceitos de software seguro até cadeia de suprimentos. Como a estrutura pode mudar, confirme no guia atual.', 'The domains run from secure software concepts to supply chain. As the structure may change, confirm in the current guide.')),
      ask(t('Descobriu-se uma falha de design de autorização. Qual a resposta de menor custo, se pudesse ser antecipada?', 'An authorisation design flaw is found. What would have been the lowest-cost response, had it been anticipated?'),
        t('Modelagem de ameaças e revisão de design antes da implementação', 'Threat modelling and design review before implementation'),
        [t('Aumentar o monitoramento em produção', 'More monitoring in production'), t('Contratar um pentest após o lançamento', 'Hire a pentest after launch'), t('Documentar o risco e seguir em frente', 'Document the risk and move on')],
        t('Falhas de design são baratas de corrigir no papel e caras em produção. Testes detectam tarde; a prevenção precoce é o princípio do ciclo seguro.', 'Design flaws are cheap to fix on paper and expensive in production. Tests detect late; early prevention is the secure lifecycle principle.')),
      ask(t('Qual princípio diz que todo acesso a cada objeto deve ser verificado?', 'Which principle says every access to every object must be checked?'),
        t('Mediação completa', 'Complete mediation'),
        [t('Economia de mecanismo', 'Economy of mechanism'), t('Design aberto', 'Open design'), t('Aceitação psicológica', 'Psychological acceptability')],
        t('Mediação completa impede caches de autorização obsoletas e caminhos sem checagem. Economia de mecanismo é sobre simplicidade.', 'Complete mediation prevents stale authorisation caches and unchecked paths. Economy of mechanism is about simplicity.')),
      ask(t('Quem pode aceitar formalmente o risco residual de um software?', 'Who can formally accept a software\'s residual risk?'),
        t('O responsável com autoridade de negócio sobre o risco (dono do risco)', 'The accountable owner with business authority over the risk'),
        [t('O desenvolvedor que escreveu o código', 'The developer who wrote the code'), t('A ferramenta de SAST', 'The SAST tool'), t('Qualquer testador de QA', 'Any QA tester')],
        t('Aceitação de risco é decisão de gestão, documentada e com prazo. Equipes técnicas recomendam; não aceitam por conta própria.', 'Risk acceptance is a management decision, documented and time-bound. Technical teams recommend; they do not accept on their own.')),
      ask(t('Qual domínio trata de SBOM, risco de fornecedores e contratos de aquisição?', 'Which domain covers SBOM, supplier risk and acquisition contracts?'),
        t('Cadeia de suprimentos e aquisição de software', 'Software supply chain and acquisition'),
        [t('Requisitos', 'Requirements'), t('Testes', 'Testing'), t('Implementação', 'Implementation')],
        t('Componentes de terceiros trazem risco herdado: exige SBOM, avaliação de fornecedores e cláusulas de segurança. É o último domínio da lista.', 'Third-party components bring inherited risk: they require SBOMs, supplier assessment and security clauses. It is the last domain on the list.')),
    ]),

    lesson('cert-devsecops-az400', t('AZ-400: Azure DevOps e GitHub no Azure', 'AZ-400: Azure DevOps and GitHub on Azure'), t(
      `O **AZ-400** cobre processos, controle de código, pipelines, estratégia de entrega e instrumentação/segurança no Azure. Confirme o guia atual.

## Plataforma
- **Azure Boards** (itens de trabalho), **Repos** (Git, políticas de branch), **Pipelines**, **Artifacts** (feeds npm/NuGet/Maven/PyPI), **Test Plans**.
- **GitHub** integra com Azure via GitHub Actions, Advanced Security e conexões com o Entra ID.

## Pipeline YAML
\`\`\`yaml
trigger: [main]
pool: { vmImage: ubuntu-latest }
stages:
  - stage: Build
    jobs:
      - job: build
        steps:
          - script: npm ci && npm test
  - stage: Deploy
    dependsOn: Build
    jobs:
      - deployment: web
        environment: production   # approvals/checks vivem aqui
        strategy:
          runOnce:
            deploy:
              steps:
                - task: AzureWebApp@1
                  inputs: { azureSubscription: sc-prod, appName: app-web }
\`\`\`

## Conexões, ambientes e segredos
- **Service connection** com *workload identity federation* evita segredos de longa duração.
- **Environments** têm aprovações, janelas e checagens; protegem a produção.
- **Key Vault**: tarefa \`AzureKeyVault@2\` ou variable group vinculado; segredos ficam mascarados.

## DevSecOps
- **Microsoft Defender for DevOps** (Defender for Cloud) mostra postura de código e IaC.
- **GitHub Advanced Security**: CodeQL, secret scanning, Dependabot.

## Estratégias de implantação
| Estratégia | Uso |
|---|---|
| runOnce | Simples |
| Rolling | Lotes de instâncias |
| Canary | Pequena fração primeiro |
| Blue/green | Dois ambientes, troca de tráfego (slots) |

## Armadilhas de exame
- Aprovação manual é configurada no **ambiente**, não no YAML da etapa.
- Segredo em variável de pipeline comum aparece em logs se não for secreta.
- Prefira identidade federada/managed identity a **client secret**.`,
      `The **AZ-400** covers processes, source control, pipelines, delivery strategy and instrumentation/security on Azure. Confirm the current guide.

## Platform
- **Azure Boards** (work items), **Repos** (Git, branch policies), **Pipelines**, **Artifacts** (npm/NuGet/Maven/PyPI feeds), **Test Plans**.
- **GitHub** integrates with Azure through GitHub Actions, Advanced Security and Entra ID connections.

## YAML pipeline
\`\`\`yaml
trigger: [main]
pool: { vmImage: ubuntu-latest }
stages:
  - stage: Build
    jobs:
      - job: build
        steps:
          - script: npm ci && npm test
  - stage: Deploy
    dependsOn: Build
    jobs:
      - deployment: web
        environment: production   # approvals/checks live here
        strategy:
          runOnce:
            deploy:
              steps:
                - task: AzureWebApp@1
                  inputs: { azureSubscription: sc-prod, appName: app-web }
\`\`\`

## Connections, environments and secrets
- A **service connection** with *workload identity federation* avoids long-lived secrets.
- **Environments** hold approvals, windows and checks; they protect production.
- **Key Vault**: the \`AzureKeyVault@2\` task or a linked variable group; secrets stay masked.

## DevSecOps
- **Microsoft Defender for DevOps** (Defender for Cloud) shows code and IaC posture.
- **GitHub Advanced Security**: CodeQL, secret scanning, Dependabot.

## Deployment strategies
| Strategy | Use |
|---|---|
| runOnce | Simple |
| Rolling | Batches of instances |
| Canary | Small fraction first |
| Blue/green | Two environments, traffic swap (slots) |

## Exam traps
- Manual approval is configured on the **environment**, not in the stage YAML.
- A secret in a plain pipeline variable shows in logs if not marked secret.
- Prefer federated identity/managed identity over a **client secret**.`), [
      ask(t('Onde se configura uma aprovação manual antes de implantar em produção em um pipeline YAML do Azure DevOps?', 'Where do you configure a manual approval before deploying to production in an Azure DevOps YAML pipeline?'),
        t('Nas aprovações e checagens do Environment usado pelo deployment job', 'In the approvals and checks of the Environment used by the deployment job'),
        [t('Em um comentário no YAML', 'In a YAML comment'), t('No Azure Boards', 'In Azure Boards'), t('Em uma branch policy do Repos', 'In a Repos branch policy')],
        t('Environments ligam aprovações e checagens ao recurso protegido. Branch policies controlam merges, não implantações.', 'Environments attach approvals and checks to the protected resource. Branch policies control merges, not deployments.')),
      ask(t('Qual a melhor forma de a service connection acessar o Azure sem segredo de longa duração?', 'What is the best way for a service connection to reach Azure without a long-lived secret?'),
        t('Workload identity federation (OIDC) / managed identity', 'Workload identity federation (OIDC) / managed identity'),
        [t('Client secret salvo em texto no YAML', 'A client secret saved in plain text in the YAML'), t('Senha do administrador global', 'The global administrator password'), t('Chave de storage compartilhada no repositório', 'A shared storage key in the repository')],
        t('Federação troca um token OIDC de curta duração, sem segredo para vazar ou rotacionar. As outras opções criam credenciais estáticas expostas.', 'Federation exchanges a short-lived OIDC token, with no secret to leak or rotate. The others create exposed static credentials.')),
      ask(t('Como trazer segredos do Key Vault para um pipeline com menor risco?', 'How do you bring Key Vault secrets into a pipeline with the least risk?'),
        t('Tarefa AzureKeyVault ou variable group vinculado ao cofre, com segredos mascarados', 'The AzureKeyVault task or a variable group linked to the vault, with masked secrets'),
        [t('Copiar o valor para uma variável comum visível', 'Copy the value into a plain visible variable'), t('Commitar um arquivo .env', 'Commit a .env file'), t('Enviar o segredo por e-mail à equipe', 'Email the secret to the team')],
        t('A busca em tempo de execução mantém o segredo no cofre, com auditoria e mascaramento nos logs. Copiar para variáveis comuns ou repositório o expõe.', 'Fetching at run time keeps the secret in the vault, with auditing and log masking. Copying it into plain variables or a repo exposes it.')),
      ask(t('Qual estratégia envia a nova versão primeiro a uma pequena fração dos usuários?', 'Which strategy sends the new version to a small fraction of users first?'),
        t('Canary', 'Canary'),
        [t('Big bang', 'Big bang'), t('Recreate sem verificação', 'Recreate without verification'), t('Blue/green completo sem tráfego parcial', 'Full blue/green with no partial traffic')],
        t('Canary expõe poucos usuários para validar métricas antes de ampliar. Blue/green troca todo o tráfego de uma vez, com rollback rápido.', 'Canary exposes few users to validate metrics before widening. Blue/green switches all traffic at once, with fast rollback.')),
      ask(t('Qual serviço dá visão de postura de segurança de código e IaC de repositórios no Azure/GitHub?', 'Which service gives a security posture view of repo code and IaC on Azure/GitHub?'),
        t('Microsoft Defender for DevOps (em Defender for Cloud)', 'Microsoft Defender for DevOps (in Defender for Cloud)'),
        [t('Azure Boards', 'Azure Boards'), t('Azure Artifacts', 'Azure Artifacts'), t('Azure Load Testing', 'Azure Load Testing')],
        t('Defender for DevOps centraliza achados de SAST, IaC e segredos em Defender for Cloud. Artifacts hospeda pacotes e Boards gerencia trabalho.', 'Defender for DevOps centralises SAST, IaC and secret findings in Defender for Cloud. Artifacts hosts packages and Boards manages work.')),
    ]),

    lesson('cert-devsecops-terraform', t('Terraform Associate: IaC e fluxo de trabalho', 'Terraform Associate: IaC and workflow'), t(
      `O **Terraform Associate** (HashiCorp) testa conceitos e o fluxo diário. Confirme a versão do exame e a lista de objetivos atual.

## Conceitos de IaC
Infraestrutura **declarativa**, versionada e repetível; reduz deriva de configuração e permite revisão por código.

## Fluxo de trabalho
\`\`\`bash
terraform fmt -check
terraform init
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform destroy
\`\`\`
- \`init\` baixa providers/módulos e configura o backend.
- \`plan\` mostra o diff; \`apply\` executa; \`validate\` checa a sintaxe; \`fmt\` formata.

## Estado
- O **state** mapeia recursos reais ao código. **Contém dados sensíveis**: nunca no Git.
- **Backend remoto** com **locking**: S3 + DynamoDB, azurerm, HCP Terraform.
\`\`\`hcl
terraform {
  backend "s3" { bucket = "tf-state" key = "app/terraform.tfstate" region = "us-east-1" dynamodb_table = "tf-lock" encrypt = true }
}
\`\`\`
Comandos: \`terraform state list\`, \`state mv\`, \`state rm\`, \`import\`, \`taint\` (hoje substituído por \`apply -replace=ADDR\`).

## Variáveis, saídas, módulos, providers
\`\`\`hcl
variable "db_password" { type = string sensitive = true }
output "url" { value = aws_lb.web.dns_name }
module "network" { source = "./modules/network" cidr = "10.0.0.0/16" }
provider "aws" { region = var.region }
\`\`\`
- Pin de versões: \`required_providers\` com \`version = "~> 5.0"\`.
- \`sensitive = true\` oculta no plano/saída, mas **continua no state**.

## HCP Terraform
Workspaces, estado remoto, execuções remotas, variáveis protegidas, **Sentinel**/políticas.

## Armadilhas de exame
- \`terraform refresh\`/plan sincroniza com a realidade; \`apply\` altera de fato.
- \`import\` traz recurso ao state, não escreve o código por você (ao menos no fluxo clássico).
- \`terraform.tfvars\` e \`*.auto.tfvars\` carregam sozinhos; outros arquivos exigem \`-var-file\`.`,
      `The **Terraform Associate** (HashiCorp) tests concepts and the daily workflow. Confirm the exam version and the current objectives list.

## IaC concepts
**Declarative**, versioned, repeatable infrastructure; it reduces configuration drift and enables code review.

## Workflow
\`\`\`bash
terraform fmt -check
terraform init
terraform validate
terraform plan -out=tfplan
terraform apply tfplan
terraform destroy
\`\`\`
- \`init\` downloads providers/modules and configures the backend.
- \`plan\` shows the diff; \`apply\` executes; \`validate\` checks syntax; \`fmt\` formats.

## State
- **State** maps real resources to code. It **holds sensitive data**: never in Git.
- **Remote backend** with **locking**: S3 + DynamoDB, azurerm, HCP Terraform.
\`\`\`hcl
terraform {
  backend "s3" { bucket = "tf-state" key = "app/terraform.tfstate" region = "us-east-1" dynamodb_table = "tf-lock" encrypt = true }
}
\`\`\`
Commands: \`terraform state list\`, \`state mv\`, \`state rm\`, \`import\`, \`taint\` (now superseded by \`apply -replace=ADDR\`).

## Variables, outputs, modules, providers
\`\`\`hcl
variable "db_password" { type = string sensitive = true }
output "url" { value = aws_lb.web.dns_name }
module "network" { source = "./modules/network" cidr = "10.0.0.0/16" }
provider "aws" { region = var.region }
\`\`\`
- Pin versions: \`required_providers\` with \`version = "~> 5.0"\`.
- \`sensitive = true\` hides it in plan/output, but it **stays in the state**.

## HCP Terraform
Workspaces, remote state, remote runs, protected variables, **Sentinel**/policies.

## Exam traps
- Plan/refresh syncs with reality; \`apply\` actually changes things.
- \`import\` brings a resource into state; it does not write the code for you (in the classic flow).
- \`terraform.tfvars\` and \`*.auto.tfvars\` load automatically; other files need \`-var-file\`.`), [
      ask(t('Qual comando baixa providers e inicializa o backend?', 'Which command downloads providers and initialises the backend?'),
        t('terraform init', 'terraform init'),
        [t('terraform plan', 'terraform plan'), t('terraform validate', 'terraform validate'), t('terraform fmt', 'terraform fmt')],
        t('init prepara o diretório de trabalho: providers, módulos e backend. validate só checa sintaxe e fmt só formata.', 'init prepares the working directory: providers, modules and backend. validate only checks syntax and fmt only formats.')),
      ask(t('Por que o arquivo de state não deve ir para o Git?', 'Why should the state file not go to Git?'),
        t('Pode conter valores sensíveis em texto e precisa de locking em backend remoto', 'It can hold sensitive values in clear text and needs locking in a remote backend'),
        [t('Porque o Git não aceita arquivos JSON', 'Because Git does not accept JSON files'), t('Porque ele é gerado só no destroy', 'Because it is only generated on destroy'), t('Porque contém apenas comentários', 'Because it only contains comments')],
        t('O state guarda atributos reais dos recursos, inclusive senhas. Backend remoto cifrado com locking evita corrupção por execuções concorrentes.', 'State stores real resource attributes, including passwords. An encrypted remote backend with locking avoids corruption from concurrent runs.')),
      ask(t('Uma variável com sensitive = true está protegida onde?', 'Where is a variable with sensitive = true protected?'),
        t('É ocultada na saída do plano e outputs, mas continua gravada no state', 'It is hidden in plan output and outputs, but is still stored in the state'),
        [t('É criptografada no state automaticamente', 'It is automatically encrypted in the state'), t('Não é gravada no state', 'It is not written to the state'), t('Fica inacessível ao provider', 'It becomes inaccessible to the provider')],
        t('sensitive é um recurso de exibição. Proteja o state (backend cifrado, acesso restrito) e prefira cofres de segredo.', 'sensitive is a display feature. Protect the state (encrypted backend, restricted access) and prefer secret stores.')),
      ask(t('Um recurso foi criado manualmente e você quer gerenciá-lo pelo Terraform. O que faz?', 'A resource was created by hand and you want Terraform to manage it. What do you do?'),
        t('Escreve o bloco do recurso e roda terraform import', 'Write the resource block and run terraform import'),
        [t('Roda terraform fmt', 'Run terraform fmt'), t('Roda terraform validate para adotá-lo', 'Run terraform validate to adopt it'), t('Apaga o state', 'Delete the state')],
        t('import associa o objeto existente ao endereço no state; a configuração precisa existir e bater com o real. Apagar o state perderia todos os vínculos.', 'import ties the existing object to an address in the state; the configuration must exist and match reality. Deleting the state would lose every link.')),
      ask(t('Como forçar a recriação de um recurso no fluxo atual do Terraform?', 'How do you force a resource to be recreated in current Terraform workflows?'),
        t('terraform apply -replace=ADDRESS (sucessor do taint)', 'terraform apply -replace=ADDRESS (the successor of taint)'),
        [t('terraform init -replace', 'terraform init -replace'), t('terraform fmt -force', 'terraform fmt -force'), t('Editar o state à mão', 'Edit the state by hand')],
        t('-replace marca o recurso para destruir e criar no mesmo apply e aparece no plano. taint ainda existe, mas está depreciado.', '-replace marks the resource for destroy and create in the same apply and shows in the plan. taint still exists but is deprecated.')),
    ]),

    lesson('cert-devsecops-scenarios', t('Simulados de cenário: escolha o controle certo', 'Scenario drills: choose the right control'), t(
      `Exames cobram **julgamento**: dado um cenário, qual é o controle **mais adequado**? Use este método:

1. Identifique **a camada**: código, pipeline, cluster, nuvem, runtime.
2. Identifique **o objetivo**: prevenir, detectar ou responder.
3. Prefira o controle **mais cedo, automático e de menor privilégio**.

## Tabela de decisão
| Situação | Controle mais adequado |
|---|---|
| Chave de API aparece em commit | Revogar e rotacionar; secret scanning com bloqueio no push |
| Dependência com CVE crítico | SCA no pipeline, atualizar, SBOM para rastrear |
| Pod comprometido fala com todo o cluster | NetworkPolicy default-deny + mTLS |
| Pod precisa de menos syscalls | seccomp RuntimeDefault/perfil customizado |
| Imagem de origem desconhecida | Assinatura (cosign) + política de admissão |
| Deploy em produção sem revisão | Branch policy + aprovação no ambiente |
| Alguém roda shell em contêiner de produção | Detecção com Falco + resposta automatizada |
| Alteração manual no console cloud | Terraform + detecção de deriva + política negando alterações |

## Exemplo: pipeline com portões
\`\`\`yaml
steps:
  - script: gitleaks detect --no-banner      # segredos
  - script: semgrep --config auto --error    # SAST
  - script: trivy fs --exit-code 1 --severity CRITICAL .   # SCA
  - script: terraform plan && checkov -d .   # IaC
\`\`\`

## Exemplo: restringir egress
\`\`\`yaml
egress:
  - to: [{ namespaceSelector: { matchLabels: { name: kube-system } } }]
    ports: [{ protocol: UDP, port: 53 }]
\`\`\`

## Armadilhas de exame
- "Detectar" não é "prevenir": se a pergunta pede **impedir**, escolha o controle preventivo.
- Controle compensatório não elimina a causa: segredo vazado exige **rotação**, não só apagar o commit.
- Respostas que dão **mais privilégio** "para facilitar" quase sempre estão erradas.
- Cuidado com ferramenta certa na fase errada (DAST não roda no commit).`,
      `Exams test **judgement**: given a scenario, which control is **most appropriate**? Use this method:

1. Identify **the layer**: code, pipeline, cluster, cloud, runtime.
2. Identify **the goal**: prevent, detect or respond.
3. Prefer the **earliest, automatic, least-privilege** control.

## Decision table
| Situation | Most appropriate control |
|---|---|
| API key appears in a commit | Revoke and rotate; secret scanning with push blocking |
| Dependency with a critical CVE | SCA in the pipeline, upgrade, SBOM to trace |
| Compromised pod talks to the whole cluster | Default-deny NetworkPolicy + mTLS |
| Pod needs fewer syscalls | seccomp RuntimeDefault/custom profile |
| Image of unknown origin | Signing (cosign) + admission policy |
| Deploy to production without review | Branch policy + environment approval |
| Someone runs a shell in a production container | Falco detection + automated response |
| Manual change in the cloud console | Terraform + drift detection + policy denying changes |

## Example: pipeline with gates
\`\`\`yaml
steps:
  - script: gitleaks detect --no-banner      # secrets
  - script: semgrep --config auto --error    # SAST
  - script: trivy fs --exit-code 1 --severity CRITICAL .   # SCA
  - script: terraform plan && checkov -d .   # IaC
\`\`\`

## Example: restrict egress
\`\`\`yaml
egress:
  - to: [{ namespaceSelector: { matchLabels: { name: kube-system } } }]
    ports: [{ protocol: UDP, port: 53 }]
\`\`\`

## Exam traps
- "Detect" is not "prevent": if the question asks to **stop** something, pick the preventive control.
- A compensating control does not remove the cause: a leaked secret needs **rotation**, not just deleting the commit.
- Answers that grant **more privilege** "for convenience" are almost always wrong.
- Beware of the right tool in the wrong phase (DAST does not run at commit).`), [
      ask(t('Uma chave de acesso foi commitada em um repositório. Qual é a ação mais importante?', 'An access key was committed to a repository. What is the most important action?'),
        t('Revogar/rotacionar a chave e depois adicionar secret scanning preventivo', 'Revoke/rotate the key, then add preventive secret scanning'),
        [t('Apagar o commit e manter a mesma chave', 'Delete the commit and keep the same key'), t('Tornar o repositório privado e seguir', 'Make the repository private and carry on'), t('Avisar a equipe por chat apenas', 'Just warn the team by chat')],
        t('Uma chave exposta deve ser considerada comprometida: histórico, forks e caches podem tê-la. Só a rotação encerra o risco.', 'An exposed key must be considered compromised: history, forks and caches may hold it. Only rotation ends the risk.')),
      ask(t('Qual controle impede que um pod comprometido alcance bancos em outros namespaces?', 'Which control stops a compromised pod reaching databases in other namespaces?'),
        t('NetworkPolicy com default deny e regras mínimas de egress', 'NetworkPolicy with default deny and minimal egress rules'),
        [t('Aumentar os limites de CPU', 'Raise CPU limits'), t('Adicionar mais réplicas', 'Add more replicas'), t('Usar tag latest', 'Use the latest tag')],
        t('Segmentação de rede limita movimento lateral. Limites e réplicas tratam de capacidade, não de isolamento.', 'Network segmentation limits lateral movement. Limits and replicas deal with capacity, not isolation.')),
      ask(t('Equipe quer impedir imagens não assinadas no cluster. Qual abordagem?', 'The team wants to block unsigned images in the cluster. Which approach?'),
        t('Assinar com cosign no CI e verificar na admissão (Gatekeeper/política)', 'Sign with cosign in CI and verify at admission (Gatekeeper/policy)'),
        [t('Pedir aos devs que tomem cuidado', 'Ask developers to be careful'), t('Escanear apenas uma vez por ano', 'Scan only once a year'), t('Usar sempre :latest', 'Always use :latest')],
        t('Verificação na admissão é preventiva e automática. Recomendações humanas não impõem nada.', 'Verification at admission is preventive and automatic. Human advice enforces nothing.')),
      ask(t('Um engenheiro altera um security group manualmente no console. Qual resposta combina prevenção e detecção?', 'An engineer changes a security group by hand in the console. Which response combines prevention and detection?'),
        t('Gerir via Terraform, restringir permissões do console e detectar deriva', 'Manage via Terraform, restrict console permissions and detect drift'),
        [t('Permitir tudo e olhar o log no fim do mês', 'Allow everything and read the log at month end'), t('Dar admin a todos para agilizar', 'Give everyone admin to speed up'), t('Desativar o versionamento do código', 'Disable code versioning')],
        t('IaC com permissões mínimas previne; detecção de deriva identifica o que escapou. Admin amplo contradiz o menor privilégio.', 'IaC with minimal permissions prevents; drift detection catches what slips through. Broad admin contradicts least privilege.')),
      ask(t('Em qual fase do pipeline o DAST faz mais sentido?', 'In which pipeline phase does DAST make the most sense?'),
        t('Contra a aplicação em execução em um ambiente de teste/staging', 'Against the running application in a test/staging environment'),
        [t('No pre-commit, sem aplicação rodando', 'At pre-commit, with no app running'), t('Antes de existir qualquer código', 'Before any code exists'), t('Somente depois de desligar a aplicação', 'Only after shutting the application down')],
        t('DAST ataca o app em execução, então precisa de uma instância implantada. No commit cabem secret scanning e SAST.', 'DAST attacks the running app, so it needs a deployed instance. At commit, secret scanning and SAST fit.')),
    ]),

    lesson('cert-devsecops-readiness', t('Prontidão final: lacunas, simulados e mapa de habilidades', 'Final readiness: gaps, mock exams and skills map'), t(
      `Antes de marcar o exame, faça uma **análise de lacunas** honesta e treine em condições reais. Lembre: os objetivos mudam; **reconfira o guia oficial atual** na semana da prova.

## Checklist pessoal de lacunas
Para cada objetivo do guia, marque: 🔴 não sei · 🟡 sei com consulta · 🟢 faço sem consulta.
\`\`\`
[ ] Consigo endurecer o API server e rodar kube-bench sem consultar?
[ ] Escrevo NetworkPolicy, Role/RoleBinding e securityContext de memória?
[ ] Explico os 8 domínios do CSSLP e dou um exemplo de cada?
[ ] Monto um pipeline YAML com ambiente, aprovação e Key Vault?
[ ] Rodo init/plan/apply, importo recurso e movo state?
\`\`\`
Meta: nenhum 🔴 e a maioria 🟢 nos domínios de maior peso.

## Rotina de simulado
1. Simule as condições: tempo, sem anotações externas, ambiente limpo.
2. Corrija **todos** os erros e classifique: conceito, comando ou leitura apressada.
3. Reestude só as categorias fracas; repita o simulado após 3-5 dias.
4. Última semana: revisão leve, sono e logística (documento, câmera, internet).
Nota alvo constante acima do corte **com folga** em 2 simulados seguidos.

## Mapa de habilidades deste app
| Exame | Onde treinar aqui |
|---|---|
| CKS | Trilhas de contêineres/Kubernetes, cenários de hardening e desafios de RBAC e seccomp |
| CSSLP | Trilhas de SDLC seguro, arquitetura e engenharia de segurança |
| AZ-400 | Trilhas de CI/CD, DevSecOps e desafios de ordem de pipeline |
| Terraform | Trilhas de IaC e desafios de resumo de plano |

## Armadilhas de exame
- Adiar o exame para sempre ("ainda não estou pronto"): marque uma data-meta.
- Treinar só o que já domina; trate as lacunas **primeiro**.
- Esquecer renovações: certificações expiram e exigem recertificação ou créditos.`,
      `Before booking the exam, do an honest **gap analysis** and practise under real conditions. Remember: objectives change; **re-check the current official guide** in the week of the exam.

## Personal gap checklist
For each objective in the guide, mark: 🔴 do not know · 🟡 know with lookup · 🟢 do it without lookup.
\`\`\`
[ ] Can I harden the API server and run kube-bench without looking things up?
[ ] Do I write NetworkPolicy, Role/RoleBinding and securityContext from memory?
[ ] Can I explain the 8 CSSLP domains and give an example of each?
[ ] Can I build a YAML pipeline with environment, approval and Key Vault?
[ ] Do I run init/plan/apply, import a resource and move state?
\`\`\`
Goal: no 🔴 and mostly 🟢 in the heaviest domains.

## Mock-exam routine
1. Simulate the conditions: time, no outside notes, clean environment.
2. Review **every** mistake and classify it: concept, command or rushed reading.
3. Restudy only the weak categories; repeat the mock after 3-5 days.
4. Last week: light review, sleep and logistics (ID, camera, internet).
Target: consistently above the pass mark **with margin** on 2 mocks in a row.

## Skills map in this app
| Exam | Where to practise here |
|---|---|
| CKS | Container/Kubernetes tracks, hardening scenarios and the RBAC and seccomp challenges |
| CSSLP | Secure SDLC, architecture and security engineering tracks |
| AZ-400 | CI/CD and DevSecOps tracks and the pipeline-order challenge |
| Terraform | IaC tracks and the plan-summary challenge |

## Exam traps
- Postponing forever ("I am not ready yet"): book a target date.
- Practising only what you already master; close the gaps **first**.
- Forgetting renewals: certifications expire and need recertification or credits.`), [
      ask(t('Qual é a melhor primeira etapa antes de marcar um exame de certificação?', 'What is the best first step before booking a certification exam?'),
        t('Comparar suas habilidades com o guia oficial atual e registrar as lacunas', 'Compare your skills with the current official guide and record the gaps'),
        [t('Decorar questões vazadas', 'Memorise leaked questions'), t('Ler apenas resumos de fóruns', 'Read only forum summaries'), t('Marcar a prova sem estudar', 'Book the exam without studying')],
        t('A análise de lacunas direciona o estudo para o que você de fato não domina, usando objetivos válidos. Questões vazadas violam as regras e não garantem competência.', 'Gap analysis focuses study on what you really lack, using valid objectives. Leaked questions break the rules and do not prove competence.')),
      ask(t('Após um simulado, o que fazer com as questões erradas?', 'After a mock exam, what do you do with wrong answers?'),
        t('Classificar cada erro (conceito, comando, leitura) e reestudar a categoria', 'Classify each error (concept, command, reading) and restudy the category'),
        [t('Ignorar e fazer outro simulado imediatamente', 'Ignore them and take another mock at once'), t('Decorar apenas a letra da resposta', 'Memorise only the answer letter'), t('Reclamar da banca', 'Complain about the exam board')],
        t('Classificar mostra a causa: lacuna de conceito pede estudo, de comando pede prática, de leitura pede ritmo. Decorar letras não transfere para questões novas.', 'Classifying shows the cause: concept gaps need study, command gaps need practice, reading gaps need pacing. Memorising letters does not transfer to new questions.')),
      ask(t('Para o CKS, que tipo de treino rende mais?', 'For the CKS, which kind of practice pays off most?'),
        t('Resolver tarefas em clusters reais sob cronômetro', 'Solving tasks on real clusters against a timer'),
        [t('Assistir vídeos sem praticar', 'Watching videos without practising'), t('Ler a documentação sem abrir um terminal', 'Reading docs without opening a terminal'), t('Treinar só perguntas de múltipla escolha', 'Practising only multiple-choice questions')],
        t('O exame é prático e cronometrado: velocidade e precisão no terminal só vêm com repetição em ambientes como kind ou killer.sh.', 'The exam is hands-on and timed: terminal speed and accuracy only come from repetition in environments like kind or killer.sh.')),
      ask(t('Por que reconferir o guia oficial na semana do exame?', 'Why re-check the official guide in the exam week?'),
        t('Porque objetivos, versões e regras de pré-requisito podem mudar', 'Because objectives, versions and prerequisite rules can change'),
        [t('Porque o guia nunca muda', 'Because the guide never changes'), t('Porque substitui a prova', 'Because it replaces the exam'), t('Porque dá as respostas', 'Because it gives the answers')],
        t('Fornecedores atualizam versões de exame. Estudar um escopo desatualizado desperdiça tempo e pode deixar tópicos novos de fora.', 'Vendors update exam versions. Studying an outdated scope wastes time and may miss new topics.')),
      ask(t('Qual meta de simulado indica prontidão razoável?', 'Which mock-exam result suggests reasonable readiness?'),
        t('Resultado acima da nota de corte com folga, de forma repetida', 'A result above the pass mark with margin, repeatedly'),
        [t('Passar raspando uma única vez', 'Barely passing once'), t('Acertar apenas as questões que já conhecia', 'Getting only the questions you already knew'), t('Ficar abaixo do corte, mas confiante', 'Falling below the pass mark but feeling confident')],
        t('Consistência com margem absorve variação do dia e questões inéditas. Um resultado isolado e apertado pode ser sorte.', 'Consistency with margin absorbs day-to-day variation and unfamiliar questions. A single narrow result may be luck.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'cert-rbac-allowed', title: t('Verificação de RBAC estilo Kubernetes', 'Kubernetes-style RBAC check'),
      prompt: t(
        `Implemente \`rbacAllowed(roles, bindings, user, verb, resource, namespace)\`.

- \`roles\`: \`{ name, namespace, rules: [{ verbs, resources }] }\`. \`namespace: null\` é um ClusterRole.
- \`bindings\`: \`{ role, subjects, namespace }\`. \`namespace: null\` é um ClusterRoleBinding (vale em todo lugar); caso contrário vale só nesse namespace.
- Uma Role com namespace só pode ser usada por um binding do **mesmo** namespace (senão ignore).
- \`'*'\` em verbs/resources casa com tudo. Acesso a recurso sem namespace (\`namespace\` = null) só vem de ClusterRoleBinding.
- Não há "deny": retorne \`true\` se algum binding permitir.`,
        `Implement \`rbacAllowed(roles, bindings, user, verb, resource, namespace)\`.

- \`roles\`: \`{ name, namespace, rules: [{ verbs, resources }] }\`. \`namespace: null\` is a ClusterRole.
- \`bindings\`: \`{ role, subjects, namespace }\`. \`namespace: null\` is a ClusterRoleBinding (applies everywhere); otherwise it applies only in that namespace.
- A namespaced Role can only be used by a binding in the **same** namespace (otherwise ignore it).
- \`'*'\` in verbs/resources matches everything. Access to a cluster-scoped resource (\`namespace\` = null) only comes from a ClusterRoleBinding.
- There is no "deny": return \`true\` if any binding allows it.`),
      functionName: 'rbacAllowed', params: 'roles: object[], bindings: object[], user: string, verb: string, resource: string, namespace: string', returns: 'boolean',
      cases: [
        { args: [[{ name: 'reader', namespace: 'app', rules: [{ verbs: ['get', 'list'], resources: ['pods'] }] }], [{ role: 'reader', subjects: ['ana'], namespace: 'app' }], 'ana', 'get', 'pods', 'app'], expected: true },
        { args: [[{ name: 'reader', namespace: 'app', rules: [{ verbs: ['get', 'list'], resources: ['pods'] }] }], [{ role: 'reader', subjects: ['ana'], namespace: 'app' }], 'ana', 'get', 'pods', 'prod'], expected: false },
        { args: [[{ name: 'reader', namespace: 'app', rules: [{ verbs: ['get'], resources: ['pods'] }] }], [{ role: 'reader', subjects: ['ana'], namespace: 'app' }], 'bob', 'get', 'pods', 'app'], expected: false },
        { args: [[{ name: 'admin', namespace: null, rules: [{ verbs: ['*'], resources: ['*'] }] }], [{ role: 'admin', subjects: ['root'], namespace: null }], 'root', 'delete', 'nodes', null], expected: true },
        { args: [[{ name: 'admin', namespace: null, rules: [{ verbs: ['*'], resources: ['*'] }] }], [{ role: 'admin', subjects: ['ana'], namespace: 'app' }], 'ana', 'delete', 'secrets', 'app'], expected: true },
        { args: [[{ name: 'admin', namespace: null, rules: [{ verbs: ['*'], resources: ['*'] }] }], [{ role: 'admin', subjects: ['ana'], namespace: 'app' }], 'ana', 'get', 'nodes', null], expected: false },
        { args: [[{ name: 'reader', namespace: 'app', rules: [{ verbs: ['get'], resources: ['pods'] }] }], [{ role: 'reader', subjects: ['ana'], namespace: 'prod' }], 'ana', 'get', 'pods', 'prod'], expected: false },
        { args: [[{ name: 'x', namespace: null, rules: [{ verbs: ['get'], resources: ['pods'] }] }], [{ role: 'missing', subjects: ['ana'], namespace: null }], 'ana', 'get', 'pods', 'app'], expected: false },
        { args: [[], [], 'ana', 'get', 'pods', 'app'], expected: false },
      ],
      solution: `function rbacAllowed(roles, bindings, user, verb, resource, namespace) {
  const has = (list, value) => list.includes('*') || list.includes(value);
  for (const binding of bindings) {
    if (!binding.subjects.includes(user)) continue;
    const role = roles.find((item) => item.name === binding.role);
    if (!role) continue;
    const roleNs = role.namespace == null ? null : role.namespace;
    const bindNs = binding.namespace == null ? null : binding.namespace;
    if (roleNs !== null && roleNs !== bindNs) continue;
    if (bindNs !== null && bindNs !== namespace) continue;
    if (role.rules.some((rule) => has(rule.verbs, verb) && has(rule.resources, resource))) return true;
  }
  return false;
}`,
    }),
    challenge({
      id: 'cert-seccomp-decision', title: t('Decisão de perfil seccomp', 'Seccomp profile decision'),
      prompt: t(
        `Implemente \`seccompDecision(profile, syscall)\`.

- \`profile\` é \`null\` (unconfined) → \`'allow'\`.
- Caso contrário \`{ defaultAction, syscalls: [{ names, action }] }\`. A **primeira** regra cujo \`names\` contém a syscall vence; se nenhuma casar, vale \`defaultAction\`.
- Mapeie a ação: \`SCMP_ACT_ALLOW\` → \`'allow'\`, \`SCMP_ACT_LOG\` → \`'log'\`; qualquer outra (ERRNO, KILL, TRAP...) → \`'deny'\`.`,
        `Implement \`seccompDecision(profile, syscall)\`.

- \`profile\` is \`null\` (unconfined) → \`'allow'\`.
- Otherwise \`{ defaultAction, syscalls: [{ names, action }] }\`. The **first** rule whose \`names\` contains the syscall wins; if none matches, \`defaultAction\` applies.
- Map the action: \`SCMP_ACT_ALLOW\` → \`'allow'\`, \`SCMP_ACT_LOG\` → \`'log'\`; any other (ERRNO, KILL, TRAP...) → \`'deny'\`.`),
      functionName: 'seccompDecision', params: 'profile: object, syscall: string', returns: 'string',
      cases: [
        { args: [{ defaultAction: 'SCMP_ACT_ERRNO', syscalls: [{ names: ['read', 'write'], action: 'SCMP_ACT_ALLOW' }] }, 'read'], expected: 'allow' },
        { args: [{ defaultAction: 'SCMP_ACT_ERRNO', syscalls: [{ names: ['read', 'write'], action: 'SCMP_ACT_ALLOW' }] }, 'ptrace'], expected: 'deny' },
        { args: [null, 'ptrace'], expected: 'allow' },
        { args: [{ defaultAction: 'SCMP_ACT_ALLOW', syscalls: [{ names: ['mount'], action: 'SCMP_ACT_KILL' }] }, 'mount'], expected: 'deny' },
        { args: [{ defaultAction: 'SCMP_ACT_ALLOW', syscalls: [{ names: ['open'], action: 'SCMP_ACT_LOG' }] }, 'open'], expected: 'log' },
        { args: [{ defaultAction: 'SCMP_ACT_ALLOW', syscalls: [{ names: ['chmod'], action: 'SCMP_ACT_ERRNO' }, { names: ['chmod'], action: 'SCMP_ACT_ALLOW' }] }, 'chmod'], expected: 'deny' },
        { args: [{ defaultAction: 'SCMP_ACT_LOG', syscalls: [] }, 'anything'], expected: 'log' },
        { args: [{ defaultAction: 'SCMP_ACT_TRAP' }, 'read'], expected: 'deny' },
      ],
      solution: `function seccompDecision(profile, syscall) {
  if (!profile) return 'allow';
  const rule = (profile.syscalls || []).find((item) => item.names.includes(syscall));
  const action = rule ? rule.action : profile.defaultAction;
  if (action === 'SCMP_ACT_ALLOW') return 'allow';
  if (action === 'SCMP_ACT_LOG') return 'log';
  return 'deny';
}`,
    }),
    challenge({
      id: 'cert-terraform-plan-summary', title: t('Resumo de um plano Terraform', 'Terraform plan summary'),
      prompt: t(
        `Implemente \`terraformPlanSummary(changes)\`. Cada item é \`{ address, actions }\` com \`actions\` como no JSON do plano.

- \`['create']\` conta em \`add\`; \`['update']\` em \`change\`; \`['delete']\` em \`destroy\`.
- \`['delete','create']\` ou \`['create','delete']\` é uma **substituição**: conta 1 em \`add\` **e** 1 em \`destroy\`, e o endereço entra em \`replaced\`.
- \`['no-op']\` e \`['read']\` são ignorados.
- Retorne \`{ add, change, destroy, replaced }\`; \`replaced\` mantém a ordem de entrada.`,
        `Implement \`terraformPlanSummary(changes)\`. Each item is \`{ address, actions }\` with \`actions\` as in the plan JSON.

- \`['create']\` counts in \`add\`; \`['update']\` in \`change\`; \`['delete']\` in \`destroy\`.
- \`['delete','create']\` or \`['create','delete']\` is a **replacement**: it counts 1 in \`add\` **and** 1 in \`destroy\`, and the address goes into \`replaced\`.
- \`['no-op']\` and \`['read']\` are ignored.
- Return \`{ add, change, destroy, replaced }\`; \`replaced\` keeps input order.`),
      functionName: 'terraformPlanSummary', params: 'changes: object[]', returns: 'object',
      cases: [
        { args: [[{ address: 'aws_s3_bucket.a', actions: ['create'] }, { address: 'aws_instance.b', actions: ['update'] }, { address: 'aws_sg.c', actions: ['delete'] }]], expected: { add: 1, change: 1, destroy: 1, replaced: [] } },
        { args: [[{ address: 'aws_instance.web', actions: ['delete', 'create'] }]], expected: { add: 1, change: 0, destroy: 1, replaced: ['aws_instance.web'] } },
        { args: [[{ address: 'aws_db.x', actions: ['create', 'delete'] }, { address: 'aws_db.y', actions: ['delete', 'create'] }]], expected: { add: 2, change: 0, destroy: 2, replaced: ['aws_db.x', 'aws_db.y'] } },
        { args: [[{ address: 'a', actions: ['no-op'] }, { address: 'b', actions: ['read'] }]], expected: { add: 0, change: 0, destroy: 0, replaced: [] } },
        { args: [[]], expected: { add: 0, change: 0, destroy: 0, replaced: [] } },
        { args: [[{ address: 'm.a', actions: ['create'] }, { address: 'm.b', actions: ['create'] }, { address: 'm.c', actions: ['delete', 'create'] }, { address: 'm.d', actions: ['update'] }]], expected: { add: 3, change: 1, destroy: 1, replaced: ['m.c'] } },
      ],
      solution: `function terraformPlanSummary(changes) {
  const summary = { add: 0, change: 0, destroy: 0, replaced: [] };
  for (const item of changes) {
    const actions = item.actions;
    const hasCreate = actions.includes('create');
    const hasDelete = actions.includes('delete');
    if (hasCreate && hasDelete) {
      summary.add += 1;
      summary.destroy += 1;
      summary.replaced.push(item.address);
    } else if (hasCreate) summary.add += 1;
    else if (hasDelete) summary.destroy += 1;
    else if (actions.includes('update')) summary.change += 1;
  }
  return summary;
}`,
    }),
    challenge({
      id: 'cert-pipeline-order', title: t('Ordem de estágios de pipeline', 'Pipeline stage order'),
      prompt: t(
        `Implemente \`pipelineOrder(stages)\`. Cada estágio é \`{ name, needs }\` (nomes dos estágios de que depende, como \`dependsOn\`).

- Retorne a lista de nomes em ordem de execução válida (ordenação topológica).
- Entre estágios prontos, escolha sempre o **primeiro na ordem de entrada** (resultado determinístico).
- Retorne \`null\` se houver **ciclo** ou dependência de um estágio que não existe.`,
        `Implement \`pipelineOrder(stages)\`. Each stage is \`{ name, needs }\` (names of the stages it depends on, like \`dependsOn\`).

- Return the list of names in a valid execution order (topological sort).
- Among ready stages, always pick the **first in input order** (deterministic result).
- Return \`null\` if there is a **cycle** or a dependency on a stage that does not exist.`),
      functionName: 'pipelineOrder', params: 'stages: object[]', returns: 'string[] | null',
      cases: [
        { args: [[{ name: 'build', needs: [] }, { name: 'test', needs: ['build'] }, { name: 'deploy', needs: ['test'] }]], expected: ['build', 'test', 'deploy'] },
        { args: [[{ name: 'deploy', needs: ['test', 'scan'] }, { name: 'test', needs: ['build'] }, { name: 'scan', needs: ['build'] }, { name: 'build', needs: [] }]], expected: ['build', 'test', 'scan', 'deploy'] },
        { args: [[{ name: 'a', needs: ['b'] }, { name: 'b', needs: ['a'] }]], expected: null },
        { args: [[{ name: 'a', needs: ['ghost'] }]], expected: null },
        { args: [[]], expected: [] },
        { args: [[{ name: 'a', needs: ['a'] }]], expected: null },
        { args: [[{ name: 'x', needs: [] }, { name: 'y', needs: [] }, { name: 'z', needs: ['y'] }]], expected: ['x', 'y', 'z'] },
        { args: [[{ name: 'lint', needs: [] }, { name: 'c', needs: ['d'] }, { name: 'd', needs: ['c'] }]], expected: null },
      ],
      solution: `function pipelineOrder(stages) {
  const names = new Set(stages.map((stage) => stage.name));
  for (const stage of stages) {
    if (stage.needs.some((need) => !names.has(need))) return null;
  }
  const done = new Set();
  const order = [];
  while (order.length < stages.length) {
    const next = stages.find((stage) => !done.has(stage.name) && stage.needs.every((need) => done.has(need)));
    if (!next) return null;
    done.add(next.name);
    order.push(next.name);
  }
  return order;
}`,
    }),
  ],
  projects: [], designProblems: ['zero-trust-k8s-platform', 'secure-cicd-platform'],
};
