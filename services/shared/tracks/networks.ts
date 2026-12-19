import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const networks: TrackModule = {
  id: 'networks-http',
  level: 'junior',
  title: t('Redes de computadores e HTTP', 'Computer networks and HTTP'),
  summary: t('Do nome digitado no navegador até a resposta: DNS, TCP, TLS e HTTP.', 'From the name typed in the browser to the response: DNS, TCP, TLS and HTTP.'),
  lessons: [
    lesson('http', t('Protocolo HTTP', 'The HTTP protocol'), t(
      `HTTP é um protocolo de **pedido e resposta**: o cliente pede, o servidor responde. Ele é **sem estado**: cada requisição precisa trazer tudo o que o servidor precisa (um cookie ou token, por exemplo).

## A mensagem
Uma requisição tem linha inicial (método, caminho, versão), cabeçalhos e, às vezes, corpo. A resposta tem status, cabeçalhos e corpo.

\`\`\`
GET /products/42 HTTP/1.1
Host: api.loja.com
Accept: application/json
\`\`\`

## Versões
- **HTTP/1.1**: texto; reaproveita a conexão (keep-alive), mas uma resposta lenta segura as próximas da mesma conexão.
- **HTTP/2**: binário, várias requisições **multiplexadas** em uma conexão TCP e cabeçalhos comprimidos.
- **HTTP/3**: roda sobre **QUIC (UDP)**, então a perda de um pacote não trava todos os fluxos.

## Cache
Respostas podem ser guardadas. \`Cache-Control: max-age=60\` diz por quanto tempo; \`ETag\` permite revalidar e receber um \`304\` sem corpo.`,
      `HTTP is a **request and response** protocol: the client asks, the server answers. It is **stateless**: each request must carry everything the server needs (a cookie or token, for instance).

## The message
A request has a start line (method, path, version), headers and sometimes a body. A response has a status, headers and a body.

\`\`\`
GET /products/42 HTTP/1.1
Host: api.shop.com
Accept: application/json
\`\`\`

## Versions
- **HTTP/1.1**: text; reuses the connection (keep-alive), but one slow response holds back the next ones on it.
- **HTTP/2**: binary, many requests **multiplexed** over one TCP connection, compressed headers.
- **HTTP/3**: runs over **QUIC (UDP)**, so a lost packet does not stall every stream.

## Caching
Responses can be stored. \`Cache-Control: max-age=60\` says for how long; \`ETag\` allows revalidation with a bodyless \`304\`.`), [
      ask(t('O que significa dizer que o HTTP é sem estado?', 'What does it mean that HTTP is stateless?'),
        t('O servidor não lembra da requisição anterior por conta do protocolo', 'The protocol itself keeps no memory of earlier requests'),
        [t('A conexão é fechada após cada byte', 'The connection closes after every byte'), t('Não é possível fazer login', 'Logging in is impossible'), t('O servidor não pode usar banco de dados', 'The server cannot use a database')],
        t('A sessão precisa viajar na requisição (cookie, token) ou ser buscada por um identificador.', 'The session must travel with the request (cookie, token) or be looked up by an identifier.')),
      ask(t('Qual é o principal ganho do HTTP/2 sobre o HTTP/1.1?', 'What is the main gain of HTTP/2 over HTTP/1.1?'),
        t('Multiplexar várias requisições na mesma conexão', 'Multiplexing many requests on one connection'),
        [t('Dispensar o TCP', 'Doing away with TCP'), t('Criptografar sem certificado', 'Encrypting without a certificate'), t('Guardar estado no servidor', 'Keeping state on the server')],
        t('HTTP/2 continua sobre TCP; quem troca o TCP por QUIC é o HTTP/3.', 'HTTP/2 still runs over TCP; HTTP/3 is what swaps TCP for QUIC.')),
      ask(t('Para que serve o `ETag`?', 'What is an `ETag` for?'),
        t('Revalidar um recurso em cache e evitar baixar o corpo de novo', 'Revalidating a cached resource without downloading the body again'),
        [t('Autenticar o usuário', 'Authenticating the user'), t('Comprimir a resposta', 'Compressing the response'), t('Escolher o servidor', 'Picking the server')],
        t('O cliente envia `If-None-Match`; se nada mudou, o servidor responde `304`.', 'The client sends `If-None-Match`; if nothing changed the server answers `304`.')),
    ]),
    lesson('dns', t('DNS e resolução de nomes', 'DNS and name resolution'), t(
      `O DNS traduz nomes (\`loja.com\`) em endereços IP. A resolução percorre uma hierarquia, com cache em cada parada:

1. Cache do navegador e do sistema operacional.
2. **Resolver recursivo** (do provedor, ou 1.1.1.1 / 8.8.8.8).
3. **Root** → indica os servidores do \`.com\`.
4. **TLD** → indica os servidores autoritativos de \`loja.com\`.
5. **Autoritativo** → responde o registro.

## Registros comuns
- **A / AAAA**: nome para IPv4 / IPv6.
- **CNAME**: apelido para outro nome.
- **MX**: servidores de e-mail.
- **TXT**: verificações (SPF, DKIM).
- **NS**: quem é autoritativo pela zona.

## TTL
Cada resposta vale por um tempo. TTL alto reduz consultas; TTL baixo acelera uma troca de endereço. Antes de uma migração, **baixe o TTL com antecedência**.

DNS também distribui tráfego (round robin, roteamento geográfico), mas o cache torna o failover por DNS lento e imprevisível.`,
      `DNS turns names (\`shop.com\`) into IP addresses. Resolution walks a hierarchy, with a cache at every stop:

1. Browser and operating system cache.
2. **Recursive resolver** (your provider's, or 1.1.1.1 / 8.8.8.8).
3. **Root** → points to the \`.com\` servers.
4. **TLD** → points to the authoritative servers of \`shop.com\`.
5. **Authoritative** → answers with the record.

## Common records
- **A / AAAA**: name to IPv4 / IPv6.
- **CNAME**: alias for another name.
- **MX**: mail servers.
- **TXT**: verifications (SPF, DKIM).
- **NS**: who is authoritative for the zone.

## TTL
Each answer is valid for a while. A high TTL means fewer queries; a low one speeds up an address change. Before a migration, **lower the TTL ahead of time**.

DNS also spreads traffic (round robin, geo routing), but caching makes DNS failover slow and unpredictable.`), [
      ask(t('Quem tem a resposta definitiva sobre um domínio?', 'Who holds the definitive answer about a domain?'),
        t('O servidor autoritativo da zona', 'The authoritative server of the zone'),
        [t('O resolver recursivo', 'The recursive resolver'), t('O servidor root', 'The root server'), t('O navegador', 'The browser')],
        t('O resolver só pergunta e guarda em cache; o root apenas delega.', 'The resolver only asks and caches; the root only delegates.')),
      ask(t('Você vai trocar o IP de um serviço amanhã. O que fazer hoje?', 'You change a service IP tomorrow. What do you do today?'),
        t('Reduzir o TTL do registro', 'Lower the record TTL'),
        [t('Aumentar o TTL', 'Raise the TTL'), t('Apagar o registro', 'Delete the record'), t('Trocar o registro A por MX', 'Replace the A record with MX')],
        t('Caches passam a expirar rápido e a troca se propaga em minutos.', 'Caches expire quickly and the change spreads within minutes.')),
      ask(t('O que um registro CNAME faz?', 'What does a CNAME record do?'),
        t('Aponta um nome para outro nome', 'Points a name to another name'),
        [t('Aponta um nome para um IPv6', 'Points a name to an IPv6 address'), t('Define o servidor de e-mail', 'Sets the mail server'), t('Guarda o certificado', 'Stores the certificate')],
        t('A resolução continua a partir do nome de destino.', 'Resolution continues from the target name.')),
    ]),
    lesson('tcp-udp', t('TCP e UDP', 'TCP and UDP'), t(
      `As duas formas mais comuns de transporte sobre IP. Ambas usam **portas** para entregar ao programa certo.

## TCP
- **Orientado a conexão**: handshake de três vias (SYN, SYN-ACK, ACK).
- Entrega **confiável e em ordem**: numeração, confirmação e retransmissão.
- **Controle de fluxo** (não afogar quem recebe) e **de congestionamento** (não afogar a rede).
- Custo: latência do handshake e espera quando um pacote se perde.

## UDP
- **Sem conexão**: envia e pronto.
- Não garante entrega, ordem nem ausência de duplicatas.
- Cabeçalho pequeno e nenhuma espera.

## Quando usar
- TCP: web, APIs, bancos de dados, e-mail, arquivos.
- UDP: voz e vídeo ao vivo, jogos, DNS, telemetria. Um quadro atrasado vale menos que o próximo.

QUIC mostra que dá para construir confiabilidade **sobre** UDP, com o controle na aplicação.`,
      `The two most common transports over IP. Both use **ports** to deliver to the right program.

## TCP
- **Connection oriented**: three-way handshake (SYN, SYN-ACK, ACK).
- **Reliable, ordered** delivery: sequence numbers, acknowledgement, retransmission.
- **Flow control** (do not drown the receiver) and **congestion control** (do not drown the network).
- Cost: handshake latency and waiting when a packet is lost.

## UDP
- **Connectionless**: send and that is it.
- No guarantee of delivery, order or absence of duplicates.
- Small header and no waiting.

## When to use which
- TCP: web, APIs, databases, mail, files.
- UDP: live voice and video, games, DNS, telemetry. A late frame is worth less than the next one.

QUIC shows you can build reliability **on top of** UDP, with the control in the application.`), [
      ask(t('Qual sequência abre uma conexão TCP?', 'Which sequence opens a TCP connection?'),
        t('SYN, SYN-ACK, ACK', 'SYN, SYN-ACK, ACK'),
        [t('ACK, SYN, FIN', 'ACK, SYN, FIN'), t('HELLO, KEY, DONE', 'HELLO, KEY, DONE'), t('GET, 200, OK', 'GET, 200, OK')],
        t('É o handshake de três vias; FIN é usado para encerrar.', 'That is the three-way handshake; FIN closes.')),
      ask(t('Por que uma chamada de vídeo costuma usar UDP?', 'Why does a video call usually use UDP?'),
        t('Retransmitir um quadro velho atrasaria os novos', 'Retransmitting an old frame would delay new ones'),
        [t('UDP criptografa melhor', 'UDP encrypts better'), t('UDP garante a ordem', 'UDP guarantees order'), t('TCP não tem portas', 'TCP has no ports')],
        t('Em tempo real, perder um pouco é melhor que atrasar.', 'In real time, losing a little beats being late.')),
      ask(t('O que o TCP garante que o UDP não garante?', 'What does TCP guarantee that UDP does not?'),
        t('Entrega confiável e em ordem', 'Reliable, ordered delivery'),
        [t('Latência fixa', 'Fixed latency'), t('Criptografia', 'Encryption'), t('Entrega para vários destinos', 'Delivery to many destinations')],
        t('Criptografia é papel do TLS, acima do transporte.', 'Encryption is the job of TLS, above the transport.')),
    ]),
    lesson('methods-status', t('Métodos, cabeçalhos e status', 'Methods, headers and status codes'), t(
      `## Métodos
- **GET** lê. **Seguro** (não muda nada) e idempotente.
- **POST** cria ou dispara uma ação. **Não é idempotente**.
- **PUT** substitui por completo. Idempotente.
- **PATCH** altera parte.
- **DELETE** remove. Idempotente.

**Idempotente**: repetir tem o mesmo efeito de fazer uma vez. Importa para retentativas; para POST, use uma \`Idempotency-Key\`.

## Status
- **2xx** sucesso: 200, 201 criado, 204 sem corpo.
- **3xx** redirecionamento: 301 permanente, 302 temporário, 304 não mudou.
- **4xx** erro do cliente: 400, **401 não autenticado**, **403 sem permissão**, 404, 409 conflito, 422 dados inválidos, 429 muitas requisições.
- **5xx** erro do servidor: 500, 502 resposta ruim do upstream, 503 indisponível, 504 upstream demorou.

## Cabeçalhos úteis
\`Content-Type\`, \`Accept\`, \`Authorization\`, \`Cache-Control\`, \`Location\`, \`Retry-After\`.`,
      `## Methods
- **GET** reads. **Safe** (changes nothing) and idempotent.
- **POST** creates or triggers an action. **Not idempotent**.
- **PUT** replaces entirely. Idempotent.
- **PATCH** changes part.
- **DELETE** removes. Idempotent.

**Idempotent**: repeating has the same effect as doing it once. It matters for retries; for POST, use an \`Idempotency-Key\`.

## Status
- **2xx** success: 200, 201 created, 204 no body.
- **3xx** redirect: 301 permanent, 302 temporary, 304 not modified.
- **4xx** client error: 400, **401 not authenticated**, **403 not allowed**, 404, 409 conflict, 422 invalid data, 429 too many requests.
- **5xx** server error: 500, 502 bad upstream response, 503 unavailable, 504 upstream timed out.

## Useful headers
\`Content-Type\`, \`Accept\`, \`Authorization\`, \`Cache-Control\`, \`Location\`, \`Retry-After\`.`), [
      ask(t('Qual método NÃO é idempotente por definição?', 'Which method is NOT idempotent by definition?'),
        t('POST', 'POST'), [t('PUT', 'PUT'), t('DELETE', 'DELETE'), t('GET', 'GET')],
        t('Dois POSTs podem criar dois pedidos.', 'Two POSTs may create two orders.')),
      ask(t('Usuário autenticado tenta acessar algo que não pode. Qual status?', 'An authenticated user reaches something they may not. Which status?'),
        t('403', '403'), [t('401', '401'), t('400', '400'), t('502', '502')],
        t('401 é falta de autenticação; 403 é falta de permissão.', '401 is missing authentication; 403 is missing permission.')),
      ask(t('O gateway esperou demais pelo serviço de trás. Qual status?', 'The gateway waited too long for the service behind it. Which status?'),
        t('504', '504'), [t('500', '500'), t('429', '429'), t('408', '408')],
        t('504 é timeout do upstream; 502 é resposta inválida dele.', '504 is an upstream timeout; 502 is an invalid upstream response.')),
    ]),
    lesson('tls', t('TLS e certificados digitais', 'TLS and digital certificates'), t(
      `TLS é o que transforma HTTP em **HTTPS**. Ele dá três garantias: **confidencialidade** (ninguém lê), **integridade** (ninguém altera) e **autenticidade** (você fala com quem pensa).

## Certificado
Liga um **nome de domínio** a uma **chave pública**, assinado por uma **Autoridade Certificadora (CA)**. O cliente confia em CAs raiz já instaladas e valida a cadeia: certificado → intermediário → raiz. Também confere o nome e a validade.

## Handshake (TLS 1.3)
1. ClientHello: cifras suportadas e parte da troca de chaves.
2. ServerHello: escolha, parte do servidor e certificado.
3. Os dois derivam a **mesma chave de sessão** (Diffie-Hellman), que nunca trafega.

A criptografia assimétrica só autentica e combina a chave; os dados usam **criptografia simétrica**, muito mais rápida.

## Na prática
- **Terminação TLS** no load balancer.
- **mTLS**: o cliente também apresenta certificado (serviço a serviço).
- Renovação automática (Let's Encrypt): certificado vencido derruba o site.`,
      `TLS is what turns HTTP into **HTTPS**. It gives three guarantees: **confidentiality** (nobody reads), **integrity** (nobody alters) and **authenticity** (you talk to who you think).

## Certificate
It binds a **domain name** to a **public key**, signed by a **Certificate Authority (CA)**. The client trusts pre-installed root CAs and validates the chain: certificate → intermediate → root. It also checks the name and the dates.

## Handshake (TLS 1.3)
1. ClientHello: supported ciphers and its half of the key exchange.
2. ServerHello: the choice, the server half and the certificate.
3. Both derive the **same session key** (Diffie-Hellman), which never travels.

Asymmetric cryptography only authenticates and agrees on the key; data uses **symmetric encryption**, which is far faster.

## In practice
- **TLS termination** at the load balancer.
- **mTLS**: the client presents a certificate too (service to service).
- Automate renewal (Let's Encrypt): an expired certificate takes the site down.`), [
      ask(t('O que um certificado digital liga?', 'What does a digital certificate bind together?'),
        t('Um nome a uma chave pública, com assinatura de uma CA', 'A name to a public key, signed by a CA'),
        [t('Um IP a uma senha', 'An IP to a password'), t('Uma chave privada a um usuário', 'A private key to a user'), t('Um cookie a uma sessão', 'A cookie to a session')],
        t('A chave privada nunca sai do servidor.', 'The private key never leaves the server.')),
      ask(t('Que criptografia protege os dados depois do handshake?', 'Which encryption protects data after the handshake?'),
        t('Simétrica, com a chave de sessão', 'Symmetric, with the session key'),
        [t('Assimétrica, com a chave do certificado', 'Asymmetric, with the certificate key'), t('Hash do conteúdo', 'A hash of the content'), t('Nenhuma', 'None')],
        t('A simétrica é muito mais rápida para grandes volumes.', 'Symmetric is far faster for large volumes.')),
      ask(t('O que o mTLS acrescenta?', 'What does mTLS add?'),
        t('O servidor também autentica o cliente por certificado', 'The server also authenticates the client by certificate'),
        [t('Duas camadas de compressão', 'Two layers of compression'), t('Criptografia sem certificado', 'Encryption without certificates'), t('Cache de respostas', 'Response caching')],
        t('É comum entre microsserviços e em service meshes.', 'Common between microservices and in service meshes.')),
    ]),
    lesson('client-server', t('Visão macro cliente-servidor', 'The client-server big picture'), t(
      `O que acontece ao abrir \`https://loja.com\`:

1. **DNS** resolve o nome.
2. **TCP** (ou QUIC) abre a conexão.
3. **TLS** autentica e cria a chave.
4. **HTTP** envia a requisição.
5. No caminho: **CDN** → **load balancer** → **API gateway** → **serviço** → **cache/banco**.
6. A resposta volta e o navegador renderiza, buscando CSS, JS e imagens.

## Papéis
- O **cliente** inicia e apresenta. Não é confiável: valide tudo no servidor.
- O **servidor** guarda dados e regras.

## Arquiteturas comuns
- **Três camadas**: apresentação, aplicação, dados.
- Servidores **stateless** permitem várias réplicas atrás do balanceador; o estado vai para banco e cache.

## Latência
Cada salto custa. Reduza com CDN, cache, conexões reaproveitadas e menos viagens (uma chamada no lugar de dez).`,
      `What happens when you open \`https://shop.com\`:

1. **DNS** resolves the name.
2. **TCP** (or QUIC) opens the connection.
3. **TLS** authenticates and builds the key.
4. **HTTP** sends the request.
5. On the way: **CDN** → **load balancer** → **API gateway** → **service** → **cache/database**.
6. The response comes back and the browser renders, fetching CSS, JS and images.

## Roles
- The **client** initiates and presents. It is not trusted: validate everything on the server.
- The **server** keeps data and rules.

## Common shapes
- **Three tiers**: presentation, application, data.
- **Stateless** servers allow many replicas behind the balancer; state goes to the database and cache.

## Latency
Every hop costs. Cut it with a CDN, caches, reused connections and fewer round trips (one call instead of ten).`), [
      ask(t('Qual a ordem correta ao acessar um site HTTPS pela primeira vez?', 'What is the right order when first reaching an HTTPS site?'),
        t('DNS, TCP, TLS, HTTP', 'DNS, TCP, TLS, HTTP'),
        [t('HTTP, DNS, TCP, TLS', 'HTTP, DNS, TCP, TLS'), t('TLS, DNS, HTTP, TCP', 'TLS, DNS, HTTP, TCP'), t('TCP, DNS, HTTP, TLS', 'TCP, DNS, HTTP, TLS')],
        t('Primeiro o endereço, depois a conexão, a segurança e o pedido.', 'First the address, then the connection, security and the request.')),
      ask(t('Por que manter os servidores de aplicação stateless?', 'Why keep application servers stateless?'),
        t('Qualquer réplica pode atender qualquer requisição', 'Any replica can serve any request'),
        [t('Para não precisar de banco', 'To do without a database'), t('Para acelerar o DNS', 'To speed up DNS'), t('Para evitar TLS', 'To avoid TLS')],
        t('É o pré-requisito para escalar horizontalmente.', 'It is the prerequisite for horizontal scaling.')),
      ask(t('Por que não confiar na validação feita no cliente?', 'Why not rely on client-side validation?'),
        t('Qualquer um pode enviar requisições sem passar pela tela', 'Anyone can send requests without going through the screen'),
        [t('Ela é sempre lenta', 'It is always slow'), t('O navegador não tem JavaScript', 'Browsers have no JavaScript'), t('O HTTP a remove', 'HTTP strips it')],
        t('A validação no cliente é conforto; a do servidor é segurança.', 'Client validation is comfort; server validation is security.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'status-class', title: t('Classifique o status', 'Classify the status'),
      prompt: t('Receba um código de status e devolva `"success"`, `"redirect"`, `"client-error"`, `"server-error"` ou `"unknown"`. Depois, o segundo valor do par diz se vale **tentar de novo**: só `429`, `502`, `503` e `504`.\n\nDevolva `[classe, repetir]`.', 'Take a status code and return `"success"`, `"redirect"`, `"client-error"`, `"server-error"` or `"unknown"`. The second value of the pair says whether it is worth **retrying**: only `429`, `502`, `503` and `504`.\n\nReturn `[class, retry]`.'),
      functionName: 'classify', params: 'status: number', returns: '[string, boolean]',
      cases: [{ args: [200], expected: ['success', false] }, { args: [301], expected: ['redirect', false] }, { args: [429], expected: ['client-error', true] }, { args: [503], expected: ['server-error', true] }, { args: [500], expected: ['server-error', false] }, { args: [99], expected: ['unknown', false] }],
      solution: `function classify(status) {
  const names = { 2: 'success', 3: 'redirect', 4: 'client-error', 5: 'server-error' };
  return [names[Math.floor(status / 100)] || 'unknown', [429, 502, 503, 504].includes(status)];
}`,
    }),
    challenge({
      id: 'dns-cache', title: t('Cache DNS com TTL', 'DNS cache with TTL'),
      prompt: t('Processe operações em ordem de tempo e devolva o resultado de cada `get`.\n\n- `["set", tempo, nome, ip, ttl]`: guarda o IP, válido enquanto `tempo atual < tempo + ttl`.\n- `["get", tempo, nome]`: devolve o IP ou `null` se não existe ou expirou.', 'Process operations in time order and return the result of each `get`.\n\n- `["set", time, name, ip, ttl]`: stores the IP, valid while `now < time + ttl`.\n- `["get", time, name]`: returns the IP, or `null` when missing or expired.'),
      functionName: 'dnsCache', params: 'ops: any[][]', returns: '(string | null)[]',
      cases: [
        { args: [[['set', 0, 'a.com', '1.1.1.1', 10], ['get', 5, 'a.com'], ['get', 10, 'a.com']]], expected: ['1.1.1.1', null] },
        { args: [[['get', 0, 'x.com']]], expected: [null] },
        { args: [[['set', 0, 'a.com', '1.1.1.1', 5], ['set', 3, 'a.com', '2.2.2.2', 5], ['get', 7, 'a.com']]], expected: ['2.2.2.2'] },
        { args: [[['set', 0, 'a.com', '1.1.1.1', 0], ['get', 0, 'a.com']]], expected: [null] },
      ],
      solution: `function dnsCache(ops) {
  const entries = new Map();
  const results = [];
  for (const [op, time, name, ip, ttl] of ops) {
    if (op === 'set') entries.set(name, { ip, until: time + ttl });
    else {
      const entry = entries.get(name);
      results.push(entry && time < entry.until ? entry.ip : null);
    }
  }
  return results;
}`,
    }),
  ],
  projects: ['http-router'],
  designProblems: ['sse-notifications', 'url-shortener'],
};
