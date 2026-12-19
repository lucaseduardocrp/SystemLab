import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

export const httpRouter: ProjectScenario = {
  id: 'http-router',
  title: l('Roteador HTTP', 'HTTP router'),
  company: 'Portico Web',
  summary: l('Clientes recebem 404 quando erram o método e quando mandam query string. Faça o roteador falar HTTP direito.', 'Clients get 404 for a wrong method and whenever they send a query string. Make the router speak proper HTTP.'),
  difficulty: 'Easy',
  minutes,
  tickets: {
    fix: l('**Bug.** Um caminho conhecido com método errado deve responder `405`, não `404`. A query string não faz parte do caminho.', '**Bug.** A known path with the wrong method must answer `405`, not `404`. The query string is not part of the path.'),
    extend: l('**Pedido.** Rotas como `/users/:id` devem casar um segmento e entregar `{ id }` ao handler.', '**Request.** Routes such as `/users/:id` must match one segment and hand `{ id }` to the handler.'),
    twist: l('**Mudança.** `HEAD` é atendido pela rota `GET`, sem corpo. Todo `405` traz o cabeçalho `Allow` com os métodos do caminho em ordem alfabética, separados por `, `.', '**Change.** `HEAD` is served by the `GET` route with no body. Every `405` carries an `Allow` header with the path methods sorted, separated by `, `.'),
  },
  files: {
    'README.md': '# Portico · router\n\n`router.add(method, path, handler)` and `router.handle(method, url)` returning `{ status, body, headers }`.\n',
    'src/router.ts': `export type Handler = (params: Record<string, string>) => string;
export interface Reply { status: number; body: string; headers: Record<string, string> }

export class Router {
  private readonly routes: { method: string; path: string; handler: Handler }[] = [];

  add(method: string, path: string, handler: Handler): void {
    this.routes.push({ method, path, handler });
  }

  handle(method: string, url: string): Reply {
    const route = this.routes.find((item) => item.method === method && item.path === url);
    if (!route) return { status: 404, body: 'Not found', headers: {} };
    return { status: 200, body: route.handler({}), headers: {} };
  }
}
`,
    'tests/router.test.ts': `import { Router } from '../src/router';

const setup = () => {
  const router = new Router();
  router.add('GET', '/health', () => 'ok');
  return router;
};

test('answers a known route', () => {
  expect(setup().handle('GET', '/health').body).toBe('ok');
});

test('unknown paths are 404', () => {
  expect(setup().handle('GET', '/nope').status).toBe(404);
});

test('a wrong method is 405', () => {
  expect(setup().handle('POST', '/health').status).toBe(405);
});

test('the query string is ignored', () => {
  expect(setup().handle('GET', '/health?verbose=1').status).toBe(200);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Router } from '../src/router';

test('passes path parameters', () => {
  const router = new Router();
  router.add('GET', '/users/:id', (params) => 'user ' + params.id);
  expect(router.handle('GET', '/users/42').body).toBe('user 42');
  expect(router.handle('GET', '/users/42/posts').status).toBe(404);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Router } from '../src/router';

test('HEAD answers like GET without a body', () => {
  const router = new Router();
  router.add('GET', '/a', () => 'hello');
  expect(router.handle('HEAD', '/a')).toEqual({ status: 200, body: '', headers: {} });
});

test('405 lists what is allowed', () => {
  const router = new Router();
  router.add('PUT', '/a', () => '');
  router.add('DELETE', '/a', () => '');
  expect(router.handle('POST', '/a').headers.Allow).toBe('DELETE, PUT');
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Router } from '../src/router';

test('parameters work with a query string and a wrong method', () => {
  const router = new Router();
  router.add('GET', '/a/:x/b/:y', (p) => p.x + p.y);
  expect(router.handle('GET', '/a/1/b/2?z=3').body).toBe('12');
  expect(router.handle('POST', '/a/1/b/2').status).toBe(405);
});
test('a parameter does not match an empty segment', () => {
  const router = new Router();
  router.add('GET', '/users/:id', () => 'u');
  expect(router.handle('GET', '/users/').status).toBe(404);
});
`,
  },
  reference: {
    'src/router.ts': `export type Handler = (params: Record<string, string>) => string;
export interface Reply { status: number; body: string; headers: Record<string, string> }

export class Router {
  private readonly routes: { method: string; path: string; handler: Handler }[] = [];

  add(method: string, path: string, handler: Handler): void {
    this.routes.push({ method, path, handler });
  }

  handle(method: string, url: string): Reply {
    const path = url.split('?')[0];
    const matches = this.routes.map((route) => ({ route, params: match(route.path, path) })).filter((item) => item.params);
    if (!matches.length) return { status: 404, body: 'Not found', headers: {} };
    const wanted = method === 'HEAD' ? 'GET' : method;
    const found = matches.find((item) => item.route.method === wanted);
    if (!found) return { status: 405, body: 'Method not allowed', headers: { Allow: matches.map((item) => item.route.method).sort().join(', ') } };
    return { status: 200, body: method === 'HEAD' ? '' : found.route.handler(found.params!), headers: {} };
  }
}

function match(pattern: string, path: string): Record<string, string> | null {
  const expected = pattern.split('/');
  const actual = path.split('/');
  if (expected.length !== actual.length) return null;
  const params: Record<string, string> = {};
  for (let i = 0; i < expected.length; i++) {
    if (expected[i].startsWith(':') && actual[i]) params[expected[i].slice(1)] = actual[i];
    else if (expected[i] !== actual[i]) return null;
  }
  return params;
}
`,
  },
  questions: {
    orientation: l('Qual a diferença entre 404 e 405 para quem consome a API?', 'What is the difference between 404 and 405 for an API consumer?'),
    fix: l('Como você separa o caminho da query string? Que outros detalhes da URL podem atrapalhar?', 'How do you separate the path from the query string? What other URL details could bite?'),
    extend: l('O que acontece se `/users/me` e `/users/:id` existirem?', 'What happens if both `/users/me` and `/users/:id` exist?'),
    twist: l('Por que `HEAD` existe? Quem se beneficia do cabeçalho `Allow`?', 'Why does `HEAD` exist? Who benefits from the `Allow` header?'),
    debrief,
  },
};

export const jobPool: ProjectScenario = {
  id: 'job-pool',
  title: l('Pool de tarefas', 'Job pool'),
  company: 'Pixel Foundry',
  summary: l('O processamento de imagens para depois de algumas falhas. Conserte o limite de concorrência.', 'Image processing stops after a few failures. Repair the concurrency limiter.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Incidente.** Quando tarefas falham, o pool perde vagas e acaba travando. Uma falha deve liberar a vaga e rejeitar só a sua promise.', '**Incident.** When tasks fail the pool loses slots and ends up stuck. A failure must free the slot and reject only its own promise.'),
    extend: l('**Pedido.** `stats()` devolve `{ running, waiting }`.', '**Request.** `stats()` returns `{ running, waiting }`.'),
    twist: l('**Mudança.** `run(task, priority = 0)`: entre as que esperam, maior prioridade primeiro; empate na ordem de chegada.', '**Change.** `run(task, priority = 0)`: among those waiting, higher priority first; ties in arrival order.'),
  },
  files: {
    'README.md': '# Pixel Foundry · job pool\n\nAt most `limit` tasks run at once. `run(task)` resolves with the task result.\n',
    'src/pool.ts': `export class Pool {
  private running = 0;
  private readonly waiting: (() => void)[] = [];

  constructor(private readonly limit: number) {}

  async run<T>(task: () => Promise<T>): Promise<T> {
    if (this.running >= this.limit) await new Promise<void>((resolve) => this.waiting.push(resolve));
    this.running++;
    const result = await task();
    this.running--;
    this.waiting.shift()?.();
    return result;
  }
}
`,
    'tests/pool.test.ts': `import { Pool } from '../src/pool';

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const gate = () => {
  let open = () => {};
  const promise = new Promise<void>((resolve) => { open = () => resolve(); });
  return { open, task: () => promise };
};

test('returns the task result', async () => {
  expect(await new Pool(1).run(async () => 7)).toBe(7);
});

test('respects the limit', async () => {
  const pool = new Pool(2);
  const started: number[] = [];
  const gates = [gate(), gate(), gate()];
  gates.forEach((item, index) => pool.run(() => { started.push(index); return item.task(); }));
  await flush();
  expect(started).toEqual([0, 1]);
  gates[0].open();
  await flush();
  expect(started).toEqual([0, 1, 2]);
});

test('a failed task frees its slot', async () => {
  const pool = new Pool(1);
  let second = false;
  await pool.run(async () => { throw new Error('boom'); }).catch(() => {});
  pool.run(async () => { second = true; });
  await flush();
  expect(second).toBe(true);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Pool } from '../src/pool';

test('counts running and waiting', async () => {
  const pool = new Pool(1);
  pool.run(() => new Promise(() => {}));
  pool.run(async () => {});
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(pool.stats()).toEqual({ running: 1, waiting: 1 });
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Pool } from '../src/pool';

test('higher priority goes first', async () => {
  const pool = new Pool(1);
  const order: string[] = [];
  let open = () => {};
  pool.run(() => new Promise<void>((resolve) => { open = () => resolve(); }));
  const rest = [['low', 0], ['high', 5], ['low2', 0]].map(([name, priority]) => pool.run(async () => { order.push(name as string); }, priority as number));
  await new Promise((resolve) => setTimeout(resolve, 0));
  open();
  await Promise.all(rest);
  expect(order).toEqual(['high', 'low', 'low2']);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Pool } from '../src/pool';

test('the limit holds while slots are handed over', async () => {
  const pool = new Pool(1);
  let active = 0;
  let most = 0;
  const work = async () => {
    active++;
    most = Math.max(most, active);
    await Promise.resolve();
    active--;
  };
  const first = pool.run(work);
  const second = pool.run(work);
  const late = first.then(() => pool.run(work));
  await Promise.all([first, second, late]);
  expect(most).toBe(1);
});
test('the failure reaches the caller and stats go back to zero', async () => {
  const pool = new Pool(2);
  let message = '';
  await pool.run(async () => { throw new Error('boom'); }).catch((error) => { message = error.message; });
  expect(message).toBe('boom');
  expect(pool.stats()).toEqual({ running: 0, waiting: 0 });
});
`,
  },
  reference: {
    'src/pool.ts': `export class Pool {
  private running = 0;
  private readonly waiting: { priority: number; start: () => void }[] = [];

  constructor(private readonly limit: number) {}

  async run<T>(task: () => Promise<T>, priority = 0): Promise<T> {
    if (this.running >= this.limit) await new Promise<void>((start) => this.enqueue({ priority, start }));
    else this.running++;
    try {
      return await task();
    } finally {
      const next = this.waiting.shift();
      if (next) next.start();
      else this.running--;
    }
  }

  stats() {
    return { running: this.running, waiting: this.waiting.length };
  }

  private enqueue(item: { priority: number; start: () => void }) {
    const at = this.waiting.findIndex((other) => other.priority < item.priority);
    this.waiting.splice(at < 0 ? this.waiting.length : at, 0, item);
  }
}
`,
  },
  questions: {
    orientation: l('Por que limitar a concorrência em vez de disparar tudo de uma vez?', 'Why limit concurrency instead of firing everything at once?'),
    fix: l('Onde a vaga se perdia? O que o `finally` garante?', 'Where was the slot lost? What does `finally` guarantee?'),
    extend: l('Que métricas você exportaria de um pool em produção?', 'Which metrics would you export from a pool in production?'),
    twist: l('Prioridade pode matar de fome as tarefas baixas. Como evitar?', 'Priority can starve low tasks. How would you prevent it?'),
    debrief,
  },
};

export const loadBalancer: ProjectScenario = {
  id: 'load-balancer',
  title: l('Balanceador de carga', 'Load balancer'),
  company: 'Atlas Cloud',
  summary: l('O tráfego continua indo para servidores fora do ar. Corrija e evolua os algoritmos.', 'Traffic keeps reaching servers that are down. Fix it and grow the algorithms.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Incidente.** `next()` ignora `markDown`. Só servidores saudáveis entram no rodízio; sem nenhum, lance um erro.', '**Incident.** `next()` ignores `markDown`. Only healthy servers take turns; with none, throw an error.'),
    extend: l('**Pedido.** `acquire()` devolve o servidor saudável com menos conexões ativas (empate: ordem da lista) e `release(nome)` libera uma.', '**Request.** `acquire()` returns the healthy server with the fewest active connections (ties: list order) and `release(name)` frees one.'),
    twist: l('**Mudança.** A lista aceita `{ name, weight }`. Em cada volta completa, `next()` escolhe cada servidor `weight` vezes. Texto simples vale peso 1.', '**Change.** The list accepts `{ name, weight }`. In each full cycle `next()` picks every server `weight` times. A plain string has weight 1.'),
  },
  files: {
    'README.md': '# Atlas · balancer\n\n`next()` in round robin; `markDown(name)` and `markUp(name)` follow health checks.\n',
    'src/balancer.ts': `export class Balancer {
  private readonly down = new Set<string>();
  private turn = 0;

  constructor(private readonly servers: string[]) {}

  markDown(name: string): void { this.down.add(name); }
  markUp(name: string): void { this.down.delete(name); }

  next(): string {
    return this.servers[this.turn++ % this.servers.length];
  }
}
`,
    'tests/balancer.test.ts': `import { Balancer } from '../src/balancer';

test('takes turns', () => {
  const lb = new Balancer(['a', 'b']);
  expect([lb.next(), lb.next(), lb.next()]).toEqual(['a', 'b', 'a']);
});

test('skips servers that are down', () => {
  const lb = new Balancer(['a', 'b', 'c']);
  lb.markDown('b');
  expect([lb.next(), lb.next(), lb.next()]).toEqual(['a', 'c', 'a']);
});

test('fails when nothing is healthy', () => {
  const lb = new Balancer(['a']);
  lb.markDown('a');
  expect(() => lb.next()).toThrow();
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Balancer } from '../src/balancer';

test('least connections', () => {
  const lb = new Balancer(['a', 'b']);
  expect([lb.acquire(), lb.acquire()]).toEqual(['a', 'b']);
  lb.release('b');
  expect(lb.acquire()).toBe('b');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Balancer } from '../src/balancer';

test('weights shape a full cycle', () => {
  const lb = new Balancer([{ name: 'big', weight: 3 }, 'small']);
  const picks = Array.from({ length: 8 }, () => lb.next());
  expect(picks.filter((name) => name === 'big')).toHaveLength(6);
  expect(picks.filter((name) => name === 'small')).toHaveLength(2);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Balancer } from '../src/balancer';

test('a recovered server returns and release never goes negative', () => {
  const lb = new Balancer(['a', 'b']);
  lb.markDown('a');
  expect(lb.acquire()).toBe('b');
  lb.markUp('a');
  lb.release('a');
  expect([lb.acquire(), lb.acquire()]).toEqual(['a', 'a']);
});
test('a heavy server that is down gets nothing', () => {
  const lb = new Balancer([{ name: 'big', weight: 5 }, { name: 'small', weight: 1 }]);
  lb.markDown('big');
  expect([lb.next(), lb.next()]).toEqual(['small', 'small']);
});
`,
  },
  reference: {
    'src/balancer.ts': `export type Server = string | { name: string; weight: number };

export class Balancer {
  private readonly down = new Set<string>();
  private readonly active = new Map<string, number>();
  private readonly ring: string[] = [];
  private readonly names: string[] = [];
  private turn = 0;

  constructor(servers: Server[]) {
    for (const server of servers) {
      const { name, weight } = typeof server === 'string' ? { name: server, weight: 1 } : server;
      this.names.push(name);
      for (let i = 0; i < weight; i++) this.ring.push(name);
    }
  }

  markDown(name: string): void { this.down.add(name); }
  markUp(name: string): void { this.down.delete(name); }

  next(): string {
    for (let i = 0; i < this.ring.length; i++) {
      const name = this.ring[this.turn++ % this.ring.length];
      if (!this.down.has(name)) return name;
    }
    throw new Error('No healthy server');
  }

  acquire(): string {
    const healthy = this.names.filter((name) => !this.down.has(name));
    if (!healthy.length) throw new Error('No healthy server');
    const chosen = healthy.reduce((best, name) => (this.count(name) < this.count(best) ? name : best));
    this.active.set(chosen, this.count(chosen) + 1);
    return chosen;
  }

  release(name: string): void { this.active.set(name, Math.max(0, this.count(name) - 1)); }

  private count(name: string): number { return this.active.get(name) ?? 0; }
}
`,
  },
  questions: {
    orientation: l('Como um balanceador descobre que um servidor caiu?', 'How does a balancer find out a server is down?'),
    fix: l('O que você quer que aconteça quando todos estão fora?', 'What do you want to happen when all of them are down?'),
    extend: l('Quando least connections é melhor que round robin?', 'When is least connections better than round robin?'),
    twist: l('Com pesos grandes, seu rodízio concentra rajadas. Como suavizar?', 'With large weights your rotation bursts. How would you smooth it?'),
    debrief,
  },
};
