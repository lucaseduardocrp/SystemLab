import { localized as t } from '../../i18n/locale';
import type { LabDefinition, LabMission } from '../types';
import type { Random } from '../variation';
import { put } from './helpers';

const WORDS = ['dragon', 'monkey', 'sunshine', 'princess', 'football', 'shadow', 'master', 'flower', 'summer', 'winter', 'soccer', 'hunter', 'freedom', 'whatever', 'charlie', 'jordan', 'welcome', 'letmein', 'orange', 'pepper'];
const NAMES = ['ana', 'bruno', 'carla', 'diego', 'elisa', 'fabio'];

interface Account { name: string; password: string }
interface Values { accounts: Account[] }

const defaults: Values = { accounts: [{ name: 'ana', password: 'sunshine' }, { name: 'bruno', password: 'dragon12' }, { name: 'carla', password: 'winter2024' }] };
// The three habits a cracker tries first: a word, a word with a short number and a word with a year.
const randomValues = (random: Random): Values => {
  const [a, b, c] = random.sample(NAMES, 3);
  const [x, y, z] = random.sample(WORDS, 3);
  return { accounts: [{ name: a, password: x }, { name: b, password: `${y}12` }, { name: c, password: `${z}${random.int(2020, 2026)}` }] };
};

const LOGIN = [
  '#!/bin/sh',
  '# Usage: login.sh <user> <password>. Prints "ok" when the password is right.',
  'stored=$(sed -n "s/^$1://p" /srv/app/users.db)',
  'given=$(printf %s "$2" | md5sum | cut -d" " -f1)',
  '[ -n "$stored" ] && [ "$stored" = "$given" ] && echo ok || { echo denied; exit 1; }',
].join('\n');

const FIXED = [
  '#!/bin/sh',
  'stored=$(sed -n "s/^$1://p" /srv/app/users.db)',
  'salt=$(printf %s "$stored" | cut -d"$" -f3)',
  '[ -n "$stored" ] && [ "$(openssl passwd -6 -salt "$salt" "$2")" = "$stored" ] && echo ok || { echo denied; exit 1; }',
].join('\n');

function build(v: Values): { nodes: LabDefinition['nodes']; missions: LabMission[] } {
  const names = v.accounts.map((account) => account.name);
  const login = 'sh /srv/app/login.sh';
  return {
    nodes: [{
      name: 'srv', role: t('Servidor da aplicação (código em /srv/app)', 'Application server (code in /srv/app)'), ramMb: 128,
      interfaces: [{ network: 'lan', address: '10.0.80.10/24' }],
      setup: [
        'mkdir -p /srv/app /usr/share/wordlists',
        put('/usr/share/wordlists/common.txt', ['123456', 'password', 'qwerty', ...WORDS].join('\n')),
        v.accounts.map((account) => `echo "${account.name}:$(printf %s '${account.password}' | md5sum | cut -d' ' -f1)"`).join('; ').replace(/^/, '{ ') + '; } > /srv/app/users.db',
        put('/srv/app/login.sh', LOGIN, '755'),
      ],
    }],
    missions: [
      {
        id: 'crack',
        title: t('Quebre os hashes', 'Crack the hashes'),
        instructions: t(
          '`/srv/app/users.db` vazou. Descubra as três senhas e grave-as em `/root/cracked.txt`, uma por linha, no formato `usuario:senha`. Há uma lista de palavras em `/usr/share/wordlists/common.txt`.',
          '`/srv/app/users.db` has leaked. Find the three passwords and write them to `/root/cracked.txt`, one per line, as `user:password`. There is a word list in `/usr/share/wordlists/common.txt`.',
        ),
        hints: [
          t('Hash sem salt: calcule `md5sum` de cada candidata e procure no arquivo. Use `printf %s` para não somar a quebra de linha.', 'Unsalted hash: compute `md5sum` of each candidate and look it up. Use `printf %s` so no newline is hashed.'),
          t('Nem toda senha é a palavra pura: tente os sufixos `12` e anos de 2020 a 2026.', 'Not every password is the bare word: try the suffixes `12` and years 2020 to 2026.'),
        ],
        checks: v.accounts.map((account, i) => ({ kind: 'exec' as const, id: `crack-${i + 1}`, title: t(`Senha ${i + 1} de 3`, `Password ${i + 1} of 3`), failure: t(`Falta a senha de ${account.name}.`, `The password of ${account.name} is missing.`), weight: 10, node: 'srv', run: `grep -qx '${account.name}:${account.password}' /root/cracked.txt` })),
        solution: [{ node: 'srv', run: 'for w in $(cat /usr/share/wordlists/common.txt); do for p in $w ${w}12 ${w}2020 ${w}2021 ${w}2022 ${w}2023 ${w}2024 ${w}2025 ${w}2026; do h=$(printf %s $p | md5sum | cut -d" " -f1); u=$(grep ":$h$" /srv/app/users.db | cut -d: -f1); [ -n "$u" ] && echo "$u:$p"; done; done > /root/cracked.txt; true' }],
      },
      {
        id: 'store',
        title: t('Guarde senhas do jeito certo', 'Store passwords properly'),
        instructions: t(
          'Troque o armazenamento para SHA-512 com salt (`openssl passwd -6`), ajuste `/srv/app/login.sh`, gere senhas novas de pelo menos 14 caracteres para os três usuários e anote-as em `/root/new-passwords.txt` (`usuario:senha`) para o teste.',
          'Move storage to salted SHA-512 (`openssl passwd -6`), adjust `/srv/app/login.sh`, set new passwords of at least 14 characters for the three users and note them in `/root/new-passwords.txt` (`user:password`) for the test.',
        ),
        hints: [
          t("O hash do `-6` tem o formato `$6$salt$hash`: para conferir, reaproveite o salt com `openssl passwd -6 -salt`.", "A `-6` hash looks like `$6$salt$hash`: to verify, reuse the salt with `openssl passwd -6 -salt`."),
          t('`openssl rand -hex 10` gera uma senha longa.', '`openssl rand -hex 10` produces a long password.'),
        ],
        checks: [
          { kind: 'exec', id: 'salted', title: t('Hashes com salt próprio', 'Hashes with their own salt'), failure: t('Cada usuário precisa de um hash `$6$` com salt diferente.', 'Each user needs a `$6$` hash with a different salt.'), weight: 25, node: 'srv', run: `[ "$(grep -c ':\\$6\\$' /srv/app/users.db)" = 3 ] && [ "$(wc -l < /srv/app/users.db)" = 3 ] && [ "$(cut -d'$' -f3 /srv/app/users.db | sort -u | wc -l)" = 3 ]` },
          { kind: 'exec', id: 'rotated', title: t('Senhas novas funcionando, antigas recusadas', 'New passwords work, old ones refused'), failure: t('O login precisa aceitar as novas senhas longas e recusar as vazadas.', 'Login must accept the new long passwords and refuse the leaked ones.'), weight: 45, node: 'srv', run: [
            `for u in ${names.join(' ')}; do p=$(sed -n "s/^$u://p" /root/new-passwords.txt); [ \${#p} -ge 14 ] && ${login} $u "$p" | grep -qx ok || exit 1; ! ${login} $u "$p-x" >/dev/null || exit 1; done`,
            ...v.accounts.map((account) => `! ${login} ${account.name} '${account.password}' >/dev/null`),
          ].join(' && ') },
        ],
        solution: [
          { node: 'srv', run: put('/srv/app/login.sh', FIXED, '755') },
          { node: 'srv', run: `: > /srv/app/users.db; : > /root/new-passwords.txt; for u in ${names.join(' ')}; do p=$(openssl rand -hex 10); echo "$u:$p" >> /root/new-passwords.txt; echo "$u:$(openssl passwd -6 "$p")" >> /srv/app/users.db; done` },
        ],
      },
    ],
  };
}

export const passwordCracking: LabDefinition = {
  slug: 'password-cracking',
  version: 1,
  category: 'offensive',
  difficulty: 'beginner',
  minutes: 30,
  driver: 'wasm',
  title: t('Quebra de senhas e armazenamento seguro', 'Password cracking and safe storage'),
  summary: t('Quebre hashes fracos de uma base vazada (de laboratório) e depois conserte a forma como a aplicação guarda senhas.', 'Crack weak hashes from a leaked (lab) database, then fix how the application stores passwords.'),
  objectives: [
    t('Entender por que hash rápido sem salt cai em segundos', 'See why a fast unsalted hash falls in seconds'),
    t('Migrar para hash com salt e trocar as senhas vazadas', 'Move to salted hashes and rotate the leaked passwords'),
  ],
  prerequisites: [t('Shell: laços e redirecionamento', 'Shell loops and redirection')],
  skills: ['crypto-authentication', 'offensive-security', 'secure-engineering'],
  networks: [{ id: 'lan', cidr: '10.0.80.0/24' }],
  ...build(defaults),
  vary: (random) => build(randomValues(random)),
};
