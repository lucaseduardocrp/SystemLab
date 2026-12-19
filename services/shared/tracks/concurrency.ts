import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const concurrency: TrackModule = {
  id: 'processors-concurrency',
  level: 'junior',
  title: t('Processadores, concorrência e paralelismo', 'Processors, concurrency and parallelism'),
  summary: t('O que a CPU faz, como o sistema divide o tempo e como escrever código que não fica parado.', 'What the CPU does, how the system shares time and how to write code that does not sit idle.'),
  lessons: [
    lesson('processor', t('Como um processador funciona', 'How a processor works'), t(
      `A CPU repete o ciclo **buscar → decodificar → executar → escrever**, bilhões de vezes por segundo.

## Peças
- **Registradores**: memória minúscula e mais rápida.
- **ALU**: contas e comparações.
- **Cache L1, L2, L3**: cópias do que foi usado há pouco.
- **Núcleos**: cada um executa instruções de forma independente.

## Hierarquia de memória (ordem de grandeza)
- Registrador: < 1 ns
- Cache L1: ~1 ns
- RAM: ~100 ns
- SSD: ~100 µs
- Rede entre regiões: ~100 ms

Por isso **localidade** importa: percorrer um array em sequência é muito mais rápido que saltar por ponteiros espalhados.

A CPU ainda usa **pipeline** (várias instruções em estágios) e **predição de desvio**; um palpite errado descarta trabalho.`,
      `The CPU repeats the **fetch → decode → execute → write back** cycle billions of times a second.

## Parts
- **Registers**: tiny, fastest storage.
- **ALU**: arithmetic and comparisons.
- **L1, L2, L3 caches**: copies of what was used recently.
- **Cores**: each runs instructions independently.

## Memory hierarchy (order of magnitude)
- Register: < 1 ns
- L1 cache: ~1 ns
- RAM: ~100 ns
- SSD: ~100 µs
- Network across regions: ~100 ms

This is why **locality** matters: walking an array in order is far faster than chasing scattered pointers.

The CPU also **pipelines** (several instructions in stages) and **predicts branches**; a wrong guess throws work away.`), [
      ask(t('O que é mais rápido de acessar?', 'Which is fastest to access?'),
        t('Registrador', 'A register'), [t('RAM', 'RAM'), t('SSD', 'SSD'), t('Cache L3', 'L3 cache')],
        t('Registradores ficam dentro do núcleo.', 'Registers sit inside the core.')),
      ask(t('Por que percorrer um array costuma ser mais rápido que uma lista ligada?', 'Why is walking an array usually faster than a linked list?'),
        t('Os elementos vizinhos já vêm para o cache', 'Neighbouring elements are already brought into cache'),
        [t('O array usa mais núcleos', 'The array uses more cores'), t('A lista não cabe na RAM', 'The list does not fit in RAM'), t('O array evita o sistema operacional', 'The array bypasses the operating system')],
        t('É a localidade espacial.', 'That is spatial locality.')),
      ask(t('Qual é o ciclo básico de uma instrução?', 'What is the basic instruction cycle?'),
        t('Buscar, decodificar, executar', 'Fetch, decode, execute'),
        [t('Compilar, ligar, rodar', 'Compile, link, run'), t('Abrir, ler, fechar', 'Open, read, close'), t('Pedir, esperar, responder', 'Ask, wait, answer')],
        t('Compilar acontece antes, fora da CPU executando o programa.', 'Compiling happens before the program runs.')),
    ]),
    lesson('concurrency-parallelism', t('Concorrência e paralelismo', 'Concurrency and parallelism'), t(
      `- **Concorrência**: lidar com várias tarefas **em andamento**, intercalando. Um cozinheiro cuidando de três panelas.
- **Paralelismo**: executar várias **ao mesmo tempo**. Três cozinheiros.

Um núcleo já permite concorrência; paralelismo exige vários.

## Condição de corrida
Duas tarefas leem e escrevem o mesmo dado e o resultado depende da ordem. \`saldo = saldo + 10\` é ler, somar e escrever: duas threads podem perder uma das somas.

## Proteções
- **Lock / mutex**: um por vez na seção crítica.
- **Semáforo**: no máximo N.
- **Operações atômicas**.
- **Não compartilhar**: mensagens e dados imutáveis.

**Deadlock**: A segura o recurso 1 e espera o 2, B faz o inverso. Evite adquirindo locks sempre na mesma ordem.

**Lei de Amdahl**: a parte sequencial limita o ganho. Com 10% sequencial, nunca passará de 10×.`,
      `- **Concurrency**: dealing with several tasks **in progress**, interleaving. One cook minding three pans.
- **Parallelism**: running several **at the same instant**. Three cooks.

One core already allows concurrency; parallelism needs several.

## Race condition
Two tasks read and write the same data and the result depends on the order. \`balance = balance + 10\` is read, add, write: two threads can lose one of the additions.

## Protections
- **Lock / mutex**: one at a time in the critical section.
- **Semaphore**: at most N.
- **Atomic operations**.
- **Do not share**: messages and immutable data.

**Deadlock**: A holds resource 1 and waits for 2 while B does the opposite. Avoid it by always taking locks in the same order.

**Amdahl's law**: the sequential part caps the gain. With 10% sequential you never pass 10×.`), [
      ask(t('Um único núcleo pode ter…', 'A single core can have…'),
        t('Concorrência, mas não paralelismo', 'Concurrency but not parallelism'),
        [t('Paralelismo, mas não concorrência', 'Parallelism but not concurrency'), t('Os dois', 'Both'), t('Nenhum', 'Neither')],
        t('Ele alterna entre as tarefas.', 'It switches between the tasks.')),
      ask(t('Como evitar deadlock entre dois locks?', 'How do you avoid a deadlock between two locks?'),
        t('Adquiri-los sempre na mesma ordem', 'Always take them in the same order'),
        [t('Criar mais threads', 'Create more threads'), t('Remover o timeout', 'Remove the timeout'), t('Aumentar a CPU', 'Add CPU')],
        t('Sem espera circular não há deadlock.', 'No circular wait, no deadlock.')),
      ask(t('O que é uma condição de corrida?', 'What is a race condition?'),
        t('O resultado depende da ordem de execução sobre dados compartilhados', 'The result depends on execution order over shared data'),
        [t('Duas tarefas com o mesmo nome', 'Two tasks with the same name'), t('Um laço infinito', 'An endless loop'), t('CPU em 100%', 'CPU at 100%')],
        t('Ela aparece de forma intermitente, por isso é difícil de reproduzir.', 'It shows up intermittently, so it is hard to reproduce.')),
    ]),
    lesson('processes-threads', t('Processos e threads', 'Processes and threads'), t(
      `## Processo
Um programa em execução, com **memória própria**, descritores de arquivo e ao menos uma thread. Isolado: se cai, não leva os outros. Conversam por **IPC** (pipes, sockets, filas, memória compartilhada).

## Thread
Uma linha de execução **dentro** do processo. Compartilha o heap; tem pilha e registradores próprios. Criar e trocar é mais barato, mas um erro pode derrubar o processo inteiro e exige sincronização.

## Modelos
- **Uma thread por requisição**: simples, gasta memória com milhares de conexões.
- **Pool de threads**: número limitado reaproveitado.
- **Event loop**: uma thread e E/S não bloqueante (Node.js). Excelente para E/S, ruim para contas pesadas.
- **Green threads / goroutines / virtual threads**: muitas tarefas leves sobre poucas threads do sistema.`,
      `## Process
A running program with its **own memory**, file descriptors and at least one thread. Isolated: if it crashes it does not take others with it. They talk through **IPC** (pipes, sockets, queues, shared memory).

## Thread
A line of execution **inside** a process. It shares the heap; it has its own stack and registers. Cheaper to create and switch, but a bug can take the whole process down and it needs synchronisation.

## Models
- **A thread per request**: simple, costs memory with thousands of connections.
- **Thread pool**: a bounded number, reused.
- **Event loop**: one thread and non-blocking I/O (Node.js). Great for I/O, poor for heavy computation.
- **Green threads / goroutines / virtual threads**: many light tasks on a few system threads.`), [
      ask(t('O que threads do mesmo processo compartilham?', 'What do threads of one process share?'),
        t('A memória heap', 'The heap'), [t('A pilha', 'The stack'), t('Os registradores', 'The registers'), t('Nada', 'Nothing')],
        t('Cada thread tem sua pilha e registradores.', 'Each thread has its stack and registers.')),
      ask(t('Qual vantagem principal de separar em processos?', 'What is the main benefit of separate processes?'),
        t('Isolamento de falhas e de memória', 'Fault and memory isolation'),
        [t('Troca de contexto mais barata', 'Cheaper context switching'), t('Variáveis globais compartilhadas', 'Shared global variables'), t('Menos memória', 'Less memory')],
        t('O preço é comunicar por IPC.', 'The price is talking through IPC.')),
      ask(t('Onde um event loop sofre?', 'Where does an event loop suffer?'),
        t('Com trabalho pesado de CPU, que trava a única thread', 'With heavy CPU work that blocks its only thread'),
        [t('Com muitas conexões ociosas', 'With many idle connections'), t('Com chamadas de rede', 'With network calls'), t('Com JSON pequeno', 'With small JSON')],
        t('Leve contas pesadas para workers.', 'Move heavy computation to workers.')),
    ]),
    lesson('context-switching', t('Troca de contexto', 'Context switching'), t(
      `Quando a CPU passa de uma thread para outra, o sistema **salva os registradores e o contador de programa** de uma e restaura os da outra.

## Quando acontece
- A fatia de tempo acaba (**preempção**).
- A thread bloqueia em E/S ou lock.
- Chega uma interrupção de maior prioridade.

## Custo
Alguns microssegundos diretos, mais o **indireto**: cache e TLB frios. Trocar entre processos custa mais que entre threads, porque muda o espaço de endereçamento.

## Sintoma
Muitas threads prontas para poucos núcleos fazem a máquina gastar tempo trocando em vez de trabalhar. Por isso o tamanho do pool importa:

- **CPU-bound**: perto do número de núcleos.
- **I/O-bound**: maior, proporcional ao tempo de espera sobre o tempo de cálculo.`,
      `When the CPU moves from one thread to another, the system **saves the registers and program counter** of one and restores the other's.

## When it happens
- The time slice ends (**preemption**).
- The thread blocks on I/O or a lock.
- A higher priority interrupt arrives.

## Cost
A few direct microseconds plus the **indirect** one: cold caches and TLB. Switching processes costs more than switching threads, because the address space changes.

## Symptom
Too many runnable threads for too few cores make the machine switch instead of work. That is why pool size matters:

- **CPU-bound**: close to the number of cores.
- **I/O-bound**: larger, proportional to waiting time over computing time.`), [
      ask(t('O que é salvo numa troca de contexto?', 'What is saved on a context switch?'),
        t('Registradores e contador de programa', 'Registers and program counter'),
        [t('O disco inteiro', 'The whole disk'), t('O código fonte', 'The source code'), t('Somente o heap', 'Only the heap')],
        t('É o suficiente para retomar de onde parou.', 'Enough to resume where it stopped.')),
      ask(t('Por que 1000 threads de cálculo em 4 núcleos vão mal?', 'Why do 1000 computing threads on 4 cores do badly?'),
        t('Gastam tempo em trocas de contexto e cache frio', 'They waste time switching with cold caches'),
        [t('O sistema só permite 4 threads', 'The system allows only 4 threads'), t('Threads não fazem contas', 'Threads cannot compute'), t('A rede satura', 'The network saturates')],
        t('Para CPU-bound, pool próximo do número de núcleos.', 'For CPU-bound work keep the pool near the core count.')),
      ask(t('Trocar entre processos é mais caro que entre threads porque…', 'Switching processes costs more than threads because…'),
        t('Muda o espaço de endereçamento', 'The address space changes'),
        [t('Processos não usam registradores', 'Processes use no registers'), t('Threads rodam na GPU', 'Threads run on the GPU'), t('Processos ficam no disco', 'Processes live on disk')],
        t('Mapeamentos de memória em cache são perdidos.', 'Cached memory mappings are lost.')),
    ]),
    lesson('sync-async', t('Programação síncrona e assíncrona', 'Synchronous and asynchronous programming'), t(
      `- **Síncrono**: a chamada só retorna quando termina; o código segue em ordem.
- **Assíncrono**: a chamada inicia o trabalho e o resultado chega depois (callback, promise, \`await\`).

\`\`\`
const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
\`\`\`

Em sequência, o tempo é a **soma**; em paralelo, o da **mais lenta**.

## Cuidados
- \`await\` dentro de laço serializa sem querer.
- \`Promise.all\` falha na primeira rejeição; \`allSettled\` espera todas.
- Disparar milhares de chamadas de uma vez esgota conexões: **limite a concorrência**.

## Entre serviços
**Síncrono** (HTTP, gRPC) acopla disponibilidade. **Assíncrono** (fila, evento) desacopla e absorve picos, ao custo de consistência eventual.`,
      `- **Synchronous**: the call returns only when done; code runs in order.
- **Asynchronous**: the call starts the work and the result arrives later (callback, promise, \`await\`).

\`\`\`
const [user, orders] = await Promise.all([getUser(id), getOrders(id)]);
\`\`\`

In sequence the time is the **sum**; in parallel it is the **slowest**.

## Watch out
- \`await\` inside a loop serialises by accident.
- \`Promise.all\` fails on the first rejection; \`allSettled\` waits for all.
- Firing thousands of calls at once exhausts connections: **limit concurrency**.

## Between services
**Synchronous** (HTTP, gRPC) couples availability. **Asynchronous** (queue, event) decouples and absorbs peaks, at the price of eventual consistency.`), [
      ask(t('Três chamadas independentes de 100, 200 e 300 ms com Promise.all levam cerca de…', 'Three independent calls of 100, 200 and 300 ms with Promise.all take about…'),
        t('300 ms', '300 ms'), [t('600 ms', '600 ms'), t('100 ms', '100 ms'), t('200 ms', '200 ms')],
        t('Vale o tempo da mais lenta.', 'The slowest one counts.')),
      ask(t('O que uma fila entre dois serviços oferece?', 'What does a queue between two services give?'),
        t('Desacoplamento e absorção de picos', 'Decoupling and peak absorption'),
        [t('Consistência imediata', 'Immediate consistency'), t('Menos componentes', 'Fewer components'), t('Latência zero', 'Zero latency')],
        t('Em troca, o efeito é visto depois.', 'In exchange the effect is seen later.')),
      ask(t('Qual método espera todas as promises, mesmo as rejeitadas?', 'Which method waits for every promise, rejected ones included?'),
        t('Promise.allSettled', 'Promise.allSettled'), [t('Promise.all', 'Promise.all'), t('Promise.race', 'Promise.race'), t('Promise.any', 'Promise.any')],
        t('Ele devolve o desfecho de cada uma.', 'It returns each outcome.')),
    ]),
    lesson('blocking', t('Operações bloqueantes e não bloqueantes', 'Blocking and non-blocking operations'), t(
      `- **Bloqueante**: a thread para até a operação terminar.
- **Não bloqueante**: a chamada volta na hora; o sistema avisa quando houver dado (epoll, IOCP, kqueue).

Não é a mesma coisa que síncrono/assíncrono: um fala do que a **thread** faz, o outro de como o **resultado** é entregue.

## No Node.js
\`fs.readFileSync\` bloqueia o event loop: **ninguém mais é atendido**. \`fs.promises.readFile\` não. Também bloqueiam: \`JSON.parse\` de payload gigante, expressão regular catastrófica e laços pesados.

## Sempre defina timeout
Uma chamada externa sem timeout segura thread, conexão e memória. Sob falha, as esperas se acumulam e derrubam o serviço (**falha em cascata**). Combine timeout, retentativa com recuo exponencial e circuit breaker.`,
      `- **Blocking**: the thread stops until the operation finishes.
- **Non-blocking**: the call returns at once; the system signals when data is there (epoll, IOCP, kqueue).

Not the same as synchronous/asynchronous: one is about what the **thread** does, the other about how the **result** is delivered.

## In Node.js
\`fs.readFileSync\` blocks the event loop: **nobody else is served**. \`fs.promises.readFile\` does not. Also blocking: \`JSON.parse\` of a huge payload, a catastrophic regular expression, heavy loops.

## Always set a timeout
An external call with no timeout holds a thread, a connection and memory. Under failure the waits pile up and take the service down (**cascading failure**). Combine timeout, exponential backoff retries and a circuit breaker.`), [
      ask(t('O que acontece num servidor Node quando um laço demora 2 s?', 'What happens to a Node server when a loop takes 2 s?'),
        t('Todas as outras requisições esperam', 'Every other request waits'),
        [t('Só aquela requisição espera', 'Only that request waits'), t('O Node cria outra thread sozinho', 'Node spawns a thread by itself'), t('O laço é interrompido', 'The loop is interrupted')],
        t('O event loop tem uma única thread para o seu código.', 'The event loop has one thread for your code.')),
      ask(t('Por que toda chamada externa precisa de timeout?', 'Why does every external call need a timeout?'),
        t('Para não acumular recursos presos quando o outro lado falha', 'To avoid piling up held resources when the other side fails'),
        [t('Para acelerar o outro serviço', 'To speed up the other service'), t('Porque o HTTP exige', 'Because HTTP requires it'), t('Para usar menos TLS', 'To use less TLS')],
        t('É a primeira defesa contra falha em cascata.', 'It is the first defence against cascading failure.')),
      ask(t('Qual API bloqueia o event loop?', 'Which API blocks the event loop?'),
        t('fs.readFileSync', 'fs.readFileSync'), [t('fs.promises.readFile', 'fs.promises.readFile'), t('setTimeout', 'setTimeout'), t('fetch', 'fetch')],
        t('O sufixo Sync é o aviso.', 'The Sync suffix is the warning.')),
    ]),
    lesson('cpu-io-bound', t('CPU-bound e I/O-bound', 'CPU-bound and I/O-bound'), t(
      `- **CPU-bound**: o gargalo é calcular (compressão, criptografia, imagem, ML).
- **I/O-bound**: o gargalo é esperar (banco, rede, disco).

## Como tratar
- **I/O-bound**: concorrência — assíncrono, mais threads, pool de conexões. Mais CPU quase não ajuda.
- **CPU-bound**: paralelismo — mais núcleos, processos ou workers. Assíncrono sozinho não ajuda.

## Como descobrir
Meça. CPU alta com latência alta aponta CPU-bound; CPU baixa com latência alta aponta espera. Um **profiler** ou um trace mostra onde o tempo vai.

Numa API, o padrão é: atender a parte I/O no serviço web e mandar o trabalho pesado para uma **fila de workers**, que escala separadamente.`,
      `- **CPU-bound**: the bottleneck is computing (compression, cryptography, images, ML).
- **I/O-bound**: the bottleneck is waiting (database, network, disk).

## How to treat them
- **I/O-bound**: concurrency — async, more threads, connection pools. More CPU barely helps.
- **CPU-bound**: parallelism — more cores, processes or workers. Async alone does not help.

## How to tell
Measure. High CPU with high latency points to CPU-bound; low CPU with high latency points to waiting. A **profiler** or a trace shows where time goes.

In an API the usual shape is: serve the I/O part in the web service and send heavy work to a **worker queue**, which scales separately.`), [
      ask(t('CPU em 10% e requisições lentas. O provável gargalo é…', 'CPU at 10% and slow requests. The likely bottleneck is…'),
        t('Espera de E/S', 'Waiting on I/O'), [t('Cálculo pesado', 'Heavy computation'), t('Falta de núcleos', 'Too few cores'), t('Troca de contexto', 'Context switching')],
        t('A CPU está ociosa: algo está sendo esperado.', 'The CPU is idle: something is being waited for.')),
      ask(t('Redimensionar milhões de imagens é…', 'Resizing millions of images is…'),
        t('CPU-bound: paralelize em workers', 'CPU-bound: parallelise in workers'),
        [t('I/O-bound: use mais await', 'I/O-bound: add more await'), t('Resolvido por DNS', 'Solved by DNS'), t('Limitado por TLS', 'Limited by TLS')],
        t('O trabalho é cálculo; mais núcleos ajudam.', 'The work is computation; more cores help.')),
      ask(t('O que mais ajuda um serviço I/O-bound?', 'What helps an I/O-bound service most?'),
        t('Concorrência não bloqueante e pools de conexão', 'Non-blocking concurrency and connection pools'),
        [t('Um processador mais rápido', 'A faster processor'), t('Menos requisições simultâneas', 'Fewer simultaneous requests'), t('Loops mais curtos', 'Shorter loops')],
        t('O ganho vem de esperar várias coisas ao mesmo tempo.', 'The gain comes from waiting on many things at once.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'map-limit', title: t('Concorrência limitada', 'Limited concurrency'), async: true,
      prompt: t('Cada item de `delays` é uma tarefa que demora aquele tempo. Com no máximo `limit` tarefas simultâneas, iniciadas na ordem da lista, devolva os **índices na ordem em que terminam**. Empate: menor índice primeiro.\n\nSimule o tempo (sem `setTimeout`) e devolva uma `Promise`.', 'Each item of `delays` is a task taking that long. With at most `limit` tasks at once, started in list order, return the **indices in the order they finish**. Ties: lower index first.\n\nSimulate time (no `setTimeout`) and return a `Promise`.'),
      functionName: 'finishOrder', params: 'delays: number[], limit: number', returns: 'Promise<number[]>',
      cases: [{ args: [[30, 10, 20], 3], expected: [1, 2, 0] }, { args: [[30, 10, 20], 1], expected: [0, 1, 2] }, { args: [[30, 10, 5, 5], 2], expected: [1, 2, 3, 0] }, { args: [[10, 10, 10], 2], expected: [0, 1, 2] }, { args: [[], 4], expected: [] }],
      solution: `async function finishOrder(delays, limit) {
  const running = [];
  const order = [];
  let next = 0;
  let now = 0;
  while (next < delays.length || running.length) {
    while (next < delays.length && running.length < limit) {
      running.push({ index: next, end: now + delays[next] });
      next++;
    }
    running.sort((a, b) => a.end - b.end || a.index - b.index);
    const done = running.shift();
    now = done.end;
    order.push(done.index);
  }
  return order;
}`,
    }),
    challenge({
      id: 'deadlock', title: t('Detecte o deadlock', 'Detect the deadlock'),
      prompt: t('Cada par `[a, b]` significa "a thread `a` espera a thread `b`". Devolva `true` se existe um ciclo de espera.', 'Each pair `[a, b]` means "thread `a` waits for thread `b`". Return `true` when there is a cycle of waiting.'),
      functionName: 'hasDeadlock', params: 'waits: string[][]', returns: 'boolean',
      cases: [{ args: [[['A', 'B'], ['B', 'A']]], expected: true }, { args: [[['A', 'B'], ['B', 'C']]], expected: false }, { args: [[['A', 'B'], ['B', 'C'], ['C', 'A']]], expected: true }, { args: [[]], expected: false }, { args: [[['A', 'C'], ['B', 'C'], ['A', 'B']]], expected: false }, { args: [[['A', 'A']]], expected: true }],
      solution: `function hasDeadlock(waits) {
  const next = new Map();
  for (const [a, b] of waits) next.set(a, [...(next.get(a) || []), b]);
  const state = new Map();
  const visit = (node) => {
    if (state.get(node) === 1) return true;
    if (state.get(node) === 2) return false;
    state.set(node, 1);
    const found = (next.get(node) || []).some(visit);
    state.set(node, 2);
    return found;
  };
  return [...next.keys()].some(visit);
}`,
    }),
  ],
  projects: ['job-pool'],
  designProblems: ['web-crawler', 'notification-service', 'ticketmaster'],
};
