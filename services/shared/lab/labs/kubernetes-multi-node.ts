import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const K = 'k3s kubectl';
const S = `${K} -n shop`;
const apply = (yaml: string) => `cat <<'YAML' | ${K} apply -f -\n${yaml}\nYAML`;
const join = (name: string) => `setsid k3s agent --server https://10.10.1.10:6443 --token lab-token </dev/null >/var/log/k3s-agent.log 2>&1 &`.replace('k3s agent', `k3s agent --node-name ${name}`);
const nodeReady = (node: string) => `${K} get node ${node} -o jsonpath='{.status.conditions[?(@.type=="Ready")].status}'`;
/** Node names of the running pods of an app, one per line. */
const podNodes = (app: string) => `${S} get pods -l app=${app} --field-selector status.phase=Running -o jsonpath='{range .items[*]}{.spec.nodeName}{"\\n"}{end}'`;
/** The test harness gives every command 30 s: long waits are several short steps that never fail on their own. */
const patiently = (run: string) => Array.from({ length: 5 }, () => ({ node: 'cp', run: `${run} || true` }));
const waitReady = (node: string) => `i=0; until [ "$(${nodeReady(node)} 2>/dev/null)" = True ]; do i=$((i+1)); [ $i -lt 8 ] || exit 1; sleep 3; done`;

const WEB = `apiVersion: apps/v1
kind: Deployment
metadata: { name: web, namespace: shop }
spec:
  replicas: 4
  selector: { matchLabels: { app: web } }
  template:
    metadata: { labels: { app: web } }
    spec:
      terminationGracePeriodSeconds: 2
      topologySpreadConstraints:
        - { maxSkew: 1, topologyKey: kubernetes.io/hostname, whenUnsatisfiable: ScheduleAnyway, labelSelector: { matchLabels: { app: web } } }
      containers:
        - name: web
          image: busybox:lab
          command: ["sh", "-c", "hostname > /tmp/index.html; exec httpd -f -p 80 -h /tmp"]
---
apiVersion: v1
kind: Service
metadata: { name: web, namespace: shop }
spec:
  selector: { app: web }
  ports: [{ port: 80 }]`;
const DB = `apiVersion: apps/v1
kind: Deployment
metadata: { name: db, namespace: shop }
spec:
  replicas: 2
  selector: { matchLabels: { app: db } }
  template:
    metadata: { labels: { app: db } }
    spec:
      terminationGracePeriodSeconds: 2
      nodeSelector: { disk: ssd }
      containers:
        - name: db
          image: busybox:lab
          command: ["sh", "-c", "exec httpd -f -p 5432 -h /tmp"]`;

export const kubernetesMultiNode: LabDefinition = {
  slug: 'kubernetes-multi-node',
  version: 1,
  category: 'devsecops',
  difficulty: 'advanced',
  minutes: 60,
  driver: 'qemu',
  title: t('Kubernetes multi-nó: junte, distribua e esvazie nós', 'Multi-node Kubernetes: join, spread and drain nodes'),
  summary: t(
    'Um control plane e dois workers soltos. Junte os nós ao cluster, distribua o trabalho entre eles, confirme a rede entre nós, fixe um banco em um nó específico e esvazie um nó para manutenção.',
    'A control plane and two loose workers. Join the nodes to the cluster, spread the work between them, confirm the network between nodes, pin a database to a specific node and drain a node for maintenance.',
  ),
  objectives: [
    t('Juntar workers a um cluster com URL do servidor e token', 'Join workers to a cluster with the server URL and a token'),
    t('Manter cargas fora do control plane com um taint', 'Keep workloads off the control plane with a taint'),
    t('Verificar a comunicação pod a pod entre nós diferentes', 'Verify pod-to-pod communication across different nodes'),
    t('Fixar pods em nós com label e nodeSelector', 'Pin pods to nodes with a label and a nodeSelector'),
    t('Fazer cordon e drain de um nó sem derrubar o serviço', 'Cordon and drain a node without taking the service down'),
  ],
  prerequisites: [t('Kubernetes básico (lab "Kubernetes: consertar, publicar e endurecer")', 'Basic Kubernetes (the "Kubernetes: fix, expose and harden" lab)')],
  skills: ['container-k8s-security', 'scalability-lb'],
  networks: [{ id: 'cluster', cidr: '10.10.1.0/24' }],
  nodes: [
    {
      name: 'cp',
      role: t('Control plane do cluster (10.10.1.10)', 'Cluster control plane (10.10.1.10)'),
      ramMb: 3072,
      interfaces: [{ network: 'cluster', address: '10.10.1.10/24' }],
      setup: ['lab-k3s-node server cp', `${K} create namespace shop`],
    },
    {
      name: 'w1',
      role: t('Worker 1, ainda fora do cluster (10.10.1.11)', 'Worker 1, not in the cluster yet (10.10.1.11)'),
      ramMb: 1536,
      interfaces: [{ network: 'cluster', address: '10.10.1.11/24' }],
      setup: ['lab-k3s-node prepare w1'],
    },
    {
      name: 'w2',
      role: t('Worker 2, ainda fora do cluster (10.10.1.12)', 'Worker 2, not in the cluster yet (10.10.1.12)'),
      ramMb: 1536,
      interfaces: [{ network: 'cluster', address: '10.10.1.12/24' }],
      setup: ['lab-k3s-node prepare w2'],
    },
  ],
  missions: [
    {
      id: 'join',
      title: t('Junte os workers', 'Join the workers'),
      instructions: t(
        'O cluster tem só o **cp**. Os workers **w1** e **w2** já têm o k3s, mas não estão no cluster. Em cada um, inicie o agente apontando para o servidor `https://10.10.1.10:6443` com o token `lab-token`. O agente roda em primeiro plano: mande-o para o fundo e guarde o log.\n\nNo **cp**, confira com `k3s kubectl get nodes` até os dois ficarem `Ready` (leva alguns minutos).',
        'The cluster only has **cp**. Workers **w1** and **w2** have k3s but are not in the cluster. On each, start the agent pointing at the server `https://10.10.1.10:6443` with the token `lab-token`. The agent runs in the foreground: send it to the background and keep the log.\n\nOn **cp**, check with `k3s kubectl get nodes` until both are `Ready` (it takes a few minutes).',
      ),
      hints: [
        t('`k3s agent --server <url> --token <token>`; com `setsid … &` e `>/var/log/k3s-agent.log 2>&1` ele sobrevive ao terminal.', '`k3s agent --server <url> --token <token>`; with `setsid … &` and `>/var/log/k3s-agent.log 2>&1` it outlives the terminal.'),
        t('Se um nó não aparece, leia `/var/log/k3s-agent.log` no worker: erros de token ou de rede aparecem ali.', 'If a node does not show up, read `/var/log/k3s-agent.log` on the worker: token or network errors show up there.'),
      ],
      checks: [
        { kind: 'exec', id: 'w1-ready', title: t('w1 entrou e está Ready', 'w1 joined and is Ready'), failure: t('O nó w1 não existe no cluster ou não está Ready.', 'Node w1 is not in the cluster or is not Ready.'), weight: 15, node: 'cp', run: nodeReady('w1'), outputMatches: '^True$' },
        { kind: 'exec', id: 'w2-ready', title: t('w2 entrou e está Ready', 'w2 joined and is Ready'), failure: t('O nó w2 não existe no cluster ou não está Ready.', 'Node w2 is not in the cluster or is not Ready.'), weight: 15, node: 'cp', run: nodeReady('w2'), outputMatches: '^True$' },
      ],
      solution: [
        { node: 'w1', run: join('w1') },
        { node: 'w2', run: join('w2') },
        ...patiently(`${waitReady('w1')} && ${waitReady('w2')}`),
      ],
    },
    {
      id: 'spread',
      title: t('Distribua a aplicação pelos workers', 'Spread the application across the workers'),
      instructions: t(
        'O control plane não deve rodar cargas de trabalho. Aplique um taint `node-role.kubernetes.io/control-plane:NoSchedule` no **cp** e crie, no namespace `shop`, o Deployment `web` com **4 réplicas** (imagem `busybox:lab`, servindo HTTP na porta 80 o próprio hostname do pod) e um Service `web` na porta 80. Os pods devem ficar nos **dois** workers.',
        'The control plane must not run workloads. Put a `node-role.kubernetes.io/control-plane:NoSchedule` taint on **cp** and create, in the `shop` namespace, the `web` Deployment with **4 replicas** (image `busybox:lab`, serving its own pod hostname over HTTP on port 80) and a `web` Service on port 80. The pods must land on **both** workers.',
      ),
      hints: [
        t('`kubectl taint nodes cp node-role.kubernetes.io/control-plane=:NoSchedule`.', '`kubectl taint nodes cp node-role.kubernetes.io/control-plane=:NoSchedule`.'),
        t('O comando do container pode ser `sh -c "hostname > /tmp/index.html; exec httpd -f -p 80 -h /tmp"`.', 'The container command can be `sh -c "hostname > /tmp/index.html; exec httpd -f -p 80 -h /tmp"`.'),
        t('`kubectl -n shop get pods -o wide` mostra em qual nó cada pod está.', '`kubectl -n shop get pods -o wide` shows which node each pod is on.'),
        t('Nada garante a distribuição: se um worker estava atrasado, o scheduler pode lotar o outro. `topologySpreadConstraints` com `topologyKey: kubernetes.io/hostname` pede o espalhamento explicitamente.', 'Nothing guarantees the spread: if a worker was late, the scheduler may fill the other. `topologySpreadConstraints` with `topologyKey: kubernetes.io/hostname` asks for it explicitly.'),
      ],
      checks: [
        { kind: 'exec', id: 'cp-tainted', title: t('O cp tem o taint de control plane', 'cp carries the control-plane taint'), failure: t('O nó cp não tem o taint node-role.kubernetes.io/control-plane com efeito NoSchedule.', 'Node cp has no node-role.kubernetes.io/control-plane taint with the NoSchedule effect.'), weight: 8, node: 'cp', run: `${K} get node cp -o jsonpath='{range .spec.taints[*]}{.key}{"|"}{.effect}{"\\n"}{end}'`, outputMatches: '^node-role\\.kubernetes\\.io/control-plane\\|NoSchedule$' },
        { kind: 'exec', id: 'web-available', title: t('web com 4 réplicas disponíveis', 'web with 4 available replicas'), failure: t('O Deployment web não tem 4 réplicas disponíveis.', 'The web Deployment does not have 4 available replicas.'), weight: 10, node: 'cp', run: `${S} get deploy web -o jsonpath='{.status.availableReplicas}'`, outputMatches: '^4$' },
        { kind: 'exec', id: 'web-on-both', title: t('Há pods de web em w1 e em w2, e nenhum no cp', 'There are web pods on w1 and w2, and none on cp'), failure: t('Os pods de web não estão distribuídos só entre w1 e w2.', 'The web pods are not spread over w1 and w2 only.'), weight: 15, node: 'cp', run: `${podNodes('web')} | sort -u | tr '\\n' ' '`, outputMatches: '^w1 w2 $' },
      ],
      solution: [{ node: 'cp', run: `${K} taint nodes cp node-role.kubernetes.io/control-plane=:NoSchedule && ${apply(WEB)}` }, ...patiently(`${S} rollout status deploy/web --timeout=24s`)],
    },
    {
      id: 'cross-node',
      title: t('Comprove a rede entre nós', 'Prove the network between nodes'),
      instructions: t(
        'Um Service só vale a pena se um pod em um nó alcança pods em outros. De um pod de `web` que roda em **w1**, chame várias vezes `http://web/` e confirme que respostas vêm de pods que rodam em **w2** (cada resposta é o hostname do pod).\n\nA rede entre os nós é um túnel VXLAN do flannel: veja a interface com `ip -d link show flannel.1` em um worker.',
        'A Service is only worth it if a pod on one node reaches pods on others. From a `web` pod running on **w1**, call `http://web/` several times and confirm that answers come from pods running on **w2** (each answer is the pod hostname).\n\nThe network between nodes is a flannel VXLAN tunnel: see the interface with `ip -d link show flannel.1` on a worker.',
      ),
      hints: [
        t('`kubectl -n shop exec <pod> -- wget -qO- -T 3 http://web/` em um laço de 10 vezes; compare com `get pods -o wide`.', '`kubectl -n shop exec <pod> -- wget -qO- -T 3 http://web/` in a loop of 10; compare with `get pods -o wide`.'),
        t('O tráfego entre nós aparece na rede como UDP 8472 (VXLAN): `tcpdump -ni eth0 udp port 8472`.', 'Traffic between nodes shows on the network as UDP 8472 (VXLAN): `tcpdump -ni eth0 udp port 8472`.'),
      ],
      checks: [
        { kind: 'exec', id: 'vxlan-up', title: t('O túnel flannel existe em w1 e w2', 'The flannel tunnel exists on w1 and w2'), failure: t('A interface flannel.1 não existe em um dos workers.', 'The flannel.1 interface does not exist on one of the workers.'), weight: 5, node: 'w1', run: 'ip -d link show flannel.1', outputMatches: 'vxlan' },
        {
          kind: 'exec', id: 'reaches-other-node', title: t('Um pod de w1 é atendido por pods de w2', 'A pod on w1 is answered by pods on w2'), failure: t('Chamando http://web/ de um pod em w1, nenhuma resposta veio de um pod em w2.', 'Calling http://web/ from a pod on w1, no answer came from a pod on w2.'), weight: 20, node: 'cp',
          run: `src=$(${S} get pods -l app=web --field-selector spec.nodeName=w1 -o jsonpath='{.items[0].metadata.name}'); other=$(${S} get pods -l app=web --field-selector spec.nodeName=w2 -o jsonpath='{.items[*].metadata.name}'); [ -n "$src" ] && [ -n "$other" ] || exit 1; out=$(for i in 1 2 3 4 5 6 7 8 9 10; do ${S} exec $src -- wget -qO- -T 3 http://web/; done); for p in $other; do echo "$out" | grep -q "$p" && exit 0; done; exit 1`,
        },
      ],
      solution: [{ node: 'cp', run: `src=$(${S} get pods -l app=web --field-selector spec.nodeName=w1 -o jsonpath='{.items[0].metadata.name}'); for i in 1 2 3 4 5 6; do ${S} exec $src -- wget -qO- -T 3 http://web/; done` }],
    },
    {
      id: 'pin-db',
      title: t('Fixe o banco no nó de disco rápido', 'Pin the database to the fast-disk node'),
      instructions: t(
        'O **w2** tem SSD. Dê a ele o label `disk=ssd` e crie o Deployment `db` (2 réplicas, imagem `busybox:lab`, porta 5432) com um `nodeSelector` que o prenda a esse label. Nenhum pod de `db` pode rodar em **w1**.',
        '**w2** has an SSD. Give it the label `disk=ssd` and create the `db` Deployment (2 replicas, image `busybox:lab`, port 5432) with a `nodeSelector` that ties it to that label. No `db` pod may run on **w1**.',
      ),
      hints: [
        t('`kubectl label node w2 disk=ssd` e `spec.template.spec.nodeSelector: { disk: ssd }`.', '`kubectl label node w2 disk=ssd` and `spec.template.spec.nodeSelector: { disk: ssd }`.'),
        t('Um pod com nodeSelector sem nó correspondente fica `Pending`: `kubectl describe pod` explica.', 'A pod with a nodeSelector and no matching node stays `Pending`: `kubectl describe pod` explains.'),
      ],
      checks: [
        { kind: 'exec', id: 'w2-label', title: t('w2 tem o label disk=ssd', 'w2 has the label disk=ssd'), failure: t('O nó w2 não tem o label disk=ssd.', 'Node w2 does not have the label disk=ssd.'), weight: 5, node: 'cp', run: `${K} get node w2 -o jsonpath='{.metadata.labels.disk}'`, outputMatches: '^ssd$' },
        { kind: 'exec', id: 'db-pinned', title: t('db roda só em w2', 'db runs on w2 only'), failure: t('Os pods de db não estão (todos) em w2 com 2 réplicas disponíveis.', 'The db pods are not (all) on w2 with 2 available replicas.'), weight: 15, node: 'cp', run: `${S} get deploy db -o jsonpath='{.status.availableReplicas}' | grep -q '^2$' && [ "$(${podNodes('db')} | sort -u | tr '\\n' ' ')" = 'w2 ' ]` },
      ],
      solution: [{ node: 'cp', run: `${K} label node w2 disk=ssd --overwrite && ${apply(DB)}` }, ...patiently(`${S} rollout status deploy/db --timeout=24s`)],
    },
    {
      id: 'drain',
      title: t('Manutenção do w1: esvazie, volte e rebalanceie', 'Maintenance on w1: drain, return and rebalance'),
      instructions: t(
        'O **w1** precisa de manutenção. Faça o ciclo completo sem derrubar o `web`:\n\n1. **esvazie** o w1 (cordon + evicção dos pods; o `web` segue com 4 réplicas, todas no **w2**);\n2. com a manutenção feita, **devolva** o w1 ao agendamento (uncordon);\n3. perceba que os pods **não voltam sozinhos**: o w1 está de volta, mas vazio. Reinicie o rollout do `web` para as réplicas se espalharem de novo pelos dois workers.\n\nNo fim, o `web` tem 4 réplicas disponíveis em **w1 e w2** e o w1 aceita pods.',
        '**w1** needs maintenance. Run the whole cycle without taking `web` down:\n\n1. **drain** w1 (cordon + evict the pods; `web` keeps 4 replicas, all on **w2**);\n2. with the maintenance done, **return** w1 to scheduling (uncordon);\n3. notice that the pods **do not come back on their own**: w1 is back but empty. Restart the `web` rollout so the replicas spread over both workers again.\n\nAt the end `web` has 4 available replicas on **w1 and w2** and w1 accepts pods.',
      ),
      hints: [
        t('`kubectl drain w1 --ignore-daemonsets` faz o cordon e a evicção em um passo; `kubectl uncordon w1` desfaz o cordon.', '`kubectl drain w1 --ignore-daemonsets` does the cordon and the eviction in one step; `kubectl uncordon w1` undoes the cordon.'),
        t('Se o drain demorar ~30 s por pod, é o período de graça: o httpd, como PID 1, ignora o SIGTERM e só cai no SIGKILL. `terminationGracePeriodSeconds` no pod encurta isso.', 'If the drain takes ~30 s per pod, that is the grace period: httpd, as PID 1, ignores SIGTERM and only dies on SIGKILL. `terminationGracePeriodSeconds` on the pod shortens it.'),
        t('`kubectl -n shop rollout restart deploy/web` recria os pods, e o scheduler os distribui de novo.', '`kubectl -n shop rollout restart deploy/web` recreates the pods and the scheduler spreads them again.'),
      ],
      checks: [
        { kind: 'exec', id: 'w1-cycle', title: t('O w1 foi esvaziado e já aceita pods de novo', 'w1 was drained and accepts pods again'), failure: t('Não há sinal de pods do web evictados do w1 antes do restart (o drain), ou o w1 ainda está isolado.', 'There is no sign of web pods evicted from w1 before the restart (the drain), or w1 is still cordoned.'), weight: 15, node: 'cp', run: `[ "$(${K} get node w1 -o jsonpath='{.spec.unschedulable}')" != true ] && [ "$(${S} get events --field-selector reason=Killing -o jsonpath='{range .items[*]}{.involvedObject.name}{"\\n"}{end}' | grep -c '^web-')" -gt 4 ]` },
        { kind: 'exec', id: 'web-rebalanced', title: t('web: 4 réplicas disponíveis em w1 e w2', 'web: 4 available replicas on w1 and w2'), failure: t('O web não tem 4 réplicas disponíveis distribuídas entre w1 e w2: falta o rollout restart depois do uncordon?', 'web does not have 4 available replicas spread over w1 and w2: is the rollout restart after the uncordon missing?'), weight: 10, node: 'cp', run: `${S} get deploy web -o jsonpath='{.status.availableReplicas}' | grep -q '^4$' && [ "$(${podNodes('web')} | sort -u | tr '\n' ' ')" = 'w1 w2 ' ]` },
      ],
      solution: [
        { node: 'cp', run: `${K} drain w1 --ignore-daemonsets --delete-emptydir-data --timeout=25s || true` },
        ...patiently(`${S} rollout status deploy/web --timeout=24s`),
        { node: 'cp', run: `${K} uncordon w1 && ${S} rollout restart deploy/web` },
        ...patiently(`${S} rollout status deploy/web --timeout=24s`),
      ],
    },
  ],
};
