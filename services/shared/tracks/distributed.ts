import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const distributed: TrackModule = {
  id: 'distributed-transactions',
  level: 'senior',
  title: t('Transações distribuídas em microsserviços', 'Distributed transactions in microservices'),
  summary: t('Manter vários serviços coerentes sem um BEGIN que abranja todos.', 'Keeping several services coherent without one BEGIN that covers them all.'),
  lessons: [
    lesson('orchestration-choreography', t('Orquestração e coreografia', 'Orchestration and choreography'), t(
      `Um fluxo (pedido → pagamento → estoque → envio) atravessa vários serviços. Há duas formas de coordenar.

## Orquestração
Um **orquestrador** manda cada passo e decide o próximo (Temporal, AWS Step Functions).
- Fluxo visível num lugar, fácil de acompanhar e compensar.
- O orquestrador é mais um componente e pode concentrar regra demais.

## Coreografia
Cada serviço **reage a eventos** e publica outros. Não há chefe.
- Baixo acoplamento, fácil adicionar consumidores.
- O fluxo fica espalhado; difícil depurar e evitar ciclos.

## Regra prática
Poucos passos e sem compensação complexa: coreografia. Muitos passos, ramificações e prazos: orquestração.

## Outbox
Gravar no banco e publicar o evento não é atômico. Grave o evento numa tabela **outbox** na mesma transação e um publicador o envia depois. Consumidores precisam ser **idempotentes**.`,
      `A flow (order → payment → stock → shipping) crosses several services. There are two ways to coordinate it.

## Orchestration
An **orchestrator** commands each step and decides the next (Temporal, AWS Step Functions).
- The flow is visible in one place, easy to follow and compensate.
- The orchestrator is one more component and can hoard logic.

## Choreography
Each service **reacts to events** and publishes others. Nobody is in charge.
- Loose coupling, easy to add consumers.
- The flow is scattered; hard to debug and to avoid cycles.

## Rule of thumb
Few steps and simple compensation: choreography. Many steps, branches and deadlines: orchestration.

## Outbox
Writing to the database and publishing the event is not atomic. Write the event to an **outbox** table in the same transaction and let a publisher send it. Consumers must be **idempotent**.`), [
      ask(t('Na coreografia, quem decide o próximo passo?', 'In choreography, who decides the next step?'),
        t('Cada serviço, ao reagir a um evento', 'Each service, reacting to an event'),
        [t('Um orquestrador central', 'A central orchestrator'), t('O load balancer', 'The load balancer'), t('O banco compartilhado', 'A shared database')],
        t('Não há coordenador.', 'There is no coordinator.')),
      ask(t('Que problema o padrão outbox resolve?', 'What problem does the outbox pattern solve?'),
        t('Gravar o dado e publicar o evento sem perder um deles', 'Storing the data and publishing the event without losing either'),
        [t('Escalar leituras', 'Scaling reads'), t('Criptografar eventos', 'Encrypting events'), t('Ordenar requisições HTTP', 'Ordering HTTP requests')],
        t('O evento entra na mesma transação local.', 'The event joins the same local transaction.')),
      ask(t('Por que consumidores precisam ser idempotentes?', 'Why must consumers be idempotent?'),
        t('A entrega costuma ser "pelo menos uma vez"', 'Delivery is usually "at least once"'),
        [t('Eventos nunca se repetem', 'Events never repeat'), t('Para usar REST', 'To use REST'), t('Para evitar TLS', 'To avoid TLS')],
        t('Mensagens repetidas não podem cobrar duas vezes.', 'A repeated message must not charge twice.')),
    ]),
    lesson('saga', t('Padrão Saga', 'The saga pattern'), t(
      `O **2PC** (commit em duas fases) bloqueia todos os participantes e não escala entre serviços. A **saga** troca uma transação global por uma **sequência de transações locais**, cada uma com uma **compensação**.

\`\`\`
criar pedido → cobrar → reservar estoque → agendar envio
cancelar     ← estornar ← liberar estoque ← (falhou)
\`\`\`

Se um passo falha, executam-se as compensações dos passos concluídos **na ordem inversa**.

## Cuidados
- Não há isolamento: outros enxergam estados intermediários. Use status como \`PENDING\`.
- Compensação é uma **ação de negócio** (estorno), não um rollback; precisa ser idempotente e repetida até funcionar.
- Coloque o passo irreversível (enviar e-mail, despachar) **por último** (passo pivô).
- Persista o estado da saga para retomar após uma queda.`,
      `**2PC** (two-phase commit) blocks every participant and does not scale across services. A **saga** replaces one global transaction with a **sequence of local transactions**, each with a **compensation**.

\`\`\`
create order → charge → reserve stock → schedule shipping
cancel       ← refund ← release stock ← (failed)
\`\`\`

When a step fails, the compensations of the completed steps run **in reverse order**.

## Watch out
- There is no isolation: others see intermediate states. Use a status such as \`PENDING\`.
- A compensation is a **business action** (a refund), not a rollback; it must be idempotent and retried until it works.
- Put the irreversible step (send e-mail, ship) **last** (the pivot step).
- Persist the saga state so it can resume after a crash.`), [
      ask(t('O que acontece quando o 3º passo de uma saga falha?', 'What happens when step 3 of a saga fails?'),
        t('Compensam-se os passos 2 e 1, nessa ordem', 'Steps 2 and then 1 are compensated'),
        [t('O banco faz rollback global', 'The database rolls back globally'), t('Compensam-se 1 e depois 2', 'Step 1 then 2 are compensated'), t('Nada é desfeito', 'Nothing is undone')],
        t('Ordem inversa da execução.', 'Reverse order of execution.')),
      ask(t('Por que evitar 2PC entre microsserviços?', 'Why avoid 2PC between microservices?'),
        t('Mantém locks e depende de todos estarem disponíveis', 'It holds locks and depends on everyone being up'),
        [t('Ele não garante atomicidade', 'It gives no atomicity'), t('Só funciona com UDP', 'It only works over UDP'), t('Exige event sourcing', 'It requires event sourcing')],
        t('A disponibilidade cai com cada participante.', 'Availability drops with every participant.')),
      ask(t('Onde colocar o passo que não pode ser desfeito?', 'Where does the step that cannot be undone go?'),
        t('No final', 'At the end'), [t('No começo', 'At the start'), t('Em paralelo com o primeiro', 'In parallel with the first'), t('Fora da saga, antes dela', 'Outside the saga, before it')],
        t('Assim nada depois dele pode falhar e exigir desfazê-lo.', 'Then nothing after it can fail and require undoing it.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'saga-log', title: t('Log da saga', 'The saga log'),
      prompt: t('`steps` é a lista de passos e `failing` o nome do passo que falha (ou `null`). Devolva o log: cada passo concluído como `"nome"`, a falha como `"fail:nome"` e as compensações como `"undo:nome"`, em ordem inversa.', '`steps` is the list of steps and `failing` the name of the one that fails (or `null`). Return the log: each completed step as `"name"`, the failure as `"fail:name"` and the compensations as `"undo:name"`, in reverse order.'),
      functionName: 'runSaga', params: 'steps: string[], failing: string | null', returns: 'string[]',
      cases: [{ args: [['order', 'pay', 'stock'], null], expected: ['order', 'pay', 'stock'] }, { args: [['order', 'pay', 'stock'], 'stock'], expected: ['order', 'pay', 'fail:stock', 'undo:pay', 'undo:order'] }, { args: [['order', 'pay'], 'order'], expected: ['fail:order'] }, { args: [[], null], expected: [] }, { args: [['a', 'b', 'c'], 'b'], expected: ['a', 'fail:b', 'undo:a'] }],
      solution: `function runSaga(steps, failing) {
  const log = [];
  const done = [];
  for (const step of steps) {
    if (step === failing) {
      log.push('fail:' + step);
      for (const previous of done.reverse()) log.push('undo:' + previous);
      break;
    }
    log.push(step);
    done.push(step);
  }
  return log;
}`,
    }),
    challenge({
      id: 'idempotent-consumer', title: t('Consumidor idempotente', 'Idempotent consumer'),
      prompt: t('Cada evento é `[id, conta, valor]`, e a fila pode entregar o mesmo `id` várias vezes. Aplique cada `id` uma única vez e devolva o saldo por conta.', 'Each event is `[id, account, amount]`, and the queue may deliver the same `id` more than once. Apply each `id` only once and return the balance per account.'),
      functionName: 'consume', params: 'events: [string, string, number][]', returns: 'Record<string, number>',
      cases: [{ args: [[['1', 'a', 10], ['1', 'a', 10]]], expected: { a: 10 } }, { args: [[['1', 'a', 10], ['2', 'a', 5], ['3', 'b', 1]]], expected: { a: 15, b: 1 } }, { args: [[]], expected: {} }, { args: [[['1', 'a', 10], ['2', 'a', -4], ['1', 'a', 10], ['2', 'a', -4]]], expected: { a: 6 } }],
      solution: `function consume(events) {
  const seen = new Set();
  const balances = {};
  for (const [id, account, amount] of events) {
    if (seen.has(id)) continue;
    seen.add(id);
    balances[account] = (balances[account] || 0) + amount;
  }
  return balances;
}`,
    }),
  ],
  projects: ['order-saga'],
  designProblems: ['order-saga', 'dual-write', 'event-driven-commerce', 'cqrs-orders'],
};
