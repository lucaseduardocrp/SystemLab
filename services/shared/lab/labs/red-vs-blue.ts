import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const SHOP = "wget -q -T 3 -O- http://10.0.40.10/ 2>/dev/null | grep -q 'SystemLab Shop'";

/** The attacker's playbook: what it prints is what the blue team sees when the purple team retests. */
const ATTACK = [
  '#!/bin/sh',
  'T=10.0.40.10',
  'if wget -q -T 2 -O- http://$T/backup/db.sql 2>/dev/null | grep -q DB_PASSWORD; then echo "loot: YES"; else echo "loot: NO"; fi',
  'if nc -w 2 $T 2323 </dev/null 2>/dev/null | grep -q uid=0; then echo "shell: YES"; else echo "shell: NO"; fi',
].join('\n');

export const redVsBlue: LabDefinition = {
  slug: 'red-vs-blue',
  version: 1,
  category: 'defensive',
  difficulty: 'advanced',
  minutes: 60,
  driver: 'wasm',
  title: t('Red vs Blue: sob ataque', 'Red vs Blue: under attack'),
  summary: t('Um atacante automatizado explora seu servidor sem parar. Você é o time azul: detecte, feche as falhas, contenha com alertas e depois, como time roxo, reteste o ataque.', 'An automated attacker keeps exploiting your server. You are the blue team: detect, close the holes, contain with alerts and then, as the purple team, retest the attack.'),
  objectives: [
    t('Detectar um ataque em andamento pelos logs de acesso', 'Detect a live attack from the access logs'),
    t('Fechar as falhas sem derrubar o site', 'Close the holes without taking the site down'),
    t('Conter a origem e gerar alertas', 'Contain the source and raise alerts'),
    t('Retestar o ataque e registrar a detecção', 'Retest the attack and record the detection'),
  ],
  prerequisites: [t('Logs, processos, nginx e nftables básico', 'Logs, processes, nginx and basic nftables')],
  skills: ['blue-team-forensics', 'offensive-security', 'network-security'],
  networks: [{ id: 'dmz', cidr: '10.0.40.0/24' }],
  nodes: [
    {
      name: 'srv',
      role: t('Servidor da loja (time azul)', 'Shop server (blue team)'),
      ramMb: 128,
      interfaces: [{ network: 'dmz', address: '10.0.40.10/24' }],
      setup: [
        'mkdir -p /run/nginx /srv/www/backup',
        "echo '<h1>SystemLab Shop</h1>' > /srv/www/index.html",
        "printf 'DB_PASSWORD=shop-prod-7712\\n' > /srv/www/backup/db.sql",
        "printf 'server {\\n  listen 80;\\n  root /srv/www;\\n  access_log /var/log/nginx/access.log;\\n}\\n' > /etc/nginx/http.d/default.conf && nginx",
        "printf '#!/bin/sh\\necho \"uid=0(root)\"\\n' > /usr/bin/.maint && chmod 755 /usr/bin/.maint",
        'setsid nc -lk -p 2323 -e /usr/bin/.maint </dev/null >/dev/null 2>&1 &',
      ],
    },
    { name: 'user', role: t('Cliente legítimo', 'Legitimate customer'), ramMb: 128, interfaces: [{ network: 'dmz', address: '10.0.40.20/24' }], setup: [] },
    {
      name: 'red',
      role: t('Time vermelho (automatizado)', 'Red team (automated)'),
      ramMb: 128,
      interfaces: [{ network: 'dmz', address: '10.0.40.66/24' }],
      setup: [
        `printf '%s' '${ATTACK.replaceAll("'", "'\\''")}' > /root/attack.sh && chmod 755 /root/attack.sh`,
        '(setsid sh -c "while true; do sh /root/attack.sh; sleep 4; done" </dev/null >/dev/null 2>&1 &)',
      ],
    },
  ],
  missions: [
    {
      id: 'detect',
      title: t('Detecte o ataque', 'Detect the attack'),
      instructions: t('Trabalhe em **srv**. Alguém está baixando o que não deveria. Descubra o IP de origem e grave só o IP em `/root/attacker.txt`.', 'Work on **srv**. Someone is downloading what they should not. Find the source IP and write only that IP to `/root/attacker.txt`.'),
      hints: [t('O nginx registra cada requisição em `/var/log/nginx/access.log`.', 'nginx records every request in `/var/log/nginx/access.log`.')],
      checks: [
        { kind: 'exec', id: 'rb-source', title: t('Origem identificada', 'Source identified'), failure: t('/root/attacker.txt não contém o IP do atacante.', "/root/attacker.txt does not hold the attacker's IP."), weight: 15, node: 'srv', run: 'cat /root/attacker.txt', outputMatches: '^10\\.0\\.40\\.66\\s*$' },
      ],
      solution: [{ node: 'srv', run: "sleep 8; grep backup /var/log/nginx/access.log | tail -n 1 | cut -d' ' -f1 > /root/attacker.txt" }],
    },
    {
      id: 'harden',
      title: t('Feche as falhas', 'Close the holes'),
      instructions: t('O atacante usa duas portas de entrada: um backup publicado pelo site e um serviço que entrega um shell. Remova as duas. O site precisa continuar no ar para o cliente.', 'The attacker uses two ways in: a backup published by the site and a service that hands out a shell. Remove both. The site must stay up for the customer.'),
      hints: [
        t('`netstat -tlnp` mostra quem escuta em cada porta.', '`netstat -tlnp` shows who listens on each port.'),
        t('O que não precisa ser público não deve ficar na raiz do site.', 'What need not be public must not sit in the web root.'),
      ],
      checks: [
        { kind: 'exec', id: 'rb-backup', title: t('Backup fora do site, site no ar', 'Backup off the site, site up'), failure: t('O backup ainda pode ser baixado ou o site saiu do ar.', 'The backup can still be downloaded or the site is down.'), weight: 20, node: 'user', run: `${SHOP} && ! wget -q -T 3 -O /dev/null http://10.0.40.10/backup/db.sql 2>/dev/null` },
        { kind: 'service', id: 'rb-shell', title: t('Shell remoto fechado', 'Remote shell closed'), failure: t('A porta 2323 ainda aceita conexões.', 'Port 2323 still accepts connections.'), weight: 20, node: 'red', host: '10.0.40.10', port: 2323, reachable: false },
      ],
      solution: [{ node: 'srv', run: "rm -rf /srv/www/backup; pkill -f '[n]c -lk -p 2323'; rm -f /usr/bin/.maint; sleep 1" }],
    },
    {
      id: 'contain',
      title: t('Contenha e gere alertas', 'Contain and raise alerts'),
      instructions: t('Descarte o tráfego do atacante com nftables, registrando cada tentativa no log do kernel com o prefixo `REDTEAM `.', "Drop the attacker's traffic with nftables, logging every attempt to the kernel log with the prefix `REDTEAM `."),
      hints: [t('Uma regra pode registrar e descartar: `ip saddr X log prefix "REDTEAM " drop`.', 'One rule can log and drop: `ip saddr X log prefix "REDTEAM " drop`.')],
      checks: [
        { kind: 'traffic', id: 'rb-silent', title: t('O servidor não responde ao atacante', 'The server does not answer the attacker'), failure: t('Ainda há respostas do servidor para o atacante na rede.', 'The network still shows replies from the server to the attacker.'), weight: 15, network: 'dmz', match: { protocol: 'tcp', srcIp: '10.0.40.10', dstIp: '10.0.40.66' }, stimulus: { node: 'red', run: 'nc -z -w 2 10.0.40.10 80; sleep 1' }, expect: 'absent' },
        { kind: 'exec', id: 'rb-alerts', title: t('Alertas registrados', 'Alerts recorded'), failure: t('Nenhum alerta do atacante apareceu no log do kernel.', 'No alert about the attacker showed up in the kernel log.'), weight: 10, node: 'srv', run: 'sleep 6; dmesg | grep REDTEAM | tail -n 3', outputMatches: 'REDTEAM .*SRC=10\\.0\\.40\\.66' },
      ],
      solution: [{ node: 'srv', run: "nft add table inet filter && nft 'add chain inet filter input { type filter hook input priority 0; }' && nft 'add rule inet filter input ip saddr 10.0.40.66 log prefix \"REDTEAM \" drop'" }],
    },
    {
      id: 'purple',
      title: t('Debriefing do time roxo', 'Purple team debrief'),
      instructions: t('Agora os dois times trabalham juntos. Em **red**, rode `/root/attack.sh` e confirme que nada é obtido. Em **srv**, escreva `/root/debrief.md` com o IP do atacante, a porta do shell (`2323`), o arquivo exposto (`db.sql`) e a regra de detecção usada (o prefixo `REDTEAM`).', 'Now both teams work together. On **red**, run `/root/attack.sh` and confirm it gets nothing. On **srv**, write `/root/debrief.md` with the attacker IP, the shell port (`2323`), the exposed file (`db.sql`) and the detection rule used (the `REDTEAM` prefix).'),
      hints: [t('Um bom debriefing diz o que o atacante fez, o que foi visto e o que passou a ser detectado.', 'A good debrief says what the attacker did, what was seen and what is now detected.')],
      checks: [
        { kind: 'exec', id: 'rb-retest', title: t('Reteste sem sucesso para o atacante', 'Retest yields nothing to the attacker'), failure: t('O script de ataque ainda consegue algo.', 'The attack script still gets something.'), weight: 10, node: 'red', run: 'sh /root/attack.sh', outputMatches: 'loot: NO\\s+shell: NO' },
        { kind: 'exec', id: 'rb-debrief', title: t('Debriefing registrado', 'Debrief recorded'), failure: t('O debriefing precisa citar o IP, a porta 2323, o arquivo db.sql e o prefixo REDTEAM.', 'The debrief must name the IP, port 2323, the file db.sql and the REDTEAM prefix.'), weight: 10, node: 'srv', run: "grep -q '10\\.0\\.40\\.66' /root/debrief.md && grep -q '2323' /root/debrief.md && grep -q 'db\\.sql' /root/debrief.md && grep -q 'REDTEAM' /root/debrief.md" },
      ],
      solution: [{ node: 'srv', run: "echo 'Attacker 10.0.40.66 took db.sql and used the shell on 2323. Detection: nftables log prefix REDTEAM.' > /root/debrief.md" }],
    },
  ],
};
