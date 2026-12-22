import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const MAC = '52:54:00:aa:bb:01';
const detached = (command: string) => `setsid ${command} </dev/null >/dev/null 2>&1 &`;
const running = (name: string) => `pidof ${name} >/dev/null`;
/** dnsmasq daemonizes by itself, but its output must not hold the shell that started it. */
const restart = `pkill dnsmasq; sleep 1; ${detached('dnsmasq')} sleep 1`;

export const networkDnsDhcp: LabDefinition = {
  slug: 'network-dns-dhcp',
  version: 1,
  category: 'network',
  difficulty: 'intermediate',
  minutes: 40,
  driver: 'qemu',
  title: t('DHCP e DNS internos com dnsmasq', 'Internal DHCP and DNS with dnsmasq'),
  summary: t(
    'Uma rede sem ninguém configurado: suba o dnsmasq como servidor DHCP, ensine o DNS interno e faça as estações se acharem sozinhas, por nome.',
    'A network where nobody is configured: bring up dnsmasq as the DHCP server, teach the internal DNS and let the workstations find each other on their own, by name.',
  ),
  objectives: [
    t('Configurar o dnsmasq como servidor DHCP (faixa e gateway)', 'Configure dnsmasq as a DHCP server (range and gateway)'),
    t('Servir nomes internos com o DNS do dnsmasq', 'Serve internal names with the dnsmasq DNS'),
    t('Fazer o cliente herdar DNS e domínio de busca pelo DHCP', 'Make the client inherit DNS and search domain through DHCP'),
    t('Reservar um endereço fixo por MAC', 'Reserve a fixed address by MAC'),
  ],
  prerequisites: [t('Endereçamento IP e sub-redes', 'IP addressing and subnets')],
  skills: ['networks-http'],
  networks: [{ id: 'lan', cidr: '10.0.30.0/24' }],
  nodes: [
    {
      name: 'server',
      role: t('Servidor de infraestrutura (DHCP e DNS)', 'Infrastructure server (DHCP and DNS)'),
      ramMb: 1536,
      interfaces: [{ network: 'lan', address: '10.0.30.1/24' }],
      setup: ['mkdir -p /var/lib/misc', 'adduser -S -D -H dnsmasq 2>/dev/null || true'],
    },
    {
      name: 'client',
      role: t('Estação sem configuração de rede', 'Workstation with no network configuration'),
      ramMb: 1536,
      interfaces: [{ network: 'lan' }],
      // A fixed MAC, so the reservation of the last mission can be written without reading it from another machine.
      setup: [`ip link set eth0 address ${MAC} && ip link set eth0 up`],
    },
    {
      name: 'app',
      role: t('Servidor de aplicação (10.0.30.20, fixo)', 'Application server (10.0.30.20, fixed)'),
      ramMb: 1536,
      interfaces: [{ network: 'lan', address: '10.0.30.20/24' }],
      setup: ['mkdir -p /www && echo app-ok > /www/index.html', 'busybox-extras httpd -p 80 -h /www'],
    },
  ],
  missions: [
    {
      id: 'dhcp',
      title: t('Suba o servidor DHCP', 'Bring up the DHCP server'),
      instructions: t(
        'A **client** não tem endereço. No **server**, o `dnsmasq` já está instalado, mas sem configuração. Escreva `/etc/dnsmasq.conf` para atender só a `eth0`, distribuir `10.0.30.100` a `10.0.30.150` e informar o gateway `10.0.30.1`, e inicie o `dnsmasq`. Depois peça um endereço na **client**.',
        '**client** has no address. On **server**, `dnsmasq` is installed but has no configuration. Write `/etc/dnsmasq.conf` to serve `eth0` only, hand out `10.0.30.100` to `10.0.30.150` and announce the gateway `10.0.30.1`, then start `dnsmasq`. Then ask for an address on **client**.',
      ),
      hints: [
        t('As diretivas são `interface=`, `bind-interfaces`, `dhcp-range=início,fim,tempo` e `dhcp-option=option:router,<gateway>`.', 'The directives are `interface=`, `bind-interfaces`, `dhcp-range=start,end,lease-time` and `dhcp-option=option:router,<gateway>`.'),
        t('Na client: `udhcpc -i eth0 -n -q` pede um endereço, aplica e sai.', 'On the client: `udhcpc -i eth0 -n -q` asks for an address, applies it and exits.'),
        t('Veja a conversa com `tcpdump -ni eth0 port 67 or port 68` no servidor.', 'Watch the exchange with `tcpdump -ni eth0 port 67 or port 68` on the server.'),
      ],
      checks: [
        { kind: 'exec', id: 'dnsmasq-running', title: t('O dnsmasq está rodando', 'dnsmasq is running'), failure: t('Não há um processo dnsmasq no servidor.', 'There is no dnsmasq process on the server.'), weight: 10, node: 'server', run: running('dnsmasq') },
        { kind: 'exec', id: 'client-leased', title: t('A client recebeu um endereço da faixa', 'client received an address from the pool'), failure: t('A eth0 da client não tem um endereço 10.0.30.x/24 obtido por DHCP.', 'eth0 on client has no DHCP-assigned 10.0.30.x/24 address.'), weight: 15, node: 'client', run: 'ip -4 -o addr show dev eth0 up', outputMatches: 'inet 10\\.0\\.30\\.(?!1/|20/)\\d+/24 ' },
        { kind: 'exec', id: 'client-gateway', title: t('A client recebeu o gateway', 'client received the gateway'), failure: t('A client não tem rota padrão por 10.0.30.1.', 'client has no default route through 10.0.30.1.'), weight: 10, node: 'client', run: 'ip route show default', outputMatches: 'via 10\\.0\\.30\\.1 ' },
        { kind: 'traffic', id: 'dhcp-offer', title: t('O servidor responde ao pedido DHCP', 'The server answers the DHCP request'), failure: t('Nenhuma resposta UDP de 10.0.30.1 para a porta 68 foi vista na rede.', 'No UDP reply from 10.0.30.1 to port 68 was seen on the network.'), weight: 5, network: 'lan', match: { protocol: 'udp', srcIp: '10.0.30.1', dstPort: 68 }, stimulus: { node: 'client', run: 'udhcpc -i eth0 -n -q -t 2 -T 3 >/dev/null 2>&1' }, expect: 'seen' },
      ],
      solution: [
        { node: 'server', run: `printf 'interface=eth0\\nbind-interfaces\\ndhcp-range=10.0.30.100,10.0.30.150,12h\\ndhcp-option=option:router,10.0.30.1\\n' > /etc/dnsmasq.conf; ${detached('dnsmasq')} sleep 1` },
        { node: 'client', run: 'udhcpc -i eth0 -n -q' },
      ],
    },
    {
      id: 'dns',
      title: t('Ensine os nomes internos', 'Teach the internal names'),
      instructions: t(
        'O `dnsmasq` também é um servidor DNS, mas hoje ele não conhece nome nenhum da empresa. No **server**:\n\n1. publique `app.lab.local` → `10.0.30.20` e `dns.lab.local` → `10.0.30.1`;\n2. defina `lab.local` como domínio da rede, para o DHCP entregar o domínio de busca;\n3. reinicie o `dnsmasq`.\n\nNa **client**, renove o endereço e resolva `app.lab.local` **sem editar** o `/etc/resolv.conf` à mão.',
        '`dnsmasq` is also a DNS server, but right now it knows none of the company names. On **server**:\n\n1. publish `app.lab.local` → `10.0.30.20` and `dns.lab.local` → `10.0.30.1`;\n2. set `lab.local` as the network domain, so DHCP hands out the search domain;\n3. restart `dnsmasq`.\n\nOn **client**, renew the address and resolve `app.lab.local` **without editing** `/etc/resolv.conf` by hand.',
      ),
      hints: [
        t('`host-record=<nome>,<endereço>` publica um registro e `domain=<domínio>` define o domínio.', '`host-record=<name>,<address>` publishes a record and `domain=<domain>` sets the domain.'),
        t('Reinicie com `pkill dnsmasq` e inicie de novo. Depois, na client, `cat /etc/resolv.conf` mostra o que o DHCP escreveu.', 'Restart with `pkill dnsmasq` and start it again. Then on the client `cat /etc/resolv.conf` shows what DHCP wrote.'),
        t('`tcpdump -ni eth0 udp port 53` mostra a consulta e a resposta.', '`tcpdump -ni eth0 udp port 53` shows the query and the answer.'),
      ],
      checks: [
        { kind: 'exec', id: 'dns-records', title: t('Os registros estão publicados', 'The records are published'), failure: t('O /etc/dnsmasq.conf não publica app.lab.local → 10.0.30.20 e dns.lab.local → 10.0.30.1.', '/etc/dnsmasq.conf does not publish app.lab.local → 10.0.30.20 and dns.lab.local → 10.0.30.1.'), weight: 10, node: 'server', run: "grep -Eq '^(host-record=app\\.lab\\.local,10\\.0\\.30\\.20|address=/app\\.lab\\.local/10\\.0\\.30\\.20)' /etc/dnsmasq.conf && grep -Eq '^(host-record=dns\\.lab\\.local,10\\.0\\.30\\.1|address=/dns\\.lab\\.local/10\\.0\\.30\\.1)' /etc/dnsmasq.conf" },
        { kind: 'exec', id: 'client-resolves', title: t('A client resolve app.lab.local', 'client resolves app.lab.local'), failure: t('nslookup app.lab.local na client não devolveu 10.0.30.20.', 'nslookup app.lab.local on client did not return 10.0.30.20.'), weight: 20, node: 'client', run: 'nslookup app.lab.local', outputMatches: 'Address:?\\s+10\\.0\\.30\\.20\\b' },
        { kind: 'exec', id: 'resolv-from-dhcp', title: t('O resolv.conf veio do DHCP', 'resolv.conf came from DHCP'), failure: t('O /etc/resolv.conf da client não aponta para 10.0.30.1 com o domínio de busca lab.local.', 'client /etc/resolv.conf does not point to 10.0.30.1 with the lab.local search domain.'), weight: 10, node: 'client', run: "grep -q '^nameserver 10\\.0\\.30\\.1$' /etc/resolv.conf && grep -Eq '^(search|domain) lab\\.local' /etc/resolv.conf" },
        { kind: 'traffic', id: 'dns-on-wire', title: t('A consulta DNS aparece na rede', 'The DNS query shows on the network'), failure: t('Nenhum pacote UDP para a porta 53 de 10.0.30.1 foi visto.', 'No UDP packet to port 53 of 10.0.30.1 was seen.'), weight: 5, network: 'lan', match: { protocol: 'udp', dstIp: '10.0.30.1', dstPort: 53 }, stimulus: { node: 'client', run: 'nslookup app.lab.local >/dev/null 2>&1' }, expect: 'seen' },
      ],
      solution: [
        { node: 'server', run: `printf 'domain=lab.local\\nhost-record=app.lab.local,10.0.30.20\\nhost-record=dns.lab.local,10.0.30.1\\n' >> /etc/dnsmasq.conf; ${restart}` },
        { node: 'client', run: 'udhcpc -i eth0 -n -q' },
      ],
    },
    {
      id: 'by-name',
      title: t('O nslookup funciona, o wget não', 'nslookup works, wget does not'),
      instructions: t(
        'A **app** serve uma página na porta 80. Da **client**, o `nslookup app.lab.local` responde, mas `wget http://app.lab.local/` e `ping app.lab.local` dizem *bad address*. Descubra por quê, conserte no **server** e acesse a página por `http://app.lab.local/` e também pelo nome curto `http://app/` (o domínio de busca do DHCP completa o resto).',
        '**app** serves a page on port 80. From **client**, `nslookup app.lab.local` answers, but `wget http://app.lab.local/` and `ping app.lab.local` say *bad address*. Find out why, fix it on **server**, and reach the page at `http://app.lab.local/` and also by the short name `http://app/` (the DHCP search domain fills in the rest).',
      ),
      hints: [
        t('Programas comuns pedem o registro A e o AAAA ao mesmo tempo. Capture em **server** com `tcpdump -ni eth0 udp port 53` e olhe a resposta ao AAAA.', 'Regular programs ask for the A and the AAAA record at once. Capture on **server** with `tcpdump -ni eth0 udp port 53` and look at the answer to the AAAA.'),
        t('Um *Refused* significa que o dnsmasq não se considera dono do domínio e não tem para onde encaminhar. A diretiva `local=/<domínio>/` resolve.', 'A *Refused* means dnsmasq does not consider itself the owner of the domain and has nowhere to forward it. The `local=/<domain>/` directive fixes it.'),
      ],
      checks: [
        { kind: 'exec', id: 'local-domain', title: t('O dnsmasq se declara dono de lab.local', 'dnsmasq declares itself the owner of lab.local'), failure: t('O /etc/dnsmasq.conf não tem `local=/lab.local/`.', '/etc/dnsmasq.conf has no `local=/lab.local/`.'), weight: 10, node: 'server', run: "grep -Eq '^local=/lab\\.local/' /etc/dnsmasq.conf" },
        { kind: 'exec', id: 'fqdn', title: t('http://app.lab.local/ responde', 'http://app.lab.local/ answers'), failure: t('A client não obteve a página de app pelo nome completo.', 'client did not get the page from app by its full name.'), weight: 10, node: 'client', run: 'wget -qO- -T 5 http://app.lab.local/', outputMatches: 'app-ok' },
        { kind: 'exec', id: 'short-name', title: t('http://app/ responde', 'http://app/ answers'), failure: t('A client não obteve a página de app pelo nome curto: falta o domínio de busca.', 'client did not get the page from app by its short name: the search domain is missing.'), weight: 10, node: 'client', run: 'wget -qO- -T 5 http://app/', outputMatches: 'app-ok' },
      ],
      solution: [
        { node: 'server', run: `printf 'local=/lab.local/\\n' >> /etc/dnsmasq.conf; ${restart}` },
        { node: 'client', run: 'wget -qO- -T 10 http://app.lab.local/ && wget -qO- -T 10 http://app/' },
      ],
    },
    {
      id: 'reservation',
      title: t('Reserve um endereço por MAC', 'Reserve an address by MAC'),
      instructions: t(
        `A **client** (MAC \`${MAC}\`) deve receber sempre \`10.0.30.50\`. No **server**, acrescente uma reserva \`dhcp-host=<MAC>,<endereço>\` ao \`/etc/dnsmasq.conf\`, reinicie o \`dnsmasq\` e renove a lease da **client**.`,
        `**client** (MAC \`${MAC}\`) must always get \`10.0.30.50\`. On **server**, add a \`dhcp-host=<MAC>,<address>\` reservation to \`/etc/dnsmasq.conf\`, restart \`dnsmasq\` and renew the lease on **client**.`,
      ),
      hints: [
        t('Na client, `ip addr flush dev eth0` antes de renovar, para o endereço antigo sair.', 'On the client, `ip addr flush dev eth0` before renewing so the old address goes away.'),
        t('O MAC aparece em `ip link show eth0`.', 'The MAC shows in `ip link show eth0`.'),
      ],
      checks: [
        { kind: 'exec', id: 'static-lease', title: t('A client tem 10.0.30.50', 'client has 10.0.30.50'), failure: t('A eth0 da client não tem 10.0.30.50/24.', 'eth0 on client lacks 10.0.30.50/24.'), weight: 15, node: 'client', run: 'ip -4 -o addr show dev eth0 up', outputMatches: 'inet 10\\.0\\.30\\.50/24 ' },
      ],
      solution: [
        { node: 'server', run: `printf 'dhcp-host=${MAC},10.0.30.50\\n' >> /etc/dnsmasq.conf; ${restart}` },
        { node: 'client', run: 'ip addr flush dev eth0; udhcpc -i eth0 -n -q' },
      ],
    },
  ],
};
