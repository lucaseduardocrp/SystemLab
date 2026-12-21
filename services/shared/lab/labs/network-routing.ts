import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const networkRouting: LabDefinition = {
  slug: 'network-routing',
  version: 1,
  category: 'network',
  difficulty: 'intermediate',
  minutes: 30,
  driver: 'wasm',
  title: t('Roteie entre duas sub-redes', 'Route between two subnets'),
  summary: t('Um cliente e um servidor em redes diferentes. Transforme a máquina do meio em roteador.', 'A client and a server on different networks. Turn the machine in the middle into a router.'),
  objectives: [t('Habilitar o encaminhamento de pacotes', 'Enable packet forwarding'), t('Configurar rotas', 'Configure routes')],
  prerequisites: [t('Endereçamento IP e sub-redes', 'IP addressing and subnets')],
  skills: ['networks-http'],
  networks: [{ id: 'office', cidr: '10.0.1.0/24' }, { id: 'servers', cidr: '10.0.2.0/24' }],
  nodes: [
    { name: 'client', role: t('Estação do escritório', 'Office workstation'), ramMb: 128, interfaces: [{ network: 'office', address: '10.0.1.10/24' }], setup: [] },
    { name: 'router', role: t('Roteador', 'Router'), ramMb: 128, interfaces: [{ network: 'office', address: '10.0.1.1/24' }, { network: 'servers', address: '10.0.2.1/24' }], setup: ['echo 0 > /proc/sys/net/ipv4/ip_forward'] },
    { name: 'server', role: t('Servidor interno', 'Internal server'), ramMb: 128, interfaces: [{ network: 'servers', address: '10.0.2.10/24' }], setup: ['setsid nc -lk -p 80 -e /bin/cat </dev/null >/dev/null 2>&1 &'] },
  ],
  missions: [
    {
      id: 'forward',
      title: t('Faça o roteador encaminhar', 'Make the router forward'),
      instructions: t('Habilite o encaminhamento IPv4 em **router**.', 'Enable IPv4 forwarding on **router**.'),
      hints: [t('A chave fica em `/proc/sys/net/ipv4/ip_forward`.', 'The switch lives in `/proc/sys/net/ipv4/ip_forward`.')],
      checks: [
        { kind: 'exec', id: 'ip-forward', title: t('Encaminhamento ligado', 'Forwarding enabled'), failure: t('O roteador ainda não encaminha pacotes.', 'The router still does not forward packets.'), weight: 25, node: 'router', run: 'cat /proc/sys/net/ipv4/ip_forward', outputMatches: '^1$' },
      ],
      solution: [{ node: 'router', run: 'echo 1 > /proc/sys/net/ipv4/ip_forward' }],
    },
    {
      id: 'routes',
      title: t('Ensine o caminho', 'Teach the way'),
      instructions: t('Faça **client** (10.0.1.10) acessar a porta 80 de **server** (10.0.2.10). Lembre que a resposta precisa de caminho de volta.', 'Let **client** (10.0.1.10) reach port 80 of **server** (10.0.2.10). Remember the reply needs a way back.'),
      hints: [
        t('`ip route add <rede> via <roteador>`.', '`ip route add <network> via <router>`.'),
        t('As duas pontas precisam de rota.', 'Both ends need a route.'),
      ],
      checks: [
        { kind: 'traffic', id: 'crosses-router', title: t('Pacotes do cliente chegam à rede de servidores', 'Client packets reach the server network'), failure: t('Nenhum pacote de 10.0.1.10 apareceu na rede servers.', 'No packet from 10.0.1.10 showed up on the servers network.'), weight: 25, network: 'servers', match: { protocol: 'icmp', srcIp: '10.0.1.10', dstIp: '10.0.2.10' }, stimulus: { node: 'client', run: 'ping -c 2 -W 2 10.0.2.10' }, expect: 'seen' },
        { kind: 'service', id: 'web-reachable', title: t('Cliente alcança o servidor na porta 80', 'Client reaches the server on port 80'), failure: t('A conexão TCP não se completou.', 'The TCP connection did not complete.'), weight: 50, node: 'client', host: '10.0.2.10', port: 80, reachable: true },
      ],
      solution: [
        { node: 'client', run: 'ip route add 10.0.2.0/24 via 10.0.1.1' },
        { node: 'server', run: 'ip route add 10.0.1.0/24 via 10.0.2.1' },
      ],
    },
  ],
};
