import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

export const linuxServices: LabDefinition = {
  slug: 'linux-services-logs',
  version: 1,
  category: 'linux',
  difficulty: 'beginner',
  minutes: 30,
  driver: 'wasm',
  title: t('Serviço fora do ar', 'Service down'),
  summary: t('O Nginx não sobe e o suporte pede um culpado nos logs. Conserte o serviço e investigue os erros.', 'Nginx will not start and support wants a culprit from the logs. Fix the service and investigate the errors.'),
  objectives: [
    t('Diagnosticar um erro de configuração', 'Diagnose a configuration error'),
    t('Iniciar e testar um serviço', 'Start and test a service'),
    t('Filtrar e contar linhas de log', 'Filter and count log lines'),
  ],
  prerequisites: [t('Editar arquivos com vi ou redirecionamento', 'Editing files with vi or redirection')],
  skills: ['networks-http'],
  networks: [],
  nodes: [{
    name: 'srv',
    role: t('Servidor web', 'Web server'),
    ramMb: 128,
    interfaces: [],
    setup: [
      // The semicolon after listen is missing on purpose: the service cannot start.
      "mkdir -p /run/nginx /var/log/app && printf 'server {\\n  listen 8080\\n  location /health { return 200 \"ok\"; }\\n}\\n' > /etc/nginx/http.d/default.conf",
      'i=0; while [ $i -lt 40 ]; do echo "198.51.100.$((i % 4 + 10)) GET /api/items 200"; [ $((i % 3)) -eq 0 ] && echo "203.0.113.7 GET /api/report 500"; [ $((i % 13)) -eq 0 ] && echo "198.51.100.10 GET /api/report 500"; i=$((i + 1)); done > /var/log/app/access.log',
    ],
  }],
  missions: [
    {
      id: 'fix-nginx',
      title: t('Coloque o Nginx no ar', 'Bring Nginx up'),
      instructions: t('O site em `/etc/nginx/http.d/default.conf` deve responder `ok` em `http://127.0.0.1:8080/health`.', 'The site in `/etc/nginx/http.d/default.conf` must answer `ok` at `http://127.0.0.1:8080/health`.'),
      hints: [
        t('`nginx -t` testa a configuração e aponta a linha.', '`nginx -t` tests the configuration and points at the line.'),
        t('Depois de corrigir, execute `nginx`.', 'After fixing it, run `nginx`.'),
      ],
      checks: [
        { kind: 'exec', id: 'nginx-config', title: t('Configuração válida', 'Valid configuration'), failure: t('nginx -t ainda reporta erro.', 'nginx -t still reports an error.'), weight: 20, node: 'srv', run: 'nginx -t' },
        { kind: 'exec', id: 'nginx-health', title: t('/health responde ok', '/health answers ok'), failure: t('O endpoint /health não respondeu ok.', 'The /health endpoint did not answer ok.'), weight: 30, node: 'srv', run: 'wget -qO- -T 5 http://127.0.0.1:8080/health', outputMatches: '^ok' },
      ],
      solution: [{ node: 'srv', run: "sed -i 's/listen 8080$/listen 8080;/' /etc/nginx/http.d/default.conf && nginx && sleep 1" }],
    },
    {
      id: 'logs',
      title: t('Ache o responsável', 'Find the culprit'),
      instructions: t('Em `/var/log/app/access.log`, descubra qual IP mais recebeu erros 500 e grave só o IP em `/root/answer.txt`.', 'In `/var/log/app/access.log`, find which IP got the most 500 errors and write only that IP to `/root/answer.txt`.'),
      hints: [
        t('Filtre com `grep`, separe o primeiro campo com `awk` ou `cut`.', 'Filter with `grep`, take the first field with `awk` or `cut`.'),
        t('`sort | uniq -c | sort -rn` conta e ordena.', '`sort | uniq -c | sort -rn` counts and ranks.'),
      ],
      checks: [
        { kind: 'exec', id: 'top-error-ip', title: t('IP com mais erros', 'IP with most errors'), failure: t('/root/answer.txt não contém o IP correto.', '/root/answer.txt does not hold the right IP.'), weight: 50, node: 'srv', run: 'cat /root/answer.txt', outputMatches: '^203\\.0\\.113\\.7\\s*$' },
      ],
      solution: [{ node: 'srv', run: "grep ' 500$' /var/log/app/access.log | cut -d' ' -f1 | sort | uniq -c | sort -rn | head -n 1 | awk '{print $2}' > /root/answer.txt" }],
    },
  ],
};
