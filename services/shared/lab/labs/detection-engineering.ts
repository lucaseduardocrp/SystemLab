import { localized as t } from '../../i18n/locale';
import type { LabDefinition, LabMission } from '../types';
import type { Random } from '../variation';
import { put } from './helpers';

/** Attackers and benign clients of the training log and of the one the student has not seen. */
interface Sample { sqli: string; traversal: string; brute: string; benign: string[] }
interface Values { train: Sample; test: Sample }

const defaults: Values = {
  train: { sqli: '203.0.113.7', traversal: '203.0.113.19', brute: '198.51.100.23', benign: ['10.1.0.11', '10.1.0.12', '10.1.0.13'] },
  test: { sqli: '198.51.100.88', traversal: '203.0.113.140', brute: '203.0.113.201', benign: ['10.2.0.21', '10.2.0.22', '10.2.0.23'] },
};
const randomValues = (random: Random): Values => {
  const octets = random.sample(Array.from({ length: 200 }, (_, i) => i + 20), 12);
  const sample = (at: number, net: number): Sample => ({
    sqli: `203.0.113.${octets[at]}`, traversal: `198.51.100.${octets[at + 1]}`, brute: `203.0.113.${octets[at + 2]}`,
    benign: [3, 4, 5].map((i) => `10.${net}.0.${octets[at + i]}`),
  });
  return { train: sample(0, 1), test: sample(6, 2) };
};

/** One request per line: "<ip> <method> <path> <status>". The benign lines are the traps for a sloppy rule. */
function log({ sqli, traversal, brute, benign: [a, b, c] }: Sample): string {
  return [
    `${a} GET /search?q=union+station 200`,
    `${a} POST /login 401`,
    `${a} POST /login 200`,
    `${sqli} GET /items?id=1+UNION+SELECT+password+FROM+users 200`,
    `${b} GET /docs/report..final.pdf 200`,
    `${b} GET /help/select-a-plan 200`,
    `${traversal} GET /download?file=../../etc/passwd 200`,
    `${brute} POST /login 401`,
    `${brute} POST /login 401`,
    `${c} GET /products?name=o%27neil 200`,
    `${brute} POST /login 401`,
    `${sqli} GET /items?id=1%27+OR+%271%27=%271 200`,
    `${brute} POST /login 401`,
    `${c} POST /login 401`,
    `${brute} POST /login 401`,
    `${c} POST /login 401`,
    `${traversal} GET /download?file=..%2F..%2Fetc%2Fshadow 403`,
    `${brute} POST /login 401`,
    `${b} GET /index.html 200`,
  ].join('\n');
}

const RULES = {
  sqli: "grep -iE 'union\\+select|union%20select|%27\\+or\\+|%27%20or%20' \"$1\" | cut -d' ' -f1 | sort -u",
  traversal: "grep -iE '\\.\\./|\\.\\.%2f' \"$1\" | cut -d' ' -f1 | sort -u",
  bruteforce: "awk '$2 == \"POST\" && $3 == \"/login\" && $4 == 401 { n[$1]++ } END { for (ip in n) if (n[ip] >= 5) print ip }' \"$1\"",
};

function build(v: Values): { nodes: LabDefinition['nodes']; missions: LabMission[] } {
  const train = '/var/log/web/access.log';
  const holdout = '/var/lib/.holdout.log';
  const mission = (name: keyof typeof RULES, expected: (sample: Sample) => string, title: ReturnType<typeof t>, instructions: ReturnType<typeof t>, hints: ReturnType<typeof t>[]): LabMission => {
    const run = (file: string, sample: Sample) => `[ "$(sh /root/rules/${name}.sh ${file} | sort -u)" = '${expected(sample)}' ]`;
    return {
      id: name, title, instructions, hints,
      checks: [
        { kind: 'exec', id: `${name}-train`, title: t('Acerta no log de treino', 'Right on the training log'), failure: t('A saída não é exatamente a lista de atacantes: há falta ou falso positivo.', 'The output is not exactly the list of attackers: something is missing or is a false positive.'), weight: 15, node: 'sensor', run: run(train, v.train) },
        { kind: 'exec', id: `${name}-holdout`, title: t('Generaliza para um log novo', 'Generalises to a new log'), failure: t('A regra decorou o treino ou gera falso positivo em tráfego novo.', 'The rule memorised the training data or raises false positives on new traffic.'), weight: 18, node: 'sensor', run: run(holdout, v.test) },
      ],
      solution: [{ node: 'sensor', run: put(`/root/rules/${name}.sh`, RULES[name]) }],
    };
  };
  return {
    nodes: [{
      name: 'sensor', role: t('Sensor com os logs do site', 'Sensor holding the site logs'), ramMb: 128,
      interfaces: [{ network: 'soc', address: '10.0.110.10/24' }],
      setup: ['mkdir -p /var/log/web /var/lib /root/rules', put(train, log(v.train)), put(holdout, log(v.test))],
    }],
    missions: [
      mission('sqli', (s) => s.sqli,
        t('Regra de injeção de SQL', 'SQL injection rule'),
        t('Escreva `/root/rules/sqli.sh`: recebe o arquivo de log como argumento e imprime **só os IPs** que tentaram SQL injection. Treine em `/var/log/web/access.log`.', 'Write `/root/rules/sqli.sh`: it takes the log file as argument and prints **only the IPs** that tried SQL injection. Train on `/var/log/web/access.log`.'),
        [t('“union” ou “select” sozinhos aparecem em buscas normais; procure combinações.', '"union" or "select" alone show up in normal searches; look for combinations.'), t('Considere a forma codificada: `%27` é uma aspa e `+` é um espaço.', 'Consider the encoded form: `%27` is a quote and `+` a space.')]),
      mission('traversal', (s) => s.traversal,
        t('Regra de path traversal', 'Path traversal rule'),
        t('`/root/rules/traversal.sh`: IPs que tentaram sair do diretório permitido.', '`/root/rules/traversal.sh`: IPs that tried to leave the allowed directory.'),
        [t('`report..final.pdf` é legítimo: o que importa é `..` seguido de uma barra, codificada ou não.', '`report..final.pdf` is legitimate: what matters is `..` followed by a slash, encoded or not.')]),
      mission('bruteforce', (s) => s.brute,
        t('Regra de força bruta', 'Brute force rule'),
        t('`/root/rules/bruteforce.sh`: IPs com **5 ou mais** falhas de login (`401`). Quem erra a senha uma ou duas vezes não é atacante.', '`/root/rules/bruteforce.sh`: IPs with **5 or more** failed logins (`401`). Someone who mistypes once or twice is not an attacker.'),
        [t('`awk` conta por IP em um vetor associativo.', '`awk` counts per IP in an associative array.')]),
    ],
  };
}

export const detectionEngineering: LabDefinition = {
  slug: 'detection-engineering',
  version: 1,
  category: 'defensive',
  difficulty: 'intermediate',
  minutes: 40,
  driver: 'wasm',
  title: t('Engenharia de detecção: regras sem falso positivo', 'Detection engineering: rules without false positives'),
  summary: t('Escreva três regras de detecção e prove que elas pegam o ataque, ignoram o tráfego normal e funcionam em um log que você não viu.', 'Write three detection rules and prove they catch the attack, ignore normal traffic and work on a log you have not seen.'),
  objectives: [
    t('Transformar padrões de ataque em regras executáveis', 'Turn attack patterns into runnable rules'),
    t('Medir falsos positivos e generalização', 'Measure false positives and generalisation'),
  ],
  prerequisites: [t('grep, awk e HTTP básico', 'grep, awk and basic HTTP')],
  skills: ['blue-team-forensics', 'web-app-security'],
  networks: [{ id: 'soc', cidr: '10.0.110.0/24' }],
  ...build(defaults),
  vary: (random) => build(randomValues(random)),
};
