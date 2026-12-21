import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const rolledOut = (name: string) => `k3s kubectl -n shop rollout status deploy/${name} --timeout=10s >/dev/null`;
const field = (name: string, path: string) => `${rolledOut(name)} && k3s kubectl -n shop get deploy ${name} -o jsonpath='{${path}}'`;

export const kubernetesBasics: LabDefinition = {
  slug: 'kubernetes-first-cluster',
  version: 1,
  category: 'devsecops',
  difficulty: 'intermediate',
  minutes: 45,
  driver: 'qemu',
  title: t('Kubernetes: consertar, publicar e endurecer', 'Kubernetes: fix, expose and harden'),
  summary: t('Um cluster k3s de verdade: corrija um deploy quebrado, publique um serviço e tire o root dos pods.', 'A real k3s cluster: fix a broken deployment, expose a service and take root away from the pods.'),
  objectives: [
    t('Diagnosticar um pod que não sobe', 'Diagnose a pod that does not start'),
    t('Criar um Deployment e um Service', 'Create a Deployment and a Service'),
    t('Restringir o contexto de segurança dos pods', 'Restrict the security context of pods'),
  ],
  prerequisites: [t('Containers e YAML', 'Containers and YAML')],
  skills: ['container-k8s-security'],
  networks: [{ id: 'cluster', cidr: '10.10.0.0/24' }],
  nodes: [{
    name: 'k3s',
    role: t('Nó do cluster (control plane e worker)', 'Cluster node (control plane and worker)'),
    ramMb: 3072,
    interfaces: [{ network: 'cluster', address: '10.10.0.10/24' }],
    setup: [
      'lab-k3s',
      'k3s kubectl create namespace shop',
      'k3s kubectl -n shop create deployment api --image=busybox:lbb -- httpd -f -p 8080 -h /etc',
    ],
  }],
  missions: [
    {
      id: 'fix',
      title: t('O deploy quebrado', 'The broken deployment'),
      instructions: t(
        'O deployment `api`, no namespace `shop`, não fica disponível. Descubra o motivo e corrija. Não há internet: a imagem disponível é `busybox:lab`.',
        'The `api` deployment, in the `shop` namespace, never becomes available. Find out why and fix it. There is no internet: the available image is `busybox:lab`.',
      ),
      hints: [t('`kubectl -n shop describe pod` mostra os eventos.', '`kubectl -n shop describe pod` shows the events.'), t('`kubectl set image` troca a imagem sem editar YAML.', '`kubectl set image` swaps the image without editing YAML.')],
      checks: [
        { kind: 'exec', id: 'api-available', title: t('api disponível', 'api available'), failure: t('O deployment api ainda não está disponível.', 'The api deployment is still not available.'), weight: 30, node: 'k3s', run: field('api', '.status.availableReplicas'), outputMatches: '^1$' },
      ],
      solution: [{ node: 'k3s', run: "k3s kubectl -n shop set image deploy/api '*=busybox:lab' && k3s kubectl -n shop rollout status deploy/api --timeout=25s" }],
    },
    {
      id: 'expose',
      title: t('Publique a loja', 'Expose the shop'),
      instructions: t(
        'Crie o deployment `web` com 2 réplicas em `shop`, servindo por HTTP uma página que contenha `shop-ok`, e um Service `web` na porta 80.',
        'Create a `web` deployment with 2 replicas in `shop`, serving over HTTP a page containing `shop-ok`, and a `web` Service on port 80.',
      ),
      hints: [t("O comando do container pode gerar a página: `sh -c 'echo shop-ok > /tmp/index.html; exec httpd -f -p 80 -h /tmp'`.", "The container command can write the page: `sh -c 'echo shop-ok > /tmp/index.html; exec httpd -f -p 80 -h /tmp'`."), t('`kubectl expose deployment web --port=80`', '`kubectl expose deployment web --port=80`')],
      checks: [
        { kind: 'exec', id: 'web-replicas', title: t('web com 2 réplicas prontas', 'web with 2 ready replicas'), failure: t('web não tem 2 réplicas disponíveis.', 'web does not have 2 available replicas.'), weight: 15, node: 'k3s', run: field('web', '.status.availableReplicas'), outputMatches: '^2$' },
        { kind: 'exec', id: 'web-service', title: t('O Service responde', 'The Service answers'), failure: t('O Service web não responde com shop-ok na porta 80.', 'The web Service does not answer with shop-ok on port 80.'), weight: 25, node: 'k3s', run: "wget -qO- -T 5 \"http://$(k3s kubectl -n shop get svc web -o jsonpath='{.spec.clusterIP}'):80/\"", outputMatches: 'shop-ok' },
      ],
      solution: [{ node: 'k3s', run: "k3s kubectl -n shop create deployment web --image=busybox:lab --replicas=2 -- sh -c 'echo shop-ok > /tmp/index.html; exec httpd -f -p 80 -h /tmp' && k3s kubectl -n shop rollout status deploy/web --timeout=25s && k3s kubectl -n shop expose deployment web --port=80 && sleep 3" }],
    },
    {
      id: 'harden',
      title: t('Sem root nos pods', 'No root in the pods'),
      instructions: t(
        'Faça os pods de `api` rodarem como usuário sem privilégios: defina `runAsNonRoot: true`, um `runAsUser` diferente de 0 e `allowPrivilegeEscalation: false`, mantendo o deployment disponível.',
        'Make the `api` pods run as an unprivileged user: set `runAsNonRoot: true`, a `runAsUser` other than 0 and `allowPrivilegeEscalation: false`, keeping the deployment available.',
      ),
      hints: [t('`kubectl -n shop edit deploy api` ou `kubectl patch`. Os campos ficam em `securityContext` do container.', '`kubectl -n shop edit deploy api` or `kubectl patch`. The fields go in the container `securityContext`.')],
      checks: [
        { kind: 'exec', id: 'api-non-root', title: t('api sem root e sem escalonamento', 'api without root or escalation'), failure: t('api não está disponível com runAsNonRoot, runAsUser e allowPrivilegeEscalation=false.', 'api is not available with runAsNonRoot, runAsUser and allowPrivilegeEscalation=false.'), weight: 30, node: 'k3s', run: field('api', '.spec.template.spec.containers[0].securityContext'), outputMatches: '"allowPrivilegeEscalation":false' },
        { kind: 'exec', id: 'api-user', title: t('Usuário definido', 'User set'), failure: t('Falta runAsNonRoot: true com um runAsUser diferente de 0.', 'runAsNonRoot: true with a runAsUser other than 0 is missing.'), weight: 10, node: 'k3s', run: `${rolledOut('api')} && k3s kubectl -n shop get pod -l app=api -o jsonpath='{.items[0].spec}'`, outputMatches: '(?=.*"runAsNonRoot":true)(?=.*"runAsUser":[1-9])' },
      ],
      solution: [{ node: 'k3s', run: "k3s kubectl -n shop patch deploy api -p '{\"spec\":{\"template\":{\"spec\":{\"containers\":[{\"name\":\"busybox\",\"securityContext\":{\"runAsNonRoot\":true,\"runAsUser\":1000,\"allowPrivilegeEscalation\":false}}]}}}}' && k3s kubectl -n shop rollout status deploy/api --timeout=25s" }],
    },
  ],
};
