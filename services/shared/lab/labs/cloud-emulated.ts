import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const SITE = 'wget -qO- -T 3 http://10.0.1.10:8080/website/index.html | grep -q lab-storefront';
const fetch = (object: string) => `wget -qO- -T 3 http://10.0.1.10:8080/${object} >/dev/null 2>&1`;
const can = (action: string, resource: string) => `cloud iam simulate ci-deploy ${action} ${resource} >/dev/null`;
const deploys = `${can('s3:PutObject', 'website/index.html')}`;

export const cloudEmulated: LabDefinition = {
  slug: 'emulated-cloud-security',
  version: 1,
  category: 'devsecops',
  difficulty: 'intermediate',
  minutes: 35,
  driver: 'wasm',
  title: t('Segurança em nuvem (emulada)', 'Cloud security (emulated)'),
  summary: t(
    'IAM, armazenamento e security group em um emulador didático (não é AWS, Azure nem GCP): feche o que uma conta descuidada deixou exposto.',
    'IAM, object storage and a security group on a teaching emulator (not AWS, Azure or GCP): close what a careless account left exposed.',
  ),
  objectives: [
    t('Aplicar o menor privilégio em políticas IAM', 'Apply least privilege to IAM policies'),
    t('Tirar dados privados do acesso público', 'Remove private data from public access'),
    t('Revogar uma chave vazada', 'Revoke a leaked key'),
    t('Restringir portas em um security group', 'Restrict ports in a security group'),
  ],
  prerequisites: [t('Shell e portas TCP', 'Shell and TCP ports')],
  skills: ['iac-cloud-security', 'network-security'],
  networks: [{ id: 'vpc', cidr: '10.0.1.0/24' }],
  nodes: [
    {
      name: 'cloud',
      role: t('Nuvem emulada (comando cloud)', 'Emulated cloud (cloud command)'),
      ramMb: 128,
      interfaces: [{ network: 'vpc', address: '10.0.1.10/24' }],
      setup: ['ln -sf /usr/bin/lab-cloud /usr/bin/cloud && cloud init'],
    },
    { name: 'admin', role: t('Estação do administrador', 'Administrator workstation'), ramMb: 128, interfaces: [{ network: 'vpc', address: '10.0.1.5/24' }], setup: [] },
    { name: 'internet', role: t('Alguém na internet (simulado)', 'Someone on the internet (simulated)'), ramMb: 128, interfaces: [{ network: 'vpc', address: '10.0.1.200/24' }], setup: [] },
  ],
  missions: [
    {
      id: 'iam',
      title: t('Menor privilégio', 'Least privilege'),
      instructions: t(
        'Na máquina **cloud**, o comando `cloud` controla a nuvem emulada. O usuário `ci-deploy` publica o site, mas tem acesso de administrador. Deixe-o apenas ler e gravar objetos do bucket `website` (`s3:GetObject` e `s3:PutObject` em `website/*`).',
        'On the **cloud** machine, the `cloud` command controls the emulated cloud. The `ci-deploy` user publishes the site but has administrator access. Leave it only able to read and write objects of the `website` bucket (`s3:GetObject` and `s3:PutObject` on `website/*`).',
      ),
      hints: [
        t('`cloud` sem argumentos lista os comandos; `cloud iam show ci-deploy` mostra o que está anexado.', '`cloud` with no arguments lists the commands; `cloud iam show ci-deploy` shows what is attached.'),
        t('Crie uma política, anexe-a e desanexe `AdministratorAccess`.', 'Create a policy, attach it and detach `AdministratorAccess`.'),
      ],
      checks: [
        { kind: 'exec', id: 'deploy-only', title: t('Publica o site, não apaga dados', 'Publishes the site, cannot delete data'), failure: t('ci-deploy não consegue publicar o site ou ainda pode mexer em customer-data.', 'ci-deploy cannot publish the site or can still touch customer-data.'), weight: 15, node: 'cloud', run: `${deploys} && ${can('s3:GetObject', 'website/index.html')} && ! ${can('s3:GetObject', 'customer-data/customers.csv')} && ! ${can('s3:DeleteObject', 'customer-data/customers.csv')}` },
        { kind: 'exec', id: 'no-iam', title: t('Sem poderes de IAM', 'No IAM powers'), failure: t('ci-deploy não publica o site ou ainda pode criar usuários.', 'ci-deploy cannot publish the site or can still create users.'), weight: 10, node: 'cloud', run: `${deploys} && ! ${can('iam:CreateUser', 'user/any')}` },
      ],
      solution: [{ node: 'cloud', run: "cloud iam create-policy deploy 'allow s3:GetObject website/*' 'allow s3:PutObject website/*' && cloud iam attach ci-deploy deploy && cloud iam detach ci-deploy AdministratorAccess" }],
    },
    {
      id: 'storage',
      title: t('Dados de clientes expostos', 'Customer data exposed'),
      instructions: t(
        'O bucket `customer-data` está público: confira de **internet** com `wget -qO- http://10.0.1.10:8080/customer-data/customers.csv`. Torne-o privado sem tirar o site do ar.',
        'The `customer-data` bucket is public: check from **internet** with `wget -qO- http://10.0.1.10:8080/customer-data/customers.csv`. Make it private without taking the site down.',
      ),
      hints: [t('`cloud s3 ls` mostra o que é público; veja `cloud s3 public-access`.', '`cloud s3 ls` shows what is public; see `cloud s3 public-access`.')],
      checks: [
        { kind: 'exec', id: 'data-private', title: t('Dados privados e site no ar', 'Data private and site up'), failure: t('customers.csv ainda é baixável da internet, ou o site saiu do ar.', 'customers.csv can still be downloaded from the internet, or the site is down.'), weight: 20, node: 'internet', run: `${SITE} && ! ${fetch('customer-data/customers.csv')}` },
      ],
      solution: [{ node: 'cloud', run: 'cloud s3 public-access customer-data off' }],
    },
    {
      id: 'key',
      title: t('A chave vazada', 'The leaked key'),
      instructions: t(
        'O bucket do site publica um arquivo `deploy.env` com a chave de `ci-deploy`. Remova o arquivo e troque a chave: apagar o arquivo não desfaz o vazamento.',
        'The site bucket publishes a `deploy.env` file holding the `ci-deploy` key. Remove the file and rotate the key: deleting the file does not undo the leak.',
      ),
      hints: [t('`cloud s3 rm website/deploy.env` e `cloud iam rotate-key`.', '`cloud s3 rm website/deploy.env` and `cloud iam rotate-key`.')],
      checks: [
        { kind: 'exec', id: 'file-gone', title: t('Arquivo fora do ar', 'File no longer served'), failure: t('deploy.env ainda é baixável, ou o site saiu do ar.', 'deploy.env can still be downloaded, or the site is down.'), weight: 10, node: 'internet', run: `${SITE} && ! ${fetch('website/deploy.env')}` },
        { kind: 'exec', id: 'key-rotated', title: t('Chave antiga inválida', 'Old key invalid'), failure: t('A chave que vazou ainda é aceita.', 'The leaked key is still accepted.'), weight: 15, node: 'cloud', run: 'cloud iam check-key LABKEY0000c1d3a9b7', exitCode: 1 },
      ],
      solution: [{ node: 'cloud', run: 'cloud s3 rm website/deploy.env && cloud iam rotate-key ci-deploy' }],
    },
    {
      id: 'firewall',
      title: t('Security group', 'Security group'),
      instructions: t(
        'O security group da máquina **cloud** aceita SSH (22) e o banco (5432) de qualquer lugar. Feche o 5432 e permita o 22 somente a partir de **admin** (`10.0.1.5/32`). O site (8080) continua público.',
        'The security group of the **cloud** machine accepts SSH (22) and the database (5432) from anywhere. Close 5432 and allow 22 only from **admin** (`10.0.1.5/32`). The site (8080) stays public.',
      ),
      hints: [t('`cloud sg list`, `cloud sg revoke` e `cloud sg authorize`.', '`cloud sg list`, `cloud sg revoke` and `cloud sg authorize`.')],
      checks: [
        { kind: 'service', id: 'db-closed', title: t('Banco fechado para a internet', 'Database closed to the internet'), failure: t('A porta 5432 ainda é alcançável da internet.', 'Port 5432 is still reachable from the internet.'), weight: 10, node: 'internet', host: '10.0.1.10', port: 5432, reachable: false },
        { kind: 'service', id: 'ssh-closed', title: t('SSH fechado para a internet', 'SSH closed to the internet'), failure: t('A porta 22 ainda é alcançável da internet.', 'Port 22 is still reachable from the internet.'), weight: 10, node: 'internet', host: '10.0.1.10', port: 22, reachable: false },
        { kind: 'exec', id: 'ssh-admin', title: t('SSH liberado para admin', 'SSH open to admin'), failure: t('Falta a regra que libera o 22 só para 10.0.1.5/32, ou admin não alcança a porta.', 'The rule opening 22 to 10.0.1.5/32 only is missing, or admin cannot reach the port.'), weight: 10, node: 'cloud', run: 'cloud sg list', outputMatches: '^22 10\\.0\\.1\\.5/32$' },
      ],
      solution: [{ node: 'cloud', run: 'cloud sg authorize 22 10.0.1.5/32 && cloud sg revoke 22 0.0.0.0/0 && cloud sg revoke 5432 0.0.0.0/0' }],
    },
  ],
};
