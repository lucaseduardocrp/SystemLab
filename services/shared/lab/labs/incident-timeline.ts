import { localized as t } from '../../i18n/locale';
import type { LabDefinition, LabMission } from '../types';
import type { Random } from '../variation';
import { ipPattern, put } from './helpers';

interface Values { attacker: string; office: string; account: string; file: string; backdoor: string; hour: number; minute: number }

const defaults: Values = { attacker: '203.0.113.45', office: '10.0.100.21', account: 'carla', file: 'customers.csv', backdoor: 'svc-sync', hour: 2, minute: 10 };
const randomValues = (random: Random): Values => ({
  attacker: `${random.pick(['203.0.113', '198.51.100'])}.${random.int(2, 250)}`,
  office: `10.0.100.${random.int(20, 90)}`,
  account: random.pick(['carla', 'rafael', 'bianca', 'otavio']),
  file: random.pick(['customers.csv', 'payroll.xlsx', 'contracts.zip', 'users.sql']),
  backdoor: random.pick(['svc-sync', 'backup-agent', 'sysmon', 'updater']),
  hour: random.int(1, 4),
  minute: random.int(0, 30),
});

function build(v: Values): { nodes: LabDefinition['nodes']; missions: LabMission[] } {
  const at = (offset: number, second: number) => [v.hour, v.minute + offset, second].map((part) => String(part).padStart(2, '0')).join(':');
  const times = { scan: at(0, 4), login: at(7, 41), persistence: at(12, 9), exfil: at(19, 33) };
  const web = [
    `${v.office} - - [14/Dec:${at(1, 0)}] "GET /index.html" 200 512`,
    `${v.attacker} - - [14/Dec:${times.scan}] "GET /admin" 404 120`,
    `${v.attacker} - - [14/Dec:${at(0, 6)}] "GET /.git/config" 404 120`,
    `${v.attacker} - - [14/Dec:${at(0, 9)}] "GET /backup.zip" 404 120`,
    `${v.office} - - [14/Dec:${at(9, 15)}] "GET /reports" 200 2048`,
    `${v.attacker} - - [14/Dec:${times.exfil}] "GET /export/${v.file}" 200 5242880`,
  ];
  const auth = [
    `Dec 14 ${at(2, 12)} sshd: Accepted publickey for deploy from ${v.office}`,
    `Dec 14 ${at(5, 2)} sshd: Failed password for ${v.account} from ${v.attacker}`,
    `Dec 14 ${at(5, 30)} sshd: Failed password for ${v.account} from ${v.attacker}`,
    `Dec 14 ${at(6, 55)} sshd: Failed password for deploy from ${v.office}`,
    `Dec 14 ${times.login} sshd: Accepted password for ${v.account} from ${v.attacker}`,
  ];
  const audit = [
    `${at(3, 0)} cron: deploy ran /usr/local/bin/healthcheck`,
    `${times.persistence} useradd: ${v.account} created user ${v.backdoor}`,
    `${at(13, 1)} passwd: ${v.account} set password of ${v.backdoor}`,
    `${at(21, 40)} cron: deploy ran /usr/local/bin/healthcheck`,
  ];
  const timeline = `${times.scan} scan\n${times.login} login\n${times.persistence} persistence\n${times.exfil} exfil`;
  return {
    nodes: [{
      name: 'srv', role: t('Servidor após o incidente', 'The server after the incident'), ramMb: 128,
      interfaces: [{ network: 'dmz', address: '10.0.100.10/24' }],
      setup: [
        'mkdir -p /var/log/app',
        put('/var/log/app/web.log', web.join('\n')),
        put('/var/log/app/auth.log', auth.join('\n')),
        put('/var/log/app/audit.log', audit.join('\n')),
        // A real password, so there is something to lock.
        `adduser -D ${v.account} && echo '${v.account}:correct-horse-9' | chpasswd`,
        `adduser -D ${v.backdoor}`,
        'adduser -D deploy',
      ],
    }],
    missions: [
      {
        id: 'actor',
        title: t('Quem e como', 'Who and how'),
        instructions: t('Os logs estão em `/var/log/app/`. Grave o IP do atacante em `/root/attacker.txt` e a conta comprometida em `/root/account.txt`.', 'The logs are in `/var/log/app/`. Write the attacker IP to `/root/attacker.txt` and the compromised account to `/root/account.txt`.'),
        hints: [t('Cruze os arquivos: quem varre o site também aparece no SSH.', 'Cross the files: whoever scans the site also shows up in SSH.')],
        checks: [
          { kind: 'exec', id: 'tl-source', title: t('Origem identificada', 'Source identified'), failure: t('O IP não é o do atacante.', "That is not the attacker's IP."), weight: 15, node: 'srv', run: 'cat /root/attacker.txt', outputMatches: `^${ipPattern(v.attacker)}\\s*$` },
          { kind: 'exec', id: 'tl-account', title: t('Conta comprometida', 'Compromised account'), failure: t('Essa não é a conta que o atacante usou.', 'That is not the account the attacker used.'), weight: 10, node: 'srv', run: 'cat /root/account.txt', outputMatches: `^${v.account}\\s*$` },
        ],
        solution: [{ node: 'srv', run: `echo ${v.attacker} > /root/attacker.txt; echo ${v.account} > /root/account.txt` }],
      },
      {
        id: 'timeline',
        title: t('Monte a linha do tempo', 'Build the timeline'),
        instructions: t(
          'Grave `/root/timeline.txt` com quatro linhas em ordem cronológica, `HH:MM:SS evento`, usando o instante em que cada fase **começou**: `scan`, `login`, `persistence`, `exfil`.',
          'Write `/root/timeline.txt` with four lines in time order, `HH:MM:SS event`, using the moment each phase **started**: `scan`, `login`, `persistence`, `exfil`.',
        ),
        hints: [
          t('`grep -h <IP ou conta> /var/log/app/*.log` junta as pistas.', '`grep -h <IP or account> /var/log/app/*.log` gathers the clues.'),
          t('`login` é o acesso que deu certo, não as falhas. `persistence` é o que o atacante deixou para voltar.', '`login` is the access that worked, not the failures. `persistence` is what the attacker left to get back in.'),
        ],
        checks: [{ kind: 'exec', id: 'tl-order', title: t('Linha do tempo correta', 'Timeline is right'), failure: t('Confira os horários e a ordem das quatro fases.', 'Check the times and the order of the four phases.'), weight: 40, node: 'srv', run: `[ "$(sed 's/[[:space:]]*$//; /^$/d' /root/timeline.txt)" = "$(printf '%b' '${timeline.replaceAll('\n', '\\n')}')" ]` }],
        solution: [{ node: 'srv', run: put('/root/timeline.txt', timeline) }],
      },
      {
        id: 'close',
        title: t('Erradique e relate', 'Eradicate and report'),
        instructions: t(
          'Remova o acesso que o atacante criou, bloqueie a conta comprometida (`passwd -l`) e escreva `/root/report.md` citando o IP, a conta, a conta criada e o arquivo levado. A conta `deploy` é legítima.',
          'Remove the access the attacker created, lock the compromised account (`passwd -l`) and write `/root/report.md` naming the IP, the account, the created account and the file taken. The `deploy` account is legitimate.',
        ),
        hints: [t('`deluser` remove um usuário.', '`deluser` removes a user.')],
        checks: [
          { kind: 'exec', id: 'tl-eradicated', title: t('Acesso do atacante removido', "The attacker's access removed"), failure: t('A conta criada ainda existe, a comprometida não está bloqueada ou `deploy` sumiu.', 'The created account still exists, the compromised one is not locked or `deploy` is gone.'), weight: 25, node: 'srv', run: `! id ${v.backdoor} 2>/dev/null && id deploy && grep -q '^${v.account}:!' /etc/shadow` },
          { kind: 'exec', id: 'tl-report', title: t('Relatório completo', 'Complete report'), failure: t('O relatório precisa citar IP, contas e arquivo.', 'The report must name the IP, both accounts and the file.'), weight: 10, node: 'srv', run: `for w in '${v.attacker}' '${v.account}' '${v.backdoor}' '${v.file}'; do grep -qF "$w" /root/report.md || exit 1; done` },
        ],
        solution: [{ node: 'srv', run: `deluser ${v.backdoor}; ! id ${v.backdoor} && passwd -l ${v.account} && echo 'From ${v.attacker}: ${v.account} was taken, ${v.backdoor} created, ${v.file} downloaded.' > /root/report.md` }],
      },
    ],
  };
}

export const incidentTimeline: LabDefinition = {
  slug: 'incident-timeline',
  version: 1,
  category: 'defensive',
  difficulty: 'intermediate',
  minutes: 40,
  driver: 'wasm',
  title: t('Forense: a linha do tempo de um incidente', 'Forensics: the timeline of an incident'),
  summary: t('Três logs, um invasor e muito ruído. Reconstrua o que aconteceu, em ordem, e limpe o que ficou para trás.', 'Three logs, one intruder and a lot of noise. Rebuild what happened, in order, and clean up what was left behind.'),
  objectives: [
    t('Correlacionar fontes de log diferentes', 'Correlate different log sources'),
    t('Ordenar as fases de um ataque', 'Order the phases of an attack'),
    t('Erradicar a persistência e registrar o incidente', 'Remove persistence and record the incident'),
  ],
  prerequisites: [t('grep, sort e leitura de logs', 'grep, sort and reading logs')],
  skills: ['blue-team-forensics'],
  networks: [{ id: 'dmz', cidr: '10.0.100.0/24' }],
  ...build(defaults),
  vary: (random) => build(randomValues(random)),
};
