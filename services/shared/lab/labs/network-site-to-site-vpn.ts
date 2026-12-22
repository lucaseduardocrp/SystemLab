import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

// Throw-away keys, used only by the solutions the integration tests run. The student generates their own.
const KEY_A = 'nBQy7JkdavidzvMbquuleTU+sIblrGLZpVend2HymLQ=';
const PUB_A = 'pVlkpKtetMzSqR+i4x/sX5J9GOBDtegu55xUHSdghj0=';
const KEY_B = 'vqDDsW94Lv8x9iQKFF5qrChhaBwdGrmwM9KP2s5k6/w=';
const PUB_B = 'AL5e2BYYUzvhe/S7ha3OXHYdJZQ0FG/5iIaXtLM4kl0=';

/** The provider of the lab drops private addresses leaving through the internet interface. */
const ispFilter = [
  'nft add table inet isp',
  "nft 'add chain inet isp forward { type filter hook forward priority -10; policy accept; }'",
  'nft add rule inet isp forward oifname eth1 ip daddr 192.168.0.0/16 drop',
  'nft add rule inet isp forward iifname eth1 ip saddr 192.168.0.0/16 drop',
];
const storeKey = (key: string) => `mkdir -p /etc/wireguard && umask 077 && echo '${key}' > /etc/wireguard/private.key && wg pubkey < /etc/wireguard/private.key > /etc/wireguard/public.key`;
const keyIsValid = 'test "$(stat -c %a /etc/wireguard/private.key)" = 600 && wg pubkey < /etc/wireguard/private.key | cmp -s - /etc/wireguard/public.key';
const tunnel = (address: string, peerKey: string, allowed: string, endpoint: string) =>
  `ip link add wg0 type wireguard && wg set wg0 listen-port 51820 private-key /etc/wireguard/private.key peer ${peerKey} allowed-ips ${allowed} endpoint ${endpoint}:51820 persistent-keepalive 3 && ip addr add ${address} dev wg0 && ip link set wg0 up`;
const firewall = (peer: string) => `nft add table inet filter && nft 'add chain inet filter input { type filter hook input priority 0; policy drop; }' && nft add rule inet filter input ct state established,related accept && nft add rule inet filter input iifname lo accept && nft add rule inet filter input iifname eth0 accept && nft add rule inet filter input iifname wg0 accept && nft add rule inet filter input iifname eth1 ip saddr ${peer} udp dport 51820 accept`;
const handshake = "wg show wg0 latest-handshakes | awk '$2 > 0 { ok = 1 } END { exit !ok }'";

export const networkSiteToSiteVpn: LabDefinition = {
  slug: 'network-site-to-site-vpn',
  version: 1,
  category: 'network',
  difficulty: 'advanced',
  minutes: 50,
  driver: 'qemu',
  title: t('VPN site-to-site com WireGuard', 'Site-to-site VPN with WireGuard'),
  summary: t(
    'Duas filiais com endereços privados e uma "internet" que só leva tráfego público. Gere chaves, monte o túnel WireGuard entre os gateways, ligue as duas redes e prove que nada cruza em claro.',
    'Two branches with private addresses and an "internet" that only carries public traffic. Generate keys, build the WireGuard tunnel between the gateways, join both networks and prove that nothing crosses in the clear.',
  ),
  objectives: [
    t('Gerar e proteger um par de chaves WireGuard', 'Generate and protect a WireGuard key pair'),
    t('Configurar peers, endpoints e allowed-ips', 'Configure peers, endpoints and allowed-ips'),
    t('Rotear uma rede privada por dentro do túnel', 'Route a private network through the tunnel'),
    t('Provar com captura que o tráfego está cifrado', 'Prove with a capture that the traffic is encrypted'),
    t('Restringir o gateway a aceitar o túnel só do outro gateway', 'Restrict the gateway to accept the tunnel only from the other gateway'),
  ],
  prerequisites: [t('Roteamento entre redes e nftables básico', 'Routing between networks and basic nftables')],
  skills: ['network-security', 'crypto-authentication'],
  networks: [{ id: 'siteA', cidr: '192.168.1.0/24' }, { id: 'siteB', cidr: '192.168.2.0/24' }, { id: 'internet', cidr: '198.51.100.0/24' }],
  nodes: [
    {
      name: 'pca',
      role: t('Estação da filial A', 'Branch A workstation'),
      ramMb: 1536,
      interfaces: [{ network: 'siteA', address: '192.168.1.10/24' }],
      setup: ['ip route add default via 192.168.1.1'],
    },
    {
      name: 'gwa',
      role: t('Gateway da filial A (eth0 interna, eth1 internet 198.51.100.1)', 'Branch A gateway (eth0 internal, eth1 internet 198.51.100.1)'),
      ramMb: 1536,
      interfaces: [{ network: 'siteA', address: '192.168.1.1/24' }, { network: 'internet', address: '198.51.100.1/24' }],
      setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward', ...ispFilter],
    },
    {
      name: 'gwb',
      role: t('Gateway da filial B, com o site interno (eth0 interna, eth1 internet 198.51.100.2)', 'Branch B gateway, with the internal site (eth0 internal, eth1 internet 198.51.100.2)'),
      ramMb: 1536,
      interfaces: [{ network: 'siteB', address: '192.168.2.1/24' }, { network: 'internet', address: '198.51.100.2/24' }],
      setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward', ...ispFilter, 'mkdir -p /www && echo site-b-ok > /www/index.html', 'busybox-extras httpd -p 80 -h /www'],
    },
  ],
  missions: [
    {
      id: 'keys',
      title: t('Gere as chaves', 'Generate the keys'),
      instructions: t(
        'O WireGuard autentica cada ponta por um par de chaves. Em **gwa** e em **gwb**, gere uma chave privada em `/etc/wireguard/private.key` (permissão **600**: só o dono lê) e derive a chave pública para `/etc/wireguard/public.key`.\n\nA chave privada nunca sai da máquina; só a pública é trocada.',
        'WireGuard authenticates each end with a key pair. On **gwa** and **gwb**, generate a private key at `/etc/wireguard/private.key` (mode **600**: only the owner reads it) and derive the public key into `/etc/wireguard/public.key`.\n\nThe private key never leaves the machine; only the public one is exchanged.',
      ),
      hints: [
        t('`umask 077` antes de criar o arquivo garante a permissão certa desde o início.', '`umask 077` before creating the file gives the right mode from the start.'),
        t('`wg genkey > private.key` e `wg pubkey < private.key > public.key`.', '`wg genkey > private.key` and `wg pubkey < private.key > public.key`.'),
      ],
      checks: [
        { kind: 'exec', id: 'keys-gwa', title: t('gwa tem o par de chaves, privada em 600', 'gwa has the key pair, private one at 600'), failure: t('Em gwa falta a chave privada (600) ou a pública derivada dela.', 'On gwa the private key (600) or the public one derived from it is missing.'), weight: 8, node: 'gwa', run: keyIsValid },
        { kind: 'exec', id: 'keys-gwb', title: t('gwb tem o par de chaves, privada em 600', 'gwb has the key pair, private one at 600'), failure: t('Em gwb falta a chave privada (600) ou a pública derivada dela.', 'On gwb the private key (600) or the public one derived from it is missing.'), weight: 8, node: 'gwb', run: keyIsValid },
      ],
      solution: [{ node: 'gwa', run: storeKey(KEY_A) }, { node: 'gwb', run: storeKey(KEY_B) }],
    },
    {
      id: 'tunnel',
      title: t('Monte o túnel', 'Build the tunnel'),
      instructions: t(
        'Crie a interface `wg0` nos dois gateways, com a porta `51820` e os endereços `10.99.0.1/30` (**gwa**) e `10.99.0.2/30` (**gwb**). Cada gateway tem como peer a chave **pública** do outro, e o `endpoint` é o endereço da internet do outro (`198.51.100.2` e `198.51.100.1`).\n\nPara trocar as chaves públicas, copie o texto de `public.key` de um terminal para o outro. Por enquanto, em `allowed-ips` só o endereço do túnel do outro lado (`/32`).',
        'Create the `wg0` interface on both gateways, with port `51820` and the addresses `10.99.0.1/30` (**gwa**) and `10.99.0.2/30` (**gwb**). Each gateway has the other one\'s **public** key as its peer, and the `endpoint` is the other\'s internet address (`198.51.100.2` and `198.51.100.1`).\n\nTo swap the public keys, copy the text of `public.key` from one terminal to the other. For now, `allowed-ips` is only the tunnel address of the other side (`/32`).',
      ),
      hints: [
        t('`ip link add wg0 type wireguard`, depois `wg set wg0 listen-port 51820 private-key … peer <pública> allowed-ips … endpoint …:51820`.', '`ip link add wg0 type wireguard`, then `wg set wg0 listen-port 51820 private-key … peer <public> allowed-ips … endpoint …:51820`.'),
        t('Ative com `ip addr add … dev wg0` e `ip link set wg0 up`. O handshake só acontece quando passa tráfego (ou com `persistent-keepalive`).', 'Bring it up with `ip addr add … dev wg0` and `ip link set wg0 up`. The handshake only happens when traffic flows (or with `persistent-keepalive`).'),
        t('`wg show` lista os peers e o `latest handshake`.', '`wg show` lists the peers and the `latest handshake`.'),
      ],
      checks: [
        { kind: 'exec', id: 'wg0-gwa', title: t('gwa: wg0 = 10.99.0.1/30', 'gwa: wg0 = 10.99.0.1/30'), failure: t('A interface wg0 de gwa não está ativa com 10.99.0.1/30.', 'wg0 on gwa is not up with 10.99.0.1/30.'), weight: 6, node: 'gwa', run: 'ip -4 -o addr show dev wg0 up', outputMatches: 'inet 10\\.99\\.0\\.1/30 ' },
        { kind: 'exec', id: 'wg0-gwb', title: t('gwb: wg0 = 10.99.0.2/30', 'gwb: wg0 = 10.99.0.2/30'), failure: t('A interface wg0 de gwb não está ativa com 10.99.0.2/30.', 'wg0 on gwb is not up with 10.99.0.2/30.'), weight: 6, node: 'gwb', run: 'ip -4 -o addr show dev wg0 up', outputMatches: 'inet 10\\.99\\.0\\.2/30 ' },
        { kind: 'exec', id: 'handshake', title: t('Os gateways completaram o handshake', 'The gateways completed the handshake'), failure: t('O `wg show wg0` de gwa não tem handshake com o peer: confira chaves públicas, endpoint e porta.', '`wg show wg0` on gwa shows no handshake with the peer: check public keys, endpoint and port.'), weight: 15, node: 'gwa', run: `ping -c 3 -W 3 10.99.0.2 >/dev/null 2>&1; ${handshake}` },
        { kind: 'exec', id: 'ping-tunnel', title: t('gwb responde pelo túnel', 'gwb answers through the tunnel'), failure: t('gwb não responde ao ping em 10.99.0.1.', 'gwb does not answer ping on 10.99.0.1.'), weight: 10, node: 'gwb', run: 'ping -c 2 -W 3 10.99.0.1' },
        { kind: 'traffic', id: 'wg-udp', title: t('O túnel aparece na internet como UDP 51820', 'The tunnel shows on the internet as UDP 51820'), failure: t('Nenhum pacote UDP de 198.51.100.1 para 198.51.100.2:51820 foi visto.', 'No UDP packet from 198.51.100.1 to 198.51.100.2:51820 was seen.'), weight: 5, network: 'internet', match: { protocol: 'udp', srcIp: '198.51.100.1', dstIp: '198.51.100.2', dstPort: 51820 }, stimulus: { node: 'gwa', run: 'ping -c 2 -W 3 10.99.0.2 >/dev/null 2>&1' }, expect: 'seen' },
      ],
      solution: [
        { node: 'gwa', run: tunnel('10.99.0.1/30', PUB_B, '10.99.0.2/32', '198.51.100.2') },
        { node: 'gwb', run: tunnel('10.99.0.2/30', PUB_A, '10.99.0.1/32', '198.51.100.1') },
        { node: 'gwa', run: 'ping -c 3 -W 5 10.99.0.2' },
      ],
    },
    {
      id: 'lan-to-lan',
      title: t('Ligue as duas redes', 'Join the two networks'),
      instructions: t(
        'O **pca** (192.168.1.10) deve abrir o site interno da filial B em `http://192.168.2.1/`. Para isso:\n\n- inclua a rede remota em `allowed-ips` de cada peer: `192.168.2.0/24` em **gwa** e `192.168.1.0/24` em **gwb**;\n- crie a rota de cada gateway para a rede do outro lado, por dentro de `wg0`.\n\nO provedor descarta endereços privados que saem pela internet: sem o túnel, nada disso passa.',
        '**pca** (192.168.1.10) must open the branch B internal site at `http://192.168.2.1/`. For that:\n\n- add the remote network to each peer\'s `allowed-ips`: `192.168.2.0/24` on **gwa** and `192.168.1.0/24` on **gwb**;\n- create each gateway\'s route to the network on the other side, through `wg0`.\n\nThe provider drops private addresses leaving through the internet: without the tunnel, none of this passes.',
      ),
      hints: [
        t('`wg set wg0 peer <pública> allowed-ips 10.99.0.2/32,192.168.2.0/24` substitui a lista inteira do peer.', '`wg set wg0 peer <public> allowed-ips 10.99.0.2/32,192.168.2.0/24` replaces the whole list of that peer.'),
        t('`ip route add 192.168.2.0/24 dev wg0`. O `allowed-ips` diz quais origens o WireGuard aceita; a rota diz o que entra no túnel.', '`ip route add 192.168.2.0/24 dev wg0`. `allowed-ips` says which sources WireGuard accepts; the route says what goes into the tunnel.'),
      ],
      checks: [
        { kind: 'exec', id: 'allowed-gwa', title: t('gwa permite 192.168.2.0/24 pelo peer', 'gwa allows 192.168.2.0/24 through the peer'), failure: t('O allowed-ips do peer em gwa não inclui 192.168.2.0/24.', 'The peer allowed-ips on gwa does not include 192.168.2.0/24.'), weight: 5, node: 'gwa', run: 'wg show wg0 allowed-ips', outputMatches: '192\\.168\\.2\\.0/24' },
        { kind: 'exec', id: 'allowed-gwb', title: t('gwb permite 192.168.1.0/24 pelo peer', 'gwb allows 192.168.1.0/24 through the peer'), failure: t('O allowed-ips do peer em gwb não inclui 192.168.1.0/24.', 'The peer allowed-ips on gwb does not include 192.168.1.0/24.'), weight: 5, node: 'gwb', run: 'wg show wg0 allowed-ips', outputMatches: '192\\.168\\.1\\.0/24' },
        { kind: 'exec', id: 'site-b-page', title: t('A pca abre o site da filial B', 'pca opens the branch B site'), failure: t('De pca, http://192.168.2.1/ não devolveu a página da filial B.', 'From pca, http://192.168.2.1/ did not return the branch B page.'), weight: 25, node: 'pca', run: 'wget -qO- -T 8 http://192.168.2.1/', outputMatches: 'site-b-ok' },
        { kind: 'traffic', id: 'only-udp-on-internet', title: t('Na internet só se vê o túnel (UDP 51820)', 'On the internet only the tunnel shows (UDP 51820)'), failure: t('Ao abrir o site, nenhum pacote UDP 51820 de gwa para gwb foi visto na internet.', 'Opening the site, no UDP 51820 packet from gwa to gwb was seen on the internet.'), weight: 5, network: 'internet', match: { protocol: 'udp', srcIp: '198.51.100.1', dstIp: '198.51.100.2', dstPort: 51820 }, stimulus: { node: 'pca', run: 'wget -qO- -T 8 http://192.168.2.1/ >/dev/null 2>&1' }, expect: 'seen' },
      ],
      solution: [
        { node: 'gwa', run: `wg set wg0 peer ${PUB_B} allowed-ips 10.99.0.2/32,192.168.2.0/24 && ip route add 192.168.2.0/24 dev wg0` },
        { node: 'gwb', run: `wg set wg0 peer ${PUB_A} allowed-ips 10.99.0.1/32,192.168.1.0/24 && ip route add 192.168.1.0/24 dev wg0` },
        { node: 'pca', run: 'wget -qO- -T 10 http://192.168.2.1/' },
      ],
    },
    {
      id: 'prove-it',
      title: t('Prove que está cifrado', 'Prove it is encrypted'),
      instructions: t(
        'Capture em **gwa**, na interface da **internet** (`eth1`), em `/root/wg.pcap`, enquanto a **pca** abre o site da filial B. O arquivo deve ter só pacotes UDP 51820 e **nenhum** pacote ICMP ou HTTP legível.\n\nCompare: se você capturasse em `wg0`, o que apareceria?',
        'Capture on **gwa**, on the **internet** interface (`eth1`), into `/root/wg.pcap`, while **pca** opens the branch B site. The file must hold only UDP 51820 packets and **no** readable ICMP or HTTP packet.\n\nCompare: if you captured on `wg0`, what would show up?',
      ),
      hints: [
        t('`tcpdump -ni eth1 -w /root/wg.pcap` em um terminal; abra o site em outro; pare com Ctrl+C.', '`tcpdump -ni eth1 -w /root/wg.pcap` in one terminal; open the site in another; stop with Ctrl+C.'),
        t('Leia depois com `tcpdump -nr /root/wg.pcap`. Em `wg0` você veria o HTTP em claro: a cifra acontece ao sair dela.', 'Read it afterwards with `tcpdump -nr /root/wg.pcap`. On `wg0` you would see the HTTP in the clear: encryption happens as it leaves.'),
      ],
      checks: [
        { kind: 'exec', id: 'capture-udp', title: t('A captura tem pacotes UDP 51820', 'The capture holds UDP 51820 packets'), failure: t('/root/wg.pcap não existe ou não tem pacotes UDP 51820.', '/root/wg.pcap is missing or has no UDP 51820 packet.'), weight: 10, node: 'gwa', run: "tcpdump -nr /root/wg.pcap 'udp port 51820' 2>/dev/null | grep -q ." },
        { kind: 'exec', id: 'capture-no-clear', title: t('A captura não tem ICMP nem HTTP em claro', 'The capture has no clear ICMP or HTTP'), failure: t('A captura tem ICMP ou HTTP legível: foi feita em wg0 em vez da interface da internet.', 'The capture has readable ICMP or HTTP: it was taken on wg0 instead of the internet interface.'), weight: 10, node: 'gwa', run: "test -s /root/wg.pcap && ! tcpdump -nr /root/wg.pcap 'icmp or tcp port 80' 2>/dev/null | grep -q ." },
      ],
      solution: [
        { node: 'gwa', run: 'setsid tcpdump -ni eth1 -w /root/wg.pcap </dev/null >/dev/null 2>&1 & sleep 2' },
        { node: 'pca', run: 'wget -qO- -T 10 http://192.168.2.1/ && ping -c 2 -W 3 192.168.2.1' },
        { node: 'gwa', run: 'sleep 1; pkill tcpdump; sleep 1' },
      ],
    },
    {
      id: 'lock-down',
      title: t('Aceite o túnel só do outro gateway', 'Accept the tunnel only from the other gateway'),
      instructions: t(
        'Hoje qualquer um na internet pode falar com a porta WireGuard dos gateways (e com qualquer outra). Em **gwa** e em **gwb**, crie a cadeia `input` com política **drop**, aceitando: conexões já estabelecidas, `lo`, a rede interna (`eth0`), o tráfego que vem de dentro de `wg0` e, pela `eth1`, **somente** `udp dport 51820` vindo do endereço do outro gateway.\n\nO site da filial B continua abrindo a partir da **pca**.',
        'Today anyone on the internet can talk to the WireGuard port of the gateways (and to any other). On **gwa** and **gwb**, create the `input` chain with policy **drop**, accepting: established connections, `lo`, the internal network (`eth0`), traffic coming from inside `wg0` and, on `eth1`, **only** `udp dport 51820` from the other gateway\'s address.\n\nThe branch B site still opens from **pca**.',
      ),
      hints: [
        t('`ip saddr 198.51.100.2 udp dport 51820 accept` na `eth1` de gwa (e 198.51.100.1 em gwb).', '`ip saddr 198.51.100.2 udp dport 51820 accept` on `eth1` of gwa (and 198.51.100.1 on gwb).'),
        t('Se o túnel cair depois do firewall, falta aceitar a porta UDP do peer ou as respostas (`ct state established,related`).', 'If the tunnel drops after the firewall, the peer UDP port or the replies (`ct state established,related`) are not being accepted.'),
      ],
      checks: [
        { kind: 'exec', id: 'input-drop-gwa', title: t('gwa nega por padrão e aceita só o peer', 'gwa denies by default and accepts only the peer'), failure: t('O ruleset de gwa não tem input com política drop e a regra udp 51820 do peer 198.51.100.2.', 'The ruleset on gwa has no drop-policy input and the udp 51820 rule for peer 198.51.100.2.'), weight: 10, node: 'gwa', run: 'nft list ruleset', outputMatches: 'hook input[^\\n]*policy drop;[\\s\\S]*ip saddr 198\\.51\\.100\\.2[^\\n]*udp dport 51820' },
        { kind: 'exec', id: 'input-drop-gwb', title: t('gwb nega por padrão e aceita só o peer', 'gwb denies by default and accepts only the peer'), failure: t('O ruleset de gwb não tem input com política drop e a regra udp 51820 do peer 198.51.100.1.', 'The ruleset on gwb has no drop-policy input and the udp 51820 rule for peer 198.51.100.1.'), weight: 10, node: 'gwb', run: 'nft list ruleset', outputMatches: 'hook input[^\\n]*policy drop;[\\s\\S]*ip saddr 198\\.51\\.100\\.1[^\\n]*udp dport 51820' },
        { kind: 'exec', id: 'still-works', title: t('O site da filial B continua abrindo', 'The branch B site still opens'), failure: t('Com o firewall, a pca não abre mais http://192.168.2.1/.', 'With the firewall, pca no longer opens http://192.168.2.1/.'), weight: 10, node: 'pca', run: 'wget -qO- -T 8 http://192.168.2.1/', outputMatches: 'site-b-ok' },
        { kind: 'exec', id: 'gateway-silent', title: t('gwa não responde ping pela internet', 'gwa does not answer ping over the internet'), failure: t('De gwb, gwa ainda responde ping em 198.51.100.1: o firewall não nega por padrão.', 'From gwb, gwa still answers ping on 198.51.100.1: the firewall does not deny by default.'), weight: 5, node: 'gwb', run: '! ping -c 1 -W 2 198.51.100.1' },
      ],
      solution: [{ node: 'gwa', run: firewall('198.51.100.2') }, { node: 'gwb', run: firewall('198.51.100.1') }, { node: 'pca', run: 'wget -qO- -T 10 http://192.168.2.1/' }],
    },
  ],
};
