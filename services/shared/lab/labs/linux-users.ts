import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const linuxUsers: LabDefinition = {
  slug: 'linux-users-permissions',
  version: 1,
  category: 'linux',
  difficulty: 'beginner',
  minutes: 25,
  driver: 'wasm',
  title: t('Usuários e permissões', 'Users and permissions'),
  summary: t('Prepare um servidor para um time e feche as permissões que deixaram abertas.', 'Prepare a server for a team and close the permissions that were left open.'),
  objectives: [
    t('Criar usuários e grupos', 'Create users and groups'),
    t('Compartilhar um diretório com setgid', 'Share a directory with setgid'),
    t('Aplicar o menor privilégio a arquivos sensíveis', 'Apply least privilege to sensitive files'),
  ],
  prerequisites: [t('Navegar no sistema de arquivos pelo terminal', 'Moving around the file system in a terminal')],
  skills: ['security-foundations'],
  networks: [],
  nodes: [{
    name: 'srv',
    role: t('Servidor da equipe', 'Team server'),
    ramMb: 128,
    interfaces: [],
    setup: [
      "mkdir -p /srv/app /usr/local/bin && echo 'API_KEY=change-me' > /srv/app/secrets.env && chmod 666 /srv/app/secrets.env",
      "printf '#!/bin/sh\\ntar -czf /tmp/app.tgz /srv/app\\n' > /usr/local/bin/backup.sh && chmod 777 /usr/local/bin/backup.sh",
    ],
  }],
  missions: [
    {
      id: 'team',
      title: t('Crie o time', 'Create the team'),
      instructions: t('Crie o grupo `devs` e a usuária `ana`, que deve fazer parte dele.', 'Create the group `devs` and the user `ana`, who must belong to it.'),
      hints: [
        t('No Alpine: `addgroup` cria grupos e `adduser -D nome` cria usuários.', 'On Alpine: `addgroup` creates groups and `adduser -D name` creates users.'),
        t('`addgroup ana devs` acrescenta a usuária ao grupo.', '`addgroup ana devs` adds the user to the group.'),
      ],
      checks: [
        { kind: 'exec', id: 'ana-in-devs', title: t('ana está em devs', 'ana is in devs'), failure: t('A usuária ana não existe ou não está no grupo devs.', 'The user ana does not exist or is not in the group devs.'), weight: 20, node: 'srv', run: 'id -nG ana | tr " " "\\n"', outputMatches: '^devs$' },
      ],
      solution: [{ node: 'srv', run: 'addgroup devs && adduser -D ana && addgroup ana devs' }],
    },
    {
      id: 'shared-dir',
      title: t('Diretório do projeto', 'Project directory'),
      instructions: t('Crie `/srv/project`, do grupo `devs`, com escrita para o grupo, sem acesso para os demais, e de forma que arquivos novos herdem o grupo.', 'Create `/srv/project`, owned by group `devs`, writable by the group, closed to everyone else, with new files inheriting the group.'),
      hints: [
        t('O bit setgid em um diretório faz os arquivos herdarem o grupo.', 'The setgid bit on a directory makes files inherit its group.'),
        t('Os quatro dígitos do modo começam com 2.', 'The four-digit mode starts with 2.'),
      ],
      checks: [
        { kind: 'exec', id: 'project-mode', title: t('Modo e grupo do diretório', 'Directory mode and group'), failure: t('O modo ou o grupo de /srv/project não atende ao pedido.', 'The mode or group of /srv/project does not match the request.'), weight: 20, node: 'srv', run: "stat -c '%a %G' /srv/project", outputMatches: '^2770 devs$' },
        { kind: 'exec', id: 'ana-writes', title: t('ana consegue escrever', 'ana can write'), failure: t('A usuária ana não tem permissão de escrita no diretório.', 'The user ana cannot write to the directory.'), weight: 15, node: 'srv', run: "su ana -s /bin/sh -c 'test -w /srv/project'" },
      ],
      solution: [{ node: 'srv', run: 'mkdir -p /srv/project && chgrp devs /srv/project && chmod 2770 /srv/project' }],
    },
    {
      id: 'least-privilege',
      title: t('Feche o que está aberto', 'Close what is open'),
      instructions: t('`/srv/app/secrets.env` só pode ser lido e escrito pelo root. `/usr/local/bin/backup.sh`, executado pelo root, não pode ser alterado por outros usuários, mas continua executável.', '`/srv/app/secrets.env` must be readable and writable by root only. `/usr/local/bin/backup.sh`, run by root, must not be editable by other users but stays executable.'),
      hints: [
        t('Um script que o root executa e qualquer um edita é escalação de privilégio.', 'A script root runs and anyone can edit is privilege escalation.'),
        t('Pense em `600` e `755`.', 'Think `600` and `755`.'),
      ],
      checks: [
        { kind: 'file', id: 'secrets-mode', title: t('Segredo com modo 600', 'Secret with mode 600'), failure: t('secrets.env ainda é acessível por outros usuários.', 'secrets.env is still accessible to other users.'), weight: 25, node: 'srv', path: '/srv/app/secrets.env', mode: '600' },
        { kind: 'file', id: 'backup-mode', title: t('Script com modo 755', 'Script with mode 755'), failure: t('backup.sh não está com o modo esperado.', 'backup.sh does not have the expected mode.'), weight: 20, node: 'srv', path: '/usr/local/bin/backup.sh', mode: '755' },
      ],
      solution: [{ node: 'srv', run: 'chmod 600 /srv/app/secrets.env && chmod 755 /usr/local/bin/backup.sh' }],
    },
  ],
};
