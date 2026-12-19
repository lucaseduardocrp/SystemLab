import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const scaling: TrackModule = {
  id: 'scalability-lb',
  level: 'mid',
  title: t('Escalabilidade, elasticidade e balanceamento', 'Scalability, elasticity and load balancing'),
  summary: t('Crescer com a carga, encolher depois e dividir o tráfego sem criar um ponto único de falha.', 'Grow with load, shrink afterwards and split traffic without creating a single point of failure.'),
  lessons: [
    lesson('vertical-horizontal', t('Escalabilidade vertical e horizontal', 'Vertical and horizontal scalability'), t(
      `- **Vertical (scale up)**: máquina maior. Simples, sem mudar código, mas tem **teto**, custa caro no topo e continua sendo um **ponto único de falha**.
- **Horizontal (scale out)**: mais máquinas. Sem teto prático e tolerante a falhas, mas exige distribuir o trabalho.

## Pré-requisito: stateless
Se sessão ou arquivo ficam na memória ou disco local, a próxima requisição precisa cair no mesmo servidor. Mova o estado para cache, banco e object storage.

## Banco de dados
É a parte difícil de escalar para os lados:

1. Índices e consultas melhores.
2. Máquina maior.
3. **Cache**.
4. **Réplicas de leitura** (atenção ao atraso de replicação).
5. **Sharding** por uma chave bem distribuída.`,
      `- **Vertical (scale up)**: a bigger machine. Simple, no code change, but it has a **ceiling**, gets expensive at the top and is still a **single point of failure**.
- **Horizontal (scale out)**: more machines. No practical ceiling and fault tolerant, but the work must be distributed.

## Prerequisite: stateless
If a session or file sits in local memory or disk, the next request must hit the same server. Move state to a cache, a database and object storage.

## The database
The hard part to scale out:

1. Better indexes and queries.
2. A bigger machine.
3. **Cache**.
4. **Read replicas** (mind replication lag).
5. **Sharding** by a well spread key.`), [
      ask(t('Qual limitação é típica do escalonamento vertical?', 'Which limitation is typical of vertical scaling?'),
        t('Há um teto de hardware e segue sendo ponto único de falha', 'A hardware ceiling, and still a single point of failure'),
        [t('Exige sharding', 'It requires sharding'), t('Exige código stateless', 'It requires stateless code'), t('Aumenta a latência de rede', 'It adds network latency')],
        t('Uma máquina só, por maior que seja.', 'One machine, however big.')),
      ask(t('O que viabiliza adicionar réplicas de um serviço?', 'What makes adding service replicas possible?'),
        t('Não guardar estado local', 'Keeping no local state'),
        [t('Usar uma máquina maior', 'Using a bigger machine'), t('Desligar o cache', 'Turning the cache off'), t('Usar UDP', 'Using UDP')],
        t('Assim qualquer réplica atende qualquer pedido.', 'Then any replica serves any request.')),
      ask(t('Qual o efeito colateral das réplicas de leitura?', 'What is the side effect of read replicas?'),
        t('Podem devolver dado atrasado', 'They may return stale data'),
        [t('Dobram a capacidade de escrita', 'They double write capacity'), t('Impedem transações', 'They prevent transactions'), t('Removem índices', 'They remove indexes')],
        t('A replicação costuma ser assíncrona.', 'Replication is usually asynchronous.')),
    ]),
    lesson('elasticity', t('Elasticidade e autoscaling', 'Elasticity and autoscaling'), t(
      `**Escalabilidade** é conseguir crescer. **Elasticidade** é crescer **e encolher** sozinho, acompanhando a demanda.

## Autoscaling
- **Por métrica** (target tracking): manter CPU em 60%, por exemplo.
- **Por fila**: mensagens pendentes por worker.
- **Agendado**: antes de um pico conhecido.

Uma regra comum:

\`\`\`
desejado = teto(atual × métrica / alvo)
\`\`\`

## Cuidados
- Instâncias demoram a aquecer: mantenha folga.
- Use **cooldown** para não oscilar (flapping).
- Defina **mínimo** (disponibilidade) e **máximo** (custo).
- Escale **rápido para cima e devagar para baixo**.
- O banco não acompanha: mais réplicas podem esgotar as conexões dele.`,
      `**Scalability** is being able to grow. **Elasticity** is growing **and shrinking** on its own with demand.

## Autoscaling
- **Metric based** (target tracking): keep CPU at 60%, say.
- **Queue based**: pending messages per worker.
- **Scheduled**: ahead of a known peak.

A common rule:

\`\`\`
desired = ceil(current × metric / target)
\`\`\`

## Watch out
- Instances take time to warm up: keep headroom.
- Use a **cooldown** to avoid flapping.
- Set a **minimum** (availability) and a **maximum** (cost).
- Scale **up fast and down slowly**.
- The database does not follow: more replicas can exhaust its connections.`), [
      ask(t('4 réplicas a 90% de CPU, alvo 60%. Quantas?', '4 replicas at 90% CPU, target 60%. How many?'),
        t('6', '6'), [t('5', '5'), t('8', '8'), t('4', '4')], t('teto(4 × 90 / 60) = 6.', 'ceil(4 × 90 / 60) = 6.')),
      ask(t('O que o cooldown evita?', 'What does a cooldown prevent?'),
        t('Subir e descer instâncias em sequência', 'Instances going up and down in quick succession'),
        [t('Ataques de rede', 'Network attacks'), t('Perda de dados', 'Data loss'), t('Deadlocks', 'Deadlocks')],
        t('Ele dá tempo para a métrica refletir a mudança.', 'It gives the metric time to reflect the change.')),
      ask(t('Melhor métrica para autoscaling de workers de fila?', 'Best metric to autoscale queue workers?'),
        t('Backlog por worker', 'Backlog per worker'), [t('Espaço em disco', 'Disk space'), t('Número de domínios', 'Number of domains'), t('Tamanho do código', 'Code size')],
        t('CPU pode estar baixa mesmo com a fila crescendo.', 'CPU may be low while the queue grows.')),
    ]),
    lesson('l4-l7', t('Load balancers de camada 4 e 7', 'Layer 4 and layer 7 load balancers'), t(
      `## Camada 4 (transporte)
Decide por **IP e porta**. Não lê o conteúdo: muito rápido, serve para qualquer protocolo TCP/UDP. Ex.: AWS NLB.

## Camada 7 (aplicação)
Entende **HTTP**: roteia por caminho, host, cabeçalho ou cookie; termina TLS; reescreve; faz retentativas e limita taxa. Custa mais CPU. Ex.: AWS ALB, Nginx, Envoy.

## Comum aos dois
- **Health checks** tiram instâncias doentes.
- **Connection draining** deixa terminar o que está em andamento antes de remover.
- **Sticky sessions** fixam o cliente numa instância (evite se puder).

O balanceador não pode ser o ponto único de falha: rode mais de um, em zonas diferentes, com IP virtual ou DNS.`,
      `## Layer 4 (transport)
Decides by **IP and port**. Does not read the content: very fast, works for any TCP/UDP protocol. E.g. AWS NLB.

## Layer 7 (application)
Understands **HTTP**: routes by path, host, header or cookie; terminates TLS; rewrites; retries and rate limits. Costs more CPU. E.g. AWS ALB, Nginx, Envoy.

## Both
- **Health checks** remove sick instances.
- **Connection draining** lets in-flight work finish before removal.
- **Sticky sessions** pin a client to an instance (avoid if you can).

The balancer must not be the single point of failure: run more than one, across zones, behind a virtual IP or DNS.`), [
      ask(t('Rotear /api para um serviço e /img para outro exige…', 'Routing /api to one service and /img to another needs…'),
        t('Balanceador de camada 7', 'A layer 7 balancer'), [t('Balanceador de camada 4', 'A layer 4 balancer'), t('Apenas DNS A', 'Just a DNS A record'), t('Um switch', 'A switch')],
        t('O caminho só existe no nível HTTP.', 'The path only exists at the HTTP level.')),
      ask(t('Vantagem do balanceador de camada 4?', 'Advantage of a layer 4 balancer?'),
        t('Muito baixo custo por conexão e qualquer protocolo', 'Very low cost per connection and any protocol'),
        [t('Roteia por cookie', 'Routes by cookie'), t('Reescreve cabeçalhos', 'Rewrites headers'), t('Faz cache', 'Caches')],
        t('Ele não precisa interpretar o conteúdo.', 'It does not need to parse the content.')),
      ask(t('Para que serve o connection draining?', 'What is connection draining for?'),
        t('Encerrar uma instância sem cortar requisições em andamento', 'Removing an instance without cutting in-flight requests'),
        [t('Limpar o cache', 'Clearing the cache'), t('Fechar o banco', 'Closing the database'), t('Bloquear IPs', 'Blocking IPs')],
        t('Essencial em deploys e scale-in.', 'Essential for deploys and scale-in.')),
    ]),
    lesson('algorithms', t('Algoritmos de balanceamento', 'Load balancing algorithms'), t(
      `- **Round robin**: um de cada vez. Bom se requisições e máquinas são parecidas.
- **Weighted round robin**: máquinas maiores recebem mais.
- **Least connections**: quem tem menos conexões ativas. Bom para durações variadas.
- **Least response time**: considera latência.
- **Random / power of two choices**: sorteie duas e escolha a menos ocupada. Simples e quase tão bom quanto olhar todas.
- **IP hash**: o mesmo cliente vai ao mesmo servidor.
- **Consistent hashing**: ao entrar ou sair um nó, só uma pequena parte das chaves muda de lugar. Essencial para caches e shards.

Com \`hash(chave) % N\`, mudar N remapeia quase tudo e derruba a taxa de acerto do cache.`,
      `- **Round robin**: one after another. Good when requests and machines are alike.
- **Weighted round robin**: bigger machines get more.
- **Least connections**: whoever has fewer active connections. Good for uneven durations.
- **Least response time**: takes latency into account.
- **Random / power of two choices**: pick two and take the less busy one. Simple and nearly as good as looking at all.
- **IP hash**: the same client goes to the same server.
- **Consistent hashing**: when a node joins or leaves only a small share of keys moves. Essential for caches and shards.

With \`hash(key) % N\`, changing N remaps almost everything and wrecks the cache hit rate.`), [
      ask(t('Requisições com durações muito diferentes. Qual algoritmo?', 'Requests with very different durations. Which algorithm?'),
        t('Least connections', 'Least connections'), [t('Round robin', 'Round robin'), t('IP hash', 'IP hash'), t('Sempre o primeiro', 'Always the first')],
        t('Ele acompanha a ocupação real.', 'It follows the real occupancy.')),
      ask(t('Por que consistent hashing em um cache distribuído?', 'Why consistent hashing for a distributed cache?'),
        t('Adicionar um nó move poucas chaves', 'Adding a node moves few keys'),
        [t('Criptografa as chaves', 'It encrypts the keys'), t('Elimina a necessidade de TTL', 'It removes the need for TTL'), t('Garante transações', 'It guarantees transactions')],
        t('Com módulo, quase todas as chaves mudariam.', 'With modulo almost every key would move.')),
      ask(t('O que faz o "power of two choices"?', 'What does "power of two choices" do?'),
        t('Sorteia dois servidores e usa o menos ocupado', 'Picks two servers at random and uses the less busy'),
        [t('Envia para dois servidores sempre', 'Always sends to two servers'), t('Dobra as réplicas', 'Doubles replicas'), t('Alterna entre duas zonas', 'Alternates between two zones')],
        t('Evita o efeito manada com pouca informação.', 'It avoids herding with little information.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'least-connections', title: t('Least connections', 'Least connections'),
      prompt: t('Há `servers` servidores (índices a partir de 0). Cada requisição é `[chegada, duração]`, em ordem de chegada. Envie cada uma ao servidor com **menos conexões ativas** no momento da chegada (empate: menor índice). Uma conexão termina em `chegada + duração`. Devolva o servidor de cada requisição.', 'There are `servers` servers (indexed from 0). Each request is `[arrival, duration]`, in arrival order. Send each to the server with the **fewest active connections** at its arrival (ties: lowest index). A connection ends at `arrival + duration`. Return the server of each request.'),
      functionName: 'leastConnections', params: 'servers: number, requests: [number, number][]', returns: 'number[]',
      cases: [{ args: [2, [[0, 10], [1, 1], [3, 1]]], expected: [0, 1, 1] }, { args: [3, [[0, 5], [0, 5], [0, 5], [0, 5]]], expected: [0, 1, 2, 0] }, { args: [2, [[0, 2], [2, 2], [4, 2]]], expected: [0, 0, 0] }, { args: [1, [[0, 1], [0, 1]]], expected: [0, 0] }, { args: [2, []], expected: [] }],
      solution: `function leastConnections(servers, requests) {
  const ends = Array.from({ length: servers }, () => []);
  return requests.map(([at, duration]) => {
    for (let i = 0; i < servers; i++) ends[i] = ends[i].filter((end) => end > at);
    let chosen = 0;
    for (let i = 1; i < servers; i++) if (ends[i].length < ends[chosen].length) chosen = i;
    ends[chosen].push(at + duration);
    return chosen;
  });
}`,
    }),
    challenge({
      id: 'autoscale', title: t('Calcule o autoscaling', 'Compute the autoscaling'),
      prompt: t('A cada leitura de CPU, calcule `teto(atual × cpu / alvo)`, limitado a `[min, max]`. Ao **subir**, aplique na hora; ao **descer**, remova **no máximo 1** réplica por leitura. Comece em `min` e devolva o número de réplicas após cada leitura.', 'On each CPU reading compute `ceil(current × cpu / target)`, clamped to `[min, max]`. Going **up**, apply it at once; going **down**, remove **at most 1** replica per reading. Start at `min` and return the replica count after each reading.'),
      functionName: 'autoscale', params: 'readings: number[], target: number, min: number, max: number', returns: 'number[]',
      cases: [{ args: [[90, 90, 30], 60, 2, 10], expected: [3, 5, 4] }, { args: [[10, 10], 50, 1, 4], expected: [1, 1] }, { args: [[100, 100, 100], 25, 2, 9], expected: [8, 9, 9] }, { args: [[200, 0, 0, 0], 50, 2, 20], expected: [8, 7, 6, 5] }, { args: [[], 60, 2, 4], expected: [] }],
      solution: `function autoscale(readings, target, min, max) {
  let replicas = min;
  return readings.map((cpu) => {
    const wanted = Math.min(max, Math.max(min, Math.ceil((replicas * cpu) / target)));
    replicas = wanted >= replicas ? wanted : replicas - 1;
    return replicas;
  });
}`,
    }),
  ],
  projects: ['load-balancer'],
  designProblems: ['global-load-balancing', 'million-users', 'cache-aside', 'sharding-social', 'world-cup-scoreboard', 'video-streaming', 'file-sync'],
};
