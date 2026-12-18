import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const clock = `/** Time is injected so tests can move it. Milliseconds. */
export type Clock = () => number;
`;

export const rateLimiter: ProjectScenario = {
  id: 'rate-limiter',
  title: l('Limitador de requisições', 'API rate limiter'),
  company: 'Nimbus API',
  summary: l('Clientes continuam bloqueados depois que a janela passa. Corrija o limitador e informe quando tentar de novo.', 'Clients stay blocked after the window has passed. Fix the limiter and tell them when to retry.'),
  difficulty: 'Medium',
  minutes: { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 },
  tickets: {
    fix: l(
      '**Incidente.** Um cliente que estourou o limite e continuou tentando nunca mais foi liberado. O limite é por chave: N requisições a cada janela.',
      '**Incident.** A client that went over the limit and kept retrying was never let through again. The limit is per key: N requests per window.',
    ),
    extend: l(
      '**Pedido.** `hit` deve devolver `{ allowed, remaining, retryAfterMs }`, com `retryAfterMs` igual a 0 quando permitido.',
      '**Request.** `hit` must return `{ allowed, remaining, retryAfterMs }`, with `retryAfterMs` equal to 0 when allowed.',
    ),
    twist: l(
      '**Mudança.** Clientes do plano `pro` têm limite maior: `hit(key, "pro")` usa `limits.pro`; sem plano, `limits.free`. O construtor aceita `{ free, pro }`.',
      '**Change.** `pro` customers get a higher limit: `hit(key, "pro")` uses `limits.pro`; without a plan, `limits.free`. The constructor takes `{ free, pro }`.',
    ),
  },
  files: {
    'README.md': `# Nimbus API · rate limiter

A sliding window per API key: at most \`limit\` accepted requests in any \`windowMs\`.

- \`src/limiter.ts\`: the limiter
- \`src/clock.ts\`: injectable time
`,
    'src/clock.ts': clock,
    'src/limiter.ts': `import type { Clock } from './clock';

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly limit: number, private readonly windowMs: number, private readonly now: Clock = Date.now) {}

  hit(key: string): boolean {
    const time = this.now();
    const recent = (this.hits.get(key) ?? []).filter((at) => time - at <= this.windowMs);
    recent.push(time);
    this.hits.set(key, recent);
    return recent.length <= this.limit;
  }
}
`,
    'tests/limiter.test.ts': `import { RateLimiter } from '../src/limiter';

const setup = (limit = 2) => {
  let time = 0;
  const limiter = new RateLimiter(limit, 1000, () => time);
  return { limiter, at: (value: number) => { time = value; } };
};
const ok = (result: any) => (typeof result === 'boolean' ? result : result.allowed);

test('allows up to the limit', () => {
  const { limiter } = setup();
  expect([ok(limiter.hit('a')), ok(limiter.hit('a')), ok(limiter.hit('a'))]).toEqual([true, true, false]);
});

test('keys are independent', () => {
  const { limiter } = setup(1);
  limiter.hit('a');
  expect(ok(limiter.hit('b'))).toBe(true);
});

test('rejected requests do not extend the block', () => {
  const { limiter, at } = setup(1);
  limiter.hit('a');
  at(600);
  expect(ok(limiter.hit('a'))).toBe(false);
  at(1100);
  expect(ok(limiter.hit('a'))).toBe(true);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { RateLimiter } from '../src/limiter';

test('reports what is left', () => {
  const limiter = new RateLimiter(3, 1000, () => 0);
  expect(limiter.hit('a')).toEqual({ allowed: true, remaining: 2, retryAfterMs: 0 });
});

test('says when to retry', () => {
  let time = 100;
  const limiter = new RateLimiter(1, 1000, () => time);
  limiter.hit('a');
  time = 400;
  expect(limiter.hit('a')).toEqual({ allowed: false, remaining: 0, retryAfterMs: 700 });
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { RateLimiter } from '../src/limiter';

test('each plan has its own limit', () => {
  const limiter = new RateLimiter({ free: 1, pro: 3 }, 1000, () => 0);
  limiter.hit('a', 'pro');
  expect(limiter.hit('a', 'pro').remaining).toBe(1);
  limiter.hit('b');
  expect(limiter.hit('b').allowed).toBe(false);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { RateLimiter } from '../src/limiter';

test('a slot frees exactly when the window ends', () => {
  let time = 0;
  const limiter = new RateLimiter({ free: 1, pro: 2 }, 1000, () => time);
  limiter.hit('a');
  time = 999;
  expect(limiter.hit('a').allowed).toBe(false);
  time = 1000;
  expect(limiter.hit('a').allowed).toBe(true);
});
test('retryAfter points at the oldest accepted request', () => {
  let time = 0;
  const limiter = new RateLimiter({ free: 2, pro: 3 }, 1000, () => time);
  limiter.hit('a');
  time = 500;
  limiter.hit('a');
  time = 800;
  expect(limiter.hit('a').retryAfterMs).toBe(200);
});
test('the window slides instead of resetting all at once', () => {
  let time = 0;
  const limiter = new RateLimiter({ free: 2, pro: 3 }, 1000, () => time);
  limiter.hit('a');
  time = 900;
  limiter.hit('a');
  time = 1050;
  expect(limiter.hit('a').allowed).toBe(true);
  expect(limiter.hit('a').allowed).toBe(false);
});
test('remaining never goes negative', () => {
  const limiter = new RateLimiter({ free: 1, pro: 2 }, 1000, () => 0);
  limiter.hit('a', 'pro');
  limiter.hit('a', 'pro');
  expect(limiter.hit('a', 'free').remaining).toBe(0);
});
`,
  },
  reference: {
    'src/limiter.ts': `import type { Clock } from './clock';

export type Plan = 'free' | 'pro';
export interface HitResult { allowed: boolean; remaining: number; retryAfterMs: number }

export class RateLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly limits: Record<Plan, number>;

  constructor(limits: number | Record<Plan, number>, private readonly windowMs: number, private readonly now: Clock = Date.now) {
    this.limits = typeof limits === 'number' ? { free: limits, pro: limits } : limits;
  }

  hit(key: string, plan: Plan = 'free'): HitResult {
    const time = this.now();
    const limit = this.limits[plan];
    const recent = (this.hits.get(key) ?? []).filter((at) => time - at < this.windowMs);
    const allowed = recent.length < limit;
    if (allowed) recent.push(time);
    this.hits.set(key, recent);
    const retryAfterMs = allowed ? 0 : recent[recent.length - limit] + this.windowMs - time;
    return { allowed, remaining: Math.max(0, limit - recent.length), retryAfterMs };
  }
}
`,
  },
  questions: {
    orientation: l('Que comportamento você espera de um limitador quando o cliente continua tentando depois de bloqueado?', 'What behaviour do you expect from a limiter when a client keeps retrying after being blocked?'),
    fix: l('Qual linha causava o bloqueio eterno? Que teste prova que não volta a acontecer?', 'Which line caused the permanent block? Which test proves it cannot come back?'),
    extend: l('Como você calcula o `retryAfterMs`? O que acontece na borda exata da janela?', 'How do you compute `retryAfterMs`? What happens exactly at the window edge?'),
    twist: l('Este limitador vive na memória de um processo. O que muda com dez instâncias da API?', 'This limiter lives in one process memory. What changes with ten API instances?'),
    debrief: l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.'),
  },
};
