import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const networkSecurity: TrackModule = {
  id: 'network-security', area: 'security', level: 'mid',
  title: t('Segurança de redes', 'Network security'),
  summary: t('Superfície de ataque, varreduras, DoS e as defesas de rede: firewall, IDS/IPS, segmentação, VPN, Wi-Fi e protocolos seguros.', 'Attack surface, scanning, DoS and network defences: firewalls, IDS/IPS, segmentation, VPN, Wi-Fi and secure protocols.'),
  lessons: [
    lesson('network-attack-surface', t('A superfície de ataque de uma rede', 'The attack surface of a network'), t(
      `> Use estas técnicas **somente** em redes e laboratórios que você possui ou tem **autorização escrita** para testar. Capturar tráfego alheio é crime em muitos países.

## Camadas e riscos
Cada camada do modelo OSI/TCP-IP tem seus problemas:
- **Enlace (L2)**: ARP e Wi-Fi não autenticam quem responde.
- **Rede (L3)**: IP de origem pode ser forjado (*spoofing*).
- **Transporte (L4)**: portas abertas revelam serviços; o handshake do TCP pode ser abusado.
- **Aplicação (L7)**: DNS, HTTP, SMB... cada protocolo tem suas fraquezas.

## ARP spoofing e Man-in-the-Middle
O ARP associa IP a MAC sem verificação. Um atacante na mesma LAN envia respostas ARP falsas e passa a ficar **no meio** da conversa. Defesas: *Dynamic ARP Inspection*, switches com *port security*, e sobretudo **TLS** de ponta a ponta, que torna o tráfego interceptado inútil.

## Sniffing e leitura de capturas
\`tcpdump\` e **Wireshark** capturam pacotes. Em defesa, servem para investigar incidentes:
\`\`\`
tcpdump -i eth0 -nn 'tcp port 23'
\`\`\`
Um filtro como \`tcp.flags.syn==1 && tcp.flags.ack==0\` no Wireshark mostra tentativas de conexão. Se aparecer senha em texto claro (Telnet, FTP, HTTP), esse é o achado.

## DNS e DHCP
- **DNS spoofing / cache poisoning**: o resolvedor aceita uma resposta falsa. Defesa: **DNSSEC**, portas de origem aleatórias, resolvedores atualizados.
- **DNS tunnelling**: dados escondidos em consultas (nomes longos, muitos TXT). Detecte por volume e entropia dos nomes.
- **DHCP**: um servidor falso entrega gateway/DNS do atacante. Defesa: *DHCP snooping*.`,
      `> Use these techniques **only** on networks and labs you own or have **written authorisation** to test. Capturing other people's traffic is a crime in many countries.

## Layers and risks
Each layer of the OSI/TCP-IP model has its own problems:
- **Link (L2)**: ARP and Wi-Fi do not authenticate who answers.
- **Network (L3)**: the source IP can be forged (*spoofing*).
- **Transport (L4)**: open ports reveal services; the TCP handshake can be abused.
- **Application (L7)**: DNS, HTTP, SMB... each protocol has its weaknesses.

## ARP spoofing and Man-in-the-Middle
ARP maps IP to MAC without verification. An attacker on the same LAN sends fake ARP replies and ends up **in the middle** of the conversation. Defences: *Dynamic ARP Inspection*, switches with *port security*, and above all end-to-end **TLS**, which makes intercepted traffic useless.

## Sniffing and reading captures
\`tcpdump\` and **Wireshark** capture packets. On the defensive side they are used to investigate incidents:
\`\`\`
tcpdump -i eth0 -nn 'tcp port 23'
\`\`\`
A filter such as \`tcp.flags.syn==1 && tcp.flags.ack==0\` in Wireshark shows connection attempts. If a password shows up in clear text (Telnet, FTP, HTTP), that is the finding.

## DNS and DHCP
- **DNS spoofing / cache poisoning**: the resolver accepts a forged answer. Defence: **DNSSEC**, random source ports, patched resolvers.
- **DNS tunnelling**: data hidden in queries (long names, many TXT records). Detect it by volume and name entropy.
- **DHCP**: a rogue server hands out the attacker's gateway/DNS. Defence: *DHCP snooping*.`), [
      ask(t('Por que o ARP spoofing funciona numa LAN?', 'Why does ARP spoofing work on a LAN?'),
        t('O ARP aceita respostas sem autenticar quem as envia', 'ARP accepts replies without authenticating the sender'),
        [t('O ARP usa criptografia fraca', 'ARP uses weak encryption'), t('O ARP só funciona pela internet', 'ARP only works over the internet'), t('O ARP depende do DNS', 'ARP depends on DNS')],
        t('Não há verificação: quem responde por último costuma vencer.', 'There is no verification: whoever answers last often wins.')),
      ask(t('Qual defesa torna inútil o tráfego capturado num ataque MitM?', 'Which defence makes traffic captured in a MitM attack useless?'),
        t('TLS de ponta a ponta com validação de certificado', 'End-to-end TLS with certificate validation'),
        [t('Esconder o SSID', 'Hiding the SSID'), t('Aumentar o MTU', 'Raising the MTU'), t('Desligar o DHCP', 'Turning DHCP off')],
        t('O atacante vê bytes cifrados e não consegue alterá-los sem ser detectado.', 'The attacker sees encrypted bytes and cannot change them undetected.')),
      ask(t('Qual sinal sugere DNS tunnelling?', 'Which sign suggests DNS tunnelling?'),
        t('Muitas consultas com nomes longos e aleatórios para um mesmo domínio', 'Many queries with long random names to one domain'),
        [t('Consultas A para sites populares', 'A queries to popular sites'), t('Respostas com TTL alto', 'Answers with a high TTL'), t('Uso de DNSSEC', 'Use of DNSSEC')],
        t('Os dados exfiltrados viajam dentro do nome consultado.', 'The exfiltrated data travels inside the queried name.')),
    ]),
    lesson('scanning-dos', t('Varreduras e negação de serviço', 'Scanning and denial of service'), t(
      `## Varredura de portas (reconhecimento)
Antes de atacar, alguém descobre **o que está exposto**. Ferramentas como o **Nmap** enviam sondas e classificam portas como abertas, fechadas ou filtradas. Em um pentest autorizado, isso mapeia a superfície de ataque; para o defensor, é um inventário de graça.

\`\`\`
# somente em hosts autorizados
nmap -sS -p 1-1024 192.0.2.10
\`\`\`
**Como detectar**: um único IP tocando muitas portas distintas em pouco tempo, ou muitas conexões que nunca completam o handshake. Um IDS ou os logs do firewall mostram o padrão.

## DoS e DDoS
**DoS** esgota recursos (banda, CPU, memória, tabela de conexões); **DDoS** faz isso a partir de muitas origens.
- **SYN flood**: milhares de SYN sem concluir o handshake enchem a fila de conexões semiabertas. Mitigação: **SYN cookies**, filas maiores, timeouts curtos.
- **Amplificação/reflexão**: o atacante forja o IP da vítima e pede algo pequeno a servidores abertos (DNS, NTP, memcached) que respondem com algo **grande** para a vítima. Mitigação: filtrar spoofing (BCP38), fechar resolvedores abertos.
- **Camada 7**: muitas requisições HTTP legítimas e caras (busca, login).

## Mitigação
- **Rate limiting** por IP/token e *connection limits*.
- **CDN** e **anycast** absorvem volume distribuindo o tráfego.
- **WAF** filtra padrões de L7; serviços de *scrubbing* limpam o tráfego.
- Planeje capacidade, *autoscaling* e um **runbook** de DDoS antes do incidente.

Testar DoS contra sistemas de terceiros é ilegal; em laboratório próprio, use apenas para medir limites e validar mitigações.`,
      `## Port scanning (reconnaissance)
Before attacking, someone finds out **what is exposed**. Tools such as **Nmap** send probes and classify ports as open, closed or filtered. In an authorised pentest this maps the attack surface; for defenders it is a free inventory.

\`\`\`
# authorised hosts only
nmap -sS -p 1-1024 192.0.2.10
\`\`\`
**How to detect it**: a single IP touching many distinct ports in a short time, or many connections that never complete the handshake. An IDS or the firewall logs show the pattern.

## DoS and DDoS
**DoS** exhausts resources (bandwidth, CPU, memory, connection table); **DDoS** does it from many sources.
- **SYN flood**: thousands of SYNs without finishing the handshake fill the half-open connection queue. Mitigation: **SYN cookies**, bigger queues, short timeouts.
- **Amplification/reflection**: the attacker forges the victim's IP and asks open servers (DNS, NTP, memcached) for something small; they answer with something **large** to the victim. Mitigation: filter spoofing (BCP38), close open resolvers.
- **Layer 7**: many legitimate but expensive HTTP requests (search, login).

## Mitigation
- **Rate limiting** per IP/token and *connection limits*.
- **CDN** and **anycast** absorb volume by spreading traffic.
- **WAF** filters L7 patterns; *scrubbing* services clean the traffic.
- Plan capacity, *autoscaling* and a DDoS **runbook** before the incident.

Testing DoS against third-party systems is illegal; in your own lab, use it only to measure limits and validate mitigations.`), [
      ask(t('Qual padrão indica uma varredura de portas?', 'Which pattern indicates a port scan?'),
        t('Um IP tentando muitas portas distintas em pouco tempo', 'One IP trying many distinct ports in a short time'),
        [t('Vários IPs usando a porta 443', 'Several IPs using port 443'), t('Um IP baixando um arquivo grande', 'One IP downloading a big file'), t('Muitas respostas DNS com TTL alto', 'Many DNS answers with a high TTL')],
        t('O que importa é a diversidade de portas por origem.', 'What matters is the variety of ports per source.')),
      ask(t('Como os SYN cookies ajudam contra SYN flood?', 'How do SYN cookies help against a SYN flood?'),
        t('O servidor não guarda estado até o handshake ser concluído', 'The server keeps no state until the handshake completes'),
        [t('Bloqueiam todo o tráfego TCP', 'They block all TCP traffic'), t('Cifram o pacote SYN', 'They encrypt the SYN packet'), t('Aumentam a banda do link', 'They increase link bandwidth')],
        t('A fila de conexões semiabertas deixa de ser o gargalo.', 'The half-open queue stops being the bottleneck.')),
      ask(t('Por que ataques de amplificação são tão eficazes?', 'Why are amplification attacks so effective?'),
        t('Uma requisição pequena com IP forjado gera uma resposta grande para a vítima', 'A small request with a forged IP generates a large answer to the victim'),
        [t('Quebram a criptografia do servidor', 'They break the server encryption'), t('Usam senhas vazadas', 'They use leaked passwords'), t('Exploram falhas do navegador', 'They exploit browser flaws')],
        t('Daí a importância de filtrar spoofing e fechar resolvedores abertos.', 'Hence the importance of filtering spoofing and closing open resolvers.')),
    ]),
    lesson('network-defences', t('Defesas de rede', 'Network defences'), t(
      `## Firewalls
- **Stateless**: avalia cada pacote isoladamente por IP/porta/protocolo.
- **Stateful**: lembra das conexões; só aceita respostas de conexões iniciadas por dentro.
- Regras são lidas **de cima para baixo**; a primeira que casar vale. Termine com **default deny** e liste só o necessário (*allow-list*).

\`\`\`
allow tcp any 443
allow tcp 10.0.0.0/8 22
deny  any any any   # default deny
\`\`\`

## IDS e IPS
- **IDS** detecta e alerta; **IPS** fica *inline* e bloqueia.
- **Snort** e **Suricata** usam **assinaturas** (padrões conhecidos, poucas falsas positivas, cegas a novidades) e **anomalia** (desvio do normal, acha o novo, mas gera mais ruído).

## Segmentação
Divida a rede em **VLANs/sub-redes** por função e confiança. A **DMZ** isola servidores públicos da rede interna. Segmentar limita o **movimento lateral**: um host comprometido não enxerga tudo.

## VPN, zero trust e NAC
- **VPN** (IPsec, **WireGuard**, OpenVPN) cria um canal cifrado entre redes ou usuário e rede.
- **Zero trust**: "nunca confie, sempre verifique". Identidade, estado do dispositivo e contexto a cada acesso, e privilégio mínimo, em vez de confiar no "estar dentro da rede".
- **NAC** (802.1X) só admite dispositivos autenticados e em conformidade.

Defesa em profundidade: nenhuma camada é suficiente sozinha.`,
      `## Firewalls
- **Stateless**: evaluates each packet alone by IP/port/protocol.
- **Stateful**: remembers connections; only accepts replies to connections started from inside.
- Rules are read **top to bottom**; the first match wins. End with **default deny** and list only what is needed (*allow-list*).

\`\`\`
allow tcp any 443
allow tcp 10.0.0.0/8 22
deny  any any any   # default deny
\`\`\`

## IDS and IPS
- **IDS** detects and alerts; **IPS** sits *inline* and blocks.
- **Snort** and **Suricata** use **signatures** (known patterns, few false positives, blind to novelty) and **anomaly** detection (deviation from normal, finds the new but is noisier).

## Segmentation
Split the network into **VLANs/subnets** by function and trust. The **DMZ** isolates public servers from the internal network. Segmentation limits **lateral movement**: a compromised host does not see everything.

## VPN, zero trust and NAC
- **VPN** (IPsec, **WireGuard**, OpenVPN) creates an encrypted channel between networks or user and network.
- **Zero trust**: "never trust, always verify". Identity, device posture and context on every access, plus least privilege, instead of trusting "being inside the network".
- **NAC** (802.1X) only admits authenticated, compliant devices.

Defence in depth: no single layer is enough.`), [
      ask(t('Em uma lista de regras de firewall, o que acontece quando um pacote casa com a primeira regra?', 'In a firewall rule list, what happens when a packet matches the first rule?'),
        t('A ação dessa regra é aplicada e as demais são ignoradas', 'That rule action is applied and the rest are ignored'),
        [t('Todas as regras são avaliadas e vence a última', 'All rules are evaluated and the last wins'), t('O pacote é sempre descartado', 'The packet is always dropped'), t('O firewall pede confirmação ao admin', 'The firewall asks the admin to confirm')],
        t('Por isso a ordem das regras importa.', 'That is why rule order matters.')),
      ask(t('Qual a principal diferença entre IDS e IPS?', 'What is the main difference between IDS and IPS?'),
        t('O IPS fica inline e pode bloquear; o IDS apenas detecta e alerta', 'The IPS sits inline and can block; the IDS only detects and alerts'),
        [t('O IDS cifra o tráfego, o IPS não', 'The IDS encrypts traffic, the IPS does not'), t('O IPS só funciona em Wi-Fi', 'The IPS only works on Wi-Fi'), t('O IDS substitui o firewall', 'The IDS replaces the firewall')],
        t('Inline traz poder de bloqueio, mas também risco de derrubar tráfego legítimo.', 'Inline brings blocking power, but also the risk of dropping legitimate traffic.')),
      ask(t('Qual o principal benefício da segmentação de rede?', 'What is the main benefit of network segmentation?'),
        t('Limitar o movimento lateral após um comprometimento', 'Limiting lateral movement after a compromise'),
        [t('Aumentar a velocidade do Wi-Fi', 'Increasing Wi-Fi speed'), t('Eliminar a necessidade de patches', 'Removing the need for patches'), t('Dispensar senhas', 'Making passwords unnecessary')],
        t('O estrago de um host invadido fica contido na sua zona.', 'The damage of a breached host stays inside its zone.')),
    ]),
    lesson('wireless-protocols', t('Wi-Fi, protocolos e design seguro', 'Wi-Fi, protocols and secure design'), t(
      `## Segurança Wi-Fi
- **WEP**: quebrado, não use.
- **WPA2**: bom com senha forte (AES-CCMP); vulnerável a senhas fracas capturadas num handshake e testadas offline.
- **WPA3**: SAE resiste a ataques offline de dicionário e dá sigilo futuro. Em empresas, use **WPA2/3-Enterprise (802.1X)** com certificados.
- **Evil twin**: ponto de acesso falso com o mesmo SSID para enganar clientes. Defesa: validar certificado do RADIUS, não conectar-se automaticamente a redes abertas, usar VPN.
- **Deauthentication**: quadros de gerência forjados derrubam clientes; o **802.11w (PMF)** protege contra isso.

## Protocolos inseguros e substitutos
| Inseguro | Problema | Use |
|---|---|---|
| Telnet | senha em texto claro | **SSH** |
| FTP | texto claro | **SFTP/FTPS** |
| HTTP | sem sigilo/integridade | **HTTPS** |
| SMBv1 | falhas graves, sem cifra | **SMBv3** (ou desligar) |
| SNMP v1/v2c | community em texto claro | **SNMPv3** |

## Endurecendo o SSH
\`\`\`
PermitRootLogin no
PasswordAuthentication no
AllowUsers deploy
\`\`\`
Use chaves, MFA, *fail2ban* e limite a origem por firewall/VPN.

## Design seguro
Menor privilégio, *default deny*, segmentar, cifrar em trânsito, monitorar e **desligar o que não usa**.`,
      `## Wi-Fi security
- **WEP**: broken, do not use.
- **WPA2**: good with a strong passphrase (AES-CCMP); weak passphrases can be captured in a handshake and tested offline.
- **WPA3**: SAE resists offline dictionary attacks and provides forward secrecy. In companies use **WPA2/3-Enterprise (802.1X)** with certificates.
- **Evil twin**: a fake access point with the same SSID to trick clients. Defence: validate the RADIUS certificate, do not auto-join open networks, use a VPN.
- **Deauthentication**: forged management frames knock clients off; **802.11w (PMF)** protects against it.

## Insecure protocols and replacements
| Insecure | Problem | Use |
|---|---|---|
| Telnet | clear-text password | **SSH** |
| FTP | clear text | **SFTP/FTPS** |
| HTTP | no confidentiality/integrity | **HTTPS** |
| SMBv1 | serious flaws, no encryption | **SMBv3** (or disable) |
| SNMP v1/v2c | clear-text community | **SNMPv3** |

## Hardening SSH
\`\`\`
PermitRootLogin no
PasswordAuthentication no
AllowUsers deploy
\`\`\`
Use keys, MFA, *fail2ban*, and restrict the source by firewall/VPN.

## Secure design
Least privilege, *default deny*, segment, encrypt in transit, monitor and **turn off what you do not use**.`), [
      ask(t('Qual protocolo Wi-Fi não deve mais ser usado por estar quebrado?', 'Which Wi-Fi protocol must no longer be used because it is broken?'),
        t('WEP', 'WEP'),
        [t('WPA3', 'WPA3'), t('WPA2-Enterprise', 'WPA2-Enterprise'), t('802.11w', '802.11w')],
        t('O WEP pode ser quebrado em minutos.', 'WEP can be broken in minutes.')),
      ask(t('Qual o substituto seguro do Telnet?', 'What is the secure replacement for Telnet?'),
        t('SSH', 'SSH'),
        [t('FTP', 'FTP'), t('SNMPv1', 'SNMPv1'), t('HTTP', 'HTTP')],
        t('SSH cifra a sessão e permite autenticação por chave.', 'SSH encrypts the session and allows key authentication.')),
      ask(t('Qual configuração endurece um servidor SSH?', 'Which setting hardens an SSH server?'),
        t('Desabilitar login de root e autenticação por senha, usando chaves', 'Disabling root login and password authentication, using keys'),
        [t('Liberar a porta 22 para todos e manter senhas', 'Opening port 22 to everyone and keeping passwords'), t('Trocar a porta para 2222 apenas', 'Only changing the port to 2222'), t('Habilitar Telnet como reserva', 'Enabling Telnet as a fallback')],
        t('Mudar a porta é obscuridade; chaves e restrição de acesso é segurança real.', 'Changing the port is obscurity; keys and access restriction are real security.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'firewall-eval', title: t('Avaliar regras de firewall', 'Evaluate firewall rules'),
      prompt: t('Cada regra é `"ação protocolo porta"` (ação `allow` ou `deny`; protocolo e porta podem ser `any`). O pacote é `"protocolo porta"`. A **primeira** regra que casar decide; se nenhuma casar, vale o **default deny**. Devolva `"allow"` ou `"deny"`.', 'Each rule is `"action protocol port"` (action `allow` or `deny`; protocol and port may be `any`). The packet is `"protocol port"`. The **first** matching rule decides; if none match, **default deny** applies. Return `"allow"` or `"deny"`.'),
      functionName: 'evaluateFirewall', params: 'rules: string[], packet: string', returns: 'string',
      cases: [
        { args: [['allow tcp 22', 'deny tcp any', 'allow tcp 443'], 'tcp 22'], expected: 'allow' },
        { args: [['allow tcp 22', 'deny tcp any', 'allow tcp 443'], 'tcp 443'], expected: 'deny' },
        { args: [['allow tcp 22', 'deny tcp any', 'allow tcp 443'], 'udp 53'], expected: 'deny' },
        { args: [['allow tcp 80', 'allow udp 53'], 'udp 53'], expected: 'allow' },
        { args: [[], 'tcp 80'], expected: 'deny' },
        { args: [['deny any any', 'allow tcp 80'], 'tcp 80'], expected: 'deny' },
        { args: [['allow any 443'], 'udp 443'], expected: 'allow' },
      ],
      solution: `function evaluateFirewall(rules, packet) {
  const parts = packet.split(' ');
  const proto = parts[0];
  const port = parts[1];
  for (const rule of rules) {
    const fields = rule.split(' ');
    const protoOk = fields[1] === 'any' || fields[1] === proto;
    const portOk = fields[2] === 'any' || fields[2] === port;
    if (protoOk && portOk) return fields[0];
  }
  return 'deny';
}`,
    }),
    challenge({
      id: 'port-scan-detect', title: t('Detectar varredura de portas', 'Detect a port scan'),
      prompt: t('Cada evento é `"ip:porta"` (tentativa de conexão). Devolva, em ordem alfabética, os IPs que tentaram **pelo menos `threshold` portas distintas**. Repetir a mesma porta não conta mais de uma vez.', 'Each event is `"ip:port"` (a connection attempt). Return, in alphabetical order, the IPs that tried **at least `threshold` distinct ports**. Repeating the same port counts only once.'),
      functionName: 'detectPortScan', params: 'events: string[], threshold: number', returns: 'string[]',
      cases: [
        { args: [['1.1.1.1:22', '1.1.1.1:80', '1.1.1.1:443', '2.2.2.2:80', '2.2.2.2:80'], 3], expected: ['1.1.1.1'] },
        { args: [['1.1.1.1:22', '1.1.1.1:80', '1.1.1.1:443', '2.2.2.2:80', '2.2.2.2:80'], 1], expected: ['1.1.1.1', '2.2.2.2'] },
        { args: [[], 2], expected: [] },
        { args: [['a:1', 'a:1', 'a:1'], 2], expected: [] },
        { args: [['9.9.9.9:1', '9.9.9.9:2', '8.8.8.8:1', '8.8.8.8:2'], 2], expected: ['8.8.8.8', '9.9.9.9'] },
      ],
      solution: `function detectPortScan(events, threshold) {
  const ports = {};
  for (const event of events) {
    const cut = event.lastIndexOf(':');
    const source = event.slice(0, cut);
    if (!ports[source]) ports[source] = new Set();
    ports[source].add(event.slice(cut + 1));
  }
  return Object.keys(ports).filter((source) => ports[source].size >= threshold).sort();
}`,
    }),
    challenge({
      id: 'classify-ip', title: t('Classificar endereços IPv4', 'Classify IPv4 addresses'),
      prompt: t('Classifique um IPv4 como `"loopback"` (127.0.0.0/8), `"private"` (10/8, 172.16/12, 192.168/16), `"link-local"` (169.254/16), `"public"` ou `"invalid"` (não tem 4 números inteiros de 0 a 255).', 'Classify an IPv4 address as `"loopback"` (127.0.0.0/8), `"private"` (10/8, 172.16/12, 192.168/16), `"link-local"` (169.254/16), `"public"` or `"invalid"` (not 4 integers from 0 to 255).'),
      functionName: 'classifyIp', params: 'ip: string', returns: 'string',
      cases: [
        { args: ['127.0.0.1'], expected: 'loopback' },
        { args: ['192.168.1.10'], expected: 'private' },
        { args: ['8.8.8.8'], expected: 'public' },
        { args: ['172.16.0.1'], expected: 'private' },
        { args: ['172.32.0.1'], expected: 'public' },
        { args: ['172.15.255.255'], expected: 'public' },
        { args: ['169.254.10.1'], expected: 'link-local' },
        { args: ['256.1.1.1'], expected: 'invalid' },
        { args: ['10.0.0'], expected: 'invalid' },
      ],
      solution: `function classifyIp(ip) {
  const parts = ip.split('.');
  if (parts.length !== 4) return 'invalid';
  const n = parts.map((x) => (x !== '' && x.length <= 3 && Number.isInteger(Number(x)) ? Number(x) : -1));
  if (n.some((x) => x < 0 || x > 255)) return 'invalid';
  if (n[0] === 127) return 'loopback';
  if (n[0] === 10 || (n[0] === 172 && n[1] >= 16 && n[1] <= 31) || (n[0] === 192 && n[1] === 168)) return 'private';
  if (n[0] === 169 && n[1] === 254) return 'link-local';
  return 'public';
}`,
    }),
    challenge({
      id: 'find-segment', title: t('Em qual segmento está o IP?', 'Which segment is the IP in?'),
      prompt: t('Dado um IPv4 e uma lista de blocos CIDR (`"10.0.5.0/24"`), devolva o bloco **mais específico** (maior prefixo) que contém o IP, ou `null` se nenhum contiver.', 'Given an IPv4 address and a list of CIDR blocks (`"10.0.5.0/24"`), return the **most specific** block (longest prefix) containing the IP, or `null` if none does.'),
      functionName: 'findSegment', params: 'ip: string, cidrs: string[]', returns: 'string | null',
      cases: [
        { args: ['10.0.5.9', ['10.0.0.0/8', '10.0.5.0/24']], expected: '10.0.5.0/24' },
        { args: ['192.168.1.5', ['10.0.0.0/8']], expected: null },
        { args: ['10.1.2.3', ['10.0.0.0/8', '10.0.5.0/24']], expected: '10.0.0.0/8' },
        { args: ['203.0.113.77', ['203.0.113.0/25', '203.0.113.64/26']], expected: '203.0.113.64/26' },
        { args: ['203.0.113.130', ['203.0.113.0/25']], expected: null },
        { args: ['1.2.3.4', ['0.0.0.0/0']], expected: '0.0.0.0/0' },
        { args: ['10.0.0.1', []], expected: null },
      ],
      solution: `function toInt(ip) {
  const p = ip.split('.').map(Number);
  return ((p[0] * 256 + p[1]) * 256 + p[2]) * 256 + p[3];
}
function findSegment(ip, cidrs) {
  const address = toInt(ip);
  let best = null;
  let bestLength = -1;
  for (const cidr of cidrs) {
    const pieces = cidr.split('/');
    const length = Number(pieces[1]);
    const size = Math.pow(2, 32 - length);
    const start = Math.floor(toInt(pieces[0]) / size) * size;
    if (address >= start && address < start + size && length > bestLength) {
      best = cidr;
      bestLength = length;
    }
  }
  return best;
}`,
    }),
  ],
  projects: [], designProblems: [],
};
