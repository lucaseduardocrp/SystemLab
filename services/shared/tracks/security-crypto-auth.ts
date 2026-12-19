import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const cryptoAuth: TrackModule = {
  id: 'crypto-authentication', area: 'security', level: 'junior',
  title: t('Criptografia e autenticação', 'Cryptography and authentication'),
  summary: t('Hash, cifras, senhas, TLS, sessões, JWT e OAuth: como os sistemas provam quem você é e protegem segredos, e onde isso costuma quebrar.', 'Hashes, ciphers, passwords, TLS, sessions, JWT and OAuth: how systems prove who you are and protect secrets, and where that usually breaks.'),
  lessons: [
    lesson('crypto-primitives', t('Hash, criptografia e codificação', 'Hashing, encryption and encoding'), t(
      `Três coisas que parecem iguais e **não são**:

- **Codificação** (Base64, URL, hex): só muda a representação. Não há segredo; qualquer um reverte. *Base64 não protege nada.*
- **Hash** (SHA-256): função de **mão única**; mesma entrada → mesma saída de tamanho fixo. Serve para integridade e verificação, não para "descriptografar".
- **Criptografia**: transforma dados com uma **chave** e é reversível por quem tem a chave.

## Simétrica × assimétrica
- **Simétrica** (AES-GCM, ChaCha20-Poly1305): mesma chave cifra e decifra; rápida. Problema: como compartilhar a chave?
- **Assimétrica** (RSA, ECC): par **pública/privada**. Cifre com a pública, decifre com a privada. Mais lenta; usada para trocar chaves.
- Na prática: assimétrica negocia uma chave, simétrica cifra os dados (é o que o TLS faz).

## Assinaturas e MACs
- **Assinatura digital**: assina com a chave **privada**, qualquer um verifica com a **pública** (integridade + autoria).
- **HMAC**: hash com chave secreta compartilhada; garante integridade e autenticidade.

## Nunca invente sua própria criptografia
Cifras caseiras (Caesar, Vigenère, XOR com chave curta) são quebradas por análise de frequência. Use bibliotecas revisadas (libsodium, WebCrypto), modos autenticados (**AEAD**) e nunca reutilize *nonces*. Algoritmos como MD5 e SHA-1 estão **quebrados** para colisões.`,
      `Three things that look alike and are **not**:

- **Encoding** (Base64, URL, hex): only changes the representation. No secret; anyone can reverse it. *Base64 protects nothing.*
- **Hash** (SHA-256): a **one-way** function; same input → same fixed-size output. Used for integrity and verification, not for "decrypting".
- **Encryption**: transforms data with a **key** and is reversible by whoever holds the key.

## Symmetric vs asymmetric
- **Symmetric** (AES-GCM, ChaCha20-Poly1305): the same key encrypts and decrypts; fast. Problem: how do you share the key?
- **Asymmetric** (RSA, ECC): a **public/private** pair. Encrypt with the public key, decrypt with the private one. Slower; used to exchange keys.
- In practice: asymmetric negotiates a key, symmetric encrypts the data (this is what TLS does).

## Signatures and MACs
- **Digital signature**: sign with the **private** key, anyone verifies with the **public** one (integrity + authorship).
- **HMAC**: a hash with a shared secret key; gives integrity and authenticity.

## Never invent your own crypto
Home-made ciphers (Caesar, Vigenère, XOR with a short key) fall to frequency analysis. Use reviewed libraries (libsodium, WebCrypto), authenticated modes (**AEAD**) and never reuse *nonces*. Algorithms such as MD5 and SHA-1 are **broken** for collisions.`), [
      ask(t('Base64 é uma forma de criptografia?', 'Is Base64 a form of encryption?'),
        t('Não: é só codificação e qualquer um reverte', 'No: it is only encoding and anyone can reverse it'),
        [t('Sim, com chave de 64 bits', 'Yes, with a 64-bit key'), t('Sim, é simétrica', 'Yes, it is symmetric'), t('Não: é um hash de mão única', 'No: it is a one-way hash')],
        t('Não há chave nem segredo em Base64.', 'There is no key or secret in Base64.')),
      ask(t('Em uma assinatura digital, qual chave assina e qual verifica?', 'In a digital signature, which key signs and which verifies?'),
        t('A privada assina; a pública verifica', 'The private key signs; the public key verifies'),
        [t('A pública assina; a privada verifica', 'The public key signs; the private key verifies'), t('As duas usam a mesma chave secreta', 'Both use the same secret key'), t('Nenhuma: assinaturas usam apenas hash', 'Neither: signatures use only a hash')],
        t('Só o dono da privada pode assinar; todos conferem com a pública.', 'Only the private key owner can sign; everyone checks with the public key.')),
      ask(t('Por que não criar seu próprio algoritmo de criptografia?', 'Why not create your own encryption algorithm?'),
        t('Algoritmos caseiros raramente resistem à análise e a segurança deve vir da chave, não do segredo do algoritmo', 'Home-made algorithms rarely survive analysis and security must come from the key, not from a secret algorithm'),
        [t('Porque é ilegal', 'Because it is illegal'), t('Porque computadores não executam algoritmos novos', 'Because computers cannot run new algorithms'), t('Porque AES é secreto e proprietário', 'Because AES is secret and proprietary')],
        t('Princípio de Kerckhoffs: só a chave deve ser segredo.', 'Kerckhoffs\'s principle: only the key should be secret.')),
    ]),
    lesson('password-storage', t('Armazenando e quebrando senhas', 'Storing and cracking passwords'), t(
      `Nunca guarde senha em texto puro nem cifrada de forma reversível. Guarde um **hash lento com salt**.

## Salt, pepper e hashes lentos
- **Salt**: valor aleatório **único por usuário**, guardado junto do hash. Faz duas senhas iguais terem hashes diferentes e inutiliza **rainbow tables** (tabelas pré-calculadas).
- **Pepper**: segredo global guardado **fora** do banco (HSM/variável de ambiente).
- **Hashes de senha**: **Argon2id**, **scrypt**, **bcrypt**, PBKDF2. Propositalmente **lentos** e custosos em memória.
- SHA-256 e MD5 puros são rápidos demais: uma GPU testa bilhões por segundo.

\`\`\`text
$argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>
\`\`\`

## Como as senhas são quebradas (conceito)
Quem obtém um dump de hashes roda **ataques offline**: **wordlists** (listas de senhas vazadas), **regras** (trocar a por @, somar 123) e força bruta, com ferramentas como hashcat ou John the Ripper. Hash lento = menos tentativas por segundo. Só pratique com hashes **seus** ou de labs/CTFs.

## Política e entropia
Entropia ≈ \`comprimento × log2(tamanho do alfabeto)\`. **Comprimento** vale mais que símbolos exóticos: uma frase longa vence \`P@ssw0rd!\`. Bloqueie senhas comuns e vazadas; não force troca periódica sem motivo.

## Credential stuffing
Atacantes testam pares usuário/senha vazados em outros sites. Defesas: **MFA**, limite de tentativas, detecção de bots, verificação de senhas vazadas e senhas únicas (gerenciador de senhas).`,
      `Never store passwords in plain text or reversibly encrypted. Store a **slow, salted hash**.

## Salt, pepper and slow hashes
- **Salt**: a random value **unique per user**, stored next to the hash. Identical passwords get different hashes, and **rainbow tables** (precomputed tables) become useless.
- **Pepper**: a global secret kept **outside** the database (HSM/environment variable).
- **Password hashes**: **Argon2id**, **scrypt**, **bcrypt**, PBKDF2. Deliberately **slow** and memory-hard.
- Plain SHA-256 and MD5 are too fast: a GPU tests billions per second.

\`\`\`text
$argon2id$v=19$m=65536,t=3,p=4$<salt>$<hash>
\`\`\`

## How passwords get cracked (concept)
Whoever obtains a hash dump runs **offline attacks**: **wordlists** (leaked password lists), **rules** (a→@, append 123) and brute force, with tools such as hashcat or John the Ripper. A slow hash means fewer guesses per second. Only practise on **your own** hashes or lab/CTF ones.

## Policy and entropy
Entropy ≈ \`length × log2(alphabet size)\`. **Length** matters more than exotic symbols: a long phrase beats \`P@ssw0rd!\`. Block common and breached passwords; do not force periodic changes without reason.

## Credential stuffing
Attackers try username/password pairs leaked from other sites. Defences: **MFA**, rate limiting, bot detection, breached-password checks and unique passwords (password manager).`), [
      ask(t('Para que serve o salt?', 'What is the salt for?'),
        t('Tornar o hash de cada usuário único e inutilizar rainbow tables', 'Making each user\'s hash unique and defeating rainbow tables'),
        [t('Cifrar o hash para que possa ser revertido', 'Encrypting the hash so it can be reversed'), t('Acelerar a verificação de login', 'Speeding up login checks'), t('Substituir o uso de MFA', 'Replacing MFA')],
        t('O salt é público, mas aleatório e único.', 'The salt is public but random and unique.')),
      ask(t('Por que bcrypt/Argon2 são preferidos a SHA-256 para senhas?', 'Why are bcrypt/Argon2 preferred over SHA-256 for passwords?'),
        t('São deliberadamente lentos, o que reduz as tentativas de quebra por segundo', 'They are deliberately slow, which cuts cracking guesses per second'),
        [t('Geram hashes menores', 'They produce smaller hashes'), t('São reversíveis com a chave', 'They are reversible with a key'), t('Não precisam de salt', 'They need no salt')],
        t('Velocidade é uma qualidade em hash de arquivos, mas um defeito em hash de senhas.', 'Speed is a virtue for file hashes but a flaw for password hashes.')),
      ask(t('Qual defesa mais reduz o impacto de credential stuffing?', 'Which defence most reduces the impact of credential stuffing?'),
        t('MFA e senhas únicas por site', 'MFA and a unique password per site'),
        [t('Exigir símbolos especiais', 'Requiring special symbols'), t('Trocar a senha a cada 30 dias', 'Rotating the password every 30 days'), t('Esconder a tela de login', 'Hiding the login page')],
        t('Senhas vazadas continuam válidas em outros sites; um segundo fator bloqueia o reuso.', 'Leaked passwords stay valid on other sites; a second factor blocks reuse.')),
    ]),
    lesson('tls-pki', t('TLS, certificados e PKI', 'TLS, certificates and PKI'), t(
      `**TLS** protege dados em trânsito: confidencialidade, integridade e autenticação do servidor. HTTPS = HTTP sobre TLS.

## O handshake (visão geral, TLS 1.3)
1. O cliente envia as versões/cifras suportadas e sua parte da troca de chaves (ECDHE).
2. O servidor responde com sua parte e seu **certificado**.
3. O cliente **valida o certificado**; ambos derivam as mesmas chaves de sessão.
4. Os dados passam a ser cifrados com criptografia simétrica (AEAD).

**Forward secrecy** (ECDHE): vazar a chave privada do servidor depois não revela tráfego antigo.

## Certificados e PKI
Um certificado X.509 liga um **nome de domínio** a uma **chave pública** e é assinado por uma **CA** (autoridade certificadora). O navegador confia numa lista de CAs raiz e segue a **cadeia** (raiz → intermediária → folha). Verifica-se: assinatura, validade, nome (SAN), revogação e Certificate Transparency.

## Man-in-the-Middle (MitM)
Um intermediário tenta ler ou alterar o tráfego (Wi-Fi malicioso, proxy corporativo, DNS falso). TLS bem validado impede isso; o risco surge quando o usuário **ignora o aviso de certificado** ou o cliente **desativa a validação**.

## Pinning e HSTS
- **Certificate pinning**: o app só aceita certificado/chave esperados (comum em mobile; arriscado se não houver plano de rotação).
- **HSTS**: o servidor diz ao navegador para só usar HTTPS, evitando *downgrade*.

Em testes autorizados, proxies como Burp/mitmproxy exigem instalar a CA do proxy **no seu próprio dispositivo de teste**.`,
      `**TLS** protects data in transit: confidentiality, integrity and server authentication. HTTPS = HTTP over TLS.

## The handshake (overview, TLS 1.3)
1. The client sends supported versions/ciphers and its key-exchange share (ECDHE).
2. The server replies with its share and its **certificate**.
3. The client **validates the certificate**; both derive the same session keys.
4. Data is then encrypted with symmetric crypto (AEAD).

**Forward secrecy** (ECDHE): leaking the server private key later does not reveal old traffic.

## Certificates and PKI
An X.509 certificate binds a **domain name** to a **public key** and is signed by a **CA** (certificate authority). The browser trusts a list of root CAs and follows the **chain** (root → intermediate → leaf). Checks: signature, validity, name (SAN), revocation and Certificate Transparency.

## Man-in-the-Middle (MitM)
An intermediary tries to read or alter traffic (rogue Wi-Fi, corporate proxy, fake DNS). Properly validated TLS prevents this; risk appears when the user **clicks through the certificate warning** or the client **disables validation**.

## Pinning and HSTS
- **Certificate pinning**: the app accepts only the expected certificate/key (common on mobile; risky without a rotation plan).
- **HSTS**: the server tells the browser to use HTTPS only, preventing *downgrade*.

In authorised tests, proxies such as Burp/mitmproxy require installing the proxy CA **on your own test device**.`), [
      ask(t('O que o cliente confere ao validar um certificado de servidor?', 'What does the client check when validating a server certificate?'),
        t('Cadeia de assinaturas até uma CA confiável, validade e se o nome bate com o domínio', 'The signature chain to a trusted CA, validity and that the name matches the domain'),
        [t('Apenas se o site tem cadeado verde', 'Only whether the site shows a green padlock'), t('Se o servidor usa porta 8080', 'Whether the server uses port 8080'), t('Se o IP do servidor é do mesmo país', 'Whether the server IP is in the same country')],
        t('Qualquer falha nessas verificações deve interromper a conexão.', 'Any failure in these checks must abort the connection.')),
      ask(t('O que é forward secrecy?', 'What is forward secrecy?'),
        t('Chaves de sessão efêmeras: vazar a chave privada depois não decifra tráfego antigo', 'Ephemeral session keys: a later private-key leak does not decrypt old traffic'),
        [t('Cifrar também os logs do servidor', 'Also encrypting server logs'), t('Renovar o certificado automaticamente', 'Renewing the certificate automatically'), t('Usar a mesma chave para todas as sessões', 'Using the same key for all sessions')],
        t('ECDHE gera chaves novas a cada sessão.', 'ECDHE generates new keys for every session.')),
      ask(t('Qual é o principal risco de um app que desativa a validação de certificados "para facilitar testes"?', 'What is the main risk of an app that disables certificate validation "to ease testing"?'),
        t('Qualquer intermediário na rede pode se passar pelo servidor (MitM)', 'Any network intermediary can impersonate the server (MitM)'),
        [t('O app fica mais lento', 'The app becomes slower'), t('O certificado expira mais cedo', 'The certificate expires sooner'), t('Nenhum, o tráfego continua cifrado e autenticado', 'None, the traffic is still encrypted and authenticated')],
        t('Cifrar para a pessoa errada não protege: sem validação não há autenticação.', 'Encrypting to the wrong party does not protect: without validation there is no authentication.')),
    ]),
    lesson('authn-sessions', t('Autenticação, sessões, JWT e OAuth', 'Authentication, sessions, JWT and OAuth'), t(
      `## MFA
Combine fatores: algo que você **sabe** (senha), **tem** (celular, chave) e **é** (biometria). Opções:
- **TOTP** (app autenticador): código de 6 dígitos derivado de um segredo e do horário.
- **WebAuthn / passkeys**: chave criptográfica atrelada ao domínio, **resistente a phishing**.
- SMS é o mais fraco (SIM swap).

## Cookies de sessão
\`\`\`http
Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax; Path=/
\`\`\`
- **HttpOnly**: JavaScript não lê o cookie (reduz roubo via XSS).
- **Secure**: só enviado por HTTPS.
- **SameSite**: limita envio em requisições entre sites (ajuda contra CSRF).
Gere IDs aleatórios longos, renove-os no login e invalide no logout.

## JWT: armadilhas
Um JWT tem \`header.payload.signature\` (Base64url, **não cifrado**: não ponha segredos no payload).
- **\`alg: none\`**: aceitar tokens sem assinatura.
- **Segredo HS256 fraco**: quebrável offline.
- Confundir RS256 com HS256 (*algorithm confusion*).
- Sem \`exp\`, sem validar \`iss\`/\`aud\`.
Fixe os algoritmos aceitos no servidor e use expiração curta.

## OAuth2 e OIDC
- **OAuth2** é **autorização delegada**: o app recebe um *access token* com escopos, sem ver a senha.
- **OpenID Connect** adiciona **autenticação**: um *ID token* diz quem é o usuário.
- Use **Authorization Code + PKCE**, valide \`state\` e \`redirect_uri\` exato.`,
      `## MFA
Combine factors: something you **know** (password), **have** (phone, key) and **are** (biometrics). Options:
- **TOTP** (authenticator app): a 6-digit code derived from a secret and the time.
- **WebAuthn / passkeys**: a cryptographic key bound to the domain, **phishing-resistant**.
- SMS is the weakest (SIM swap).

## Session cookies
\`\`\`http
Set-Cookie: sid=abc123; HttpOnly; Secure; SameSite=Lax; Path=/
\`\`\`
- **HttpOnly**: JavaScript cannot read the cookie (reduces theft via XSS).
- **Secure**: only sent over HTTPS.
- **SameSite**: limits sending on cross-site requests (helps against CSRF).
Generate long random IDs, rotate them at login and invalidate on logout.

## JWT pitfalls
A JWT is \`header.payload.signature\` (Base64url, **not encrypted**: do not put secrets in the payload).
- **\`alg: none\`**: accepting unsigned tokens.
- **Weak HS256 secret**: crackable offline.
- Confusing RS256 with HS256 (*algorithm confusion*).
- No \`exp\`, no \`iss\`/\`aud\` validation.
Pin accepted algorithms on the server and use short expiry.

## OAuth2 and OIDC
- **OAuth2** is **delegated authorisation**: the app gets an *access token* with scopes, never seeing the password.
- **OpenID Connect** adds **authentication**: an *ID token* says who the user is.
- Use **Authorization Code + PKCE**, check \`state\` and an exact \`redirect_uri\`.`), [
      ask(t('Qual flag impede que JavaScript leia o cookie de sessão?', 'Which flag stops JavaScript from reading the session cookie?'),
        t('HttpOnly', 'HttpOnly'), [t('Secure', 'Secure'), t('SameSite', 'SameSite'), t('Path', 'Path')],
        t('Secure restringe a HTTPS e SameSite o envio entre sites; HttpOnly bloqueia document.cookie.', 'Secure restricts to HTTPS and SameSite cross-site sending; HttpOnly blocks document.cookie.')),
      ask(t('Por que um JWT com "alg": "none" aceito pelo servidor é grave?', 'Why is a JWT with "alg": "none" accepted by the server serious?'),
        t('Qualquer pessoa pode forjar um token sem assinatura', 'Anyone can forge a token with no signature'),
        [t('O token fica maior', 'The token gets bigger'), t('O payload passa a ser cifrado', 'The payload becomes encrypted'), t('O token expira imediatamente', 'The token expires immediately')],
        t('O servidor deve fixar os algoritmos aceitos e rejeitar "none".', 'The server must pin accepted algorithms and reject "none".')),
      ask(t('Qual a diferença entre OAuth2 e OpenID Connect?', 'What is the difference between OAuth2 and OpenID Connect?'),
        t('OAuth2 delega autorização; OIDC adiciona autenticação (identidade do usuário)', 'OAuth2 delegates authorisation; OIDC adds authentication (user identity)'),
        [t('São o mesmo protocolo com nomes diferentes', 'They are the same protocol with different names'), t('OAuth2 cifra senhas; OIDC cifra cookies', 'OAuth2 encrypts passwords; OIDC encrypts cookies'), t('OIDC só funciona em apps móveis', 'OIDC only works in mobile apps')],
        t('O ID token do OIDC diz quem é o usuário.', 'The OIDC ID token says who the user is.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'password-strength', title: t('Classificador de força de senha', 'Password strength classifier'),
      prompt: t('Estime a entropia `bits = comprimento × log2(alfabeto)`, onde o alfabeto soma 26 (minúsculas), 26 (maiúsculas), 10 (dígitos) e 33 (qualquer outro caractere) para cada classe presente. Devolva `weak` (< 40 bits), `fair` (< 60), `strong` (< 80) ou `excellent`. Senhas vazias ou comuns (`password`, `123456`, `qwerty`, `letmein`, `admin`, sem diferenciar maiúsculas) são sempre `weak`.', 'Estimate entropy `bits = length × log2(alphabet)`, where the alphabet adds 26 (lowercase), 26 (uppercase), 10 (digits) and 33 (any other character) for each class present. Return `weak` (< 40 bits), `fair` (< 60), `strong` (< 80) or `excellent`. Empty or common passwords (`password`, `123456`, `qwerty`, `letmein`, `admin`, case-insensitive) are always `weak`.'),
      functionName: 'classifyPassword', params: 'password: string', returns: 'string',
      cases: [
        { args: ['abc'], expected: 'weak' },
        { args: ['Tr0ub4dor'], expected: 'fair' },
        { args: ['Tr0ub4dor&3'], expected: 'strong' },
        { args: ['correcthorsebatterystaple'], expected: 'excellent' },
        { args: ['QWERTY'], expected: 'weak' },
        { args: [''], expected: 'weak' },
        { args: ['abcdefgh'], expected: 'weak' },
        { args: ['abcdefghij'], expected: 'fair' },
      ],
      solution: `function classifyPassword(password) {
  const common = ['password', '123456', 'qwerty', 'letmein', 'admin'];
  if (!password || common.indexOf(password.toLowerCase()) !== -1) return 'weak';
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 33;
  const bits = password.length * Math.log2(pool);
  if (bits < 40) return 'weak';
  if (bits < 60) return 'fair';
  if (bits < 80) return 'strong';
  return 'excellent';
}`,
    }),
    challenge({
      id: 'vigenere-decrypt', title: t('Decifrar Vigenère', 'Decrypt Vigenère'),
      prompt: t('Decifre `text` com a cifra de Vigenère usando `key` (letras). Letras mantêm maiúscula/minúscula; outros caracteres ficam iguais e **não** avançam a chave. Chave vazia devolve o texto. É uma cifra didática, quebrável por análise de frequência: nunca use em produção.', 'Decrypt `text` with the Vigenère cipher using `key` (letters). Letters keep their case; other characters stay as they are and do **not** advance the key. An empty key returns the text. This is a teaching cipher, breakable by frequency analysis: never use it in production.'),
      functionName: 'vigenereDecrypt', params: 'text: string, key: string', returns: 'string',
      cases: [
        { args: ['LXFOPVEFRNHR', 'LEMON'], expected: 'ATTACKATDAWN' },
        { args: ['Lxfopv ef!', 'lemon'], expected: 'Attack at!' },
        { args: ['Hello, World', 'a'], expected: 'Hello, World' },
        { args: ['Ifmmp', 'B'], expected: 'Hello' },
        { args: ['abc', ''], expected: 'abc' },
        { args: ['', 'key'], expected: '' },
      ],
      solution: `function vigenereDecrypt(text, key) {
  const shifts = [];
  for (const c of key) {
    const code = c.toLowerCase().charCodeAt(0) - 97;
    if (code >= 0 && code < 26) shifts.push(code);
  }
  if (!shifts.length) return text;
  let out = '';
  let k = 0;
  for (const ch of text) {
    const code = ch.charCodeAt(0);
    const base = code >= 65 && code <= 90 ? 65 : code >= 97 && code <= 122 ? 97 : -1;
    if (base === -1) { out += ch; continue; }
    out += String.fromCharCode(((code - base - shifts[k % shifts.length]) % 26 + 26) % 26 + base);
    k++;
  }
  return out;
}`,
    }),
    challenge({
      id: 'jwt-audit', title: t('Auditoria de JWT', 'JWT audit'),
      prompt: t('Recebe o `header` e o `payload` já decodificados de um JWT. Devolva, nesta ordem, os achados presentes: `alg-none` (alg ausente ou "none", sem diferenciar maiúsculas), `external-key-url` (header tem `jku`), `no-expiry` (payload sem `exp`) e `long-lived` (`exp - iat` maior que 86400 segundos, quando ambos existem).', 'Receives the already-decoded `header` and `payload` of a JWT. Return, in this order, the findings present: `alg-none` (alg missing or "none", case-insensitive), `external-key-url` (header has `jku`), `no-expiry` (payload has no `exp`) and `long-lived` (`exp - iat` greater than 86400 seconds, when both exist).'),
      functionName: 'auditJwt', params: 'header: object, payload: object', returns: 'string[]',
      cases: [
        { args: [{ alg: 'HS256' }, { sub: '1', iat: 1000, exp: 2000 }], expected: [] },
        { args: [{ alg: 'none' }, { sub: '1', exp: 2000 }], expected: ['alg-none'] },
        { args: [{ alg: 'None', jku: 'http://x/keys' }, { sub: '1' }], expected: ['alg-none', 'external-key-url', 'no-expiry'] },
        { args: [{ alg: 'RS256' }, { iat: 0, exp: 90000 }], expected: ['long-lived'] },
        { args: [{ alg: 'RS256' }, { iat: 0, exp: 86400 }], expected: [] },
        { args: [{}, {}], expected: ['alg-none', 'no-expiry'] },
      ],
      solution: `function auditJwt(header, payload) {
  const found = [];
  if (!header.alg || String(header.alg).toLowerCase() === 'none') found.push('alg-none');
  if (header.jku) found.push('external-key-url');
  if (payload.exp === undefined) found.push('no-expiry');
  if (payload.exp !== undefined && payload.iat !== undefined && payload.exp - payload.iat > 86400) found.push('long-lived');
  return found;
}`,
    }),
  ],
  projects: ['auth-guard'], designProblems: [],
};
