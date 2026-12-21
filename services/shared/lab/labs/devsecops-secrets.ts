import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const devsecopsSecrets: LabDefinition = {
  slug: 'devsecops-secrets',
  version: 1,
  category: 'devsecops',
  difficulty: 'intermediate',
  minutes: 30,
  driver: 'wasm',
  title: t('Segredo no repositório', 'A secret in the repository'),
  summary: t('Um token de produção foi parar no código. Encontre, retire, rotacione e impeça que volte.', 'A production token ended up in the code. Find it, remove it, rotate it and stop it from coming back.'),
  objectives: [
    t('Procurar segredos em um repositório', 'Search a repository for secrets'),
    t('Injetar segredos fora do código', 'Inject secrets from outside the code'),
    t('Escrever um hook que barra vazamentos', 'Write a hook that blocks leaks'),
  ],
  prerequisites: [t('Shell script básico', 'Basic shell scripting')],
  skills: ['devsecops-pipeline', 'secure-engineering'],
  networks: [],
  nodes: [{
    name: 'ci',
    role: t('Servidor de build', 'Build server'),
    ramMb: 128,
    interfaces: [],
    setup: [
      'mkdir -p /srv/repo/hooks /srv/repo/config /etc/app',
      "printf '#!/bin/sh\\nTOKEN=sk_live_9f8a7b6c5d4e\\necho \"deploying with $TOKEN\"\\n' > /srv/repo/deploy.sh && chmod 755 /srv/repo/deploy.sh",
      "printf 'region=sa-east-1\\nbackup_token=sk_live_9f8a7b6c5d4e\\n' > /srv/repo/config/settings.ini",
      "echo '# Internal app' > /srv/repo/README.md",
    ],
  }],
  missions: [
    {
      id: 'find',
      title: t('Encontre os vazamentos', 'Find the leaks'),
      instructions: t('Liste em `/root/findings.txt` os arquivos de `/srv/repo` que contêm o token (um caminho por linha).', 'List in `/root/findings.txt` the files under `/srv/repo` that contain the token (one path per line).'),
      hints: [
        t('Tokens desse provedor começam com `sk_live_`.', 'Tokens of this provider start with `sk_live_`.'),
        t('`grep -rl` lista só os nomes dos arquivos.', '`grep -rl` lists only the file names.'),
      ],
      checks: [
        { kind: 'exec', id: 'findings', title: t('Os dois arquivos foram achados', 'Both files were found'), failure: t('A lista não tem os arquivos que vazam o token.', 'The list does not have the files leaking the token.'), weight: 20, node: 'ci', run: "grep -q 'deploy\\.sh' /root/findings.txt && grep -q 'settings\\.ini' /root/findings.txt" },
      ],
      solution: [{ node: 'ci', run: 'grep -rl sk_live_ /srv/repo > /root/findings.txt' }],
    },
    {
      id: 'remove',
      title: t('Retire e rotacione', 'Remove and rotate'),
      instructions: t('Nenhum arquivo do repositório pode conter `sk_live_`. Grave um token **novo** como `API_TOKEN=...` em `/etc/app/secret.env`, legível só pelo root, e faça `deploy.sh` usar `$API_TOKEN` vindo do ambiente.', 'No file in the repository may contain `sk_live_`. Store a **new** token as `API_TOKEN=...` in `/etc/app/secret.env`, readable by root only, and make `deploy.sh` use `$API_TOKEN` from the environment.'),
      hints: [t('Um segredo que vazou está comprometido: trocar o valor é obrigatório.', 'A leaked secret is compromised: changing the value is mandatory.')],
      checks: [
        { kind: 'exec', id: 'repo-clean', title: t('Repositório sem tokens', 'Repository free of tokens'), failure: t('Ainda há token no repositório, ou deploy.sh sumiu.', 'A token is still in the repository, or deploy.sh is gone.'), weight: 20, node: 'ci', run: "test -x /srv/repo/deploy.sh && ! grep -r 'sk_live_[0-9a-f]' /srv/repo" },
        { kind: 'exec', id: 'rotated', title: t('Token novo e protegido', 'New token, protected'), failure: t('secret.env precisa ter um token diferente do vazado e modo 600.', 'secret.env needs a token different from the leaked one, with mode 600.'), weight: 20, node: 'ci', run: "test \"$(stat -c %a /etc/app/secret.env)\" = 600 && grep -q '^API_TOKEN=.\\{8,\\}' /etc/app/secret.env && ! grep -q 9f8a7b6c5d4e /etc/app/secret.env" },
        { kind: 'exec', id: 'deploy-env', title: t('deploy.sh lê do ambiente', 'deploy.sh reads the environment'), failure: t('deploy.sh não usa o valor de API_TOKEN recebido.', 'deploy.sh does not use the API_TOKEN it receives.'), weight: 15, node: 'ci', run: 'API_TOKEN=probe-value /srv/repo/deploy.sh', outputMatches: 'probe-value' },
      ],
      solution: [{ node: 'ci', run: "printf '#!/bin/sh\\necho \"deploying with $API_TOKEN\"\\n' > /srv/repo/deploy.sh && sed -i '/backup_token/d' /srv/repo/config/settings.ini && echo 'API_TOKEN=rotated-4411aa' > /etc/app/secret.env && chmod 600 /etc/app/secret.env" }],
    },
    {
      id: 'hook',
      title: t('Impeça a volta', 'Stop it from returning'),
      instructions: t('Crie o script executável `/srv/repo/hooks/pre-commit`. Ele recebe arquivos como argumentos e deve sair com erro se algum contiver `sk_live_`, e com sucesso caso contrário.', 'Create the executable script `/srv/repo/hooks/pre-commit`. It receives files as arguments and must exit with an error if any contains `sk_live_`, and succeed otherwise.'),
      hints: [t('`grep -q` devolve 0 quando encontra.', '`grep -q` returns 0 when it finds a match.')],
      checks: [
        { kind: 'exec', id: 'hook-blocks', title: t('O hook barra o token e libera o resto', 'The hook blocks the token and lets the rest through'), failure: t('O hook precisa recusar um arquivo com token e aceitar um arquivo limpo.', 'The hook must reject a file with a token and accept a clean one.'), weight: 25, node: 'ci', run: "d=$(mktemp -d); echo 'key=sk_live_test' > $d/bad; echo 'clean' > $d/good; h=/srv/repo/hooks/pre-commit; test -x $h && ! $h $d/good $d/bad && $h $d/good; code=$?; rm -rf $d; exit $code" },
      ],
      solution: [{ node: 'ci', run: "printf '#!/bin/sh\\n! grep -q sk_live_ \"$@\"\\n' > /srv/repo/hooks/pre-commit && chmod 755 /srv/repo/hooks/pre-commit" }],
    },
  ],
};
