import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

export const inputGuard: ProjectScenario = {
  id: 'input-guard',
  title: l('Guarda de entrada', 'Input guard'),
  company: 'Escudo Labs',
  summary: l('Um pentest achou XSS, path traversal e open redirect no portal de relatórios. Feche as brechas na biblioteca de validação.', 'A pentest found XSS, path traversal and an open redirect in the reports portal. Close the holes in the validation library.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug de segurança.** `escapeHtml` deixa passar aspas e escapa o `&` tarde demais (`<` vira `&amp;lt;`). Todo texto do usuário que vai para HTML ou atributo deve sair inofensivo, sem escapar duas vezes.', '**Security bug.** `escapeHtml` lets quotes through and escapes `&` too late (`<` becomes `&amp;lt;`). Any user text that lands in HTML or an attribute must come out harmless, without double escaping.'),
    extend: l('**Pedido.** `safeJoin(root, userPath)` hoje só concatena. Deve lançar erro para qualquer tentativa de sair da raiz: `..`, `%2e%2e` (também codificado duas vezes), barras invertidas, caminho absoluto, byte nulo (`%00`). Caminhos legítimos devolvem `root/seg/seg`.', '**Request.** `safeJoin(root, userPath)` just concatenates today. It must throw for any attempt to leave the root: `..`, `%2e%2e` (also double encoded), backslashes, absolute paths, a null byte (`%00`). Legitimate paths return `root/seg/seg`.'),
    twist: l('**Mudança.** Após o login redirecionamos para `?next=`. `isSafeRedirect(url, allowedHosts)` só aceita caminhos locais (`/painel`) ou `http(s)` para um host da lista. Rejeite `//evil.example`, `https://good.example@evil.example`, `good.example.evil.example`, `javascript:` e similares.', '**Change.** After login we redirect to `?next=`. `isSafeRedirect(url, allowedHosts)` only accepts local paths (`/dashboard`) or `http(s)` to a listed host. Reject `//evil.example`, `https://good.example@evil.example`, `good.example.evil.example`, `javascript:` and the like.'),
  },
  files: {
    'README.md': '# Escudo · input guard\n\nThree helpers used by the reports portal: `escapeHtml`, `safeJoin` (serve files under a root) and `isSafeRedirect` (post-login `next` parameter). All hosts in tests are fictional.\n',
    'src/guard.ts': `export function escapeHtml(input: string): string {
  return input.replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/&/g, '&amp;');
}

export function safeJoin(root: string, userPath: string): string {
  return root + '/' + userPath;
}

export function isSafeRedirect(url: string, allowedHosts: string[]): boolean {
  return url.startsWith('/') || allowedHosts.some((host) => url.includes(host));
}
`,
    'tests/guard.test.ts': `import { escapeHtml, safeJoin } from '../src/guard';

test('escapes tags', () => {
  expect(escapeHtml('<b>hi</b>')).toBe('&lt;b&gt;hi&lt;/b&gt;');
});

test('escapes ampersands', () => {
  expect(escapeHtml('Tom & Jerry')).toBe('Tom &amp; Jerry');
});

test('escapes quotes so attributes cannot be broken out of', () => {
  expect(escapeHtml('" onclick="x()')).toBe('&quot; onclick=&quot;x()');
  expect(escapeHtml("it's")).toBe('it&#39;s');
});

test('plain text is untouched', () => {
  expect(escapeHtml('hello world')).toBe('hello world');
});

test('joins a normal path', () => {
  expect(safeJoin('/srv/files', 'a/b.txt')).toBe('/srv/files/a/b.txt');
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { safeJoin } from '../src/guard';

const backslash = String.fromCharCode(92);

test('rejects parent segments, plain and encoded', () => {
  expect(() => safeJoin('/srv/files', '../etc/passwd')).toThrow();
  expect(() => safeJoin('/srv/files', 'a/../../x')).toThrow();
  expect(() => safeJoin('/srv/files', '%2e%2e/secret')).toThrow();
  expect(() => safeJoin('/srv/files', 'a/%2E%2E%2Fb')).toThrow();
});

test('rejects backslashes and absolute paths', () => {
  expect(() => safeJoin('/srv/files', 'a' + backslash + '..' + backslash + 'b')).toThrow();
  expect(() => safeJoin('/srv/files', '..%5cwin')).toThrow();
  expect(() => safeJoin('/srv/files', '/etc/passwd')).toThrow();
});

test('keeps legitimate paths, ignoring a trailing slash on the root', () => {
  expect(safeJoin('/srv/files/', 'reports/2025/q1.txt')).toBe('/srv/files/reports/2025/q1.txt');
  expect(safeJoin('/srv/files', 'my..file/a..b.txt')).toBe('/srv/files/my..file/a..b.txt');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { isSafeRedirect } from '../src/guard';

const hosts = ['good.example'];

test('accepts local paths and listed hosts', () => {
  expect(isSafeRedirect('/dashboard?tab=2', hosts)).toBe(true);
  expect(isSafeRedirect('https://good.example/home', hosts)).toBe(true);
  expect(isSafeRedirect('http://good.example', hosts)).toBe(true);
});

test('rejects protocol-relative URLs and other hosts', () => {
  expect(isSafeRedirect('//evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('https://evil.example/good.example', hosts)).toBe(false);
});

test('rejects userinfo tricks and lookalike hosts', () => {
  expect(isSafeRedirect('https://good.example@evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('https://good.example.evil.example/', hosts)).toBe(false);
});

test('rejects non-http schemes', () => {
  expect(isSafeRedirect('javascript:alert(1)', hosts)).toBe(false);
  expect(isSafeRedirect('data:text/html,hi', hosts)).toBe(false);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { escapeHtml, isSafeRedirect, safeJoin } from '../src/guard';

const hosts = ['good.example'];

test('already-escaped input is escaped again, never trusted', () => {
  expect(escapeHtml('&lt;script&gt;')).toBe('&amp;lt;script&amp;gt;');
});
test('double encoding and null bytes cannot sneak a traversal in', () => {
  expect(() => safeJoin('/srv', '%252e%252e/x')).toThrow();
  expect(() => safeJoin('/srv', 'a%00.txt')).toThrow();
  expect(() => safeJoin('/srv', 'a/..%2fb')).toThrow();
  expect(() => safeJoin('/srv', '%zz')).toThrow();
});
test('redirect bypass attempts', () => {
  const tab = String.fromCharCode(9);
  const backslash = String.fromCharCode(92);
  expect(isSafeRedirect('/' + backslash + 'evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('///evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('java' + tab + 'script:alert(1)', hosts)).toBe(false);
  expect(isSafeRedirect('https:///evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('https://good.example:8080@evil.example', hosts)).toBe(false);
  expect(isSafeRedirect(' https://evil.example', hosts)).toBe(false);
  expect(isSafeRedirect('', hosts)).toBe(false);
});
test('hosts are compared case-insensitively and may carry a port', () => {
  expect(isSafeRedirect('HTTPS://GOOD.EXAMPLE/x', hosts)).toBe(true);
  expect(isSafeRedirect('https://good.example:8443/p?q=1#top', hosts)).toBe(true);
});
`,
  },
  reference: {
    'src/guard.ts': `const BACKSLASH = String.fromCharCode(92);

export function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function decode(value: string): string {
  let current = value;
  for (let i = 0; i < 5; i++) {
    let next: string;
    try {
      next = decodeURIComponent(current);
    } catch {
      throw new Error('Malformed path');
    }
    if (next === current) return current;
    current = next;
  }
  throw new Error('Path is encoded too many times');
}

export function safeJoin(root: string, userPath: string): string {
  const decoded = decode(userPath).split(BACKSLASH).join('/');
  if (decoded.includes(String.fromCharCode(0))) throw new Error('Null byte in path');
  if (decoded.startsWith('/') || decoded.includes(':')) throw new Error('Absolute path');
  const segments = decoded.split('/');
  if (segments.some((segment) => segment === '..')) throw new Error('Path traversal');
  let base = root;
  while (base.endsWith('/')) base = base.slice(0, -1);
  return base + '/' + segments.filter((segment) => segment !== '' && segment !== '.').join('/');
}

export function isSafeRedirect(url: string, allowedHosts: string[]): boolean {
  if (!url) return false;
  for (let i = 0; i < url.length; i++) {
    const code = url.charCodeAt(i);
    if (code <= 32 || code === 92 || code === 127) return false;
  }
  if (url.startsWith('/')) return !url.startsWith('//');
  const lower = url.toLowerCase();
  const scheme = lower.startsWith('https://') ? 'https://' : lower.startsWith('http://') ? 'http://' : null;
  if (!scheme) return false;
  const authority = url.slice(scheme.length).split(/[/?#]/)[0];
  if (authority.includes('@')) return false;
  const host = authority.split(':')[0].toLowerCase();
  return allowedHosts.map((allowed) => allowed.toLowerCase()).includes(host);
}
`,
  },
  questions: {
    orientation: l('Por que validar na entrada não basta e o escape deve acontecer na saída, conforme o contexto?', 'Why is validating on input not enough, and why must escaping happen on output according to context?'),
    fix: l('Por que a ordem dos `replace` importa? Escapar HTML basta dentro de um `<script>` ou de uma URL?', 'Why does the order of the `replace` calls matter? Is HTML escaping enough inside a `<script>` or a URL?'),
    extend: l('Lista de bloqueio (`..`) ou lista de permissão? O que muda ao resolver o caminho real e checar o prefixo?', 'Blocklist (`..`) or allowlist? What changes if you resolve the real path and check the prefix?'),
    twist: l('Por que redirecionar para uma lista de hosts em vez de validar a URL com regex? Que risco restaria com um host aberto na lista?', 'Why redirect against a host allowlist instead of validating the URL with a regex? What risk remains with an open host on the list?'),
    debrief,
  },
};

export const authGuard: ProjectScenario = {
  id: 'auth-guard',
  title: l('Guarda de autenticação', 'Auth guard'),
  company: 'Cofre Digital',
  summary: l('O serviço de login deixa descobrir quais usuários existem e trava contas de forma errada. Endureça login, sessões e privilégios.', 'The login service reveals which users exist and locks accounts wrongly. Harden login, sessions and privileges.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Incidente.** (1) Usuário inexistente e senha errada devolvem mensagens diferentes: use `invalid credentials` nos dois, e `locked` enquanto a conta (existente ou não) estiver bloqueada. (2) Um login bem-sucedido deve zerar o contador de falhas. (3) Depois que o bloqueio termina, o contador recomeça do zero.', '**Incident.** (1) An unknown user and a wrong password return different messages: use `invalid credentials` for both, and `locked` while the account (existing or not) is locked. (2) A successful login must reset the failure counter. (3) After the lock ends, the counter starts again from zero.'),
    extend: l('**Pedido.** Sessões expiram por inatividade: `session(token)` devolve `null` se passaram *mais de* `idleMinutes` (padrão 30) desde o último uso; cada uso válido renova o prazo.', '**Request.** Sessions expire when idle: `session(token)` returns `null` if *more than* `idleMinutes` (default 30) passed since last use; every valid use renews the deadline.'),
    twist: l('**Mudança.** Ao mudar o papel de alguém, o token antigo não pode continuar valendo. `elevate(token, role)` troca o papel do dono do token, invalida todas as sessões dele (a atual inclusive) e devolve um token novo; token inválido devolve `null`. Sessões de outros usuários não mudam.', '**Change.** When someone role changes, the old token must not keep working. `elevate(token, role)` changes the token owner role, invalidates all their sessions (the current one included) and returns a fresh token; an invalid token returns `null`. Other users sessions are untouched.'),
  },
  files: {
    'README.md': '# Cofre · auth service\n\nPure logic, no Node or crypto APIs: time comes from an injected `now()` (milliseconds) and storage is in memory.\n\n`src/hash.ts` has a deterministic fake `fakeHash(salt, password)`. It stands in for bcrypt/Argon2 so tests are reproducible. Never use it for real. Tokens are also fake (a counter plus a hash); a real service draws them from a CSPRNG.\n',
    'src/hash.ts': `export function fakeHash(salt: string, password: string): string {
  const text = salt + ':' + password;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h * 33) ^ text.charCodeAt(i)) >>> 0;
  return 'h' + h.toString(16);
}
`,
    'src/auth.ts': `import { fakeHash } from './hash';

export interface Options { maxAttempts: number; lockMinutes: number; idleMinutes?: number; now: () => number }
export type LoginResult = { ok: true; token: string } | { ok: false; error: string };
export interface SessionInfo { user: string; role: string }
interface User { salt: string; hash: string; role: string }
interface Attempts { count: number; lockedUntil: number }

/** Compares every character; the time taken does not reveal where the first difference is. */
export function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export class AuthService {
  private readonly users = new Map<string, User>();
  private readonly attempts = new Map<string, Attempts>();
  private readonly sessions = new Map<string, SessionInfo>();
  private issued = 0;

  constructor(private readonly options: Options) {}

  register(user: string, password: string, role = 'user'): void {
    const salt = 'salt' + this.users.size;
    this.users.set(user, { salt, hash: fakeHash(salt, password), role });
  }

  /** Always issues a new token; the previous one (if given) is revoked, never reused. */
  login(user: string, password: string, previousToken?: string): LoginResult {
    const record = this.users.get(user);
    if (!record) return { ok: false, error: 'unknown user' };
    const state = this.attempts.get(user) ?? { count: 0, lockedUntil: 0 };
    const now = this.options.now();
    if (state.lockedUntil > now) return { ok: false, error: 'locked' };
    if (!safeEqual(record.hash, fakeHash(record.salt, password))) {
      state.count++;
      if (state.count >= this.options.maxAttempts) state.lockedUntil = now + this.options.lockMinutes * 60000;
      this.attempts.set(user, state);
      return { ok: false, error: 'wrong password' };
    }
    if (previousToken) this.sessions.delete(previousToken);
    return { ok: true, token: this.open(user, record.role) };
  }

  session(token: string): SessionInfo | null {
    return this.sessions.get(token) ?? null;
  }

  private open(user: string, role: string): string {
    const token = 'tok-' + ++this.issued + '-' + fakeHash('token', user + ':' + this.issued);
    this.sessions.set(token, { user, role });
    return token;
  }
}
`,
    'tests/auth.test.ts': `import { AuthService, safeEqual } from '../src/auth';

const setup = () => {
  const clock = { t: 0 };
  const auth = new AuthService({ maxAttempts: 3, lockMinutes: 15, now: () => clock.t });
  auth.register('ana', 'pw-ana');
  return { auth, clock };
};

test('safeEqual compares whole strings', () => {
  expect(safeEqual('abc', 'abc')).toBe(true);
  expect(safeEqual('abc', 'abd')).toBe(false);
  expect(safeEqual('abc', 'abcd')).toBe(false);
  expect(safeEqual('', '')).toBe(true);
});

test('a correct login opens a session', () => {
  const { auth } = setup();
  const result = auth.login('ana', 'pw-ana');
  expect(result.ok).toBe(true);
  if (result.ok) expect(auth.session(result.token)).toEqual({ user: 'ana', role: 'user' });
});

test('unknown user and wrong password look identical', () => {
  const { auth } = setup();
  expect(auth.login('ghost', 'x')).toEqual({ ok: false, error: 'invalid credentials' });
  expect(auth.login('ana', 'bad')).toEqual({ ok: false, error: 'invalid credentials' });
});

test('locks after three failures and unlocks after fifteen minutes', () => {
  const { auth, clock } = setup();
  for (let i = 0; i < 3; i++) auth.login('ana', 'bad');
  expect(auth.login('ana', 'pw-ana')).toEqual({ ok: false, error: 'locked' });
  clock.t = 15 * 60000;
  expect(auth.login('ana', 'pw-ana').ok).toBe(true);
});

test('a success resets the failure counter', () => {
  const { auth } = setup();
  auth.login('ana', 'bad');
  auth.login('ana', 'bad');
  expect(auth.login('ana', 'pw-ana').ok).toBe(true);
  auth.login('ana', 'bad');
  auth.login('ana', 'bad');
  expect(auth.login('ana', 'pw-ana').ok).toBe(true);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { AuthService } from '../src/auth';

const setup = () => {
  const clock = { t: 0 };
  const auth = new AuthService({ maxAttempts: 3, lockMinutes: 15, idleMinutes: 30, now: () => clock.t });
  auth.register('ana', 'pw-ana');
  const result = auth.login('ana', 'pw-ana');
  return { auth, clock, token: result.ok ? result.token : '' };
};
const minute = 60000;

test('a session expires after the idle time', () => {
  const { auth, clock, token } = setup();
  clock.t = 29 * minute;
  expect(auth.session(token)).not.toBeNull();
  clock.t = 29 * minute + 30 * minute + 1;
  expect(auth.session(token)).toBeNull();
});

test('using a session renews it', () => {
  const { auth, clock, token } = setup();
  clock.t = 20 * minute;
  expect(auth.session(token)).not.toBeNull();
  clock.t = 45 * minute;
  expect(auth.session(token)).not.toBeNull();
  clock.t = 76 * minute;
  expect(auth.session(token)).toBeNull();
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { AuthService } from '../src/auth';

const setup = () => {
  const auth = new AuthService({ maxAttempts: 3, lockMinutes: 15, now: () => 0 });
  auth.register('ana', 'pw-ana');
  auth.register('bia', 'pw-bia');
  const login = (user: string, password: string) => {
    const result = auth.login(user, password);
    return result.ok ? result.token : '';
  };
  return { auth, login };
};

test('elevate rotates the token and changes the role', () => {
  const { auth, login } = setup();
  const old = login('ana', 'pw-ana');
  const fresh = auth.elevate(old, 'admin');
  expect(fresh).not.toBeNull();
  expect(fresh).not.toBe(old);
  expect(auth.session(old)).toBeNull();
  expect(auth.session(fresh as string)).toEqual({ user: 'ana', role: 'admin' });
});

test('elevate invalidates every other session of that user only', () => {
  const { auth, login } = setup();
  const phone = login('ana', 'pw-ana');
  const laptop = login('ana', 'pw-ana');
  const other = login('bia', 'pw-bia');
  auth.elevate(laptop, 'admin');
  expect(auth.session(phone)).toBeNull();
  expect(auth.session(other)).toEqual({ user: 'bia', role: 'user' });
});

test('an invalid token cannot elevate', () => {
  const { auth } = setup();
  expect(auth.elevate('nope', 'admin')).toBeNull();
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { AuthService } from '../src/auth';

const make = () => {
  const clock = { t: 0 };
  const auth = new AuthService({ maxAttempts: 2, lockMinutes: 10, idleMinutes: 5, now: () => clock.t });
  auth.register('ana', 'pw-ana');
  return { auth, clock };
};
const minute = 60000;

test('unknown accounts lock exactly like real ones', () => {
  const { auth } = make();
  auth.login('ghost', 'x');
  auth.login('ghost', 'x');
  expect(auth.login('ghost', 'x')).toEqual({ ok: false, error: 'locked' });
  auth.login('ana', 'x');
  auth.login('ana', 'x');
  expect(auth.login('ana', 'pw-ana')).toEqual({ ok: false, error: 'locked' });
});
test('after the lock the counter starts from zero, and failures while locked do not extend it', () => {
  const { auth, clock } = make();
  auth.login('ana', 'x');
  auth.login('ana', 'x');
  clock.t = 5 * minute;
  auth.login('ana', 'x');
  clock.t = 10 * minute;
  expect(auth.login('ana', 'x')).toEqual({ ok: false, error: 'invalid credentials' });
  expect(auth.login('ana', 'pw-ana').ok).toBe(true);
});
test('idle limit is inclusive and logging in again with a previous token revokes it', () => {
  const { auth, clock } = make();
  const first = auth.login('ana', 'pw-ana');
  const token = first.ok ? first.token : '';
  clock.t = 5 * minute;
  expect(auth.session(token)).not.toBeNull();
  const second = auth.login('ana', 'pw-ana', token);
  const next = second.ok ? second.token : '';
  expect(next).not.toBe(token);
  expect(auth.session(token)).toBeNull();
  expect(auth.session(next)).not.toBeNull();
});
test('an expired session cannot be elevated', () => {
  const { auth, clock } = make();
  const result = auth.login('ana', 'pw-ana');
  clock.t = 6 * minute;
  expect(auth.elevate(result.ok ? result.token : '', 'admin')).toBeNull();
});
`,
  },
  reference: {
    'src/auth.ts': `import { fakeHash } from './hash';

export interface Options { maxAttempts: number; lockMinutes: number; idleMinutes?: number; now: () => number }
export type LoginResult = { ok: true; token: string } | { ok: false; error: string };
export interface SessionInfo { user: string; role: string }
interface User { salt: string; hash: string; role: string }
interface Attempts { count: number; lockedUntil: number }
interface Session { user: string; role: string; lastSeen: number }

/** Compares every character; the time taken does not reveal where the first difference is. */
export function safeEqual(a: string, b: string): boolean {
  let diff = a.length ^ b.length;
  const length = Math.max(a.length, b.length);
  for (let i = 0; i < length; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export class AuthService {
  private readonly users = new Map<string, User>();
  private readonly attempts = new Map<string, Attempts>();
  private readonly sessions = new Map<string, Session>();
  private issued = 0;

  constructor(private readonly options: Options) {}

  register(user: string, password: string, role = 'user'): void {
    const salt = 'salt' + this.users.size;
    this.users.set(user, { salt, hash: fakeHash(salt, password), role });
  }

  /** Always issues a new token; the previous one (if given) is revoked, never reused. */
  login(user: string, password: string, previousToken?: string): LoginResult {
    const now = this.options.now();
    const state = this.attempts.get(user) ?? { count: 0, lockedUntil: 0 };
    if (state.lockedUntil > now) return { ok: false, error: 'locked' };
    const record = this.users.get(user);
    const expected = record ? record.hash : fakeHash('none', 'none');
    const given = fakeHash(record ? record.salt : 'none', password);
    if (!record || !safeEqual(expected, given)) {
      state.count++;
      if (state.count >= this.options.maxAttempts) {
        state.count = 0;
        state.lockedUntil = now + this.options.lockMinutes * 60000;
      }
      this.attempts.set(user, state);
      return { ok: false, error: 'invalid credentials' };
    }
    this.attempts.delete(user);
    if (previousToken) this.sessions.delete(previousToken);
    return { ok: true, token: this.open(user, record.role) };
  }

  session(token: string): SessionInfo | null {
    const found = this.sessions.get(token);
    if (!found) return null;
    const now = this.options.now();
    if (now - found.lastSeen > (this.options.idleMinutes ?? 30) * 60000) {
      this.sessions.delete(token);
      return null;
    }
    found.lastSeen = now;
    return { user: found.user, role: found.role };
  }

  elevate(token: string, role: string): string | null {
    const current = this.session(token);
    if (!current) return null;
    const record = this.users.get(current.user);
    if (record) record.role = role;
    for (const [key, session] of [...this.sessions]) if (session.user === current.user) this.sessions.delete(key);
    return this.open(current.user, role);
  }

  private open(user: string, role: string): string {
    const token = 'tok-' + ++this.issued + '-' + fakeHash('token', user + ':' + this.issued);
    this.sessions.set(token, { user, role, lastSeen: this.options.now() });
    return token;
  }
}
`,
  },
  questions: {
    orientation: l('O que um atacante ganha sabendo quais usuários existem? E com um bloqueio de conta agressivo demais?', 'What does an attacker gain by knowing which users exist? And from an overly aggressive account lock?'),
    fix: l('Por que contas inexistentes também precisam de contador? O bloqueio por conta pode virar um ataque de negação de serviço: como mitigar?', 'Why do non-existent accounts need a counter too? Per-account lockout can become a denial of service: how would you mitigate it?'),
    extend: l('Timeout por inatividade versus expiração absoluta: quando usar cada um? Onde o token deve viver no navegador?', 'Idle timeout versus absolute expiry: when to use each? Where should the token live in the browser?'),
    twist: l('O que é fixação de sessão e por que rotacionar o id no login e na mudança de privilégio a impede?', 'What is session fixation and why does rotating the id on login and on privilege change stop it?'),
    debrief,
  },
};

export const logHunter: ProjectScenario = {
  id: 'log-hunter',
  title: l('Caçador de logs', 'Log hunter'),
  company: 'Farol SOC',
  summary: l('O SOC perde ataques porque o parser descarta linhas e ninguém correlaciona as falhas de login. Construa a detecção.', 'The SOC misses attacks because the parser drops lines and nobody correlates login failures. Build the detection.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** `parseLine` descarta linhas válidas: campos extras (`port=22 method=password`), espaços repetidos, tabs, `\\r` no fim e campos em outra ordem. Linha inválida continua devolvendo `null`.', '**Bug.** `parseLine` drops valid lines: extra fields (`port=22 method=password`), repeated spaces, tabs, a trailing `\\r` and fields in another order. An invalid line still returns `null`.'),
    extend: l('**Pedido.** `bruteForce(events, { threshold, windowSeconds })` devolve um alerta `{ ip, count, firstSeen, lastSeen }` para cada IP com pelo menos `threshold` falhas dentro de uma janela de `windowSeconds` (diferença entre a primeira e a última falha `<=` a janela). `count` é o maior número de falhas numa janela. Ordene por `count` decrescente, depois `ip` crescente. Os eventos podem chegar fora de ordem.', '**Request.** `bruteForce(events, { threshold, windowSeconds })` returns an alert `{ ip, count, firstSeen, lastSeen }` for each IP with at least `threshold` failures inside a `windowSeconds` window (last minus first failure `<=` the window). `count` is the most failures in any window. Sort by `count` descending, then `ip` ascending. Events may arrive out of order.'),
    twist: l('**Mudança.** `analyze(events, { threshold, windowSeconds, sprayUsers })` junta três tipos de alerta, todos com `type`, `severity`, `ip`, `count`, `firstSeen`, `lastSeen`: `brute-force` (`high` se `count >= 2 * threshold`, senão `medium`); `password-spraying` (um IP falhou com `sprayUsers` ou mais usuários distintos na janela; `count` = usuários distintos, `users` ordenados; `high`); `compromise` (um login `accepted` precedido, na janela, por `threshold` ou mais falhas do mesmo IP; `users: [user]`, `lastSeen` = hora do sucesso; `critical`). Ordem final: severidade (`critical`, `high`, `medium`), depois `ip`, depois `type`.', '**Change.** `analyze(events, { threshold, windowSeconds, sprayUsers })` combines three alert types, all with `type`, `severity`, `ip`, `count`, `firstSeen`, `lastSeen`: `brute-force` (`high` if `count >= 2 * threshold`, else `medium`); `password-spraying` (one IP failed against `sprayUsers` or more distinct users in the window; `count` = distinct users, `users` sorted; `high`); `compromise` (an `accepted` login preceded, within the window, by `threshold` or more failures from the same IP; `users: [user]`, `lastSeen` = the success time; `critical`). Final order: severity (`critical`, `high`, `medium`), then `ip`, then `type`.'),
  },
  files: {
    'README.md': '# Farol · log hunter\n\nAuth log lines look like `2025-03-01T10:15:02Z sshd failed user=admin ip=10.0.0.5` or `... accepted user=ana ip=192.0.2.7`. `parseLine` returns an event `{ time (ms), service, kind, user, ip }` or `null`; `parseLog` parses a whole text. Every name and address in the tests is fictional.\n',
    'src/parser.ts': `export interface LogEvent { time: number; service: string; kind: 'failed' | 'accepted'; user: string; ip: string }

export function parseLine(line: string): LogEvent | null {
  const parts = line.split(' ');
  if (parts.length !== 5) return null;
  const [stamp, service, kind, userField, ipField] = parts;
  const time = Date.parse(stamp);
  if (Number.isNaN(time) || (kind !== 'failed' && kind !== 'accepted')) return null;
  if (!userField.startsWith('user=') || !ipField.startsWith('ip=')) return null;
  return { time, service, kind, user: userField.slice(5), ip: ipField.slice(3) };
}

export function parseLog(text: string): LogEvent[] {
  return text.split('\\n').map(parseLine).filter((event): event is LogEvent => event !== null);
}
`,
    'tests/parser.test.ts': `import { parseLine, parseLog } from '../src/parser';

test('parses a failed line', () => {
  expect(parseLine('2025-03-01T10:15:02Z sshd failed user=admin ip=10.0.0.5')).toEqual({
    time: Date.parse('2025-03-01T10:15:02Z'), service: 'sshd', kind: 'failed', user: 'admin', ip: '10.0.0.5',
  });
});

test('parses an accepted line', () => {
  expect(parseLine('2025-03-01T10:15:09Z sshd accepted user=ana ip=192.0.2.7')?.kind).toBe('accepted');
});

test('rejects garbage', () => {
  expect(parseLine('hello world')).toBeNull();
  expect(parseLine('')).toBeNull();
  expect(parseLine('not-a-date sshd failed user=a ip=10.0.0.1')).toBeNull();
});

test('accepts extra fields and any field order', () => {
  const event = parseLine('2025-03-01T10:15:02Z sshd failed ip=10.0.0.5 port=22 user=admin method=password');
  expect([event?.user, event?.ip]).toEqual(['admin', '10.0.0.5']);
});

test('tolerates repeated spaces, tabs and a trailing carriage return', () => {
  const tab = String.fromCharCode(9);
  const cr = String.fromCharCode(13);
  const parsed = parseLine('2025-03-01T10:15:02Z  sshd' + tab + 'failed user=a   ip=10.0.0.1' + cr);
  expect([parsed?.user, parsed?.ip]).toEqual(['a', '10.0.0.1']);
});

test('parseLog skips blanks and junk', () => {
  const text = '2025-03-01T10:15:02Z sshd failed user=a ip=10.0.0.1\\n\\njunk\\n2025-03-01T10:15:03Z sshd accepted user=a ip=10.0.0.1\\n';
  expect(parseLog(text)).toHaveLength(2);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { bruteForce } from '../src/detect';

const base = Date.UTC(2025, 2, 1, 10, 0, 0);
const failed = (second: number, ip: string, user = 'admin') => ({ time: base + second * 1000, service: 'sshd', kind: 'failed' as const, user, ip });
const config = { threshold: 3, windowSeconds: 60 };

test('flags an IP with enough failures in the window', () => {
  const events = [failed(0, '10.0.0.5'), failed(10, '10.0.0.5'), failed(20, '10.0.0.5'), failed(5, '10.0.0.9')];
  expect(bruteForce(events, config).map((a) => [a.ip, a.count, a.firstSeen, a.lastSeen])).toEqual([['10.0.0.5', 3, base, base + 20000]]);
});

test('failures spread over too much time are fine', () => {
  const events = [failed(0, '10.0.0.5'), failed(40, '10.0.0.5'), failed(80, '10.0.0.5')];
  expect(bruteForce(events, config)).toEqual([]);
});

test('ignores accepted logins and handles unsorted input', () => {
  const events = [failed(20, '10.0.0.5'), { ...failed(5, '10.0.0.5'), kind: 'accepted' as const }, failed(0, '10.0.0.5'), failed(10, '10.0.0.5')];
  expect(bruteForce(events, config)).toHaveLength(1);
});

test('sorts by count then ip', () => {
  const events = [failed(0, '10.0.0.9'), failed(1, '10.0.0.9'), failed(2, '10.0.0.9'), failed(0, '10.0.0.2'), failed(1, '10.0.0.2'), failed(2, '10.0.0.2'), failed(3, '10.0.0.2')];
  expect(bruteForce(events, config).map((alert) => alert.ip)).toEqual(['10.0.0.2', '10.0.0.9']);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { analyze } from '../src/detect';

const base = Date.UTC(2025, 2, 1, 10, 0, 0);
const event = (second: number, kind: 'failed' | 'accepted', ip: string, user: string) => ({ time: base + second * 1000, service: 'sshd', kind, user, ip });
const config = { threshold: 3, windowSeconds: 60, sprayUsers: 3 };

test('password spraying across many users', () => {
  const events = [event(0, 'failed', '192.0.2.1', 'ana'), event(5, 'failed', '192.0.2.1', 'bia'), event(9, 'failed', '192.0.2.1', 'caio')];
  expect(analyze(events, { ...config, threshold: 4 }).map((a) => [a.type, a.severity, a.ip, a.count, a.users])).toEqual([['password-spraying', 'high', '192.0.2.1', 3, ['ana', 'bia', 'caio']]]);
});

test('success after failures is a critical compromise', () => {
  const events = [event(0, 'failed', '10.0.0.5', 'admin'), event(5, 'failed', '10.0.0.5', 'admin'), event(9, 'failed', '10.0.0.5', 'admin'), event(15, 'accepted', '10.0.0.5', 'admin')];
  const alerts = analyze(events, config);
  expect([alerts[0].type, alerts[0].severity, alerts[0].ip, alerts[0].users, alerts[0].lastSeen]).toEqual(['compromise', 'critical', '10.0.0.5', ['admin'], base + 15000]);
  expect([alerts[1].type, alerts[1].severity, alerts[1].count]).toEqual(['brute-force', 'medium', 3]);
});

test('brute force gets high severity at twice the threshold', () => {
  const events = Array.from({ length: 6 }, (_, i) => event(i, 'failed', '10.0.0.7', 'admin'));
  const first = analyze(events, config)[0];
  expect([first.type, first.severity, first.count]).toEqual(['brute-force', 'high', 6]);
});

test('quiet logs raise nothing', () => {
  expect(analyze([event(0, 'failed', '10.0.0.5', 'ana'), event(30, 'accepted', '10.0.0.5', 'ana')], config)).toEqual([]);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { parseLine } from '../src/parser';
import { analyze, bruteForce } from '../src/detect';

const base = Date.UTC(2025, 2, 1, 10, 0, 0);
const event = (second: number, kind: 'failed' | 'accepted', ip: string, user: string) => ({ time: base + second * 1000, service: 'sshd', kind, user, ip });

test('the window boundary is inclusive', () => {
  const config = { threshold: 3, windowSeconds: 60 };
  expect(bruteForce([event(0, 'failed', '10.0.0.5', 'a'), event(30, 'failed', '10.0.0.5', 'a'), event(60, 'failed', '10.0.0.5', 'a')], config)).toHaveLength(1);
  expect(bruteForce([event(0, 'failed', '10.0.0.5', 'a'), event(30, 'failed', '10.0.0.5', 'a'), event(61, 'failed', '10.0.0.5', 'a')], config)).toEqual([]);
});
test('the best window wins and its first and last failure are reported', () => {
  const config = { threshold: 2, windowSeconds: 10 };
  const events = [event(0, 'failed', '10.0.0.5', 'a'), event(100, 'failed', '10.0.0.5', 'a'), event(102, 'failed', '10.0.0.5', 'a'), event(105, 'failed', '10.0.0.5', 'a')];
  expect(bruteForce(events, config).map((a) => [a.count, a.firstSeen, a.lastSeen])).toEqual([[3, base + 100000, base + 105000]]);
});
test('a success with too few failures before it is not a compromise, and later failures do not count', () => {
  const config = { threshold: 4, windowSeconds: 60, sprayUsers: 5 };
  const events = [event(0, 'failed', '10.0.0.5', 'a'), event(1, 'failed', '10.0.0.5', 'a'), event(2, 'accepted', '10.0.0.5', 'a'), event(3, 'failed', '10.0.0.5', 'a')];
  expect(analyze(events, config)).toEqual([]);
});
test('alerts are ordered by severity, then ip, then type', () => {
  const config = { threshold: 2, windowSeconds: 60, sprayUsers: 2 };
  const events = [
    event(0, 'failed', '10.0.0.9', 'a'), event(1, 'failed', '10.0.0.9', 'b'),
    event(0, 'failed', '10.0.0.1', 'x'), event(1, 'failed', '10.0.0.1', 'x'), event(2, 'accepted', '10.0.0.1', 'x'),
  ];
  expect(analyze(events, config).map((alert) => alert.severity + ':' + alert.ip + ':' + alert.type)).toEqual([
    'critical:10.0.0.1:compromise',
    'high:10.0.0.9:password-spraying',
    'medium:10.0.0.1:brute-force',
    'medium:10.0.0.9:brute-force',
  ]);
});
test('the parser feeds the detector', () => {
  const lines = ['2025-03-01T10:00:00Z sshd failed user=a ip=10.0.0.5 port=22', '2025-03-01T10:00:01Z sshd failed user=a ip=10.0.0.5', '2025-03-01T10:00:02Z sshd failed user=a ip=10.0.0.5'];
  const events = lines.map(parseLine).filter((item) => item !== null);
  expect(bruteForce(events as never, { threshold: 3, windowSeconds: 5 })).toHaveLength(1);
});
`,
  },
  reference: {
    'src/parser.ts': `export interface LogEvent { time: number; service: string; kind: 'failed' | 'accepted'; user: string; ip: string }

export function parseLine(line: string): LogEvent | null {
  const parts = line.trim().split(/\\s+/);
  if (parts.length < 5) return null;
  const [stamp, service, kind, ...fields] = parts;
  const time = Date.parse(stamp);
  if (Number.isNaN(time) || (kind !== 'failed' && kind !== 'accepted')) return null;
  const values: Record<string, string> = {};
  for (const field of fields) {
    const at = field.indexOf('=');
    if (at > 0) values[field.slice(0, at)] = field.slice(at + 1);
  }
  if (!values.user || !values.ip) return null;
  return { time, service, kind, user: values.user, ip: values.ip };
}

export function parseLog(text: string): LogEvent[] {
  return text.split('\\n').map(parseLine).filter((event): event is LogEvent => event !== null);
}
`,
    'src/detect.ts': `import type { LogEvent } from './parser';

export interface BruteConfig { threshold: number; windowSeconds: number }
export interface AnalyzeConfig extends BruteConfig { sprayUsers: number }
export type Severity = 'critical' | 'high' | 'medium';
export interface Alert {
  type: 'brute-force' | 'password-spraying' | 'compromise';
  severity: Severity;
  ip: string;
  count: number;
  firstSeen: number;
  lastSeen: number;
  users?: string[];
}

const rank: Record<Severity, number> = { critical: 0, high: 1, medium: 2 };

const failuresByIp = (events: LogEvent[]): Map<string, LogEvent[]> => {
  const grouped = new Map<string, LogEvent[]>();
  for (const event of events) {
    if (event.kind !== 'failed') continue;
    grouped.set(event.ip, [...(grouped.get(event.ip) ?? []), event]);
  }
  for (const list of grouped.values()) list.sort((a, b) => a.time - b.time);
  return grouped;
};

/** The sliding window with the biggest score (earliest wins a tie). */
function bestWindow(list: LogEvent[], windowSeconds: number, score: (slice: LogEvent[]) => number) {
  let best = { score: 0, slice: [] as LogEvent[] };
  let start = 0;
  for (let end = 0; end < list.length; end++) {
    while (list[end].time - list[start].time > windowSeconds * 1000) start++;
    const slice = list.slice(start, end + 1);
    const value = score(slice);
    if (value > best.score) best = { score: value, slice };
  }
  return best;
}

export function bruteForce(events: LogEvent[], config: BruteConfig): Alert[] {
  const alerts: Alert[] = [];
  for (const [ip, list] of failuresByIp(events)) {
    const best = bestWindow(list, config.windowSeconds, (slice) => slice.length);
    if (best.score < config.threshold) continue;
    const severity: Severity = best.score >= 2 * config.threshold ? 'high' : 'medium';
    alerts.push({ type: 'brute-force', severity, ip, count: best.score, firstSeen: best.slice[0].time, lastSeen: best.slice[best.slice.length - 1].time });
  }
  return alerts.sort((a, b) => b.count - a.count || (a.ip < b.ip ? -1 : a.ip > b.ip ? 1 : 0));
}

export function analyze(events: LogEvent[], config: AnalyzeConfig): Alert[] {
  const alerts = bruteForce(events, config);
  const grouped = failuresByIp(events);
  const distinct = (slice: LogEvent[]) => new Set(slice.map((event) => event.user)).size;
  for (const [ip, list] of grouped) {
    const best = bestWindow(list, config.windowSeconds, distinct);
    if (best.score < config.sprayUsers) continue;
    const users = [...new Set(best.slice.map((event) => event.user))].sort();
    alerts.push({ type: 'password-spraying', severity: 'high', ip, count: best.score, firstSeen: best.slice[0].time, lastSeen: best.slice[best.slice.length - 1].time, users });
  }
  const ordered = events.map((event, index) => ({ event, index })).sort((a, b) => a.event.time - b.event.time || a.index - b.index);
  for (const { event: success, index } of ordered) {
    if (success.kind !== 'accepted') continue;
    const before = ordered
      .filter((item) => item.event.kind === 'failed' && item.event.ip === success.ip && item.event.time <= success.time && item.event.time >= success.time - config.windowSeconds * 1000)
      .filter((item) => item.event.time < success.time || item.index < index)
      .map((item) => item.event);
    if (before.length < config.threshold) continue;
    alerts.push({ type: 'compromise', severity: 'critical', ip: success.ip, count: before.length, firstSeen: before[0].time, lastSeen: success.time, users: [success.user] });
  }
  return alerts.sort((a, b) => rank[a.severity] - rank[b.severity] || (a.ip < b.ip ? -1 : a.ip > b.ip ? 1 : 0) || (a.type < b.type ? -1 : a.type > b.type ? 1 : 0));
}
`,
  },
  questions: {
    orientation: l('Que sinais num log de autenticação indicam ataque e quais são só ruído (usuário que esqueceu a senha)?', 'Which signals in an auth log point to an attack and which are just noise (a user who forgot a password)?'),
    fix: l('Um parser tolerante pode ser enganado por log injection (um usuário com quebra de linha no nome). Como você trata isso?', 'A forgiving parser can be fooled by log injection (a username containing a newline). How would you handle that?'),
    extend: l('Janela deslizante ou janelas fixas? O que cada uma perde ou duplica? Como escolher o limite sem gerar fadiga de alertas?', 'Sliding or fixed windows? What does each miss or duplicate? How do you pick the threshold without alert fatigue?'),
    twist: l('Por que password spraying escapa de um bloqueio por conta? O que um sucesso após falhas muda na resposta ao incidente?', 'Why does password spraying slip past a per-account lockout? What does a success after failures change in incident response?'),
    debrief,
  },
};
