import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const webSecurity: TrackModule = {
  id: 'web-app-security', area: 'security', level: 'mid',
  title: t('Segurança de aplicações web', 'Web application security'),
  summary: t('OWASP Top 10, injeção, XSS, CSRF, controle de acesso e SSRF: como os ataques funcionam e como defender, praticando só em laboratórios legais.', 'OWASP Top 10, injection, XSS, CSRF, access control and SSRF: how the attacks work and how to defend, practising only in legal labs.'),
  lessons: [
    lesson('web-attack-surface', t('Superfície de ataque web e OWASP Top 10', 'Web attack surface and the OWASP Top 10'), t(
      `> **Regra de ouro:** só teste sistemas que você **possui** ou para os quais tem **autorização escrita** (escopo definido). Testar sem permissão é crime em quase todo país.

## Como a web funciona (e onde ela quebra)
Tudo é uma requisição HTTP que o cliente controla por completo: método, URL, cabeçalhos, cookies, corpo. **Nunca confie em nada que vem do cliente** — nem campos "escondidos", nem validação em JavaScript.

\`\`\`http
POST /login HTTP/1.1
Host: app.example
Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax
\`\`\`

- **Cookies** guardam a sessão; flags \`HttpOnly\`, \`Secure\` e \`SameSite\` reduzem roubo e uso indevido.
- **Same-Origin Policy (SOP):** um script só lê respostas da mesma origem (esquema + host + porta).
- **CORS** *relaxa* a SOP de forma controlada. \`Access-Control-Allow-Origin: *\` com credenciais, ou refletir qualquer \`Origin\`, é uma configuração perigosa.

## OWASP Top 10 (visão geral)
Lista de riscos mais comuns: **Broken Access Control**, **Cryptographic Failures**, **Injection**, **Insecure Design**, **Security Misconfiguration**, **Vulnerable Components**, **Auth Failures**, **Integrity Failures**, **Logging Failures** e **SSRF**.

## Reconhecimento de uma aplicação (em ambiente autorizado)
- Mapear rotas, parâmetros, formulários, APIs e tecnologias (cabeçalhos \`Server\`, \`X-Powered-By\`).
- **Proxies de interceptação** (Burp Suite, OWASP ZAP) ficam entre o navegador e o servidor: permitem ver, pausar e repetir requisições para entender o comportamento da aplicação.
- Procure entradas: query string, corpo, cabeçalhos, cookies, uploads.`,
      `> **Golden rule:** only test systems you **own** or have **written authorisation** for (a defined scope). Testing without permission is a crime in almost every country.

## How the web works (and where it breaks)
Everything is an HTTP request that the client fully controls: method, URL, headers, cookies, body. **Never trust anything coming from the client** — not hidden fields, not JavaScript validation.

\`\`\`http
POST /login HTTP/1.1
Host: app.example
Cookie: session=abc123; HttpOnly; Secure; SameSite=Lax
\`\`\`

- **Cookies** hold the session; the \`HttpOnly\`, \`Secure\` and \`SameSite\` flags reduce theft and misuse.
- **Same-Origin Policy (SOP):** a script can only read responses from the same origin (scheme + host + port).
- **CORS** *relaxes* the SOP in a controlled way. \`Access-Control-Allow-Origin: *\` with credentials, or reflecting any \`Origin\`, is a dangerous setup.

## OWASP Top 10 (overview)
A list of the most common risks: **Broken Access Control**, **Cryptographic Failures**, **Injection**, **Insecure Design**, **Security Misconfiguration**, **Vulnerable Components**, **Auth Failures**, **Integrity Failures**, **Logging Failures** and **SSRF**.

## Recon of an application (in an authorised environment)
- Map routes, parameters, forms, APIs and technologies (\`Server\`, \`X-Powered-By\` headers).
- **Intercepting proxies** (Burp Suite, OWASP ZAP) sit between the browser and the server: they let you see, pause and replay requests to understand how the application behaves.
- Look for inputs: query string, body, headers, cookies, uploads.`), [
        ask(t('Qual é a regra de confiança para dados vindos do cliente?', 'What is the trust rule for data coming from the client?'),
          t('Nunca confiar: validar e tratar tudo no servidor', 'Never trust it: validate and handle everything on the server'),
          [t('Confiar se veio de um campo oculto', 'Trust it if it came from a hidden field'), t('Confiar se o JavaScript já validou', 'Trust it if JavaScript already validated it'), t('Confiar se usa HTTPS', 'Trust it if it uses HTTPS')],
          t('O cliente controla toda a requisição; HTTPS só protege o transporte.', 'The client controls the whole request; HTTPS only protects transport.')),
        ask(t('O que a Same-Origin Policy limita?', 'What does the Same-Origin Policy restrict?'),
          t('Que scripts de uma origem leiam respostas de outra origem', 'Scripts from one origin reading responses from another origin'),
          [t('O tamanho máximo das requisições', 'The maximum request size'), t('Quais portas o servidor abre', 'Which ports the server opens'), t('O algoritmo de hash das senhas', 'The password hashing algorithm')],
          t('Origem = esquema + host + porta; o CORS pode relaxar a regra.', 'Origin = scheme + host + port; CORS can relax the rule.')),
        ask(t('Para que serve um proxy de interceptação como Burp ou ZAP?', 'What is an intercepting proxy like Burp or ZAP for?'),
          t('Ver, modificar e repetir requisições entre navegador e servidor', 'Viewing, modifying and replaying requests between browser and server'),
          [t('Criptografar o banco de dados', 'Encrypting the database'), t('Substituir o firewall', 'Replacing the firewall'), t('Compilar o front-end', 'Compiling the front end')],
          t('Ele ajuda a entender e testar o comportamento da aplicação, sempre com autorização.', 'It helps understand and test application behaviour, always with authorisation.')),
      ]),
    lesson('injection', t('Injeção: SQL, NoSQL e comandos', 'Injection: SQL, NoSQL and commands'), t(
      `**Injeção** acontece quando dados do usuário são misturados ao código de um interpretador (SQL, shell, consulta NoSQL) e passam a ser executados como comando.

## SQL Injection (conceito)
\`\`\`js
// VULNERÁVEL: concatenação de texto
db.query("SELECT * FROM users WHERE name = '" + name + "'");
// entrada clássica de livro-texto: ' OR 1=1--
\`\`\`
A entrada altera a lógica da consulta. Variações conceituais:
- **Clássica / in-band:** o resultado alterado aparece na resposta.
- **UNION-based:** anexa outra consulta para ler dados de outras tabelas.
- **Blind boolean:** a página muda (ou não) conforme uma condição verdadeira/falsa.
- **Time-based:** o tempo de resposta revela a condição.
- **Error-based:** mensagens de erro vazam informações (por isso erros detalhados não vão para o usuário).

## NoSQL e comandos
- **NoSQL:** objetos como \`{"$ne": null}\` no lugar de uma string podem burlar filtros se o JSON do cliente for repassado direto ao banco.
- **Command injection:** entrada concatenada em \`exec("ping " + host)\` permite encadear comandos com \`;\` ou \`&&\`.

## A correção
\`\`\`js
db.query('SELECT * FROM users WHERE name = $1', [name]);
\`\`\`
- **Consultas parametrizadas / prepared statements**: dados nunca viram código.
- **ORMs** (usados corretamente, sem SQL cru concatenado).
- **Allowlists** para o que não pode ser parâmetro (nomes de coluna, ordenação) e validação de tipo.
- **Menor privilégio:** o usuário do banco não deve ser dono do schema nem fazer \`DROP\`.
- Evite shell: use APIs que recebem **lista de argumentos**.`,
      `**Injection** happens when user data is mixed into the code of an interpreter (SQL, shell, NoSQL query) and gets executed as a command.

## SQL Injection (concept)
\`\`\`js
// VULNERABLE: string concatenation
db.query("SELECT * FROM users WHERE name = '" + name + "'");
// classic textbook input: ' OR 1=1--
\`\`\`
The input changes the logic of the query. Conceptual variations:
- **Classic / in-band:** the altered result shows in the response.
- **UNION-based:** appends another query to read data from other tables.
- **Blind boolean:** the page changes (or not) depending on a true/false condition.
- **Time-based:** the response time reveals the condition.
- **Error-based:** error messages leak information (so detailed errors do not go to the user).

## NoSQL and commands
- **NoSQL:** objects like \`{"$ne": null}\` in place of a string can bypass filters if client JSON is passed straight to the database.
- **Command injection:** input concatenated into \`exec("ping " + host)\` lets one chain commands with \`;\` or \`&&\`.

## The fix
\`\`\`js
db.query('SELECT * FROM users WHERE name = $1', [name]);
\`\`\`
- **Parameterised queries / prepared statements**: data never becomes code.
- **ORMs** (used correctly, without concatenated raw SQL).
- **Allowlists** for what cannot be a parameter (column names, ordering) and type validation.
- **Least privilege:** the database user should not own the schema or run \`DROP\`.
- Avoid the shell: use APIs that take an **argument list**.`), [
        ask(t('Qual é a defesa principal contra SQL Injection?', 'What is the main defence against SQL injection?'),
          t('Consultas parametrizadas (prepared statements)', 'Parameterised queries (prepared statements)'),
          [t('Remover espaços da entrada', 'Stripping spaces from the input'), t('Validar só no JavaScript do navegador', 'Validating only in browser JavaScript'), t('Esconder o nome das tabelas', 'Hiding the table names')],
          t('Separa dados de código; filtros de texto são contornáveis.', 'It separates data from code; text filters can be bypassed.')),
        ask(t('Na SQL Injection blind baseada em tempo, o que o atacante observa?', 'In time-based blind SQL injection, what does the attacker observe?'),
          t('O tempo de resposta do servidor', 'The server response time'),
          [t('O conteúdo completo das tabelas na página', 'The full table contents on the page'), t('O certificado TLS', 'The TLS certificate'), t('O tamanho do cookie', 'The cookie size')],
          t('Sem saída direta, a condição é inferida pelo atraso.', 'With no direct output, the condition is inferred from the delay.')),
        ask(t('Qual medida limita o dano se uma injeção ocorrer?', 'Which measure limits the damage if an injection happens?'),
          t('Usuário de banco com o menor privilégio possível', 'A database user with the least privilege possible'),
          [t('Usar a conta administradora do banco', 'Using the database administrator account'), t('Exibir o erro completo ao usuário', 'Showing the full error to the user'), t('Aumentar o timeout das consultas', 'Increasing the query timeout')],
          t('Defesa em profundidade: mesmo falhando, o acesso é restrito.', 'Defence in depth: even if it fails, access stays restricted.')),
      ]),
    lesson('xss-csrf', t('XSS, CSRF, clickjacking e CSP', 'XSS, CSRF, clickjacking and CSP'), t(
      `## XSS (Cross-Site Scripting)
Dados do usuário são exibidos como **HTML/JS** em vez de texto, e o script roda no navegador da vítima, no contexto do site. Exemplo clássico de teste: \`<script>alert(1)</script>\`.
- **Refletido:** a entrada volta na resposta imediata (link malicioso).
- **Armazenado:** fica salvo (comentário, perfil) e atinge todos que o abrirem.
- **DOM-based:** o JavaScript do cliente escreve dados não confiáveis no DOM (\`innerHTML\`, \`document.write\`).

**Defesas:** codificação de saída conforme o contexto (HTML, atributo, JS, URL); \`textContent\` em vez de \`innerHTML\`; bibliotecas de sanitização para HTML permitido; cookies \`HttpOnly\`.

## CSRF (Cross-Site Request Forgery)
Um site malicioso faz o navegador da vítima enviar uma requisição autenticada (cookies vão junto) para o site-alvo. **Defesas:** token anti-CSRF por sessão, cookies \`SameSite=Lax/Strict\`, checar \`Origin\`/\`Referer\`, exigir reautenticação em ações críticas.

## Clickjacking
O site é carregado em um \`iframe\` invisível para enganar o clique. Defesa: \`X-Frame-Options: DENY\` ou \`frame-ancestors\` no CSP.

## Content Security Policy (CSP)
\`\`\`http
Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'
\`\`\`
Restringe de onde scripts e recursos podem vir e reduz o impacto do XSS. Evite \`'unsafe-inline'\`; prefira *nonces*. CSP é **camada extra**, não substitui a codificação de saída.`,
      `## XSS (Cross-Site Scripting)
User data is shown as **HTML/JS** instead of text, and the script runs in the victim's browser in the site's context. Classic test example: \`<script>alert(1)</script>\`.
- **Reflected:** the input comes back in the immediate response (malicious link).
- **Stored:** it is saved (comment, profile) and hits everyone who opens it.
- **DOM-based:** client JavaScript writes untrusted data into the DOM (\`innerHTML\`, \`document.write\`).

**Defences:** output encoding for the context (HTML, attribute, JS, URL); \`textContent\` instead of \`innerHTML\`; sanitisation libraries for allowed HTML; \`HttpOnly\` cookies.

## CSRF (Cross-Site Request Forgery)
A malicious site makes the victim's browser send an authenticated request (cookies go along) to the target site. **Defences:** per-session anti-CSRF token, \`SameSite=Lax/Strict\` cookies, checking \`Origin\`/\`Referer\`, re-authentication for critical actions.

## Clickjacking
The site is loaded in an invisible \`iframe\` to trick a click. Defence: \`X-Frame-Options: DENY\` or \`frame-ancestors\` in the CSP.

## Content Security Policy (CSP)
\`\`\`http
Content-Security-Policy: default-src 'self'; script-src 'self'; frame-ancestors 'none'
\`\`\`
It restricts where scripts and resources may come from and reduces XSS impact. Avoid \`'unsafe-inline'\`; prefer *nonces*. CSP is an **extra layer**, not a replacement for output encoding.`), [
        ask(t('Qual é a diferença do XSS armazenado para o refletido?', 'How does stored XSS differ from reflected XSS?'),
          t('O armazenado fica salvo no servidor e atinge quem abrir a página', 'Stored stays saved on the server and hits whoever opens the page'),
          [t('O armazenado só afeta o administrador', 'Stored only affects the administrator'), t('O refletido exige acesso ao banco', 'Reflected requires database access'), t('Não há diferença prática', 'There is no practical difference')],
          t('O refletido depende de a vítima abrir um link com a entrada.', 'Reflected depends on the victim opening a link with the input.')),
        ask(t('Qual defesa combate o CSRF?', 'Which defence counters CSRF?'),
          t('Token anti-CSRF e cookies SameSite', 'Anti-CSRF token and SameSite cookies'),
          [t('Codificação de saída HTML', 'HTML output encoding'), t('Aumentar o tamanho da senha', 'Increasing password length'), t('Compactar as respostas', 'Compressing responses')],
          t('O CSRF abusa de cookies enviados automaticamente.', 'CSRF abuses automatically sent cookies.')),
        ask(t('Qual o papel do CSP em relação ao XSS?', 'What is the role of CSP regarding XSS?'),
          t('Camada extra que limita a execução de scripts não autorizados', 'An extra layer that limits unauthorised script execution'),
          [t('Substitui a codificação de saída', 'It replaces output encoding'), t('Impede qualquer ataque de rede', 'It blocks any network attack'), t('Criptografa os cookies', 'It encrypts cookies')],
          t('É defesa em profundidade; a correção principal continua sendo codificar a saída.', 'It is defence in depth; the main fix is still encoding output.')),
      ]),
    lesson('access-control-ssrf', t('Controle de acesso, SSRF, uploads e laboratórios', 'Access control, SSRF, uploads and labs'), t(
      `## Broken Access Control (nº 1 do OWASP)
- **IDOR:** \`GET /invoices/1042\` devolve a fatura de outro usuário porque o servidor não checa o **dono**. Correção: autorizar **cada** acesso a objeto no servidor.
- **Escalada de privilégio:** usuário comum chama \`/admin/...\`. Aplique "negar por padrão" e verifique o papel em todo endpoint, não só esconda o botão.

## SSRF
O servidor busca uma URL informada pelo usuário e acaba acessando serviços internos (por exemplo, metadados da nuvem). Defesas: **allowlist** de destinos, resolver o DNS e bloquear IPs internos/loopback, desabilitar redirecionamentos, isolar a rede.

## Upload inseguro e path traversal
- Valide tipo **no servidor** (conteúdo real, não só extensão), limite tamanho, renomeie o arquivo e guarde fora da raiz web, sem permissão de execução.
- **Path traversal:** \`../../etc/passwd\` ou \`%2e%2e/\` tentam sair do diretório permitido. Normalize o caminho e confirme que continua dentro da base.

## Endurecimento
- Cabeçalhos: \`Strict-Transport-Security\`, \`X-Content-Type-Options: nosniff\`, CSP, \`Referrer-Policy\`.
- **Rate limiting** contra força bruta e abuso.
- **Erros genéricos** ao usuário; detalhes só em logs.

## Pratique de forma legal
Laboratórios feitos para isso: **DVWA**, **OWASP Juice Shop**, **WebGoat**, **PortSwigger Web Security Academy**, TryHackMe e HackTheBox. Rode-os localmente ou em plataformas autorizadas, nunca em sites de terceiros.`,
      `## Broken Access Control (OWASP #1)
- **IDOR:** \`GET /invoices/1042\` returns another user's invoice because the server does not check the **owner**. Fix: authorise **every** object access on the server.
- **Privilege escalation:** a regular user calls \`/admin/...\`. Apply "deny by default" and check the role on every endpoint, not just hide the button.

## SSRF
The server fetches a user-supplied URL and ends up reaching internal services (for example, cloud metadata). Defences: destination **allowlist**, resolve DNS and block internal/loopback IPs, disable redirects, isolate the network.

## Insecure upload and path traversal
- Validate type **on the server** (real content, not just the extension), limit size, rename the file and store it outside the web root, without execute permission.
- **Path traversal:** \`../../etc/passwd\` or \`%2e%2e/\` try to leave the allowed directory. Normalise the path and confirm it stays inside the base.

## Hardening
- Headers: \`Strict-Transport-Security\`, \`X-Content-Type-Options: nosniff\`, CSP, \`Referrer-Policy\`.
- **Rate limiting** against brute force and abuse.
- **Generic errors** to the user; details only in logs.

## Practise legally
Labs built for this: **DVWA**, **OWASP Juice Shop**, **WebGoat**, **PortSwigger Web Security Academy**, TryHackMe and HackTheBox. Run them locally or on authorised platforms, never on third-party sites.`), [
        ask(t('O que é um IDOR?', 'What is an IDOR?'),
          t('Acessar o objeto de outro usuário porque o servidor não checa o dono', "Accessing another user's object because the server does not check the owner"),
          [t('Um erro de compilação do front-end', 'A front-end build error'), t('Um tipo de criptografia fraca', 'A kind of weak encryption'), t('Uma falha do certificado TLS', 'A TLS certificate failure')],
          t('A correção é autorizar cada acesso a objeto no servidor.', 'The fix is authorising each object access on the server.')),
        ask(t('Qual é uma defesa eficaz contra SSRF?', 'Which is an effective defence against SSRF?'),
          t('Allowlist de destinos e bloqueio de IPs internos', 'A destination allowlist and blocking internal IPs'),
          [t('Aceitar qualquer URL do usuário', 'Accepting any user URL'), t('Seguir todos os redirecionamentos', 'Following all redirects'), t('Usar só HTTP, sem HTTPS', 'Using plain HTTP only')],
          t('Limita para onde o servidor pode fazer requisições.', 'It limits where the server may make requests.')),
        ask(t('Onde é legal praticar técnicas de ataque web?', 'Where is it legal to practise web attack techniques?'),
          t('Em laboratórios próprios ou autorizados, como DVWA e Juice Shop', 'In your own or authorised labs, such as DVWA and Juice Shop'),
          [t('Em qualquer site que pareça vulnerável', 'On any site that looks vulnerable'), t('No site do seu empregador sem avisar', "On your employer's site without telling anyone"), t('Em sites de concorrentes', "On competitors' sites")],
          t('Sem autorização, testar é crime, mesmo "só para ver".', 'Without authorisation, testing is a crime, even "just to look".')),
      ]),
  ],
  challenges: [
    challenge({
      id: 'escape-html', title: t('Escape de HTML', 'HTML escaping'),
      prompt: t('Implemente a codificação de saída para o contexto HTML: troque `&`, `<`, `>`, `"` e `\'` por `&amp;`, `&lt;`, `&gt;`, `&quot;` e `&#39;`. O `&` deve ser tratado sem escapar duas vezes.', 'Implement output encoding for the HTML context: replace `&`, `<`, `>`, `"` and `\'` with `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&#39;`. Handle `&` without double-escaping.'),
      functionName: 'escapeHtml', params: 'input: string', returns: 'string',
      cases: [
        { args: ['<script>alert(1)</script>'], expected: '&lt;script&gt;alert(1)&lt;/script&gt;' },
        { args: ['Tom & Jerry'], expected: 'Tom &amp; Jerry' },
        { args: ['plain text'], expected: 'plain text' },
        { args: [''], expected: '' },
        { args: ['<a href="x" onclick=\'y\'>'], expected: '&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;' },
        { args: ['&lt;'], expected: '&amp;lt;' },
      ],
      solution: `function escapeHtml(input) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return input.replace(/[&<>"']/g, function (ch) { return map[ch]; });
}`,
    }),
    challenge({
      id: 'flag-sqli', title: t('Entradas suspeitas de SQL Injection', 'SQL-injection-looking inputs'),
      prompt: t('Devolva, na ordem original, as entradas suspeitas. Ignorando maiúsculas/minúsculas, uma entrada é suspeita se contiver qualquer um destes trechos: `\' or `, `union select`, `--`, `/*`, `; drop`, `sleep(`. (É só uma heurística de detecção; a defesa real é a consulta parametrizada.)', 'Return the suspicious inputs, in the original order. Ignoring case, an input is suspicious if it contains any of these snippets: `\' or `, `union select`, `--`, `/*`, `; drop`, `sleep(`. (This is only a detection heuristic; the real defence is the parameterised query.)'),
      functionName: 'flagSqli', params: 'inputs: string[]', returns: 'string[]',
      cases: [
        { args: [["alice", "' OR 1=1--", "O'Brien"]], expected: ["' OR 1=1--"] },
        { args: [["1 UNION SELECT user, pass FROM users", "42"]], expected: ["1 UNION SELECT user, pass FROM users"] },
        { args: [[]], expected: [] },
        { args: [["bob; DROP TABLE x", "x' AND SLEEP(5)", "report-2024", "a /* b */"]], expected: ["bob; DROP TABLE x", "x' AND SLEEP(5)", "a /* b */"] },
        { args: [["Oscar", "union", "select name"]], expected: [] },
        { args: [["it's fine", "x' Or 'a'='a"]], expected: ["x' Or 'a'='a"] },
      ],
      solution: `function flagSqli(inputs) {
  const rules = ["' or ", 'union select', '--', '/*', '; drop', 'sleep('];
  return inputs.filter(function (input) {
    const text = input.toLowerCase();
    return rules.some(function (rule) { return text.indexOf(rule) !== -1; });
  });
}`,
    }),
    challenge({
      id: 'safe-redirect', title: t('Redirecionamento seguro (open redirect)', 'Safe redirect (open redirect)'),
      prompt: t('Decida se redirecionar para `target` é seguro. Seguro: caminho relativo que começa com um único `/` (não `//` nem `/\\`), ou URL `http(s)://` cujo host (sem porta, minúsculo) esteja exatamente em `allowedHosts`. Rejeite se a autoridade tiver `@` ou `\\`, se houver caracteres de controle/espaço, ou qualquer outro formato (ex.: `javascript:`).', 'Decide whether redirecting to `target` is safe. Safe: a relative path starting with a single `/` (not `//` or `/\\`), or an `http(s)://` URL whose host (without port, lowercase) is exactly in `allowedHosts`. Reject it if the authority has `@` or `\\`, if there are control characters/spaces, or any other format (e.g. `javascript:`).'),
      functionName: 'isSafeRedirect', params: 'target: string, allowedHosts: string[]', returns: 'boolean',
      cases: [
        { args: ['/dashboard', ['good.com']], expected: true },
        { args: ['//evil.com/x', ['good.com']], expected: false },
        { args: ['https://good.com/profile?x=1', ['good.com']], expected: true },
        { args: ['https://good.com.evil.com/', ['good.com']], expected: false },
        { args: ['https://good.com@evil.com/', ['good.com']], expected: false },
        { args: ['javascript:alert(1)', ['good.com']], expected: false },
        { args: ['/\\evil.com', ['good.com']], expected: false },
        { args: ['HTTPS://GOOD.COM:8443/a', ['good.com']], expected: true },
        { args: ['', ['good.com']], expected: false },
        { args: ['/ok path', ['good.com']], expected: false },
      ],
      solution: `function isSafeRedirect(target, allowedHosts) {
  if (!target || /[\\u0000-\\u0020\\u007f]/.test(target)) return false;
  if (target.charAt(0) === '/') {
    return target.charAt(1) !== '/' && target.charAt(1) !== '\\\\';
  }
  const match = /^https?:\\/\\/([^\\/?#]*)/i.exec(target);
  if (!match) return false;
  const authority = match[1];
  if (authority.indexOf('@') !== -1 || authority.indexOf('\\\\') !== -1) return false;
  const host = authority.replace(/:\\d*$/, '').toLowerCase();
  return allowedHosts.indexOf(host) !== -1;
}`,
    }),
    challenge({
      id: 'safe-path', title: t('Normalizar caminho e barrar traversal', 'Normalise a path and block traversal'),
      prompt: t('Devolva o caminho normalizado (sem `/` inicial, sem `.` nem `//`, com `..` resolvido) ou `null` se ele escapar da pasta base, tiver byte nulo ou codificação inválida. Primeiro decodifique `%XX` (repita até estabilizar, no máximo 3 vezes) e trate `\\` como `/`.', 'Return the normalised path (no leading `/`, no `.` or `//`, with `..` resolved) or `null` if it escapes the base folder, has a null byte or invalid encoding. First decode `%XX` (repeat until stable, at most 3 times) and treat `\\` as `/`.'),
      functionName: 'safePath', params: 'path: string', returns: 'string | null',
      cases: [
        { args: ['images/logo.png'], expected: 'images/logo.png' },
        { args: ['a/./b//c'], expected: 'a/b/c' },
        { args: ['a/../b'], expected: 'b' },
        { args: ['../etc/passwd'], expected: null },
        { args: ['%2e%2e/secret'], expected: null },
        { args: ['a/..%2f..%2fb'], expected: null },
        { args: ['..\\win.ini'], expected: null },
        { args: ['file%00.png'], expected: null },
        { args: ['%E0%A4%A'], expected: null },
        { args: ['/docs/a/../readme.txt'], expected: 'docs/readme.txt' },
        { args: [''], expected: '' },
      ],
      solution: `function safePath(path) {
  let text = path;
  for (let i = 0; i < 3; i++) {
    let decoded;
    try { decoded = decodeURIComponent(text); } catch (e) { return null; }
    if (decoded === text) break;
    text = decoded;
  }
  if (text.indexOf('\\u0000') !== -1) return null;
  const out = [];
  const parts = text.replace(/\\\\/g, '/').split('/');
  for (const part of parts) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (out.length === 0) return null;
      out.pop();
    } else {
      out.push(part);
    }
  }
  return out.join('/');
}`,
    }),
  ],
  projects: ['input-guard'],
  designProblems: [],
};
