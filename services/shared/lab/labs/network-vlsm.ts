import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

// The block is shared by the three segments: the switch only carries frames, the student decides the addressing.
const BLOCK = '10.20.0.0/24';
const listener = 'setsid nc -lk -p 80 -e /bin/cat </dev/null >/dev/null 2>&1 &';
/** The address on eth0 and the default route through the router's address, both exactly as planned. */
const configured = (address: string, gateway: string) => `ip -4 -o addr show dev eth0 up | grep -q 'inet ${address.replaceAll('.', '\\.')} ' && ip route show default | grep -q 'via ${gateway.replaceAll('.', '\\.')} '`;

export const networkVlsm: LabDefinition = {
  slug: 'network-vlsm',
  version: 1,
  category: 'network',
  difficulty: 'beginner',
  minutes: 30,
  driver: 'wasm',
  title: t('Divida um bloco em sub-redes (VLSM)', 'Split a block into subnets (VLSM)'),
  summary: t(
    'Um bloco 10.20.0.0/24 para três departamentos de tamanhos diferentes: calcule as máscaras, reparta o bloco sem desperdício e coloque cada segmento no ar.',
    'One 10.20.0.0/24 block for three departments of different sizes: work out the masks, split the block without waste and bring every segment up.',
  ),
  objectives: [
    t('Escolher a menor máscara que comporta um número de hosts', 'Pick the smallest mask that fits a number of hosts'),
    t('Repartir um bloco em sub-redes de tamanhos diferentes, sem sobreposição', 'Split a block into subnets of different sizes, without overlap'),
    t('Achar o primeiro e o último endereço utilizável de cada sub-rede', 'Find the first and last usable address of each subnet'),
    t('Ligar as sub-redes por um roteador com gateway padrão', 'Join the subnets through a router with a default gateway'),
  ],
  prerequisites: [t('Binário e endereço IPv4 em notação decimal', 'Binary and dotted-decimal IPv4 addresses')],
  skills: ['networks-http', 'network-security'],
  networks: [{ id: 'vendas', cidr: BLOCK }, { id: 'suporte', cidr: BLOCK }, { id: 'gestao', cidr: BLOCK }],
  nodes: [
    {
      name: 'router',
      role: t('Roteador entre os três departamentos', 'Router between the three departments'),
      ramMb: 128,
      interfaces: [{ network: 'vendas' }, { network: 'suporte' }, { network: 'gestao' }],
      setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward'],
    },
    { name: 'vendas', role: t('Estação de Vendas (100 hosts)', 'Sales workstation (100 hosts)'), ramMb: 128, interfaces: [{ network: 'vendas' }], setup: [listener] },
    { name: 'suporte', role: t('Estação de Suporte (50 hosts)', 'Support workstation (50 hosts)'), ramMb: 128, interfaces: [{ network: 'suporte' }], setup: [listener] },
    { name: 'gestao', role: t('Estação de Gestão (25 hosts)', 'Management workstation (25 hosts)'), ramMb: 128, interfaces: [{ network: 'gestao' }], setup: [listener] },
  ],
  missions: [
    {
      id: 'plan',
      title: t('Planeje o bloco', 'Plan the block'),
      instructions: t(
        'A empresa recebeu **10.20.0.0/24**. Vendas precisa de 100 endereços, Suporte de 50 e Gestão de 25.\n\nRegras do plano:\n\n- reparta do **maior para o menor**, sem lacunas, a partir do início do bloco;\n- use a **menor máscara** que comporte cada departamento (lembre que rede e broadcast não valem como host).\n\nNo **router**, escreva em `/root/plano.txt` as três redes no formato `rede/máscara`, uma por linha, e em `/root/livre.txt` o bloco que sobrou.',
        'The company received **10.20.0.0/24**. Sales needs 100 addresses, Support 50 and Management 25.\n\nPlan rules:\n\n- split from **largest to smallest**, with no gaps, starting at the beginning of the block;\n- use the **smallest mask** that fits each department (network and broadcast do not count as hosts).\n\nOn **router**, write the three networks as `network/mask`, one per line, to `/root/plano.txt`, and the block that is left over to `/root/livre.txt`.',
      ),
      hints: [
        t('2ⁿ − 2 hosts: um /25 comporta 126, um /26 comporta 62 e um /27 comporta 30.', '2ⁿ − 2 hosts: a /25 holds 126, a /26 holds 62 and a /27 holds 30.'),
        t('`ipcalc -n -b 10.20.0.0/25` mostra a rede e o broadcast; a próxima rede começa no endereço seguinte.', '`ipcalc -n -b 10.20.0.0/25` shows the network and broadcast; the next network starts at the following address.'),
      ],
      checks: [
        { kind: 'file', id: 'plan-vendas', title: t('Vendas: 10.20.0.0/25', 'Sales: 10.20.0.0/25'), failure: t('/root/plano.txt não traz a rede de Vendas (a maior, no início do bloco).', '/root/plano.txt lacks the Sales network (the largest, at the start of the block).'), weight: 8, node: 'router', path: '/root/plano.txt', contains: '10.20.0.0/25' },
        { kind: 'file', id: 'plan-suporte', title: t('Suporte: 10.20.0.128/26', 'Support: 10.20.0.128/26'), failure: t('/root/plano.txt não traz a rede de Suporte logo depois de Vendas.', '/root/plano.txt lacks the Support network right after Sales.'), weight: 8, node: 'router', path: '/root/plano.txt', contains: '10.20.0.128/26' },
        { kind: 'file', id: 'plan-gestao', title: t('Gestão: 10.20.0.192/27', 'Management: 10.20.0.192/27'), failure: t('/root/plano.txt não traz a rede de Gestão logo depois de Suporte.', '/root/plano.txt lacks the Management network right after Support.'), weight: 8, node: 'router', path: '/root/plano.txt', contains: '10.20.0.192/27' },
        { kind: 'file', id: 'plan-free', title: t('Sobra: 10.20.0.224/27', 'Left over: 10.20.0.224/27'), failure: t('/root/livre.txt não traz o bloco que sobrou no fim do /24.', '/root/livre.txt lacks the block left at the end of the /24.'), weight: 6, node: 'router', path: '/root/livre.txt', contains: '10.20.0.224/27' },
      ],
      solution: [
        { node: 'router', run: "printf '10.20.0.0/25\\n10.20.0.128/26\\n10.20.0.192/27\\n' > /root/plano.txt && echo 10.20.0.224/27 > /root/livre.txt" },
      ],
    },
    {
      id: 'router',
      title: t('Endereços do roteador', 'Router addresses'),
      instructions: t(
        'O roteador usa o **primeiro endereço utilizável** de cada sub-rede como gateway. Configure `eth0` (Vendas), `eth1` (Suporte) e `eth2` (Gestão) com a máscara correta e deixe as interfaces ativas.',
        'The router takes the **first usable address** of each subnet as the gateway. Configure `eth0` (Sales), `eth1` (Support) and `eth2` (Management) with the right mask and bring the interfaces up.',
      ),
      hints: [t('`ip addr add <endereço>/<máscara> dev eth0 && ip link set eth0 up`.', '`ip addr add <address>/<mask> dev eth0 && ip link set eth0 up`.')],
      checks: [
        { kind: 'exec', id: 'router-eth0', title: t('eth0 = 10.20.0.1/25', 'eth0 = 10.20.0.1/25'), failure: t('A eth0 do roteador não tem o primeiro endereço utilizável de Vendas, com a máscara certa.', 'eth0 on the router lacks the first usable Sales address with the right mask.'), weight: 7, node: 'router', run: 'ip -4 -o addr show dev eth0 up', outputMatches: 'inet 10\\.20\\.0\\.1/25 ' },
        { kind: 'exec', id: 'router-eth1', title: t('eth1 = 10.20.0.129/26', 'eth1 = 10.20.0.129/26'), failure: t('A eth1 do roteador não tem o primeiro endereço utilizável de Suporte, com a máscara certa.', 'eth1 on the router lacks the first usable Support address with the right mask.'), weight: 7, node: 'router', run: 'ip -4 -o addr show dev eth1 up', outputMatches: 'inet 10\\.20\\.0\\.129/26 ' },
        { kind: 'exec', id: 'router-eth2', title: t('eth2 = 10.20.0.193/27', 'eth2 = 10.20.0.193/27'), failure: t('A eth2 do roteador não tem o primeiro endereço utilizável de Gestão, com a máscara certa.', 'eth2 on the router lacks the first usable Management address with the right mask.'), weight: 7, node: 'router', run: 'ip -4 -o addr show dev eth2 up', outputMatches: 'inet 10\\.20\\.0\\.193/27 ' },
      ],
      solution: [
        { node: 'router', run: 'ip addr add 10.20.0.1/25 dev eth0 && ip addr add 10.20.0.129/26 dev eth1 && ip addr add 10.20.0.193/27 dev eth2 && ip link set eth0 up && ip link set eth1 up && ip link set eth2 up' },
      ],
    },
    {
      id: 'hosts',
      title: t('Estações e gateway padrão', 'Workstations and default gateway'),
      instructions: t(
        'Cada estação recebe o **último endereço utilizável** da sua sub-rede (o que vem logo antes do broadcast) e usa o roteador como rota padrão.',
        'Each workstation takes the **last usable address** of its subnet (the one just before the broadcast) and uses the router as its default route.',
      ),
      hints: [
        t('O broadcast de 10.20.0.0/25 é 10.20.0.127; o último utilizável é o anterior.', 'The broadcast of 10.20.0.0/25 is 10.20.0.127; the last usable one is the address before it.'),
        t('`ip route add default via <gateway>`.', '`ip route add default via <gateway>`.'),
      ],
      checks: [
        { kind: 'exec', id: 'host-vendas', title: t('Vendas = 10.20.0.126/25 via 10.20.0.1', 'Sales = 10.20.0.126/25 via 10.20.0.1'), failure: t('A estação de Vendas não está com o último endereço utilizável e a rota padrão pelo roteador.', 'The Sales workstation lacks the last usable address and the default route through the router.'), weight: 6, node: 'vendas', run: configured('10.20.0.126/25', '10.20.0.1') },
        { kind: 'exec', id: 'host-suporte', title: t('Suporte = 10.20.0.190/26 via 10.20.0.129', 'Support = 10.20.0.190/26 via 10.20.0.129'), failure: t('A estação de Suporte não está com o último endereço utilizável e a rota padrão pelo roteador.', 'The Support workstation lacks the last usable address and the default route through the router.'), weight: 6, node: 'suporte', run: configured('10.20.0.190/26', '10.20.0.129') },
        { kind: 'exec', id: 'host-gestao', title: t('Gestão = 10.20.0.222/27 via 10.20.0.193', 'Management = 10.20.0.222/27 via 10.20.0.193'), failure: t('A estação de Gestão não está com o último endereço utilizável e a rota padrão pelo roteador.', 'The Management workstation lacks the last usable address and the default route through the router.'), weight: 6, node: 'gestao', run: configured('10.20.0.222/27', '10.20.0.193') },
      ],
      solution: [
        { node: 'vendas', run: 'ip addr add 10.20.0.126/25 dev eth0 && ip link set eth0 up && ip route add default via 10.20.0.1' },
        { node: 'suporte', run: 'ip addr add 10.20.0.190/26 dev eth0 && ip link set eth0 up && ip route add default via 10.20.0.129' },
        { node: 'gestao', run: 'ip addr add 10.20.0.222/27 dev eth0 && ip link set eth0 up && ip route add default via 10.20.0.193' },
      ],
    },
    {
      id: 'reach',
      title: t('Os três departamentos se enxergam', 'The three departments see each other'),
      instructions: t(
        'Com tudo endereçado, cada estação roda um serviço na porta 80. Confirme que Vendas alcança Suporte e Gestão e que Gestão alcança Vendas, passando pelo roteador.',
        'Once everything is addressed, each workstation runs a service on port 80. Confirm that Sales reaches Support and Management, and that Management reaches Sales, through the router.',
      ),
      hints: [t('Se o ping falha, confira a máscara dos dois lados e a rota padrão: um /25 mal digitado põe o gateway fora da sub-rede.', 'If ping fails, check the mask on both sides and the default route: a mistyped /25 puts the gateway outside the subnet.')],
      checks: [
        { kind: 'service', id: 'vendas-suporte', title: t('Vendas alcança Suporte:80', 'Sales reaches Support:80'), failure: t('A conexão de Vendas para 10.20.0.190:80 não se completou.', 'The connection from Sales to 10.20.0.190:80 did not complete.'), weight: 10, node: 'vendas', host: '10.20.0.190', port: 80, reachable: true },
        { kind: 'service', id: 'vendas-gestao', title: t('Vendas alcança Gestão:80', 'Sales reaches Management:80'), failure: t('A conexão de Vendas para 10.20.0.222:80 não se completou.', 'The connection from Sales to 10.20.0.222:80 did not complete.'), weight: 10, node: 'vendas', host: '10.20.0.222', port: 80, reachable: true },
        { kind: 'service', id: 'gestao-vendas', title: t('Gestão alcança Vendas:80', 'Management reaches Sales:80'), failure: t('A conexão de Gestão para 10.20.0.126:80 não se completou.', 'The connection from Management to 10.20.0.126:80 did not complete.'), weight: 10, node: 'gestao', host: '10.20.0.126', port: 80, reachable: true },
        { kind: 'traffic', id: 'crosses-router', title: t('O tráfego de Vendas aparece na rede de Gestão', 'Sales traffic shows up on the Management network'), failure: t('Nenhum pacote de 10.20.0.126 para 10.20.0.222 foi visto na rede de Gestão.', 'No packet from 10.20.0.126 to 10.20.0.222 was seen on the Management network.'), weight: 7, network: 'gestao', match: { protocol: 'icmp', srcIp: '10.20.0.126', dstIp: '10.20.0.222' }, stimulus: { node: 'vendas', run: 'ping -c 2 -W 2 10.20.0.222' }, expect: 'seen' },
      ],
      solution: [{ node: 'vendas', run: 'ping -c 2 -W 5 10.20.0.222' }],
    },
  ],
};
