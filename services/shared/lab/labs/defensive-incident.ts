import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';
import type { Random } from '../variation';
import { ipPattern } from './helpers';

interface Values { attacker: string; port: number; binary: string }

const defaults: Values = { attacker: '10.0.30.66', port: 4444, binary: '.sysupdate' };
const randomValues = (random: Random): Values => ({
  attacker: `10.0.30.${random.int(40, 99)}`,
  port: random.int(4000, 4999),
  binary: random.pick(['.sysupdate', '.netd', '.cache-helper', '.kworker']),
});


function build(v: Values): Pick<LabDefinition, 'nodes' | 'missions'> {
  return {
    nodes: [
      {
        name: 'srv',
        role: t('Servidor comprometido', 'Compromised server'),
        ramMb: 128,
        interfaces: [{ network: 'dmz', address: '10.0.30.10/24' }],
        setup: [
          `printf '#!/bin/sh\\necho uid=0\\n' > /usr/bin/${v.binary} && chmod 755 /usr/bin/${v.binary}`,
          `setsid nc -lk -p ${v.port} -e /usr/bin/${v.binary} </dev/null >/dev/null 2>&1 &`,
          `i=0; while [ $i -lt 12 ]; do echo "Dec 20 03:1$((i % 10)):02 srv sshd: Failed password for root from ${v.attacker} port $((40000 + i))"; i=$((i + 1)); done > /var/log/auth.log; echo "Dec 20 03:09:41 srv sshd: Failed password for ana from 10.0.30.21 port 50122" >> /var/log/auth.log; echo "Dec 20 03:21:07 srv sshd: Accepted password for root from ${v.attacker} port 40019" >> /var/log/auth.log; echo "Dec 20 03:22:30 srv audit: root created /usr/bin/${v.binary}" >> /var/log/auth.log`,
        ],
      },
      {
        name: 'intruder',
        role: t('Origem do ataque (simulada)', 'Attack source (simulated)'),
        ramMb: 128,
        interfaces: [{ network: 'dmz', address: `${v.attacker}/24` }],
        // Keeps reconnecting, so containment and alerts are observable in real traffic.
        setup: [`(setsid sh -c "while true; do nc -w 2 10.0.30.10 ${v.port} </dev/null; sleep 3; done" </dev/null >/dev/null 2>&1 &)`],
      },
    ],
    missions: [
      {
        id: 'investigate',
        title: t('Investigue', 'Investigate'),
        instructions: t('Trabalhe em **srv**. Descubra de qual IP veio a invasão e grave só o IP em `/root/attacker.txt`.', 'Work on **srv**. Find which IP the intrusion came from and write only that IP to `/root/attacker.txt`.'),
        hints: [
          t('Muitas falhas seguidas de um sucesso é força bruta que deu certo.', 'Many failures followed by a success is a brute force that worked.'),
          t('Os logs estão em `/var/log/auth.log`.', 'The logs are in `/var/log/auth.log`.'),
        ],
        checks: [
          { kind: 'exec', id: 'attacker-ip', title: t('Origem identificada', 'Source identified'), failure: t('/root/attacker.txt não contém o IP do invasor.', "/root/attacker.txt does not hold the intruder's IP."), weight: 20, node: 'srv', run: 'cat /root/attacker.txt', outputMatches: `^${ipPattern(v.attacker)}\\s*$` },
        ],
        solution: [{ node: 'srv', run: "grep Accepted /var/log/auth.log | grep -o '10\\.0\\.30\\.[0-9]*' > /root/attacker.txt" }],
      },
      {
        id: 'contain',
        title: t('Contenha e gere alertas', 'Contain and raise alerts'),
        instructions: t('Bloqueie a origem com nftables e registre cada tentativa no log do kernel com o prefixo `ALERT `. Depois confirme em `dmesg` que os alertas chegam: o invasor continua tentando.', 'Block the source with nftables and log every attempt to the kernel log with the prefix `ALERT `. Then confirm in `dmesg` that alerts arrive: the intruder keeps trying.'),
        hints: [t('Uma regra pode registrar e descartar: `ip saddr X log prefix "ALERT " drop`.', 'One rule can log and drop: `ip saddr X log prefix "ALERT " drop`.')],
        checks: [
          { kind: 'exec', id: 'blocked', title: t('Invasor bloqueado', 'Intruder blocked'), failure: t('Não há regra de entrada que descarte o IP do invasor.', "No input rule drops the intruder's IP."), weight: 25, node: 'srv', run: 'nft list ruleset', outputMatches: `ip saddr ${ipPattern(v.attacker)} .*drop` },
          { kind: 'exec', id: 'alerts', title: t('Alertas registrados', 'Alerts recorded'), failure: t('Nenhum alerta apareceu no log do kernel.', 'No alert showed up in the kernel log.'), weight: 20, node: 'srv', run: 'sleep 6; dmesg | grep ALERT | tail -n 3', outputMatches: `ALERT .*SRC=${ipPattern(v.attacker)} ` },
        ],
        solution: [{ node: 'srv', run: `nft add table inet filter && nft 'add chain inet filter input { type filter hook input priority 0; }' && nft 'add rule inet filter input ip saddr ${v.attacker} log prefix "ALERT " drop'` }],
      },
      {
        id: 'eradicate',
        title: t('Erradique e documente', 'Eradicate and document'),
        instructions: t('Encerre a porta dos fundos, apague o binário dela e escreva `/root/report.md` citando o IP do invasor e o arquivo malicioso.', "Kill the backdoor, delete its binary and write `/root/report.md` naming the intruder's IP and the malicious file."),
        hints: [t('`netstat -tlnp` mostra quem escuta; o nome do arquivo começa com ponto.', '`netstat -tlnp` shows who listens; the file name starts with a dot.')],
        checks: [
          { kind: 'exec', id: 'backdoor-gone', title: t('Porta dos fundos removida', 'Backdoor removed'), failure: t(`A porta ${v.port} ainda escuta ou o binário continua no disco.`, `Port ${v.port} still listens or the binary is still on disk.`), weight: 25, node: 'srv', run: `! netstat -tln | grep -q ':${v.port} ' && test ! -e /usr/bin/${v.binary}` },
          { kind: 'exec', id: 'report', title: t('Relatório do incidente', 'Incident report'), failure: t(`O relatório precisa citar o IP do invasor e o arquivo ${v.binary}.`, `The report must name the intruder's IP and the file ${v.binary}.`), weight: 10, node: 'srv', run: `grep -qF '${v.attacker}' /root/report.md && grep -qF '${v.binary.slice(1)}' /root/report.md` },
        ],
        solution: [{ node: 'srv', run: `pkill -f '[n]c -lk -p ${v.port}'; rm -f /usr/bin/${v.binary}; echo 'Intruder ${v.attacker} installed /usr/bin/${v.binary} after a brute force.' > /root/report.md; sleep 1` }],
      },
    ],
  };
}

export const defensiveIncident: LabDefinition = {
  slug: 'defensive-incident',
  version: 1,
  category: 'defensive',
  difficulty: 'intermediate',
  minutes: 45,
  driver: 'wasm',
  title: t('Incidente em andamento', 'Incident in progress'),
  summary: t('Alguém entrou no servidor e continua voltando por uma porta dos fundos. Investigue, contenha, gere alertas e registre o incidente.', 'Someone got into the server and keeps coming back through a backdoor. Investigate, contain, raise alerts and record the incident.'),
  objectives: [
    t('Reconstruir o ataque pelos logs', 'Rebuild the attack from the logs'),
    t('Encontrar e encerrar uma porta dos fundos', 'Find and kill a backdoor'),
    t('Bloquear a origem e registrar alertas', 'Block the source and log alerts'),
    t('Escrever o relatório do incidente', 'Write the incident report'),
  ],
  prerequisites: [t('Logs, processos e nftables básico', 'Logs, processes and basic nftables')],
  skills: ['blue-team-forensics', 'network-security'],
  networks: [{ id: 'dmz', cidr: '10.0.30.0/24' }],
  ...build(defaults),
  vary: (random) => build(randomValues(random)),
};
