import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const migration: TrackModule = {
  id: 'monolith-migration',
  level: 'senior',
  title: t('Migração de monolito para microsserviços', 'Migration from monoliths to microservices'),
  summary: t('Sair do monólito aos poucos, cortando nas fronteiras certas.', 'Leaving the monolith bit by bit, cutting along the right boundaries.'),
  lessons: [
    lesson('monolith-first', t('Monolith First', 'Monolith first'), t(
      `Martin Fowler observa um padrão: quase todo caso de sucesso com microsserviços **começou como um monólito** que cresceu demais; quem começou distribuído costuma se enrolar.

## O caminho ideal
1. **Monólito** simples, para aprender o domínio.
2. **Monólito modular**, com fronteiras explícitas.
3. **Extrair serviços** onde há uma razão medida.

A imagem clássica: quanto maior a complexidade do sistema, mais os microsserviços compensam; em sistemas simples, o **prêmio dos microsserviços** só atrapalha.

## Por quê
No começo as fronteiras estão erradas. Mover código dentro de um monólito é refatorar; mover entre serviços é migrar API, dados e deploy.`,
      `Martin Fowler points out a pattern: almost every successful microservice story **started as a monolith** that grew too big; those that started distributed tend to get into trouble.

## The ideal path
1. A simple **monolith**, to learn the domain.
2. A **modular monolith**, with explicit boundaries.
3. **Extract services** where there is a measured reason.

The classic picture: the more complex the system, the more microservices pay off; in simple systems the **microservice premium** only gets in the way.

## Why
Early on the boundaries are wrong. Moving code inside a monolith is refactoring; moving it across services is migrating APIs, data and deployments.`), [
      ask(t('O que Fowler recomenda para um produto novo?', 'What does Fowler recommend for a new product?'),
        t('Começar com um monólito', 'Start with a monolith'), [t('Começar com um serviço por tabela', 'Start with one service per table'), t('Começar com serverless obrigatório', 'Start with mandatory serverless'), t('Nunca modularizar', 'Never modularise')],
        t('As fronteiras ficam claras só com o uso.', 'Boundaries only become clear with use.')),
      ask(t('O que é o "prêmio" dos microsserviços?', 'What is the microservice "premium"?'),
        t('O custo extra de operar um sistema distribuído', 'The extra cost of running a distributed system'),
        [t('Um bônus de desempenho', 'A performance bonus'), t('A licença de uma ferramenta', 'A tool licence'), t('O ganho de salário do time', 'A team pay rise')],
        t('Só compensa quando a complexidade é alta.', 'It only pays off when complexity is high.')),
      ask(t('Por que erros de fronteira são caros em microsserviços?', 'Why are boundary mistakes expensive in microservices?'),
        t('Corrigi-los exige migrar APIs, dados e deploys', 'Fixing them means migrating APIs, data and deployments'),
        [t('O compilador os impede', 'The compiler forbids them'), t('Não podem ser corrigidos', 'They cannot be fixed'), t('Eles só aumentam o cache', 'They only grow the cache')],
        t('No monólito é uma refatoração.', 'In a monolith it is a refactoring.')),
    ]),
    lesson('microservices-risks', t('Microsserviços: o lado sombrio', 'Microservices: the dark side'), t(
      `Adotar cedo demais traz complexidade que não aparece no diagrama:

- **Rede**: latência, falhas parciais, timeouts, retentativas.
- **Dados**: sem transação nem join entre serviços; consistência eventual, sagas.
- **Operação**: muitos pipelines, versões, alertas; exige observabilidade e tracing.
- **Testes** de ponta a ponta frágeis.
- **Contratos** e versionamento de APIs.
- **Custo** de infraestrutura e de cognição.

## O monólito distribuído
O pior dos dois mundos: serviços que precisam ser publicados juntos, compartilham banco e se chamam em cadeia.

## Antes de adotar
Há deploy automatizado, monitoramento e times donos de cada serviço? Se não, o problema aumenta.`,
      `Adopting them too early brings complexity the diagram does not show:

- **Network**: latency, partial failures, timeouts, retries.
- **Data**: no transaction or join across services; eventual consistency, sagas.
- **Operations**: many pipelines, versions, alerts; needs observability and tracing.
- Fragile end-to-end **tests**.
- API **contracts** and versioning.
- **Cost**, in infrastructure and cognitive load.

## The distributed monolith
The worst of both worlds: services that must be released together, share a database and call each other in chains.

## Before adopting
Is there automated deployment, monitoring and a team owning each service? If not, the problem grows.`), [
      ask(t('Qual é um sintoma de monólito distribuído?', 'Which is a symptom of a distributed monolith?'),
        t('Vários serviços lendo o mesmo banco e publicados juntos', 'Several services reading one database and released together'),
        [t('Cada serviço com seu pipeline independente', 'Each service with an independent pipeline'), t('Um único repositório', 'A single repository'), t('Uso de HTTP', 'Using HTTP')],
        t('Compartilhar banco acopla tudo.', 'Sharing a database couples everything.')),
      ask(t('O que substitui a transação entre serviços?', 'What replaces a transaction across services?'),
        t('Sagas e consistência eventual', 'Sagas and eventual consistency'),
        [t('Um join remoto', 'A remote join'), t('Autocommit', 'Autocommit'), t('Sticky sessions', 'Sticky sessions')],
        t('Cada serviço confirma só o seu.', 'Each service commits only its own.')),
      ask(t('Qual pré-requisito operacional é essencial?', 'Which operational prerequisite is essential?'),
        t('Deploy automatizado e observabilidade', 'Automated deployment and observability'),
        [t('Um único servidor', 'A single server'), t('Desligar os logs', 'Turning logs off'), t('Releases trimestrais', 'Quarterly releases')],
        t('Sem isso a operação não dá conta.', 'Without them operations cannot cope.')),
    ]),
    lesson('modular-monolith', t('Monólito modular', 'The modular monolith'), t(
      `Um único deploy, dividido em **módulos com fronteiras de verdade**: simplicidade de operação com organização.

## Regras
- Cada módulo expõe uma **interface pública**; o resto é interno.
- Cada módulo é **dono das suas tabelas** (um schema por módulo); sem join cruzado.
- Comunicação por chamada à interface ou **evento interno**.
- Verifique as fronteiras no build (regras de dependência, testes de arquitetura).

## Com DDD e Clean Architecture
DDD diz **onde** cortar (um módulo por bounded context). Clean Architecture diz **como** organizar dentro: domínio no centro, casos de uso em volta, banco e web na borda, com as dependências apontando para dentro.

Um módulo bem isolado pode virar serviço trocando a chamada local por rede.`,
      `One deployable split into **modules with real boundaries**: simple to run, still organised.

## Rules
- Each module exposes a **public interface**; the rest is internal.
- Each module **owns its tables** (a schema per module); no cross joins.
- They talk through the interface or an **internal event**.
- Check the boundaries in the build (dependency rules, architecture tests).

## With DDD and Clean Architecture
DDD says **where** to cut (one module per bounded context). Clean Architecture says **how** to organise inside: domain in the middle, use cases around it, database and web at the edge, dependencies pointing inwards.

A well isolated module can become a service by swapping a local call for a network one.`), [
      ask(t('No monólito modular, um módulo acessa os dados de outro…', 'In a modular monolith a module reaches another module data…'),
        t('Pela interface pública dele', 'Through its public interface'),
        [t('Lendo as tabelas direto', 'By reading the tables directly'), t('Copiando o código', 'By copying the code'), t('Via FTP', 'Over FTP')],
        t('Acesso direto ao banco apaga a fronteira.', 'Direct database access erases the boundary.')),
      ask(t('Na Clean Architecture, para onde apontam as dependências?', 'In Clean Architecture, where do dependencies point?'),
        t('Para dentro, em direção ao domínio', 'Inwards, towards the domain'),
        [t('Para o banco', 'To the database'), t('Para o framework web', 'To the web framework'), t('Para fora, em direção à UI', 'Outwards, towards the UI')],
        t('O domínio não conhece detalhes.', 'The domain knows no details.')),
      ask(t('Vantagem sobre microsserviços para um time pequeno?', 'Advantage over microservices for a small team?'),
        t('Um deploy e transações locais', 'One deployment and local transactions'),
        [t('Escala independente por módulo', 'Independent scaling per module'), t('Linguagens diferentes por módulo', 'A language per module'), t('Isolamento total de falhas', 'Full fault isolation')],
        t('Os outros três são justamente o que só a separação dá.', 'The other three are what only separation gives.')),
    ]),
    lesson('strangler-fig', t('Padrão Strangler Fig', 'The strangler fig pattern'), t(
      `Reescrever tudo de uma vez é arriscado. A **figueira estranguladora** cresce em volta da árvore até substituí-la: o sistema novo assume **uma funcionalidade por vez**.

## Passos
1. Coloque uma **fachada** (proxy / gateway) na frente do monólito.
2. Extraia uma fatia para um serviço novo.
3. Desvie o tráfego dela na fachada, gradualmente (**canary**).
4. Compare resultados (**shadow traffic**) e mantenha a volta fácil.
5. Remova o código antigo e repita.

## Dados
É a parte difícil. O serviço novo deve **ter seus dados**. Durante a transição, sincronize com **CDC** ou eventos; evite dois donos da mesma escrita.

## Camada anticorrupção
Um adaptador traduz o modelo antigo para o novo, para o legado não contaminar o desenho.

Comece por uma fatia com **pouco acoplamento e valor claro**.`,
      `Rewriting everything at once is risky. The **strangler fig** grows around a tree until it replaces it: the new system takes over **one feature at a time**.

## Steps
1. Put a **facade** (proxy / gateway) in front of the monolith.
2. Extract a slice into a new service.
3. Shift its traffic at the facade, gradually (**canary**).
4. Compare results (**shadow traffic**) and keep rollback easy.
5. Delete the old code and repeat.

## Data
The hard part. The new service should **own its data**. During the transition sync with **CDC** or events; avoid two owners of the same write.

## Anti-corruption layer
An adapter translates the old model into the new one, so legacy does not leak into the design.

Start with a slice that has **little coupling and clear value**.`), [
      ask(t('Qual o primeiro passo do strangler fig?', 'What is the first step of the strangler fig?'),
        t('Colocar uma fachada que roteia o tráfego', 'Putting a routing facade in front'),
        [t('Desligar o monólito', 'Turning the monolith off'), t('Reescrever o banco', 'Rewriting the database'), t('Migrar todos os dados', 'Migrating all data')],
        t('Sem ela não há como desviar aos poucos.', 'Without it traffic cannot be shifted gradually.')),
      ask(t('Para que serve a camada anticorrupção?', 'What is the anti-corruption layer for?'),
        t('Traduzir o modelo legado sem contaminar o novo', 'Translating the legacy model without polluting the new one'),
        [t('Criptografar o banco', 'Encrypting the database'), t('Impedir deploys', 'Blocking deploys'), t('Balancear carga', 'Balancing load')],
        t('É um tradutor na fronteira.', 'It is a translator at the boundary.')),
      ask(t('Qual fatia extrair primeiro?', 'Which slice to extract first?'),
        t('Uma com pouco acoplamento e valor claro', 'One with little coupling and clear value'),
        [t('A mais acoplada do sistema', 'The most coupled one'), t('Todas juntas', 'All at once'), t('A que ninguém usa', 'The one nobody uses')],
        t('Aprende-se o caminho com risco baixo.', 'You learn the path at low risk.')),
    ]),
    lesson('ddd', t('Domain-Driven Design', 'Domain-Driven Design'), t(
      `DDD modela o software em torno do **domínio de negócio**.

## Estratégico
- **Linguagem ubíqua**: os mesmos termos na conversa e no código.
- **Bounded context**: fronteira em que um modelo vale. "Cliente" no faturamento não é o "cliente" do suporte.
- **Subdomínios**: **núcleo** (o diferencial), suporte e genérico (compre pronto).
- **Context map**: como os contextos se relacionam.

## Tático
- **Entidade**: tem identidade.
- **Value object**: definido pelos valores, imutável.
- **Agregado**: conjunto consistente com uma **raiz**; uma transação altera um agregado.
- **Repositório** e **evento de domínio**.

Um bounded context é um ótimo candidato a microsserviço. Cortar por camada técnica ("serviço de banco") cria um **monólito distribuído**.`,
      `DDD models software around the **business domain**.

## Strategic
- **Ubiquitous language**: the same words in conversation and code.
- **Bounded context**: the boundary where a model holds. "Customer" in billing is not the "customer" of support.
- **Subdomains**: **core** (what sets you apart), supporting and generic (buy it).
- **Context map**: how contexts relate.

## Tactical
- **Entity**: has identity.
- **Value object**: defined by its values, immutable.
- **Aggregate**: a consistent cluster with a **root**; one transaction changes one aggregate.
- **Repository** and **domain event**.

A bounded context is a fine microservice candidate. Cutting by technical layer ("database service") builds a **distributed monolith**.`), [
      ask(t('O que é um bounded context?', 'What is a bounded context?'),
        t('A fronteira em que um modelo e seus termos valem', 'The boundary where a model and its terms hold'),
        [t('Um limite de memória', 'A memory limit'), t('Um banco compartilhado', 'A shared database'), t('Uma camada de rede', 'A network layer')],
        t('O mesmo nome pode significar outra coisa fora dela.', 'Outside it the same word may mean something else.')),
      ask(t('Um endereço sem identidade, igual por seus valores, é um…', 'An address with no identity, equal by its values, is a…'),
        t('Value object', 'Value object'), [t('Agregado raiz', 'Aggregate root'), t('Entidade', 'Entity'), t('Repositório', 'Repository')],
        t('Entidades são comparadas pela identidade.', 'Entities are compared by identity.')),
      ask(t('Sinal de um monólito distribuído?', 'A sign of a distributed monolith?'),
        t('Uma mudança exige publicar vários serviços juntos', 'One change needs several services released together'),
        [t('Cada serviço tem seu banco', 'Each service owns its database'), t('Há um API gateway', 'There is an API gateway'), t('Usa-se Kafka', 'Kafka is used')],
        t('Acoplamento sem os benefícios da separação.', 'Coupling without the benefits of separation.')),
    ]),
    lesson('bounded-contexts', t('Identificando bounded contexts', 'Finding bounded contexts'), t(
      `Os contextos vêm do **negócio**, e guiam a evolução da arquitetura.

## Como achar
- **Event storming**: liste os eventos ("pedido pago", "entrega atribuída") e agrupe.
- Note onde a **mesma palavra muda de sentido**.
- Observe **times e especialistas** diferentes.
- Procure dados que **mudam juntos** e regras que vivem juntas.
- Fronteira boa: muita coesão dentro, pouca conversa entre.

## Exemplo (delivery)
Catálogo, Pedidos, Pagamentos, Logística. "Produto" no catálogo tem foto e descrição; na logística, peso e volume.

A **Lei de Conway** lembra: a arquitetura tende a copiar a comunicação da organização.`,
      `Contexts come from the **business** and steer how the architecture evolves.

## How to find them
- **Event storming**: list the events ("order paid", "courier assigned") and group them.
- Note where the **same word changes meaning**.
- Watch for different **teams and experts**.
- Look for data that **changes together** and rules that live together.
- A good boundary: high cohesion inside, little chatter across.

## Example (delivery)
Catalogue, Orders, Payments, Logistics. A "product" in the catalogue has photo and description; in logistics, weight and volume.

**Conway's law** reminds us: architecture tends to copy how the organisation communicates.`), [
      ask(t('Qual sinal indica uma fronteira de contexto?', 'What signals a context boundary?'),
        t('A mesma palavra ganha outro significado', 'The same word takes another meaning'),
        [t('Um arquivo muito grande', 'A very large file'), t('Uma tabela sem índice', 'A table without an index'), t('Um endpoint lento', 'A slow endpoint')],
        t('Modelos diferentes pedem contextos diferentes.', 'Different models call for different contexts.')),
      ask(t('O que diz a Lei de Conway?', "What does Conway's law say?"),
        t('Sistemas espelham a comunicação da organização', 'Systems mirror the organisation communication'),
        [t('CPUs dobram a cada ano', 'CPUs double each year'), t('Todo bug vem do cache', 'Every bug comes from caching'), t('Microsserviços são sempre melhores', 'Microservices are always better')],
        t('Por isso times e contextos devem ser pensados juntos.', 'So teams and contexts should be designed together.')),
      ask(t('Uma fronteira bem escolhida tem…', 'A well chosen boundary has…'),
        t('Alta coesão dentro e pouco acoplamento fora', 'High cohesion inside and low coupling outside'),
        [t('Muitas chamadas entre os lados', 'Many calls across it'), t('Um banco compartilhado', 'A shared database'), t('Classes duplicadas iguais', 'Identical duplicated classes')],
        t('Se os lados conversam demais, o corte está errado.', 'If the sides chatter, the cut is wrong.')),
    ]),
    lesson('when-to-migrate', t('Quando (e se) migrar', 'When (and if) to migrate'), t(
      `Migrar é resposta a uma **dor concreta**, não a uma moda.

## Bons motivos
- Times travando uns aos outros para publicar.
- Partes com **necessidades de escala** muito diferentes.
- Uma falha em um canto derruba tudo.
- Requisitos de isolamento (segurança, regulação).

## Maus motivos
Código bagunçado (modularize primeiro), currículo, "todo mundo faz".

## Com segurança
1. Meça a dor e defina o sucesso.
2. Modularize dentro do monólito.
3. Invista em CI/CD, observabilidade e contratos.
4. Extraia **um** serviço com o strangler fig.
5. Reavalie. Parar no meio, ou voltar, é uma opção válida.`,
      `Migrating answers a **concrete pain**, not a fashion.

## Good reasons
- Teams block each other when releasing.
- Parts with very different **scaling needs**.
- A failure in one corner takes everything down.
- Isolation requirements (security, regulation).

## Bad reasons
Messy code (modularise first), résumé building, "everyone does it".

## Safely
1. Measure the pain and define success.
2. Modularise inside the monolith.
3. Invest in CI/CD, observability and contracts.
4. Extract **one** service with the strangler fig.
5. Reassess. Stopping halfway, or going back, is a valid choice.`), [
      ask(t('Qual é um bom motivo para extrair um serviço?', 'Which is a good reason to extract a service?'),
        t('Uma parte precisa escalar muito mais que o resto', 'One part must scale far more than the rest'),
        [t('O código está mal formatado', 'The code is badly formatted'), t('Queremos usar uma linguagem da moda', 'We want a fashionable language'), t('Um concorrente usa', 'A competitor does it')],
        t('É uma necessidade mensurável.', 'It is a measurable need.')),
      ask(t('Código bagunçado no monólito. O primeiro passo?', 'Messy code in the monolith. First step?'),
        t('Modularizar dentro dele', 'Modularise inside it'),
        [t('Quebrar em microsserviços já', 'Split into microservices now'), t('Reescrever do zero', 'Rewrite from scratch'), t('Adicionar um gateway e parar', 'Add a gateway and stop')],
        t('Distribuir a bagunça só a torna mais cara.', 'Distributing the mess only makes it dearer.')),
      ask(t('Depois de extrair o primeiro serviço, o certo é…', 'After extracting the first service you should…'),
        t('Medir o resultado antes de continuar', 'Measure the result before going on'),
        [t('Extrair todos de uma vez', 'Extract all at once'), t('Apagar o monólito', 'Delete the monolith'), t('Nunca mais mudar', 'Never change again')],
        t('A migração é incremental e pode parar.', 'The migration is incremental and may stop.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'facade-routes', title: t('Fachada de migração', 'Migration facade'),
      prompt: t('`migrated` lista prefixos de caminho já atendidos pelo serviço novo. Para cada caminho, devolva `"new"` se ele for igual a um prefixo ou começar com o prefixo seguido de `/`; senão `"legacy"`.', '`migrated` lists path prefixes already served by the new service. For each path return `"new"` when it equals a prefix or starts with the prefix followed by `/`; otherwise `"legacy"`.'),
      functionName: 'route', params: 'migrated: string[], paths: string[]', returns: 'string[]',
      cases: [{ args: [['/users'], ['/users', '/users/1', '/usersettings']], expected: ['new', 'new', 'legacy'] }, { args: [[], ['/a']], expected: ['legacy'] }, { args: [['/a/b'], ['/a', '/a/b/c']], expected: ['legacy', 'new'] }, { args: [['/pay', '/cart'], ['/cart/items', '/home']], expected: ['new', 'legacy'] }],
      solution: `function route(migrated, paths) {
  return paths.map((path) => (migrated.some((prefix) => path === prefix || path.startsWith(prefix + '/')) ? 'new' : 'legacy'));
}`,
    }),
    challenge({
      id: 'bounded-contexts', title: t('Acoplamento entre contextos', 'Coupling between contexts'),
      prompt: t('`owner` diz o contexto de cada módulo e `calls` lista dependências `[de, para]`. Devolva os pares de contextos **diferentes** que se dependem, como `"origem>destino"`, sem repetir e em ordem alfabética.', '`owner` gives the context of each module and `calls` lists dependencies `[from, to]`. Return the pairs of **different** contexts that depend on each other, as `"source>target"`, without repeats, sorted.'),
      functionName: 'crossContext', params: 'owner: Record<string, string>, calls: [string, string][]', returns: 'string[]',
      cases: [
        { args: [{ invoice: 'billing', order: 'sales', cart: 'sales' }, [['cart', 'order'], ['order', 'invoice']]], expected: ['sales>billing'] },
        { args: [{ a: 'x', b: 'y' }, [['a', 'b'], ['a', 'b'], ['b', 'a']]], expected: ['x>y', 'y>x'] },
        { args: [{ a: 'x', b: 'x' }, [['a', 'b']]], expected: [] },
        { args: [{}, []], expected: [] },
      ],
      solution: `function crossContext(owner, calls) {
  const found = new Set();
  for (const [from, to] of calls) if (owner[from] !== owner[to]) found.add(owner[from] + '>' + owner[to]);
  return [...found].sort();
}`,
    }),
  ],
  projects: ['strangler-facade'],
  designProblems: ['modular-monolith', 'strangler-migration'],
};
