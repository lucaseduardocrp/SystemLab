import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const minutes = { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 };
const debrief = l('Resuma a solução, os riscos que ficaram e como você validou as sugestões do assistente.', 'Summarise the solution, the remaining risks and how you checked the assistant suggestions.');

export const bankLedger: ProjectScenario = {
  id: 'bank-ledger',
  title: l('Livro-razão bancário', 'Bank ledger'),
  company: 'Meridian Bank',
  summary: l('Dinheiro some quando uma transferência falha no meio. Torne as operações atômicas.', 'Money disappears when a transfer fails halfway. Make the operations atomic.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Incidente.** Uma transferência para uma conta inexistente debita a origem. Falha não pode mudar nenhum saldo; o valor deve ser positivo e coberto pelo saldo.', '**Incident.** A transfer to a missing account debits the source. A failure must change no balance; the amount must be positive and covered.'),
    extend: l('**Pedido.** `batch([[de, para, valor], ...])` aplica tudo ou nada e devolve `true` ou `false`.', '**Request.** `batch([[from, to, amount], ...])` applies all or nothing and returns `true` or `false`.'),
    twist: l('**Mudança.** `transfer(de, para, valor, chave)`: uma chave já aplicada com sucesso não transfere de novo.', '**Change.** `transfer(from, to, amount, key)`: a key already applied successfully does not transfer again.'),
  },
  files: {
    'README.md': '# Meridian · ledger\n\n`open`, `balance` and `transfer`. A transfer that fails throws.\n',
    'src/ledger.ts': `export class Ledger {
  private readonly accounts = new Map<string, number>();

  open(id: string, balance: number): void { this.accounts.set(id, balance); }
  balance(id: string): number | undefined { return this.accounts.get(id); }

  transfer(from: string, to: string, amount: number): void {
    this.accounts.set(from, this.accounts.get(from)! - amount);
    if (!this.accounts.has(to)) throw new Error('Unknown account');
    this.accounts.set(to, this.accounts.get(to)! + amount);
  }
}
`,
    'tests/ledger.test.ts': `import { Ledger } from '../src/ledger';

const setup = () => {
  const ledger = new Ledger();
  ledger.open('a', 100);
  ledger.open('b', 0);
  return ledger;
};

test('moves money', () => {
  const ledger = setup();
  ledger.transfer('a', 'b', 40);
  expect([ledger.balance('a'), ledger.balance('b')]).toEqual([60, 40]);
});

test('an unknown account changes nothing', () => {
  const ledger = setup();
  expect(() => ledger.transfer('a', 'zz', 40)).toThrow();
  expect(ledger.balance('a')).toBe(100);
});

test('refuses to overdraw', () => {
  const ledger = setup();
  expect(() => ledger.transfer('a', 'b', 500)).toThrow();
  expect(ledger.balance('a')).toBe(100);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Ledger } from '../src/ledger';

test('a batch is all or nothing', () => {
  const ledger = new Ledger();
  ledger.open('a', 100);
  ledger.open('b', 0);
  expect(ledger.batch([['a', 'b', 80], ['a', 'b', 80]])).toBe(false);
  expect(ledger.balance('a')).toBe(100);
  expect(ledger.batch([['a', 'b', 80], ['b', 'a', 30]])).toBe(true);
  expect(ledger.balance('a')).toBe(50);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Ledger } from '../src/ledger';

test('a repeated key transfers once', () => {
  const ledger = new Ledger();
  ledger.open('a', 100);
  ledger.open('b', 0);
  ledger.transfer('a', 'b', 10, 'k1');
  ledger.transfer('a', 'b', 10, 'k1');
  expect(ledger.balance('b')).toBe(10);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Ledger } from '../src/ledger';

const setup = () => {
  const ledger = new Ledger();
  ledger.open('a', 100);
  ledger.open('b', 0);
  return ledger;
};
test('zero and negative amounts are refused', () => {
  const ledger = setup();
  expect(() => ledger.transfer('a', 'b', 0)).toThrow();
  expect(() => ledger.transfer('a', 'b', -5)).toThrow();
});
test('a failed key can be tried again', () => {
  const ledger = setup();
  expect(() => ledger.transfer('b', 'a', 10, 'k')).toThrow();
  ledger.transfer('a', 'b', 20);
  ledger.transfer('b', 'a', 10, 'k');
  expect(ledger.balance('b')).toBe(10);
});
`,
  },
  reference: {
    'src/ledger.ts': `export class Ledger {
  private accounts = new Map<string, number>();
  private readonly applied = new Set<string>();

  open(id: string, balance: number): void { this.accounts.set(id, balance); }
  balance(id: string): number | undefined { return this.accounts.get(id); }

  transfer(from: string, to: string, amount: number, key?: string): void {
    if (key && this.applied.has(key)) return;
    const source = this.accounts.get(from);
    if (source === undefined || !this.accounts.has(to)) throw new Error('Unknown account');
    if (amount <= 0 || amount > source) throw new Error('Invalid amount');
    this.accounts.set(from, source - amount);
    this.accounts.set(to, this.accounts.get(to)! + amount);
    if (key) this.applied.add(key);
  }

  batch(transfers: [string, string, number][]): boolean {
    const before = new Map(this.accounts);
    try {
      for (const [from, to, amount] of transfers) this.transfer(from, to, amount);
      return true;
    } catch {
      this.accounts = before;
      return false;
    }
  }
}
`,
  },
  questions: {
    orientation: l('De que garantias ACID um livro-razão não pode abrir mão?', 'Which ACID guarantees can a ledger not give up?'),
    fix: l('Por que validar antes de escrever resolve aqui, e o que muda num banco de verdade?', 'Why does validating before writing work here, and what changes with a real database?'),
    extend: l('Como você desfaz um lote? Qual o custo dessa abordagem com milhões de contas?', 'How do you undo a batch? What does that approach cost with millions of accounts?'),
    twist: l('Onde guardar as chaves de idempotência e por quanto tempo?', 'Where would you keep idempotency keys, and for how long?'),
    debrief,
  },
};

export const orderSaga: ProjectScenario = {
  id: 'order-saga',
  title: l('Saga de pedidos', 'Order saga'),
  company: 'Lumen Shop',
  summary: l('Quando o envio falha, os estornos saem na ordem errada. Conserte o orquestrador.', 'When shipping fails the refunds run in the wrong order. Repair the orchestrator.'),
  difficulty: 'Medium',
  minutes,
  tickets: {
    fix: l('**Bug.** Compense **apenas os passos concluídos**, na ordem inversa. O passo que falhou não é compensado.', '**Bug.** Compensate **only completed steps**, in reverse order. The failed step is not compensated.'),
    extend: l('**Pedido.** Uma compensação que falha é tentada até 3 vezes. As que não passarem entram em `stuck` e as demais continuam.', '**Request.** A failing compensation is tried up to 3 times. Those that never pass go into `stuck` and the others still run.'),
    twist: l('**Mudança.** `runSaga(steps, completed)`: passos já em `completed` (antes de uma queda) não são executados de novo, mas são compensados se algo falhar depois.', '**Change.** `runSaga(steps, completed)`: steps already in `completed` (before a crash) are not run again, but are compensated if something fails later.'),
  },
  files: {
    'README.md': '# Lumen · order saga\n\n`runSaga(steps)` runs each `action` in order and compensates when one fails.\n',
    'src/saga.ts': `export interface Step { name: string; action: () => Promise<void>; compensate: () => Promise<void> }
export interface SagaResult { ok: boolean; failedAt?: string }

export async function runSaga(steps: Step[]): Promise<SagaResult> {
  const started: Step[] = [];
  for (const step of steps) {
    started.push(step);
    try {
      await step.action();
    } catch {
      for (const item of started) await item.compensate();
      return { ok: false, failedAt: step.name };
    }
  }
  return { ok: true };
}
`,
    'tests/saga.test.ts': `import { runSaga } from '../src/saga';

const build = (log: string[], failing?: string) => ['order', 'pay', 'ship'].map((name) => ({
  name,
  action: async () => { if (name === failing) throw new Error(name); log.push(name); },
  compensate: async () => { log.push('undo ' + name); },
}));

test('runs every step', async () => {
  const log: string[] = [];
  expect((await runSaga(build(log))).ok).toBe(true);
  expect(log).toEqual(['order', 'pay', 'ship']);
});

test('reports where it failed', async () => {
  expect((await runSaga(build([], 'pay'))).failedAt).toBe('pay');
});

test('compensates completed steps backwards', async () => {
  const log: string[] = [];
  await runSaga(build(log, 'ship'));
  expect(log).toEqual(['order', 'pay', 'undo pay', 'undo order']);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { runSaga } from '../src/saga';

const step = (name: string, failures: number, log: string[]) => ({
  name,
  action: async () => {},
  compensate: async () => { if (failures-- > 0) throw new Error('busy'); log.push(name); },
});
const boom = { name: 'boom', action: async () => { throw new Error('x'); }, compensate: async () => {} };

test('retries a compensation and reports the stuck ones', async () => {
  const log: string[] = [];
  const result = await runSaga([step('a', 2, log), step('b', 99, log), boom]);
  expect(log).toEqual(['a']);
  expect(result.stuck).toEqual(['b']);
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { runSaga } from '../src/saga';

test('resumes without repeating work', async () => {
  const log: string[] = [];
  const step = (name: string, fail = false) => ({
    name,
    action: async () => { if (fail) throw new Error(name); log.push(name); },
    compensate: async () => { log.push('undo ' + name); },
  });
  await runSaga([step('order'), step('pay'), step('ship', true)], ['order']);
  expect(log).toEqual(['pay', 'undo pay', 'undo order']);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { runSaga } from '../src/saga';

test('failing first step compensates nothing', async () => {
  const log: string[] = [];
  const result = await runSaga([{ name: 'a', action: async () => { throw new Error('a'); }, compensate: async () => { log.push('undo'); } }]);
  expect(log).toEqual([]);
  expect(result.ok).toBe(false);
});
test('a resumed saga does not repeat what was done', async () => {
  let runs = 0;
  const result = await runSaga([{ name: 'a', action: async () => { runs++; }, compensate: async () => {} }], ['a']);
  expect(runs).toBe(0);
  expect(result.ok).toBe(true);
});
`,
  },
  reference: {
    'src/saga.ts': `export interface Step { name: string; action: () => Promise<void>; compensate: () => Promise<void> }
export interface SagaResult { ok: boolean; failedAt?: string; stuck?: string[] }

const ATTEMPTS = 3;

export async function runSaga(steps: Step[], completed: string[] = []): Promise<SagaResult> {
  const done: Step[] = [];
  for (const step of steps) {
    if (!completed.includes(step.name)) {
      try {
        await step.action();
      } catch {
        return { ok: false, failedAt: step.name, stuck: await undo(done) };
      }
    }
    done.push(step);
  }
  return { ok: true };
}

async function undo(done: Step[]): Promise<string[]> {
  const stuck: string[] = [];
  for (const step of [...done].reverse()) {
    let passed = false;
    for (let attempt = 0; attempt < ATTEMPTS && !passed; attempt++) passed = await step.compensate().then(() => true, () => false);
    if (!passed) stuck.push(step.name);
  }
  return stuck;
}
`,
  },
  questions: {
    orientation: l('Orquestração ou coreografia: o que este código é, e por quê?', 'Orchestration or choreography: what is this code, and why?'),
    fix: l('Por que o passo que falhou não é compensado? E se ele tiver efeito parcial?', 'Why is the failed step not compensated? What if it had a partial effect?'),
    extend: l('O que fazer com o que ficou em `stuck`?', 'What should happen to what ended up `stuck`?'),
    twist: l('Onde persistir o estado da saga para retomar com segurança?', 'Where would you persist the saga state to resume safely?'),
    debrief,
  },
};

export const stranglerFacade: ProjectScenario = {
  id: 'strangler-facade',
  title: l('Fachada strangler', 'Strangler facade'),
  company: 'Cedar Logistics',
  summary: l('A migração está desviando rotas que ainda não foram migradas. Corrija e prepare o canary.', 'The migration is diverting routes that were never migrated. Fix it and prepare the canary.'),
  difficulty: 'Easy',
  minutes,
  tickets: {
    fix: l('**Bug.** Migrar `/user` não pode capturar `/users-report`. Um prefixo casa o caminho exato ou seguido de `/`.', '**Bug.** Migrating `/user` must not capture `/users-report`. A prefix matches the exact path or the path followed by `/`.'),
    extend: l('**Pedido.** `migrate(prefixo, percentual = 100)` e `handle(caminho, userId = 0)`: vai para o novo quando `userId % 100 < percentual`.', '**Request.** `migrate(prefix, percent = 100)` and `handle(path, userId = 0)`: it goes to the new service when `userId % 100 < percent`.'),
    twist: l('**Mudança.** Se o novo serviço lançar erro, responda com o legado. Após 3 falhas seguidas num prefixo, ele volta de vez para o legado.', '**Change.** If the new service throws, answer with the legacy one. After 3 failures in a row on a prefix, it goes back to legacy for good.'),
  },
  files: {
    'README.md': '# Cedar · facade\n\n`new Facade(legacy, modern)`, `migrate(prefix)` and `handle(path)`.\n',
    'src/facade.ts': `export type Service = (path: string) => string;

export class Facade {
  private readonly prefixes: string[] = [];

  constructor(private readonly legacy: Service, private readonly modern: Service) {}

  migrate(prefix: string): void { this.prefixes.push(prefix); }

  handle(path: string): string {
    return this.prefixes.some((prefix) => path.startsWith(prefix)) ? this.modern(path) : this.legacy(path);
  }
}
`,
    'tests/facade.test.ts': `import { Facade } from '../src/facade';

const setup = () => new Facade((path) => 'legacy ' + path, (path) => 'new ' + path);

test('sends everything to legacy at first', () => {
  expect(setup().handle('/user/1')).toBe('legacy /user/1');
});

test('diverts a migrated prefix', () => {
  const facade = setup();
  facade.migrate('/user');
  expect(facade.handle('/user/1')).toBe('new /user/1');
});

test('does not capture a longer word', () => {
  const facade = setup();
  facade.migrate('/user');
  expect(facade.handle('/users-report')).toBe('legacy /users-report');
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { Facade } from '../src/facade';

test('canary by user', () => {
  const facade = new Facade(() => 'legacy', () => 'new');
  facade.migrate('/a', 10);
  expect(facade.handle('/a', 109)).toBe('new');
  expect(facade.handle('/a', 110)).toBe('legacy');
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { Facade } from '../src/facade';

test('falls back and then gives up on the new service', () => {
  let calls = 0;
  const facade = new Facade(() => 'legacy', () => { calls++; throw new Error('down'); });
  facade.migrate('/a');
  for (let i = 0; i < 5; i++) expect(facade.handle('/a')).toBe('legacy');
  expect(calls).toBe(3);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { Facade } from '../src/facade';

test('a success resets the failure count', () => {
  const outcomes = [false, false, true, false, false, true];
  let calls = 0;
  const facade = new Facade(() => 'legacy', () => { if (!outcomes[calls++]) throw new Error('x'); return 'new'; });
  facade.migrate('/a');
  const replies = outcomes.map(() => facade.handle('/a'));
  expect(replies).toEqual(['legacy', 'legacy', 'new', 'legacy', 'legacy', 'new']);
});
test('zero percent keeps everyone on legacy', () => {
  const facade = new Facade(() => 'legacy', () => 'new');
  facade.migrate('/a', 0);
  expect(facade.handle('/a/b', 0)).toBe('legacy');
});
`,
  },
  reference: {
    'src/facade.ts': `export type Service = (path: string) => string;

const LIMIT = 3;

export class Facade {
  private readonly routes: { prefix: string; percent: number; failures: number }[] = [];

  constructor(private readonly legacy: Service, private readonly modern: Service) {}

  migrate(prefix: string, percent = 100): void { this.routes.push({ prefix, percent, failures: 0 }); }

  handle(path: string, userId = 0): string {
    const route = this.routes.find((item) => path === item.prefix || path.startsWith(item.prefix + '/'));
    if (!route || route.failures >= LIMIT || userId % 100 >= route.percent) return this.legacy(path);
    try {
      const reply = this.modern(path);
      route.failures = 0;
      return reply;
    } catch {
      route.failures++;
      return this.legacy(path);
    }
  }
}
`,
  },
  questions: {
    orientation: l('Por que colocar uma fachada antes de extrair o primeiro serviço?', 'Why put a facade in place before extracting the first service?'),
    fix: l('Que outros casos de borda o casamento de prefixo tem?', 'What other edge cases does prefix matching have?'),
    extend: l('Por que decidir o canary pelo usuário e não por sorteio a cada chamada?', 'Why decide the canary by user rather than at random on each call?'),
    twist: l('Cair de volta no legado é seguro para escritas? O que pode duplicar?', 'Is falling back safe for writes? What could be duplicated?'),
    debrief,
  },
};
