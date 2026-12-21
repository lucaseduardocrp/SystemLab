import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const networkSegmentation: LabDefinition = {
  slug: 'network-segmentation',
  version: 1,
  category: 'network',
  difficulty: 'intermediate',
  minutes: 30,
  driver: 'wasm',
  title: t('Segmente a rede', 'Segment the network'),
  summary: t('O roteamento funciona até demais: o escritório alcança o banco. Deixe passar só o necessário.', 'Routing works too well: the office reaches the database. Let through only what is needed.'),
  objectives: [t('Filtrar tráfego encaminhado', 'Filter forwarded traffic'), t('Negar por padrão entre segmentos', 'Deny by default between segments')],
  prerequisites: [t('Roteamento e nftables básico', 'Routing and basic nftables')],
  skills: ['network-security'],
  networks: [{ id: 'office', cidr: '10.0.1.0/24' }, { id: 'servers', cidr: '10.0.2.0/24' }],
  nodes: [
    { name: 'client', role: t('Estação do escritório', 'Office workstation'), ramMb: 128, interfaces: [{ network: 'office', address: '10.0.1.10/24' }], setup: ['ip route add 10.0.2.0/24 via 10.0.1.1'] },
    { name: 'router', role: t('Firewall entre segmentos', 'Firewall between segments'), ramMb: 128, interfaces: [{ network: 'office', address: '10.0.1.1/24' }, { network: 'servers', address: '10.0.2.1/24' }], setup: ['echo 1 > /proc/sys/net/ipv4/ip_forward'] },
    {
      name: 'server',
      role: t('Aplicação e banco', 'Application and database'),
      ramMb: 128,
      interfaces: [{ network: 'servers', address: '10.0.2.10/24' }],
      setup: [
        'ip route add 10.0.1.0/24 via 10.0.2.1',
        'setsid nc -lk -p 80 -e /bin/cat </dev/null >/dev/null 2>&1 &',
        'setsid nc -lk -p 5432 -e /bin/cat </dev/null >/dev/null 2>&1 &',
      ],
    },
  ],
  missions: [
    {
      id: 'segment',
      title: t('Só a porta 80 atravessa', 'Only port 80 crosses'),
      instructions: t('No **router**, crie uma cadeia `forward` com política `drop`. Do escritório para os servidores só a porta TCP 80 pode passar (e as respostas).', 'On the **router**, create a `forward` chain with a `drop` policy. From the office to the servers only TCP port 80 may pass (plus the replies).'),
      hints: [
        t('Use `hook forward`, não `input`: o tráfego apenas atravessa o roteador.', 'Use `hook forward`, not `input`: the traffic only crosses the router.'),
        t('Sem `ct state established,related accept`, a resposta não volta.', 'Without `ct state established,related accept` the reply never returns.'),
      ],
      checks: [
        { kind: 'exec', id: 'forward-drop', title: t('Encaminhamento nega por padrão', 'Forwarding denies by default'), failure: t('Não há cadeia forward com política drop no roteador.', 'The router has no forward chain with a drop policy.'), weight: 30, node: 'router', run: 'nft list ruleset', outputMatches: 'hook forward[^\\n]*policy drop;' },
        { kind: 'exec', id: 'only-http', title: t('Web passa, banco não', 'Web passes, database does not'), failure: t('Do cliente, a porta 80 deve conectar e a 5432 não.', 'From the client, port 80 must connect and 5432 must not.'), weight: 50, node: 'client', run: 'nc -z -w 2 10.0.2.10 80 </dev/null && ! nc -z -w 2 10.0.2.10 5432 </dev/null' },
        { kind: 'exec', id: 'no-ping', title: t('Nada além do necessário', 'Nothing beyond what is needed'), failure: t('A porta 80 deve funcionar e o ping ao servidor deve ser barrado.', 'Port 80 must work and ping to the server must be blocked.'), weight: 20, node: 'client', run: 'nc -z -w 2 10.0.2.10 80 </dev/null && ! ping -c 1 -W 2 10.0.2.10' },
      ],
      solution: [
        { node: 'router', run: "nft add table inet filter && nft 'add chain inet filter forward { type filter hook forward priority 0; policy drop; }' && nft add rule inet filter forward ct state established,related accept && nft add rule inet filter forward ip saddr 10.0.1.0/24 ip daddr 10.0.2.0/24 tcp dport 80 accept" },
      ],
    },
  ],
};
