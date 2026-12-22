import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const K = 'k3s kubectl -n shop';
/** From inside a pod: the answer of a Service, or nothing within three seconds. */
const probe = (from: string, url: string) => `${K} exec deploy/${from} -- wget -qO- -T 3 ${url}`;
const apply = (yaml: string) => `cat <<'YAML' | k3s kubectl apply -f -\n${yaml}\nYAML`;
const app = (name: string, port: number) =>
  `${K} create deployment ${name} --image=busybox:lab -- sh -c "echo ${name}-ok > /tmp/index.html; exec httpd -f -p ${port} -h /tmp" && ${K} expose deployment ${name} --port=${port}`;

const DEFAULT_DENY = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: default-deny, namespace: shop }
spec:
  podSelector: {}
  policyTypes: [Ingress]`;
const ALLOW_CHAIN = `apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: api-from-frontend, namespace: shop }
spec:
  podSelector: { matchLabels: { app: api } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: frontend } } }]
      ports: [{ port: 8080 }]
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: db-from-api, namespace: shop }
spec:
  podSelector: { matchLabels: { app: db } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ podSelector: { matchLabels: { app: api } } }]
      ports: [{ port: 5432 }]`;
const INGRESS = `apiVersion: networking.k8s.io/v1
kind: Ingress
metadata: { name: shop, namespace: shop }
spec:
  rules:
    - host: shop.lab.local
      http:
        paths:
          - { path: /, pathType: Prefix, backend: { service: { name: frontend, port: { number: 80 } } } }
---
apiVersion: networking.k8s.io/v1
kind: NetworkPolicy
metadata: { name: frontend-from-ingress, namespace: shop }
spec:
  podSelector: { matchLabels: { app: frontend } }
  policyTypes: [Ingress]
  ingress:
    - from: [{ namespaceSelector: { matchLabels: { kubernetes.io/metadata.name: kube-system } } }]
      ports: [{ port: 80 }]`;
/** The page of the frontend as the world sees it: through Traefik, asking for the host name. */
const throughIngress = "wget -qO- -T 5 --header 'Host: shop.lab.local' http://127.0.0.1/";

export const kubernetesNetwork: LabDefinition = {
  slug: 'kubernetes-network-policy-ingress',
  version: 1,
  category: 'devsecops',
  difficulty: 'advanced',
  minutes: 55,
  driver: 'qemu',
  title: t('Kubernetes: isole com NetworkPolicy e publique com Ingress', 'Kubernetes: isolate with NetworkPolicy and publish with Ingress'),
  summary: t(
    'Frontend, API e banco no mesmo namespace falam com todo mundo. Feche tudo por padrão, abra só a cadeia frontend → api → banco e publique o frontend pelo Ingress.',
    'Frontend, API and database in the same namespace talk to everyone. Close everything by default, open only the frontend → api → database chain and publish the frontend through the Ingress.',
  ),
  objectives: [
    t('Entender que, sem NetworkPolicy, todos os pods se alcançam', 'Understand that without a NetworkPolicy every pod reaches every other'),
    t('Criar um default-deny e abrir só o necessário entre as camadas', 'Create a default-deny and open only what the tiers need'),
    t('Publicar um Service por Ingress com um host', 'Publish a Service through an Ingress with a host name'),
    t('Liberar o controlador de Ingress sem abrir o namespace para todos', 'Let the Ingress controller in without opening the namespace to everyone'),
  ],
  prerequisites: [t('Pods, Deployments e Services (lab "Kubernetes: consertar, publicar e endurecer")', 'Pods, Deployments and Services (the "Kubernetes: fix, expose and harden" lab)')],
  skills: ['container-k8s-security', 'network-security'],
  networks: [{ id: 'cluster', cidr: '10.10.0.0/24' }],
  nodes: [{
    name: 'k3s',
    role: t('Nó do cluster k3s, com Traefik como Ingress', 'k3s cluster node, with Traefik as the Ingress'),
    ramMb: 4096,
    interfaces: [{ network: 'cluster', address: '10.10.0.10/24' }],
    setup: [
      'lab-k3s ingress',
      'k3s kubectl create namespace shop',
      app('frontend', 80),
      app('api', 8080),
      app('db', 5432),
      // A pod of the same namespace that has no business talking to anyone.
      `${K} create deployment intruder --image=busybox:lab -- sleep 36000`,
      'for name in frontend api db intruder; do k3s kubectl -n shop rollout status deploy/$name --timeout=120s >/dev/null || exit 1; done',
    ],
  }],
  missions: [
    {
      id: 'default-deny',
      title: t('Feche tudo por padrão', 'Close everything by default'),
      instructions: t(
        'No namespace `shop` há `frontend`, `api` e `db` (cada um com seu Service) e um pod `intruder` que não deveria falar com ninguém. Hoje, qualquer pod alcança qualquer outro: confira com `kubectl -n shop exec deploy/intruder -- wget -qO- -T 3 http://api:8080`.\n\nCrie uma NetworkPolicy `default-deny` no namespace `shop` que **seleciona todos os pods** e bloqueia **toda entrada** (`policyTypes: [Ingress]` sem nenhuma regra).',
        'The `shop` namespace has `frontend`, `api` and `db` (each with its Service) and an `intruder` pod that should not talk to anyone. Right now any pod reaches any other: check with `kubectl -n shop exec deploy/intruder -- wget -qO- -T 3 http://api:8080`.\n\nCreate a `default-deny` NetworkPolicy in the `shop` namespace that **selects every pod** and blocks **all ingress** (`policyTypes: [Ingress]` with no rule).',
      ),
      hints: [
        t('`podSelector: {}` seleciona todos os pods do namespace.', '`podSelector: {}` selects every pod in the namespace.'),
        t('Uma política que lista `Ingress` em `policyTypes` e não tem `ingress:` nega toda entrada.', 'A policy that lists `Ingress` in `policyTypes` and has no `ingress:` denies all ingress.'),
        t('`kubectl apply -f -` aceita o YAML colado no terminal.', '`kubectl apply -f -` takes YAML pasted into the terminal.'),
      ],
      checks: [
        { kind: 'exec', id: 'deny-policy', title: t('Existe uma política que seleciona todos os pods e nega a entrada', 'A policy selects every pod and denies ingress'), failure: t('Nenhuma NetworkPolicy com podSelector {} e policyTypes Ingress, sem regras de ingress.', 'No NetworkPolicy with podSelector {} and policyTypes Ingress, with no ingress rules.'), weight: 10, node: 'k3s', run: `${K} get networkpolicy -o jsonpath='{range .items[*]}{.spec.podSelector}{"|"}{.spec.policyTypes}{"|"}{.spec.ingress}{"\\n"}{end}'`, outputMatches: '^\\{\\}\\|\\["Ingress"\\]\\|$' },
        { kind: 'exec', id: 'intruder-blocked', title: t('O intruder não alcança a API', 'The intruder cannot reach the API'), failure: t('O intruder ainda recebe resposta de http://api:8080.', 'The intruder still gets an answer from http://api:8080.'), weight: 15, node: 'k3s', run: `! ${probe('intruder', 'http://api:8080/')}` },
        { kind: 'exec', id: 'frontend-no-db', title: t('O frontend não alcança o banco', 'The frontend cannot reach the database'), failure: t('O frontend ainda recebe resposta de http://db:5432.', 'The frontend still gets an answer from http://db:5432.'), weight: 10, node: 'k3s', run: `! ${probe('frontend', 'http://db:5432/')}` },
      ],
      solution: [{ node: 'k3s', run: apply(DEFAULT_DENY) }],
    },
    {
      id: 'allow-chain',
      title: t('Abra só a cadeia frontend → api → banco', 'Open only the frontend → api → database chain'),
      instructions: t(
        'Agora ninguém fala com ninguém, nem o que deveria. Crie as políticas mínimas:\n\n- `api` aceita entrada **somente do `frontend`**, na porta **8080**;\n- `db` aceita entrada **somente da `api`**, na porta **5432**.\n\nO `intruder` continua isolado e o `frontend` continua sem chegar ao banco.',
        'Now nobody talks to anybody, not even who should. Create the minimum policies:\n\n- `api` accepts ingress **only from `frontend`**, on port **8080**;\n- `db` accepts ingress **only from `api`**, on port **5432**.\n\n`intruder` stays isolated and `frontend` still cannot reach the database.',
      ),
      hints: [
        t('A política escolhe quem **recebe** em `podSelector` e quem **pode chegar** em `ingress.from`.', 'The policy picks who **receives** in `podSelector` and who **may arrive** in `ingress.from`.'),
        t('Os pods têm o rótulo `app: <nome>` (veja com `kubectl -n shop get pods --show-labels`).', 'The pods carry the label `app: <name>` (see with `kubectl -n shop get pods --show-labels`).'),
        t('Políticas somam: cada uma só **acrescenta** o que é permitido.', 'Policies add up: each one only **adds** what is allowed.'),
      ],
      checks: [
        { kind: 'exec', id: 'frontend-to-api', title: t('Só o frontend alcança a API', 'Only the frontend reaches the API'), failure: t('De frontend, http://api:8080 não respondeu, ou o intruder também alcança a API.', 'From frontend, http://api:8080 did not answer, or the intruder reaches the API too.'), weight: 15, node: 'k3s', run: `${probe('frontend', 'http://api:8080/')} | grep -q api-ok && ! ${probe('intruder', 'http://api:8080/')}` },
        { kind: 'exec', id: 'api-to-db', title: t('Só a API alcança o banco', 'Only the API reaches the database'), failure: t('De api, http://db:5432 não respondeu, ou o frontend também alcança o banco.', 'From api, http://db:5432 did not answer, or the frontend reaches the database too.'), weight: 15, node: 'k3s', run: `${probe('api', 'http://db:5432/')} | grep -q db-ok && ! ${probe('frontend', 'http://db:5432/')}` },
        { kind: 'exec', id: 'least-privilege', title: t('O resto continua fechado', 'The rest stays closed'), failure: t('O intruder alcança a API ou o banco, ou o frontend alcança o banco.', 'The intruder reaches the API or the database, or the frontend reaches the database.'), weight: 15, node: 'k3s', run: `! ${probe('intruder', 'http://api:8080/')} && ! ${probe('intruder', 'http://db:5432/')} && ! ${probe('frontend', 'http://db:5432/')}` },
      ],
      solution: [{ node: 'k3s', run: apply(ALLOW_CHAIN) }],
    },
    {
      id: 'ingress',
      title: t('Publique o frontend pelo Ingress', 'Publish the frontend through the Ingress'),
      instructions: t(
        'O k3s traz o **Traefik** como controlador de Ingress, ouvindo na porta 80 do nó. Crie um Ingress `shop` no namespace `shop` que mande o host `shop.lab.local` para o Service `frontend` (porta 80) e abra a página do próprio nó:\n\n`wget -qO- --header "Host: shop.lab.local" http://127.0.0.1/`\n\nSe o Ingress existir mas a resposta for um erro do Traefik (*Bad Gateway*), pense em quem está chegando ao pod: o **Traefik**, no namespace `kube-system`. Libere **só ele** (por `namespaceSelector`) na porta 80 do `frontend`; o `intruder` continua de fora.',
        'k3s ships **Traefik** as its Ingress controller, listening on port 80 of the node. Create an Ingress `shop` in the `shop` namespace that sends the host `shop.lab.local` to the `frontend` Service (port 80) and open the page from the node itself:\n\n`wget -qO- --header "Host: shop.lab.local" http://127.0.0.1/`\n\nIf the Ingress exists but the answer is a Traefik error (*Bad Gateway*), think about who is reaching the pod: **Traefik**, in the `kube-system` namespace. Let in **only it** (through a `namespaceSelector`) on port 80 of `frontend`; `intruder` stays out.',
      ),
      hints: [
        t('O Ingress precisa de `rules[].host` e `http.paths[].backend.service` (nome e porta).', 'The Ingress needs `rules[].host` and `http.paths[].backend.service` (name and port).'),
        t('Todo namespace tem o rótulo `kubernetes.io/metadata.name: <nome>`: dá para selecionar `kube-system` com ele.', 'Every namespace carries the label `kubernetes.io/metadata.name: <name>`: you can select `kube-system` with it.'),
        t('`kubectl -n kube-system get pods` mostra o Traefik; `kubectl -n shop describe ingress shop` mostra o que o controlador entendeu.', '`kubectl -n kube-system get pods` shows Traefik; `kubectl -n shop describe ingress shop` shows what the controller understood.'),
      ],
      checks: [
        { kind: 'exec', id: 'ingress-object', title: t('O Ingress leva shop.lab.local ao frontend:80', 'The Ingress sends shop.lab.local to frontend:80'), failure: t('Não há um Ingress com host shop.lab.local apontando para o Service frontend na porta 80.', 'There is no Ingress with host shop.lab.local pointing to the frontend Service on port 80.'), weight: 10, node: 'k3s', run: `${K} get ingress -o jsonpath='{range .items[*].spec.rules[*]}{.host}{"|"}{.http.paths[0].backend.service.name}{"|"}{.http.paths[0].backend.service.port.number}{"\\n"}{end}'`, outputMatches: '^shop\\.lab\\.local\\|frontend\\|80$' },
        { kind: 'exec', id: 'page-through-ingress', title: t('A página abre pelo Ingress', 'The page opens through the Ingress'), failure: t('Pelo Traefik, com Host shop.lab.local, a resposta não foi a página do frontend.', 'Through Traefik, with Host shop.lab.local, the answer was not the frontend page.'), weight: 25, node: 'k3s', run: throughIngress, outputMatches: 'frontend-ok' },
        { kind: 'exec', id: 'intruder-still-out', title: t('O intruder continua sem chegar ao frontend', 'The intruder still cannot reach the frontend'), failure: t('O intruder alcança http://frontend: a liberação ficou aberta demais.', 'The intruder reaches http://frontend: the allowance was too wide.'), weight: 15, node: 'k3s', run: `! ${probe('intruder', 'http://frontend/')}` },
      ],
      solution: [{ node: 'k3s', run: `${apply(INGRESS)}\nsleep 8` }],
    },
  ],
};
