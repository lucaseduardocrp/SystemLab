import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const K = 'k3s kubectl';
const CONFIG = '/root/.kube/config';
/** kubectl on the east machine, aimed at one of the clusters through the student's own kubeconfig. */
const on = (context: string, args: string) => `${K} --kubeconfig ${CONFIG} --context ${context} ${args}`;
const apply = (yaml: string, context: string) => `cat <<'YAML' | ${on(context, 'apply -f -')}\n${yaml}\nYAML`;

const hello = (region: string) => `apiVersion: apps/v1
kind: Deployment
metadata: { name: hello, namespace: shop }
spec:
  replicas: 1
  selector: { matchLabels: { app: hello } }
  template:
    metadata: { labels: { app: hello } }
    spec:
      containers:
        - name: hello
          image: busybox:lab
          command: ["sh", "-c", "echo hello-${region} > /tmp/index.html; exec httpd -f -p 80 -h /tmp"]
---
apiVersion: v1
kind: Service
metadata: { name: hello, namespace: shop }
spec:
  type: NodePort
  selector: { app: hello }
  ports: [{ port: 80, nodePort: 30080 }]`;
const BRIDGE = `apiVersion: v1
kind: Service
metadata: { name: hello-west, namespace: shop }
spec:
  ports: [{ port: 80 }]
---
apiVersion: v1
kind: Endpoints
metadata: { name: hello-west, namespace: shop }
subsets:
  - addresses: [{ ip: 10.10.2.20 }]
    ports: [{ port: 30080 }]`;

export const kubernetesMultiCluster: LabDefinition = {
  slug: 'kubernetes-multi-cluster',
  version: 1,
  category: 'devsecops',
  difficulty: 'advanced',
  minutes: 50,
  driver: 'qemu',
  title: t('Kubernetes multi-cluster: contextos e comunicação entre clusters', 'Multi-cluster Kubernetes: contexts and communication between clusters'),
  summary: t(
    'Dois clusters independentes, east e west. Una os acessos em um kubeconfig com dois contextos, publique a mesma aplicação em cada região e faça os pods de um cluster chamarem o outro.',
    'Two independent clusters, east and west. Merge the access into one kubeconfig with two contexts, publish the same application in each region and make the pods of one cluster call the other.',
  ),
  objectives: [
    t('Montar um kubeconfig com vários clusters, usuários e contextos', 'Build a kubeconfig with several clusters, users and contexts'),
    t('Operar dois clusters da mesma máquina escolhendo o contexto', 'Operate two clusters from the same machine by choosing the context'),
    t('Expor um serviço de um cluster por NodePort', 'Expose a service of one cluster through a NodePort'),
    t('Dar a um cluster um nome de serviço para o outro (Service sem seletor + Endpoints)', 'Give one cluster a service name for the other (selector-less Service + Endpoints)'),
  ],
  prerequisites: [t('Kubernetes básico (Deployments e Services)', 'Basic Kubernetes (Deployments and Services)')],
  skills: ['container-k8s-security', 'system-architecture'],
  networks: [{ id: 'backbone', cidr: '10.10.2.0/24' }],
  nodes: [
    {
      name: 'east',
      role: t('Cluster east, de onde você opera os dois (10.10.2.10)', 'East cluster, from where you operate both (10.10.2.10)'),
      ramMb: 3072,
      interfaces: [{ network: 'backbone', address: '10.10.2.10/24' }],
      setup: ['lab-k3s-node server east', `${K} create namespace shop`],
    },
    {
      name: 'west',
      role: t('Cluster west, um cluster à parte (10.10.2.20)', 'West cluster, a separate cluster (10.10.2.20)'),
      ramMb: 3072,
      interfaces: [{ network: 'backbone', address: '10.10.2.20/24' }],
      setup: ['lab-k3s-node server west', `${K} create namespace shop`],
    },
  ],
  missions: [
    {
      id: 'contexts',
      title: t('Um kubeconfig, dois clusters', 'One kubeconfig, two clusters'),
      instructions: t(
        'Cada cluster tem o seu kubeconfig em `/etc/rancher/k3s/k3s.yaml`, e nos dois os nomes de cluster, usuário e contexto são `default`. No **east**, monte `/root/.kube/config` com **dois contextos**, `east` e `west`:\n\n- traga o kubeconfig do **west** para o east (por exemplo com `nc`);\n- renomeie `default` em cada cópia e, na do west, troque `127.0.0.1` pelo endereço do west (`10.10.2.20`);\n- una os arquivos com `KUBECONFIG=a:b kubectl config view --flatten`.\n\nDepois, `k3s kubectl --kubeconfig /root/.kube/config --context west get nodes` deve listar o nó do west.',
        'Each cluster has its own kubeconfig at `/etc/rancher/k3s/k3s.yaml`, and on both the cluster, user and context names are `default`. On **east**, build `/root/.kube/config` with **two contexts**, `east` and `west`:\n\n- bring the **west** kubeconfig over to east (for example with `nc`);\n- rename `default` in each copy and, in the west one, replace `127.0.0.1` with the west address (`10.10.2.20`);\n- merge the files with `KUBECONFIG=a:b kubectl config view --flatten`.\n\nAfterwards, `k3s kubectl --kubeconfig /root/.kube/config --context west get nodes` must list the west node.',
      ),
      hints: [
        t('No west: `nc -l -p 9000 < /etc/rancher/k3s/k3s.yaml`. No east: `nc -w 5 10.10.2.20 9000 > west.yaml`.', 'On west: `nc -l -p 9000 < /etc/rancher/k3s/k3s.yaml`. On east: `nc -w 5 10.10.2.20 9000 > west.yaml`.'),
        t('`sed -i "s/default/west/g"` renomeia cluster, usuário e contexto de uma vez.', '`sed -i "s/default/west/g"` renames the cluster, user and context at once.'),
        t('O kubeconfig tem credenciais de administrador: deixe o arquivo final em modo 600.', 'The kubeconfig holds admin credentials: leave the final file at mode 600.'),
      ],
      checks: [
        { kind: 'exec', id: 'ctx-east', title: t('O contexto east leva ao cluster east', 'The east context leads to the east cluster'), failure: t('Com --context east, o kubectl não lista o nó east.', 'With --context east, kubectl does not list the east node.'), weight: 10, node: 'east', run: on('east', 'get nodes -o name'), outputMatches: '^node/east$' },
        { kind: 'exec', id: 'ctx-west', title: t('O contexto west leva ao cluster west', 'The west context leads to the west cluster'), failure: t('Com --context west, o kubectl não lista o nó west.', 'With --context west, kubectl does not list the west node.'), weight: 20, node: 'east', run: on('west', 'get nodes -o name'), outputMatches: '^node/west$' },
        { kind: 'exec', id: 'config-private', title: t('O kubeconfig está em modo 600', 'The kubeconfig is at mode 600'), failure: t('/root/.kube/config não existe ou tem permissões abertas demais.', '/root/.kube/config is missing or too open.'), weight: 5, node: 'east', run: `test "$(stat -c %a ${CONFIG})" = 600` },
      ],
      solution: [
        { node: 'west', run: "setsid sh -c 'nc -l -p 9000 < /etc/rancher/k3s/k3s.yaml' </dev/null >/dev/null 2>&1 & sleep 1" },
        { node: 'east', run: `mkdir -p /root/.kube; nc -w 5 10.10.2.20 9000 > /root/west.yaml || true; test -s /root/west.yaml && sed 's/default/west/g; s#127.0.0.1#10.10.2.20#' /root/west.yaml > /root/west-ctx.yaml && sed 's/default/east/g' /etc/rancher/k3s/k3s.yaml > /root/east-ctx.yaml && KUBECONFIG=/root/east-ctx.yaml:/root/west-ctx.yaml ${K} config view --flatten > ${CONFIG} && chmod 600 ${CONFIG} && rm -f /root/west.yaml /root/west-ctx.yaml /root/east-ctx.yaml` },
      ],
    },
    {
      id: 'regions',
      title: t('A mesma aplicação em cada região', 'The same application in each region'),
      instructions: t(
        'No namespace `shop` dos **dois** clusters, crie o Deployment `hello` (uma réplica, imagem `busybox:lab`, HTTP na porta 80) que responde `hello-east` no east e `hello-west` no west, e um Service `hello` do tipo **NodePort** com a porta `30080`.\n\nDo east, a página de cada cluster deve abrir pelo endereço do próprio nó: `http://10.10.2.10:30080/` e `http://10.10.2.20:30080/`. Use sempre `--context` para não criar no cluster errado.',
        'In the `shop` namespace of **both** clusters, create the `hello` Deployment (one replica, image `busybox:lab`, HTTP on port 80) that answers `hello-east` on east and `hello-west` on west, and a `hello` Service of type **NodePort** on port `30080`.\n\nFrom east, each cluster\'s page must open at its own node address: `http://10.10.2.10:30080/` and `http://10.10.2.20:30080/`. Always use `--context` so you do not create things in the wrong cluster.',
      ),
      hints: [
        t('Um Service pode fixar o NodePort: `ports: [{ port: 80, nodePort: 30080 }]`.', 'A Service can pin the NodePort: `ports: [{ port: 80, nodePort: 30080 }]`.'),
        t('`kubectl config current-context` e o `--context` evitam o clássico "apliquei no cluster errado".', '`kubectl config current-context` and `--context` prevent the classic "I applied it to the wrong cluster".'),
      ],
      checks: [
        { kind: 'exec', id: 'page-east', title: t('east responde hello-east na 30080', 'east answers hello-east on 30080'), failure: t('http://10.10.2.10:30080/ não devolveu hello-east.', 'http://10.10.2.10:30080/ did not return hello-east.'), weight: 15, node: 'east', run: 'wget -qO- -T 5 http://10.10.2.10:30080/', outputMatches: '^hello-east$' },
        { kind: 'exec', id: 'page-west', title: t('west responde hello-west na 30080', 'west answers hello-west on 30080'), failure: t('http://10.10.2.20:30080/ não devolveu hello-west (confira se criou no cluster certo).', 'http://10.10.2.20:30080/ did not return hello-west (check you created it in the right cluster).'), weight: 20, node: 'east', run: 'wget -qO- -T 5 http://10.10.2.20:30080/', outputMatches: '^hello-west$' },
      ],
      solution: [{ node: 'east', run: `${apply(hello('east'), 'east')}\n${apply(hello('west'), 'west')}\n${on('east', '-n shop rollout status deploy/hello --timeout=120s')}\n${on('west', '-n shop rollout status deploy/hello --timeout=120s')}\nsleep 5` }],
    },
    {
      id: 'bridge',
      title: t('O east chama o west pelo nome', 'East calls west by name'),
      instructions: t(
        'Um pod do **east** deve chamar o `hello` do **west** como se fosse um serviço local: `http://hello-west/`. Como o west está em outro cluster, o DNS do east não o conhece. No **east**, crie no namespace `shop` um **Service sem seletor** `hello-west` (porta 80) e um objeto **Endpoints** de mesmo nome apontando para `10.10.2.20:30080`.\n\nTeste de dentro de um pod: `kubectl -n shop exec deploy/hello -- wget -qO- http://hello-west/`.',
        'A pod on **east** must call **west**\'s `hello` as if it were a local service: `http://hello-west/`. Because west is in another cluster, east\'s DNS does not know it. On **east**, create in the `shop` namespace a **selector-less Service** `hello-west` (port 80) and an **Endpoints** object of the same name pointing at `10.10.2.20:30080`.\n\nTest from inside a pod: `kubectl -n shop exec deploy/hello -- wget -qO- http://hello-west/`.',
      ),
      hints: [
        t('Sem `selector`, o Kubernetes não cria Endpoints sozinho: você os escreve, com o mesmo nome do Service.', 'Without a `selector`, Kubernetes does not create Endpoints on its own: you write them, with the same name as the Service.'),
        t('A porta do Service (80) e a do Endpoints (30080) podem ser diferentes: é o NodePort do west.', 'The Service port (80) and the Endpoints port (30080) may differ: it is west\'s NodePort.'),
      ],
      checks: [
        { kind: 'exec', id: 'bridge-endpoints', title: t('Os Endpoints apontam para 10.10.2.20:30080', 'The Endpoints point at 10.10.2.20:30080'), failure: t('No east, o Endpoints hello-west não aponta para 10.10.2.20:30080.', 'On east, the hello-west Endpoints do not point at 10.10.2.20:30080.'), weight: 10, node: 'east', run: on('east', "-n shop get endpoints hello-west -o jsonpath='{.subsets[0].addresses[0].ip}:{.subsets[0].ports[0].port}'"), outputMatches: '^10\\.10\\.2\\.20:30080$' },
        { kind: 'exec', id: 'east-calls-west', title: t('Um pod do east chama hello-west', 'An east pod calls hello-west'), failure: t('De um pod do east, http://hello-west/ não devolveu hello-west.', 'From an east pod, http://hello-west/ did not return hello-west.'), weight: 25, node: 'east', run: on('east', '-n shop exec deploy/hello -- wget -qO- -T 5 http://hello-west/'), outputMatches: '^hello-west$' },
      ],
      solution: [{ node: 'east', run: `${apply(BRIDGE, 'east')}\nsleep 3` }],
    },
  ],
};
