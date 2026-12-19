import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const transactions: TrackModule = {
  id: 'transactions-acid',
  level: 'junior',
  title: t('Transações e ACID', 'Transactions and ACID'),
  summary: t('Como o banco garante que o dinheiro não some quando algo falha no meio.', 'How the database keeps money from vanishing when something fails halfway.'),
  lessons: [
    lesson('relational-transactions', t('Transações em bancos relacionais', 'Transactions in relational databases'), t(
      `Uma **transação** é um grupo de operações tratado como **uma unidade**: ou tudo vale, ou nada vale.

\`\`\`sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
\`\`\`

Sem transação, uma queda entre os dois comandos faria 100 desaparecer.

## Por dentro
- **Write-Ahead Log (WAL)**: a mudança é escrita no log antes das páginas; após uma queda, o banco refaz ou desfaz.
- **Locks** e **MVCC** (várias versões da linha) controlam quem vê o quê.

## Boas práticas
- Mantenha transações **curtas**.
- Nunca chame uma API externa ou espere o usuário com a transação aberta.
- Trate erros de **serialização e deadlock** tentando de novo.`,
      `A **transaction** is a group of operations treated as **one unit**: all of it counts or none of it.

\`\`\`sql
BEGIN;
UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;
COMMIT;
\`\`\`

Without one, a crash between the two statements would make 100 disappear.

## Inside
- **Write-Ahead Log (WAL)**: the change is logged before the pages are written; after a crash the database redoes or undoes it.
- **Locks** and **MVCC** (several row versions) control who sees what.

## Good practice
- Keep transactions **short**.
- Never call an external API or wait for the user with one open.
- Handle **serialisation and deadlock** errors by retrying.`), [
      ask(t('Para que serve uma transação?', 'What is a transaction for?'),
        t('Aplicar várias operações como uma unidade', 'Applying several operations as one unit'),
        [t('Acelerar consultas', 'Speeding up queries'), t('Criar índices', 'Creating indexes'), t('Replicar o banco', 'Replicating the database')],
        t('Tudo ou nada.', 'All or nothing.')),
      ask(t('O que é o WAL?', 'What is the WAL?'),
        t('Um log escrito antes dos dados, usado na recuperação', 'A log written before the data, used for recovery'),
        [t('Um tipo de índice', 'A kind of index'), t('Um cache de leitura', 'A read cache'), t('Um protocolo de rede', 'A network protocol')],
        t('Ele é o que torna o commit durável.', 'It is what makes a commit durable.')),
      ask(t('Por que não chamar um gateway de pagamento dentro da transação?', 'Why not call a payment gateway inside a transaction?'),
        t('A transação fica longa, segurando locks e conexão', 'The transaction stays long, holding locks and a connection'),
        [t('O SQL proíbe funções', 'SQL forbids functions'), t('O pagamento vira síncrono', 'The payment becomes synchronous'), t('O WAL é desligado', 'The WAL is turned off')],
        t('E o rollback não desfaz a chamada externa.', 'And a rollback does not undo the external call.')),
    ]),
    lesson('acid', t('Atomicidade, consistência, isolamento e durabilidade', 'Atomicity, consistency, isolation and durability'), t(
      `## Atomicidade
Tudo ou nada. Uma falha no meio desfaz o que já foi feito.

## Consistência
A transação leva o banco de um estado **válido** a outro, respeitando restrições (chave estrangeira, \`CHECK\`, unicidade) e regras da aplicação.

## Isolamento
Transações simultâneas não devem atrapalhar umas às outras. O grau é configurável: mais isolamento, menos concorrência.

## Durabilidade
Depois do commit, o dado sobrevive a uma queda (log em disco, réplicas).

## ACID não é CAP
O **C** do ACID é sobre regras do banco; o **C** do CAP é sobre todas as réplicas enxergarem o mesmo valor. Bancos distribuídos costumam relaxar garantias (**BASE**: disponível e eventualmente consistente).`,
      `## Atomicity
All or nothing. A failure halfway undoes what was done.

## Consistency
A transaction takes the database from one **valid** state to another, respecting constraints (foreign keys, \`CHECK\`, uniqueness) and application rules.

## Isolation
Concurrent transactions should not disturb each other. The degree is configurable: more isolation, less concurrency.

## Durability
After commit the data survives a crash (log on disk, replicas).

## ACID is not CAP
The **C** in ACID is about database rules; the **C** in CAP is about every replica seeing the same value. Distributed stores often relax guarantees (**BASE**: available and eventually consistent).`), [
      ask(t('Uma queda após o commit não perde o dado. Qual propriedade?', 'A crash after commit loses nothing. Which property?'),
        t('Durabilidade', 'Durability'), [t('Atomicidade', 'Atomicity'), t('Isolamento', 'Isolation'), t('Consistência', 'Consistency')],
        t('O log em disco garante a recuperação.', 'The log on disk allows recovery.')),
      ask(t('Uma restrição CHECK impede saldo negativo. Isso é…', 'A CHECK constraint forbids a negative balance. That is…'),
        t('Consistência', 'Consistency'), [t('Durabilidade', 'Durability'), t('Isolamento', 'Isolation'), t('Elasticidade', 'Elasticity')],
        t('O estado inválido nunca é confirmado.', 'The invalid state is never committed.')),
      ask(t('A queda no meio da transferência desfaz o débito. Isso é…', 'A crash mid transfer undoes the debit. That is…'),
        t('Atomicidade', 'Atomicity'), [t('Durabilidade', 'Durability'), t('Consistência eventual', 'Eventual consistency'), t('Isolamento', 'Isolation')],
        t('Tudo ou nada.', 'All or nothing.')),
    ]),
    lesson('commit-rollback', t('Commit, rollback e autocommit', 'Commit, rollback and autocommit'), t(
      `- **COMMIT** confirma e torna as mudanças visíveis e duráveis.
- **ROLLBACK** descarta tudo desde o início.
- **SAVEPOINT** marca um ponto para desfazer só uma parte.

## Autocommit
Ligado por padrão em muitos clientes: **cada comando é uma transação própria**. Um \`DELETE\` sem \`WHERE\` é confirmado na hora. Para agrupar, abra com \`BEGIN\`.

## No código
\`\`\`
await client.query('BEGIN');
try {
  await debit(); await credit();
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
}
\`\`\`

Use **a mesma conexão** em todos os passos: com um pool, cada \`query\` solta pode ir para uma conexão diferente.`,
      `- **COMMIT** confirms and makes the changes visible and durable.
- **ROLLBACK** discards everything since the start.
- **SAVEPOINT** marks a point to undo only part.

## Autocommit
On by default in many clients: **each statement is its own transaction**. A \`DELETE\` without \`WHERE\` is committed at once. To group, open with \`BEGIN\`.

## In code
\`\`\`
await client.query('BEGIN');
try {
  await debit(); await credit();
  await client.query('COMMIT');
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
}
\`\`\`

Use **the same connection** for every step: with a pool, loose queries may land on different connections.`), [
      ask(t('Com autocommit ligado, um UPDATE solto…', 'With autocommit on, a lone UPDATE…'),
        t('É confirmado imediatamente', 'Is committed immediately'),
        [t('Espera o COMMIT', 'Waits for COMMIT'), t('É desfeito ao fechar', 'Is undone on close'), t('Vira um SAVEPOINT', 'Becomes a SAVEPOINT')],
        t('Cada comando é sua própria transação.', 'Each statement is its own transaction.')),
      ask(t('O que o SAVEPOINT permite?', 'What does a SAVEPOINT allow?'),
        t('Desfazer parte da transação', 'Undoing part of the transaction'),
        [t('Confirmar parte para os outros', 'Committing part for others to see'), t('Criar um backup', 'Creating a backup'), t('Mudar o isolamento', 'Changing the isolation')],
        t('Nada fica visível antes do COMMIT.', 'Nothing is visible before COMMIT.')),
      ask(t('Por que usar a mesma conexão do pool na transação?', 'Why keep the same pooled connection for a transaction?'),
        t('A transação pertence à conexão', 'A transaction belongs to the connection'),
        [t('Para economizar RAM', 'To save RAM'), t('Porque o pool só tem uma', 'Because the pool has only one'), t('Para evitar TLS', 'To avoid TLS')],
        t('BEGIN em uma e UPDATE em outra não formam uma transação.', 'BEGIN on one and UPDATE on another is not one transaction.')),
    ]),
    lesson('isolation-levels', t('Níveis de isolamento', 'Transaction isolation levels'), t(
      `## Anomalias
- **Leitura suja**: ler o que outro ainda não confirmou.
- **Leitura não repetível**: a mesma linha muda entre duas leituras.
- **Leitura fantasma**: aparecem linhas novas numa mesma consulta.
- **Lost update / write skew**: duas transações decidem sobre um estado que já mudou.

## Níveis do padrão
- **Read Uncommitted**: permite tudo.
- **Read Committed**: sem leitura suja (padrão do PostgreSQL).
- **Repeatable Read**: a transação vê um retrato estável (padrão do MySQL/InnoDB).
- **Serializable**: como se rodassem uma de cada vez; pode abortar e pedir retentativa.

## Ferramentas
- \`SELECT ... FOR UPDATE\` trava a linha (**lock pessimista**).
- Coluna de versão e \`UPDATE ... WHERE version = 3\` (**lock otimista**).
- Atualização atômica: \`SET stock = stock - 1 WHERE stock > 0\`.`,
      `## Anomalies
- **Dirty read**: reading what another has not committed.
- **Non-repeatable read**: the same row changes between two reads.
- **Phantom read**: new rows appear for the same query.
- **Lost update / write skew**: two transactions decide on a state that already changed.

## Standard levels
- **Read Uncommitted**: allows everything.
- **Read Committed**: no dirty reads (PostgreSQL default).
- **Repeatable Read**: the transaction sees a stable snapshot (MySQL/InnoDB default).
- **Serializable**: as if one at a time; may abort and ask for a retry.

## Tools
- \`SELECT ... FOR UPDATE\` locks the row (**pessimistic**).
- A version column and \`UPDATE ... WHERE version = 3\` (**optimistic**).
- Atomic update: \`SET stock = stock - 1 WHERE stock > 0\`.`), [
      ask(t('Ler um dado não confirmado é…', 'Reading uncommitted data is…'),
        t('Leitura suja', 'A dirty read'), [t('Leitura fantasma', 'A phantom read'), t('Write skew', 'Write skew'), t('Deadlock', 'A deadlock')],
        t('Só Read Uncommitted permite.', 'Only Read Uncommitted allows it.')),
      ask(t('Qual o isolamento padrão do PostgreSQL?', 'What is the PostgreSQL default isolation?'),
        t('Read Committed', 'Read Committed'), [t('Serializable', 'Serializable'), t('Repeatable Read', 'Repeatable Read'), t('Read Uncommitted', 'Read Uncommitted')],
        t('Cada comando vê o que foi confirmado antes dele.', 'Each statement sees what was committed before it.')),
      ask(t('Qual evita vender o último ingresso duas vezes?', 'What prevents selling the last ticket twice?'),
        t('UPDATE atômico com condição (stock > 0)', 'An atomic conditional UPDATE (stock > 0)'),
        [t('Ler o estoque e gravar depois', 'Read the stock, then write'), t('Read Uncommitted', 'Read Uncommitted'), t('Autocommit desligado sem lock', 'Autocommit off with no lock')],
        t('Ler e depois gravar abre uma corrida.', 'Read then write opens a race.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'atomic-transfer', title: t('Transferências atômicas', 'Atomic transfers'),
      prompt: t('Receba saldos e uma lista de transações. Cada transação é uma lista de movimentos `[conta, valor]`. Aplique a transação **inteira** só se todas as contas existirem e nenhum saldo ficar negativo ao final dela; senão, ignore-a. Devolva os saldos.', 'Take balances and a list of transactions. Each transaction is a list of `[account, amount]` movements. Apply a transaction **entirely** only if every account exists and no balance ends negative; otherwise skip it. Return the balances.'),
      functionName: 'applyTransactions', params: 'balances: Record<string, number>, transactions: [string, number][][]', returns: 'Record<string, number>',
      cases: [
        { args: [{ a: 100, b: 0 }, [[['a', -60], ['b', 60]]]], expected: { a: 40, b: 60 } },
        { args: [{ a: 100, b: 0 }, [[['a', -200], ['b', 200]]]], expected: { a: 100, b: 0 } },
        { args: [{ a: 100 }, [[['a', -10], ['z', 10]]]], expected: { a: 100 } },
        { args: [{ a: 10, b: 10 }, [[['a', -10], ['b', 10]], [['a', -1], ['b', 1]], [['b', -20], ['a', 20]]]], expected: { a: 20, b: 0 } },
        { args: [{ a: 0 }, [[['a', -5], ['a', 8]]]], expected: { a: 3 } },
      ],
      solution: `function applyTransactions(balances, transactions) {
  let current = { ...balances };
  for (const movements of transactions) {
    const draft = { ...current };
    const known = movements.every(([account]) => account in draft);
    if (!known) continue;
    for (const [account, amount] of movements) draft[account] += amount;
    if (Object.values(draft).every((value) => value >= 0)) current = draft;
  }
  return current;
}`,
    }),
    challenge({
      id: 'optimistic-lock', title: t('Lock otimista', 'Optimistic locking'),
      prompt: t('Um registro começa com `value` e versão `1`. Cada escrita é `[versãoLida, novoValor]`: só vale se `versãoLida` for a versão atual, e então a versão sobe. Devolva `[valorFinal, versãoFinal, índicesRejeitados]`.', 'A record starts with `value` and version `1`. Each write is `[versionRead, newValue]`: it counts only when `versionRead` is the current version, which then goes up. Return `[finalValue, finalVersion, rejectedIndices]`.'),
      functionName: 'optimistic', params: 'value: string, writes: [number, string][]', returns: '[string, number, number[]]',
      cases: [
        { args: ['a', [[1, 'b'], [1, 'c']]], expected: ['b', 2, [1]] },
        { args: ['a', [[1, 'b'], [2, 'c']]], expected: ['c', 3, []] },
        { args: ['a', []], expected: ['a', 1, []] },
        { args: ['a', [[2, 'x'], [1, 'y'], [1, 'z']]], expected: ['y', 2, [0, 2]] },
      ],
      solution: `function optimistic(value, writes) {
  let version = 1;
  const rejected = [];
  writes.forEach(([read, next], index) => {
    if (read !== version) rejected.push(index);
    else { value = next; version++; }
  });
  return [value, version, rejected];
}`,
    }),
  ],
  projects: ['bank-ledger'],
  designProblems: ['payment-system', 'ticketmaster', 'password-auth'],
};
