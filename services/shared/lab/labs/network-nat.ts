import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const networkNat: LabDefinition = {
  slug: 'network-nat',
  version: 1,
  category: 'network',
  difficulty: 'intermediate',
  minutes: 35,
  driver: 'wasm',
  title: t('NAT e redirecionamento de portas', 'NAT and port forwarding'),
  summary: t(
    'Uma rede privada atrás de um gateway: dê saída à internet com masquerade e publique um serviço interno com DNAT.',
    'A private network behind a gateway: give it internet access with masquerade and publish an internal service with DNAT.',
  ),
  objectives: [
    t('Entender por que endereços privados não saem para a internet', 'Understand why private addresses do not reach the internet'),
    t('Configurar masquerade (SNAT) com nftables', 'Configure masquerade (SNAT) with nftables'),
    t('Publicar um serviço interno com DNAT e troca de porta', 'Publish an internal service with DNAT and a port change'),
    t('Provar a tradução olhando os pacotes em cada lado do gateway', 'Prove the translation by looking at the packets on each side of the gateway'),
  ],
  prerequisites: [t('Roteamento entre duas redes e nftables básico', 'Routing between two networks and basic nftables')],
  skills: ['networks-http', 'network-security'],
  networks: [{ id: 'lan', cidr: '192.168.10.0/24' }, { id: 'wan', cidr: '203.0.113.0/24' }],
  nodes: [
    {
      name: 'web',
      role: t('Servidor interno (rede privada)', 'Internal server (private network)'),
      ramMb: 128,
      interfaces: [{ network: 'lan', address: '192.168.10.10/24' }],
      setup: [
        "printf '#!/bin/sh\\necho web-ok\\n' > /usr/bin/hello && chmod 755 /usr/bin/hello",
        'setsid nc -lk -p 8080 -e /usr/bin/hello </dev/null >/dev/null 2>&1 &',
      ],
    },
    {
      name: 'gw',
      role: t('Gateway com NAT', 'NAT gateway'),
      ramMb: 128,
      interfaces: [{ network: 'lan', address: '192.168.10.1/24' }, { network: 'wan', address: '203.0.113.2/24' }],
      setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward'],
    },
    {
      name: 'internet',
      role: t('Servidor na internet', 'Server on the internet'),
      ramMb: 128,
      interfaces: [{ network: 'wan', address: '203.0.113.10/24' }],
      // It knows nothing about the private network: a reply to 192.168.10.10 has nowhere to go.
      setup: ['setsid nc -lk -p 80 -e /bin/cat </dev/null >/dev/null 2>&1 &'],
    },
  ],
  missions: [
    {
      id: 'masquerade',
      title: t('Dê saída à internet', 'Give the network internet access'),
      instructions: t(
        '**web** (192.168.10.10) precisa acessar a porta 80 de **internet** (203.0.113.10), mas a internet não sabe voltar para 192.168.10.0/24.\n\nFaça **web** usar **gw** como rota padrão e configure **gw** para traduzir a origem dos pacotes que saem pela `eth1` (masquerade).',
        '**web** (192.168.10.10) needs to reach port 80 on **internet** (203.0.113.10), but the internet has no way back to 192.168.10.0/24.\n\nMake **web** use **gw** as its default route and set **gw** to translate the source of packets leaving through `eth1` (masquerade).',
      ),
      hints: [
        t('A tabela de NAT é do tipo `ip`: `nft add table ip nat`, com uma cadeia `type nat hook postrouting`.', 'The NAT table is of type `ip`: `nft add table ip nat`, with a `type nat hook postrouting` chain.'),
        t('Na cadeia, `oifname "eth1" masquerade`.', 'In the chain, `oifname "eth1" masquerade`.'),
        t('Use `tcpdump -ni eth1` em **gw** para ver o endereço de origem que sai.', 'Use `tcpdump -ni eth1` on **gw** to see the source address that goes out.'),
      ],
      checks: [
        { kind: 'exec', id: 'web-default-route', title: t('web usa o gateway como rota padrão', 'web uses the gateway as its default route'), failure: t('web não tem rota padrão por 192.168.10.1.', 'web has no default route through 192.168.10.1.'), weight: 10, node: 'web', run: 'ip route show default', outputMatches: 'via 192\\.168\\.10\\.1 ' },
        { kind: 'exec', id: 'masquerade-rule', title: t('Há uma regra de masquerade no gateway', 'The gateway has a masquerade rule'), failure: t('O ruleset de gw não tem uma regra masquerade.', 'The ruleset on gw has no masquerade rule.'), weight: 15, node: 'gw', run: 'nft list ruleset', outputMatches: 'masquerade' },
        { kind: 'service', id: 'web-to-internet', title: t('web alcança internet:80', 'web reaches internet:80'), failure: t('A conexão de web para 203.0.113.10:80 não se completou.', 'The connection from web to 203.0.113.10:80 did not complete.'), weight: 20, node: 'web', host: '203.0.113.10', port: 80, reachable: true },
        { kind: 'traffic', id: 'source-translated', title: t('Na internet, a origem é o IP do gateway', 'On the internet side the source is the gateway address'), failure: t('Nenhum pacote de 203.0.113.2 para a porta 80 foi visto na rede wan: a origem não foi traduzida.', 'No packet from 203.0.113.2 to port 80 was seen on the wan network: the source was not translated.'), weight: 15, network: 'wan', match: { protocol: 'tcp', srcIp: '203.0.113.2', dstIp: '203.0.113.10', dstPort: 80 }, stimulus: { node: 'web', run: 'nc -z -w 3 203.0.113.10 80 </dev/null' }, expect: 'seen' },
      ],
      solution: [
        { node: 'web', run: 'ip route add default via 192.168.10.1' },
        { node: 'gw', run: "nft add table ip nat && nft 'add chain ip nat postrouting { type nat hook postrouting priority 100; }' && nft add rule ip nat postrouting oifname eth1 masquerade" },
      ],
    },
    {
      id: 'dnat',
      title: t('Publique o servidor interno', 'Publish the internal server'),
      instructions: t(
        'O serviço de **web** escuta na porta **8080** da rede privada, mas o mundo só deve conhecer o endereço do gateway (203.0.113.2) na porta **80**.\n\nConfigure em **gw** um redirecionamento (DNAT) de `203.0.113.2:80` para `192.168.10.10:8080` e confirme, de **internet**, que a resposta vem do servidor interno.',
        'The service on **web** listens on port **8080** of the private network, but the world should only know the gateway address (203.0.113.2) on port **80**.\n\nSet up a DNAT on **gw** from `203.0.113.2:80` to `192.168.10.10:8080` and confirm, from **internet**, that the answer comes from the internal server.',
      ),
      hints: [
        t('Uma cadeia `type nat hook prerouting priority -100` na mesma tabela `nat`.', 'A `type nat hook prerouting priority -100` chain in the same `nat` table.'),
        t('`iifname "eth1" tcp dport 80 dnat to 192.168.10.10:8080`.', '`iifname "eth1" tcp dport 80 dnat to 192.168.10.10:8080`.'),
        t('Capture em **gw** nas duas interfaces: a porta de destino muda de 80 para 8080 e a origem permanece 203.0.113.10.', 'Capture on **gw** on both interfaces: the destination port changes from 80 to 8080 and the source stays 203.0.113.10.'),
      ],
      checks: [
        { kind: 'exec', id: 'dnat-rule', title: t('Há uma regra DNAT para 192.168.10.10:8080', 'There is a DNAT rule to 192.168.10.10:8080'), failure: t('O ruleset de gw não tem um dnat para 192.168.10.10:8080.', 'The ruleset on gw has no dnat to 192.168.10.10:8080.'), weight: 15, node: 'gw', run: 'nft list ruleset', outputMatches: 'dnat to 192\\.168\\.10\\.10:8080' },
        { kind: 'exec', id: 'published', title: t('De fora, o gateway:80 responde como o servidor interno', 'From outside, gateway:80 answers like the internal server'), failure: t('Conectando em 203.0.113.2:80, internet não recebeu a resposta de web.', 'Connecting to 203.0.113.2:80, internet did not get the answer from web.'), weight: 25, node: 'internet', run: 'nc -w 3 203.0.113.2 80 </dev/null', outputMatches: 'web-ok' },
        { kind: 'traffic', id: 'port-translated', title: t('Dentro, o pacote chega em 192.168.10.10:8080', 'Inside, the packet arrives at 192.168.10.10:8080'), failure: t('Nenhum pacote de 203.0.113.10 para 192.168.10.10:8080 foi visto na rede lan.', 'No packet from 203.0.113.10 to 192.168.10.10:8080 was seen on the lan network.'), weight: 15, network: 'lan', match: { protocol: 'tcp', srcIp: '203.0.113.10', dstIp: '192.168.10.10', dstPort: 8080 }, stimulus: { node: 'internet', run: 'nc -w 3 203.0.113.2 80 </dev/null' }, expect: 'seen' },
      ],
      solution: [
        { node: 'gw', run: "nft 'add chain ip nat prerouting { type nat hook prerouting priority -100; }' && nft add rule ip nat prerouting iifname eth1 tcp dport 80 dnat to 192.168.10.10:8080" },
      ],
    },
  ],
};
