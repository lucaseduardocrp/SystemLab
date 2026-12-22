import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const listen = (...ports: number[]) => ports.map((port) => `setsid nc -lk -p ${port} -e /bin/cat </dev/null >/dev/null 2>&1 &`);
const probe = (host: string, port: number) => `nc -z -w 2 ${host} ${port} </dev/null`;

export const networkDmz: LabDefinition = {
  slug: 'network-dmz',
  version: 1,
  category: 'network',
  difficulty: 'advanced',
  minutes: 45,
  driver: 'wasm',
  title: t('DMZ com três zonas', 'A DMZ with three zones'),
  summary: t(
    'Rede interna, DMZ e internet ligadas por um firewall. Hoje tudo passa para todos os lados: escreva a política que publica o site e protege o resto.',
    'An internal network, a DMZ and the internet joined by a firewall. Today everything passes everywhere: write the policy that publishes the site and protects the rest.',
  ),
  objectives: [
    t('Desenhar uma política entre zonas que nega por padrão', 'Design a deny-by-default policy between zones'),
    t('Publicar só uma porta de um servidor da DMZ para a internet', 'Publish a single port of a DMZ server to the internet'),
    t('Deixar a rede interna administrar a DMZ sem o caminho inverso', 'Let the internal network manage the DMZ without the reverse path'),
    t('Registrar o que o firewall barra', 'Log what the firewall blocks'),
  ],
  prerequisites: [t('Roteamento e filtros com nftables (lab "Segmente a rede")', 'Routing and nftables filters (the "Segment the network" lab)')],
  skills: ['network-security', 'security-foundations'],
  networks: [{ id: 'lan', cidr: '10.1.1.0/24' }, { id: 'dmz', cidr: '10.1.2.0/24' }, { id: 'wan', cidr: '198.51.100.0/24' }],
  nodes: [
    {
      name: 'fw',
      role: t('Firewall (eth0 interna, eth1 DMZ, eth2 internet)', 'Firewall (eth0 internal, eth1 DMZ, eth2 internet)'),
      ramMb: 128,
      interfaces: [{ network: 'lan', address: '10.1.1.1/24' }, { network: 'dmz', address: '10.1.2.1/24' }, { network: 'wan', address: '198.51.100.1/24' }],
      setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward'],
    },
    {
      name: 'pc',
      role: t('Estação da rede interna', 'Internal workstation'),
      ramMb: 128,
      interfaces: [{ network: 'lan', address: '10.1.1.10/24' }],
      setup: ['ip route add default via 10.1.1.1', ...listen(80)],
    },
    {
      name: 'web',
      role: t('Servidor web na DMZ (80, 22 e um banco na 3306)', 'Web server in the DMZ (80, 22 and a database on 3306)'),
      ramMb: 128,
      interfaces: [{ network: 'dmz', address: '10.1.2.10/24' }],
      setup: ['ip route add default via 10.1.2.1', ...listen(80, 22, 3306)],
    },
    {
      name: 'internet',
      role: t('Cliente na internet', 'Client on the internet'),
      ramMb: 128,
      interfaces: [{ network: 'wan', address: '198.51.100.10/24' }],
      // A stand-in for "the rest of the world": it can route to the company's addresses.
      setup: ['ip route add 10.1.0.0/16 via 198.51.100.1', ...listen(80)],
    },
  ],
  missions: [
    {
      id: 'default-deny',
      title: t('Negue por padrão', 'Deny by default'),
      instructions: t(
        'O **fw** encaminha tudo: a internet alcança a rede interna e o banco da DMZ. Crie uma tabela `inet filter` com a cadeia `forward` de política **drop**, aceite as respostas de conexões já aceitas e libere a saída da rede interna (`eth0`) para a internet (`eth2`).\n\nDepois disso, a internet não pode iniciar conexões para a rede interna e a rede interna não alcança a porta 3306 da DMZ.',
        '**fw** forwards everything: the internet reaches the internal network and the DMZ database. Create an `inet filter` table with a `forward` chain whose policy is **drop**, accept the replies of connections already accepted and allow the internal network (`eth0`) out to the internet (`eth2`).\n\nAfterwards the internet cannot start connections to the internal network, and the internal network cannot reach port 3306 in the DMZ.',
      ),
      hints: [
        t('`nft "add chain inet filter forward { type filter hook forward priority 0; policy drop; }"`.', '`nft "add chain inet filter forward { type filter hook forward priority 0; policy drop; }"`.'),
        t('`ct state established,related accept` vem antes das regras de zona.', '`ct state established,related accept` goes before the zone rules.'),
        t('Filtre por interface com `iifname` e `oifname`.', 'Filter by interface with `iifname` and `oifname`.'),
      ],
      checks: [
        { kind: 'exec', id: 'forward-drop', title: t('O encaminhamento nega por padrão', 'Forwarding denies by default'), failure: t('O fw não tem uma cadeia forward com política drop.', 'fw has no forward chain with a drop policy.'), weight: 10, node: 'fw', run: 'nft list ruleset', outputMatches: 'hook forward[^\\n]*policy drop;' },
        { kind: 'exec', id: 'wan-blocked-from-lan', title: t('A internet não alcança a rede interna', 'The internet does not reach the internal network'), failure: t('De internet, 10.1.1.10:80 ainda conecta.', 'From internet, 10.1.1.10:80 still connects.'), weight: 10, node: 'internet', run: `! ${probe('10.1.1.10', 80)}` },
        { kind: 'exec', id: 'lan-out', title: t('A rede interna sai para a internet e não vê o banco', 'The internal network reaches the internet but not the database'), failure: t('De pc, internet:80 deve conectar e a 3306 da DMZ não.', 'From pc, internet:80 must connect and the DMZ 3306 must not.'), weight: 10, node: 'pc', run: `${probe('198.51.100.10', 80)} && ! ${probe('10.1.2.10', 3306)}` },
      ],
      solution: [
        { node: 'fw', run: "nft add table inet filter && nft 'add chain inet filter forward { type filter hook forward priority 0; policy drop; }' && nft add rule inet filter forward ct state established,related accept && nft add rule inet filter forward iifname eth0 oifname eth2 accept" },
      ],
    },
    {
      id: 'publish',
      title: t('Publique só o site', 'Publish only the site'),
      instructions: t(
        'A internet deve alcançar **somente** a porta 80 de **web** (10.1.2.10). SSH e banco continuam fechados para ela.',
        'The internet must reach **only** port 80 on **web** (10.1.2.10). SSH and the database stay closed to it.',
      ),
      hints: [t('Origem `eth2`, destino `eth1`, `ip daddr 10.1.2.10 tcp dport 80 accept`.', 'In `eth2`, out `eth1`, `ip daddr 10.1.2.10 tcp dport 80 accept`.')],
      checks: [
        { kind: 'exec', id: 'site-published', title: t('A internet vê a porta 80 e só ela', 'The internet sees port 80 and nothing else'), failure: t('De internet, web:80 deve conectar e web:22 e web:3306 não.', 'From internet, web:80 must connect and web:22 and web:3306 must not.'), weight: 20, node: 'internet', run: `${probe('10.1.2.10', 80)} && ! ${probe('10.1.2.10', 22)} && ! ${probe('10.1.2.10', 3306)}` },
      ],
      solution: [{ node: 'fw', run: 'nft add rule inet filter forward iifname eth2 oifname eth1 ip daddr 10.1.2.10 tcp dport 80 accept' }],
    },
    {
      id: 'admin',
      title: t('A rede interna administra a DMZ', 'The internal network manages the DMZ'),
      instructions: t(
        'A equipe interna precisa abrir o site (80) e administrar **web** por SSH (22), mas o banco (3306) continua sem acesso, e o caminho inverso não existe.',
        'The internal team needs to open the site (80) and manage **web** over SSH (22), but the database (3306) stays closed, and the reverse path does not exist.',
      ),
      hints: [t('Um conjunto resolve as duas portas: `tcp dport { 80, 22 }`.', 'A set covers both ports: `tcp dport { 80, 22 }`.')],
      checks: [
        { kind: 'exec', id: 'lan-to-dmz', title: t('pc alcança 80 e 22 da DMZ, não a 3306', 'pc reaches DMZ 80 and 22, not 3306'), failure: t('De pc, web:80 e web:22 devem conectar e web:3306 não.', 'From pc, web:80 and web:22 must connect and web:3306 must not.'), weight: 20, node: 'pc', run: `${probe('10.1.2.10', 80)} && ${probe('10.1.2.10', 22)} && ! ${probe('10.1.2.10', 3306)}` },
      ],
      solution: [{ node: 'fw', run: "nft add rule inet filter forward iifname eth0 oifname eth1 tcp dport '{ 80, 22 }' accept" }],
    },
    {
      id: 'contain',
      title: t('Contenha e registre', 'Contain and log'),
      instructions: t(
        'Se **web** for invadido, ele não pode iniciar conexões para a rede interna nem para a internet. Garanta isso e faça o **fw** registrar no log do kernel, com o prefixo `DMZ-DROP: `, o que for barrado.\n\nO log só vale se for a **última** regra da cadeia, depois de todas as que aceitam tráfego.',
        'If **web** is compromised it must not start connections to the internal network or the internet. Make sure of that and have **fw** write whatever it blocks to the kernel log with the prefix `DMZ-DROP: `.\n\nThe log is only useful as the **last** rule of the chain, after every rule that accepts traffic.',
      ),
      hints: [
        t('`log prefix "DMZ-DROP: "` sem `accept`: o pacote segue para a política drop.', '`log prefix "DMZ-DROP: "` without `accept`: the packet goes on to the drop policy.'),
        t('Provoque uma tentativa de **web** e leia com `dmesg | grep DMZ-DROP`.', 'Trigger an attempt from **web** and read it with `dmesg | grep DMZ-DROP`.'),
      ],
      checks: [
        { kind: 'service', id: 'dmz-no-lan', title: t('web não inicia conexão para a rede interna', 'web does not start a connection to the internal network'), failure: t('De web, 10.1.1.10:80 ainda conecta.', 'From web, 10.1.1.10:80 still connects.'), weight: 10, node: 'web', host: '10.1.1.10', port: 80, reachable: false },
        { kind: 'service', id: 'dmz-no-wan', title: t('web não inicia conexão para a internet', 'web does not start a connection to the internet'), failure: t('De web, 198.51.100.10:80 ainda conecta.', 'From web, 198.51.100.10:80 still connects.'), weight: 10, node: 'web', host: '198.51.100.10', port: 80, reachable: false },
        { kind: 'exec', id: 'drops-logged', title: t('O fw registrou o que barrou', 'fw logged what it blocked'), failure: t('O log do kernel do fw não tem linhas DMZ-DROP.', 'The kernel log on fw has no DMZ-DROP lines.'), weight: 20, node: 'fw', run: "dmesg | grep 'DMZ-DROP'" },
      ],
      solution: [{ node: 'fw', run: `nft add rule inet filter forward log prefix '"DMZ-DROP: "'` }],
    },
  ],
};
