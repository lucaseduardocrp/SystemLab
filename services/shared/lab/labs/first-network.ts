import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const firstNetwork: LabDefinition = {
  slug: 'build-your-first-network',
  version: 1,
  category: 'network',
  difficulty: 'beginner',
  minutes: 45,
  driver: 'wasm',
  title: t('Monte sua primeira rede', 'Build your first network'),
  summary: t(
    'Duas máquinas Linux ligadas por uma rede vazia: enderece, acesse por SSH, proteja com firewall, capture o tráfego e corrija o que ficou exposto.',
    'Two Linux machines on an empty network: address them, reach one over SSH, protect it with a firewall, capture traffic and fix what was left exposed.',
  ),
  objectives: [
    t('Configurar endereços IP e sub-rede', 'Configure IP addresses and a subnet'),
    t('Acessar um servidor por SSH com chave', 'Reach a server over SSH with a key'),
    t('Escrever um firewall com nftables que nega por padrão', 'Write a deny-by-default nftables firewall'),
    t('Capturar e ler pacotes com tcpdump', 'Capture and read packets with tcpdump'),
  ],
  prerequisites: [t('Saber digitar comandos em um terminal', 'Being able to type commands in a terminal')],
  skills: ['networks-http', 'network-security'],
  networks: [{ id: 'lan', cidr: '10.0.10.0/24' }],
  nodes: [
    { name: 'web', role: t('Servidor de aplicação', 'Application server'), ramMb: 128, interfaces: [{ network: 'lan' }], setup: [] },
    {
      name: 'db',
      role: t('Servidor de banco de dados', 'Database server'),
      ramMb: 128,
      interfaces: [{ network: 'lan' }],
      setup: [
        // Stands in for the database: a real listener on the PostgreSQL port.
        'setsid nc -lk -p 5432 -e /bin/cat </dev/null >/dev/null 2>&1 &',
        // A forgotten debug service that hands the password to whoever connects.
        "printf '#!/bin/sh\\necho DB_PASSWORD=postgres123\\n' > /usr/bin/legacy-debug && chmod 755 /usr/bin/legacy-debug",
        'setsid nc -lk -p 2323 -e /usr/bin/legacy-debug </dev/null >/dev/null 2>&1 &',
      ],
    },
  ],
  missions: [
    {
      id: 'addressing',
      title: t('Enderece as máquinas', 'Address the machines'),
      instructions: t(
        'As duas máquinas estão na mesma rede, mas sem endereço. Configure **web** com `10.0.10.10/24` e **db** com `10.0.10.20/24` na interface `eth0` e faça uma alcançar a outra.',
        'Both machines share a network but have no address. Give **web** `10.0.10.10/24` and **db** `10.0.10.20/24` on `eth0`, and make one reach the other.',
      ),
      hints: [
        t('Veja as interfaces com `ip -br link`.', 'List the interfaces with `ip -br link`.'),
        t('O comando é `ip addr add … dev eth0`, e a interface precisa estar `up`.', 'The command is `ip addr add … dev eth0`, and the interface must be `up`.'),
      ],
      checks: [
        { kind: 'exec', id: 'addr-web', title: t('web tem 10.0.10.10/24', 'web has 10.0.10.10/24'), failure: t('A eth0 de web não tem o endereço pedido ou está desligada.', 'eth0 on web lacks the requested address or is down.'), weight: 5, node: 'web', run: 'ip -4 -o addr show dev eth0 up', outputMatches: 'inet 10\\.0\\.10\\.10/24' },
        { kind: 'exec', id: 'addr-db', title: t('db tem 10.0.10.20/24', 'db has 10.0.10.20/24'), failure: t('A eth0 de db não tem o endereço pedido ou está desligada.', 'eth0 on db lacks the requested address or is down.'), weight: 5, node: 'db', run: 'ip -4 -o addr show dev eth0 up', outputMatches: 'inet 10\\.0\\.10\\.20/24' },
        { kind: 'traffic', id: 'ping-on-wire', title: t('O ping de web chega à rede', 'The ping from web reaches the wire'), failure: t('Nenhum pacote ICMP de web para db foi visto na rede.', 'No ICMP packet from web to db was seen on the network.'), weight: 10, network: 'lan', match: { protocol: 'icmp', srcIp: '10.0.10.10', dstIp: '10.0.10.20' }, stimulus: { node: 'web', run: 'ping -c 2 -W 2 10.0.10.20' }, expect: 'seen' },
      ],
      solution: [
        { node: 'web', run: 'ip addr add 10.0.10.10/24 dev eth0 && ip link set eth0 up' },
        { node: 'db', run: 'ip addr add 10.0.10.20/24 dev eth0 && ip link set eth0 up' },
      ],
    },
    {
      id: 'ssh',
      title: t('Acesse o banco por SSH', 'Reach the database over SSH'),
      instructions: t(
        'Suba o servidor SSH em **db** e faça **web** entrar como `root` usando uma chave, sem senha.',
        'Start the SSH server on **db** and let **web** log in as `root` with a key, no password.',
      ),
      hints: [
        t('Em db: `ssh-keygen -t ed25519 -N "" -f /etc/ssh/ssh_host_ed25519_key` cria a chave do servidor (`ssh-keygen -A` também serve, mas demora na emulação); depois execute `/usr/sbin/sshd`.', 'On db: `ssh-keygen -t ed25519 -N "" -f /etc/ssh/ssh_host_ed25519_key` creates the server key (`ssh-keygen -A` also works but is slow under emulation); then run `/usr/sbin/sshd`.'),
        t('A chave pública de web vai em `/root/.ssh/authorized_keys` de db.', 'The public key of web goes into `/root/.ssh/authorized_keys` on db.'),
      ],
      checks: [
        { kind: 'exec', id: 'ssh-key-login', title: t('web entra em db com chave', 'web logs into db with a key'), failure: t('O login sem senha de web em db não funcionou.', 'The passwordless login from web to db did not work.'), weight: 20, node: 'web', run: 'ssh -o BatchMode=yes -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ConnectTimeout=10 root@10.0.10.20 hostname', outputMatches: '^db$' },
      ],
      solution: [
        { node: 'db', run: 'ssh-keygen -q -t ed25519 -N "" -f /etc/ssh/ssh_host_ed25519_key && /usr/sbin/sshd && mkdir -p /root/.ssh && chmod 700 /root/.ssh && (setsid sh -c "nc -l -p 9999 > /root/.ssh/authorized_keys" </dev/null >/dev/null 2>&1 &) && sleep 1' },
        { node: 'web', run: 'mkdir -p /root/.ssh && ssh-keygen -q -t ed25519 -N "" -f /root/.ssh/id_ed25519 && nc -w 2 10.0.10.20 9999 < /root/.ssh/id_ed25519.pub; sleep 1' },
      ],
    },
    {
      id: 'firewall',
      title: t('Negue por padrão', 'Deny by default'),
      instructions: t(
        'Em **db**, crie um firewall de entrada com política `drop`. Só podem continuar acessíveis o SSH (22), o banco (5432) e o ping. Cuidado para não se trancar do lado de fora.',
        'On **db**, create an input firewall whose policy is `drop`. Only SSH (22), the database (5432) and ping may stay reachable. Do not lock yourself out.',
      ),
      hints: [
        t('Libere antes o tráfego já estabelecido (`ct state established,related accept`) e a interface `lo`.', 'First accept established traffic (`ct state established,related accept`) and the `lo` interface.'),
        t('Uma cadeia base tem `type filter hook input priority 0; policy drop;`.', 'A base chain reads `type filter hook input priority 0; policy drop;`.'),
      ],
      checks: [
        { kind: 'exec', id: 'fw-policy', title: t('A entrada nega por padrão', 'Input is denied by default'), failure: t('Não há cadeia de entrada com política drop em db.', 'db has no input chain with a drop policy.'), weight: 10, node: 'db', run: 'nft list ruleset', outputMatches: 'hook input[^\\n]*policy drop;' },
        { kind: 'exec', id: 'fw-effective', title: t('5432 aberto e 2323 bloqueado para web', '5432 open and 2323 blocked for web'), failure: t('De web, o SSH, o banco e o ping devem passar e a porta 2323 não pode conectar.', 'From web SSH, the database and ping must pass and port 2323 must not connect.'), weight: 15, node: 'web', run: 'ping -c 1 -W 2 10.0.10.20 >/dev/null && nc -z -w 2 10.0.10.20 5432 </dev/null && nc -z -w 2 10.0.10.20 22 </dev/null && ! nc -z -w 2 10.0.10.20 2323 </dev/null' },
      ],
      solution: [
        { node: 'db', run: "nft add table inet filter && nft 'add chain inet filter input { type filter hook input priority 0; policy drop; }' && nft add rule inet filter input ct state established,related accept && nft add rule inet filter input iif lo accept && nft add rule inet filter input ip protocol icmp accept && nft add rule inet filter input tcp dport '{ 22, 5432 }' accept" },
      ],
    },
    {
      id: 'capture',
      title: t('Veja os pacotes', 'See the packets'),
      instructions: t(
        'Em **db**, capture uma conexão de **web** à porta 5432 e salve em `/root/traffic.pcap`. Depois leia o arquivo com `tcpdump -nr` e identifique o handshake TCP.',
        'On **db**, capture a connection from **web** to port 5432 and save it to `/root/traffic.pcap`. Then read the file with `tcpdump -nr` and spot the TCP handshake.',
      ),
      hints: [
        t('Use dois terminais: um capturando em db e outro conectando de web com `nc 10.0.10.20 5432`.', 'Use two terminals: one capturing on db, the other connecting from web with `nc 10.0.10.20 5432`.'),
        t('`tcpdump -Z root -U -i eth0 -w /root/traffic.pcap tcp port 5432` grava como root, pacote a pacote.', '`tcpdump -Z root -U -i eth0 -w /root/traffic.pcap tcp port 5432` writes as root, packet by packet.'),
      ],
      checks: [
        { kind: 'exec', id: 'capture-file', title: t('A captura contém a conexão ao banco', 'The capture holds the database connection'), failure: t('/root/traffic.pcap não existe ou não tem pacotes para a porta 5432.', '/root/traffic.pcap is missing or has no packet to port 5432.'), weight: 15, node: 'db', run: "tcpdump -nr /root/traffic.pcap 'tcp dst port 5432'", outputMatches: '> 10\\.0\\.10\\.20\\.5432: Flags' },
      ],
      solution: [
        { node: 'db', run: '(setsid tcpdump -Z root -U -i eth0 -w /root/traffic.pcap tcp port 5432 </dev/null >/dev/null 2>&1 &) && sleep 3' },
        { node: 'web', run: 'nc -w 2 10.0.10.20 5432 </dev/null; sleep 2' },
      ],
    },
    {
      id: 'harden',
      title: t('Corrija o que está exposto', 'Fix what is exposed'),
      instructions: t(
        'O firewall esconde, mas não conserta. Em **db**, um serviço de depuração esquecido ainda entrega a senha do banco: encerre-o. Depois desligue o login por senha no SSH.',
        'The firewall hides, it does not fix. On **db** a forgotten debug service still hands out the database password: stop it. Then turn off password login in SSH.',
      ),
      hints: [
        t('`netstat -tlnp` mostra qual processo escuta em cada porta.', '`netstat -tlnp` shows which process listens on each port.'),
        t('Acrescente `PasswordAuthentication no` no início de `/etc/ssh/sshd_config`.', 'Add `PasswordAuthentication no` at the top of `/etc/ssh/sshd_config`.'),
      ],
      checks: [
        { kind: 'exec', id: 'debug-closed', title: t('O serviço de depuração foi encerrado', 'The debug service is gone'), failure: t('Ainda há um processo escutando na porta 2323 de db.', 'A process still listens on port 2323 of db.'), weight: 10, node: 'db', run: "! netstat -tln | grep -q ':2323 '" },
        { kind: 'exec', id: 'ssh-no-password', title: t('SSH sem login por senha', 'SSH without password login'), failure: t('A configuração efetiva do sshd ainda aceita senha.', 'The effective sshd configuration still accepts passwords.'), weight: 10, node: 'db', run: '/usr/sbin/sshd -T', outputMatches: '^[Pp]ass[Ww]ord[Aa]uthentication no$' },
      ],
      solution: [
        { node: 'db', run: "pkill -f '[n]c -lk -p 2323'; sed -i '1i PasswordAuthentication no' /etc/ssh/sshd_config && sleep 1" },
      ],
    },
  ],
};
