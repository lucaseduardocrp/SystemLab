import { localized as t } from '../../i18n/locale';
import type { LabDefinition, LabMission } from '../types';
import type { Random } from '../variation';
import { ipPattern, put } from './helpers';

interface Values { server: string; rogue: string; name: string; port: number }

const defaults: Values = { server: '10.0.90.10', rogue: '10.0.90.66', name: 'api.shop.lab', port: 8443 };
const randomValues = (random: Random): Values => ({
  server: `10.0.90.${random.int(10, 49)}`,
  rogue: `10.0.90.${random.int(50, 99)}`,
  name: `${random.pick(['api', 'pay', 'auth', 'files'])}.${random.pick(['shop', 'bank', 'corp', 'clinic'])}.lab`,
  port: random.int(8400, 8499),
});

const KEY = '-newkey ec -pkeyopt ec_paramgen_curve:prime256v1 -nodes';

function build(v: Values): { nodes: LabDefinition['nodes']; missions: LabMission[] } {
  const connect = (extra: string) => `echo | openssl s_client -connect ${v.name}:${v.port} -servername ${v.name} ${extra} 2>&1`;
  return {
    nodes: [
      {
        name: 'client', role: t('Estação do usuário', "The user's workstation"), ramMb: 128,
        interfaces: [{ network: 'lan', address: '10.0.90.5/24' }],
        // The name resolution was poisoned.
        setup: [`echo '${v.rogue} ${v.name}' >> /etc/hosts`],
      },
      {
        name: 'server', role: t('Servidor verdadeiro', 'The real server'), ramMb: 128,
        interfaces: [{ network: 'lan', address: `${v.server}/24` }],
        setup: [
          'mkdir -p /run/nginx /srv/www /root/pki',
          "printf 'server {\\n  listen 80;\\n  root /srv/www;\\n}\\n' > /etc/nginx/http.d/default.conf && nginx",
          put('/root/README', `Nome do serviço / Service name: ${v.name}\nPorta TLS / TLS port: ${v.port}\nIP: ${v.server}`),
        ],
      },
      {
        name: 'rogue', role: t('Máquina que não deveria estar ali', 'A machine that should not be there'), ramMb: 128,
        interfaces: [{ network: 'lan', address: `${v.rogue}/24` }],
        setup: [
          `openssl req -x509 ${KEY} -keyout /root/k.pem -out /root/c.pem -days 30 -subj /CN=${v.name}`,
          `setsid openssl s_server -accept ${v.port} -cert /root/c.pem -key /root/k.pem -www </dev/null >/dev/null 2>&1 &`,
          'sleep 2',
        ],
      },
    ],
    missions: [
      {
        id: 'detect',
        title: t('Este certificado é de quem?', 'Whose certificate is this?'),
        instructions: t(
          `Na **client**, conecte em \`${v.name}:${v.port}\` com \`openssl s_client\`. Algo está errado. Grave o IP para onde o nome está apontando em \`/root/interceptor.txt\` e a impressão digital SHA-256 do certificado apresentado em \`/root/rogue.txt\`.`,
          `On **client**, connect to \`${v.name}:${v.port}\` with \`openssl s_client\`. Something is wrong. Write the IP the name points to into \`/root/interceptor.txt\` and the SHA-256 fingerprint of the certificate presented into \`/root/rogue.txt\`.`,
        ),
        hints: [
          t('Veja `/etc/hosts`. A verificação do certificado diz `self-signed`.', 'Look at `/etc/hosts`. Certificate verification says `self-signed`.'),
          t('`… | openssl x509 -noout -fingerprint -sha256`.', '`… | openssl x509 -noout -fingerprint -sha256`.'),
        ],
        checks: [
          { kind: 'exec', id: 'interceptor', title: t('Destino falso identificado', 'Fake destination identified'), failure: t('/root/interceptor.txt não tem o IP para onde o nome aponta.', '/root/interceptor.txt does not hold the IP the name points to.'), weight: 10, node: 'client', run: 'cat /root/interceptor.txt', outputMatches: `^${ipPattern(v.rogue)}\\s*$` },
          { kind: 'exec', id: 'fingerprint', title: t('Impressão digital registrada', 'Fingerprint recorded'), failure: t('A impressão digital não é a do certificado interceptador.', "The fingerprint is not the interceptor certificate's."), weight: 15, node: 'client', run: `f=$(echo | openssl s_client -connect ${v.rogue}:${v.port} 2>/dev/null | openssl x509 -noout -fingerprint -sha256 | cut -d= -f2); [ -n "$f" ] && grep -qiF "$f" /root/rogue.txt` },
        ],
        solution: [
          { node: 'client', run: `echo ${v.rogue} > /root/interceptor.txt && ${connect('')} | openssl x509 -noout -fingerprint -sha256 > /root/rogue.txt` },
        ],
      },
      {
        id: 'pki',
        title: t('Monte sua própria autoridade', 'Build your own authority'),
        instructions: t(
          `Na **server**, crie em \`/root/pki\` uma CA (\`ca.key\`, \`ca.crt\`) e um certificado para \`${v.name}\` assinado por ela (\`server.key\`, \`server.crt\`), com o nome no **SAN**. Depois sirva TLS na porta ${v.port}.`,
          `On **server**, create in \`/root/pki\` a CA (\`ca.key\`, \`ca.crt\`) and a certificate for \`${v.name}\` signed by it (\`server.key\`, \`server.crt\`), with the name in the **SAN**. Then serve TLS on port ${v.port}.`,
        ),
        hints: [
          t('`openssl req -x509` cria a CA. Para o servidor: `openssl req -new` (CSR) e `openssl x509 -req -CA … -extfile` com `subjectAltName=DNS:nome`.', '`openssl req -x509` creates the CA. For the server: `openssl req -new` (CSR) and `openssl x509 -req -CA … -extfile` with `subjectAltName=DNS:name`.'),
          t('`openssl s_server -accept PORTA -cert server.crt -key server.key -www &`', '`openssl s_server -accept PORT -cert server.crt -key server.key -www &`'),
        ],
        checks: [
          { kind: 'exec', id: 'chain', title: t('Certificado assinado pela CA, com SAN', 'Certificate signed by the CA, with SAN'), failure: t('A cadeia não valida ou o SAN não tem o nome do serviço.', 'The chain does not verify or the SAN lacks the service name.'), weight: 20, node: 'server', run: `cd /root/pki && openssl verify -CAfile ca.crt server.crt && openssl x509 -in server.crt -noout -ext subjectAltName | grep -q 'DNS:${v.name.replaceAll('.', '\\.')}'` },
          { kind: 'exec', id: 'serving', title: t('TLS no ar com o certificado certo', 'TLS up with the right certificate'), failure: t('O servidor não apresenta um certificado válido na porta pedida.', 'The server does not present a valid certificate on the port.'), weight: 15, node: 'server', run: `echo | openssl s_client -connect ${v.server}:${v.port} -CAfile /root/pki/ca.crt -verify_hostname ${v.name} -verify_return_error 2>&1 | grep -q 'Verify return code: 0'` },
        ],
        solution: [
          { node: 'server', run: `cd /root/pki && openssl req -x509 ${KEY} -keyout ca.key -out ca.crt -days 30 -subj /CN=LabCA && openssl req -new ${KEY} -keyout server.key -out server.csr -subj /CN=${v.name} && echo 'subjectAltName=DNS:${v.name}' > san.ext && openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 30 -extfile san.ext -out server.crt` },
          { node: 'server', run: `cd /root/pki && { setsid openssl s_server -accept ${v.port} -cert server.crt -key server.key -www </dev/null >/dev/null 2>&1 & sleep 2; }` },
        ],
      },
      {
        id: 'trust',
        title: t('Confie só no que é verdadeiro', 'Trust only the real one'),
        instructions: t(
          'Leve **só o certificado da CA** (nunca a chave) para a **client** como `/root/ca.crt` — o nginx do server publica `/srv/www`. Corrija a resolução do nome e confirme uma conexão verificada.',
          'Bring **only the CA certificate** (never the key) to **client** as `/root/ca.crt` — the nginx on server publishes `/srv/www`. Fix the name resolution and confirm a verified connection.',
        ),
        hints: [t('`wget` baixa o certificado; `/etc/hosts` precisa apontar o nome para o servidor verdadeiro (veja `/root/README` nele).', '`wget` downloads the certificate; `/etc/hosts` must point the name to the real server (see `/root/README` on it).')],
        checks: [
          { kind: 'exec', id: 'verified', title: t('Conexão verificada pelo nome', 'Connection verified by name'), failure: t('A conexão pelo nome, com a sua CA, ainda não é verificada.', 'The connection by name, with your CA, is not verified yet.'), weight: 30, node: 'client', run: connect(`-CAfile /root/ca.crt -verify_hostname ${v.name} -verify_return_error`), outputMatches: 'Verify return code: 0' },
          { kind: 'exec', id: 'key-private', title: t('Chave da CA não saiu do lugar', 'The CA key never left'), failure: t('A chave privada foi publicada, ou o certificado não foi levado.', 'The private key was published, or the certificate was not brought over.'), weight: 10, node: 'client', run: `test -s /root/ca.crt && ! grep -q 'PRIVATE KEY' /root/ca.crt && ! wget -q -T 3 -O /dev/null http://${v.server}/ca.key 2>/dev/null` },
        ],
        solution: [
          { node: 'server', run: 'cp /root/pki/ca.crt /srv/www/ca.crt' },
          { node: 'client', run: `wget -q -O /root/ca.crt http://${v.server}/ca.crt && grep -v ' ${v.name}$' /etc/hosts > /tmp/hosts; echo '${v.server} ${v.name}' >> /tmp/hosts; cat /tmp/hosts > /etc/hosts` },
        ],
      },
    ],
  };
}

export const tlsMitm: LabDefinition = {
  slug: 'tls-mitm',
  version: 1,
  category: 'defensive',
  difficulty: 'advanced',
  minutes: 50,
  driver: 'wasm',
  title: t('TLS: detecte o intermediário e monte sua CA', 'TLS: spot the interceptor and build your CA'),
  summary: t('Um nome aponta para a máquina errada. Reconheça o certificado falso, emita certificados de verdade e faça o cliente verificar.', 'A name points at the wrong machine. Recognise the fake certificate, issue real ones and make the client verify.'),
  objectives: [
    t('Inspecionar certificados e reconhecer interceptação', 'Inspect certificates and recognise interception'),
    t('Criar uma CA e emitir certificado com SAN', 'Create a CA and issue a certificate with SAN'),
    t('Distribuir confiança sem expor chaves privadas', 'Distribute trust without exposing private keys'),
  ],
  prerequisites: [t('Noções de chave pública e certificados', 'Basics of public keys and certificates')],
  skills: ['crypto-authentication', 'network-security'],
  networks: [{ id: 'lan', cidr: '10.0.90.0/24' }],
  ...build(defaults),
  vary: (random) => build(randomValues(random)),
};
