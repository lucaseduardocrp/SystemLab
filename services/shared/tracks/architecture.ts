import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const architecture: TrackModule = {
  id: 'system-architecture',
  level: 'senior',
  title: t('System design e arquitetura de software', 'System design and software architecture'),
  summary: t('Descobrir o que o sistema precisa, decidir com critério e escolher um estilo de arquitetura.', 'Find out what the system needs, decide with criteria and pick an architectural style.'),
  lessons: [
    lesson('requirements', t('Requisitos funcionais e não funcionais', 'Functional and non-functional requirements'), t(
      `- **Funcionais**: o que o sistema **faz** ("o usuário encurta um link").
- **Não funcionais**: **quão bem** faz: latência, disponibilidade, escala, segurança, consistência, custo.

São os não funcionais que moldam a arquitetura.

## Torne mensurável
"Rápido" não serve. "p99 de redirecionamento abaixo de 100 ms com 20 mil req/s" serve.

## Disponibilidade
- 99,9% ≈ 8,8 h fora por ano.
- 99,99% ≈ 53 min.

Em série, as disponibilidades **multiplicam**: dois componentes de 99,9% dão 99,8%. Em paralelo, a falha só acontece se todos caírem: \`1 - (1 - a)^n\`.

## SLI, SLO, SLA
Indicador medido, meta interna e contrato com o cliente.`,
      `- **Functional**: what the system **does** ("the user shortens a link").
- **Non-functional**: **how well**: latency, availability, scale, security, consistency, cost.

The non-functional ones shape the architecture.

## Make it measurable
"Fast" is useless. "Redirect p99 under 100 ms at 20k req/s" is not.

## Availability
- 99.9% ≈ 8.8 h down a year.
- 99.99% ≈ 53 min.

In series availabilities **multiply**: two 99.9% parts give 99.8%. In parallel it only fails when all fail: \`1 - (1 - a)^n\`.

## SLI, SLO, SLA
The measured indicator, the internal target and the contract with the customer.`), [
      ask(t('Qual é um requisito não funcional?', 'Which is a non-functional requirement?'),
        t('p99 abaixo de 200 ms', 'p99 under 200 ms'), [t('Cadastrar usuários', 'Registering users'), t('Emitir nota fiscal', 'Issuing invoices'), t('Buscar produtos', 'Searching products')],
        t('Descreve a qualidade, não a função.', 'It describes a quality, not a function.')),
      ask(t('Dois serviços de 99,9% em série dão cerca de…', 'Two 99.9% services in series give about…'),
        t('99,8%', '99.8%'), [t('99,9%', '99.9%'), t('99,99%', '99.99%'), t('98%', '98%')], t('0,999 × 0,999 = 0,998.', '0.999 × 0.999 = 0.998.')),
      ask(t('O que é um SLO?', 'What is an SLO?'),
        t('A meta interna para um indicador', 'The internal target for an indicator'),
        [t('O contrato com multa', 'The contract with penalties'), t('A métrica bruta', 'The raw metric'), t('Um tipo de balanceador', 'A kind of balancer')],
        t('SLI é a medida; SLA é o contrato.', 'SLI is the measure; SLA is the contract.')),
    ]),
    lesson('decisions', t('Tomada de decisão arquitetural', 'Architectural decision making'), t(
      `Não existe arquitetura certa, existe **trade-off** explícito.

## Um método
1. Declare o problema e as restrições (prazo, time, orçamento).
2. Liste os **atributos de qualidade** prioritários.
3. Compare **pelo menos duas alternativas**.
4. Decida e registre o que se perde.
5. Defina quando revisar.

## ADR (Architecture Decision Record)
Documento curto, versionado com o código: contexto, decisão, alternativas, consequências. Não se edita o passado; uma nova ADR substitui a antiga.

## Reversibilidade
Decisões **reversíveis** podem ser rápidas. As **irreversíveis** (modelo de dados, contrato público) merecem protótipo e revisão.

Prefira a solução **mais simples que atende** hoje e não bloqueia amanhã.`,
      `There is no right architecture, only explicit **trade-offs**.

## A method
1. State the problem and constraints (time, team, budget).
2. List the **quality attributes** that come first.
3. Compare **at least two alternatives**.
4. Decide and write down what is given up.
5. Say when to revisit.

## ADR (Architecture Decision Record)
A short document versioned with the code: context, decision, alternatives, consequences. The past is not edited; a new ADR supersedes the old one.

## Reversibility
**Reversible** decisions can be quick. **Irreversible** ones (data model, public contract) deserve a prototype and review.

Prefer the **simplest thing that works** today and does not block tomorrow.`), [
      ask(t('O que uma ADR registra?', 'What does an ADR record?'),
        t('Contexto, decisão, alternativas e consequências', 'Context, decision, alternatives and consequences'),
        [t('Apenas o diagrama final', 'Only the final diagram'), t('O código fonte', 'The source code'), t('A escala de plantão', 'The on-call rota')],
        t('O porquê é o que se perde sem ela.', 'The why is what gets lost without it.')),
      ask(t('Qual decisão merece mais cuidado?', 'Which decision deserves the most care?'),
        t('O contrato de uma API pública', 'The contract of a public API'),
        [t('O nome de uma variável', 'A variable name'), t('A cor de um painel', 'A dashboard colour'), t('A ordem dos imports', 'The import order')],
        t('Clientes externos tornam a volta cara.', 'External clients make reverting expensive.')),
      ask(t('Por que comparar alternativas?', 'Why compare alternatives?'),
        t('Para tornar o trade-off explícito', 'To make the trade-off explicit'),
        [t('Para atrasar o projeto', 'To delay the project'), t('Porque sempre se usam as duas', 'Because both are always used'), t('Para evitar testes', 'To avoid testing')],
        t('Sem comparação não há como justificar.', 'Without comparing there is nothing to justify.')),
    ]),
    lesson('patterns', t('Padrões de arquitetura', 'Architectural patterns'), t(
      `- **Em camadas**: apresentação, aplicação, domínio, dados. Simples; o domínio tende a vazar.
- **Hexagonal / Clean**: o domínio no centro, sem depender de framework ou banco; entram **portas e adaptadores**.
- **Monólito modular**: um deploy, módulos com fronteiras claras. Ótimo ponto de partida.
- **Microsserviços**: deploy e escala independentes, ao custo de rede, consistência e operação.
- **Orientado a eventos**: produtores publicam fatos, consumidores reagem; desacopla, dificulta o rastreio.
- **CQRS**: modelos separados para escrever e ler.
- **Event sourcing**: o estado é a sequência de eventos.
- **Serverless**: paga por uso, com cold start e limites.

Escolha pelo problema e pelo time. Microsserviços resolvem principalmente um problema **organizacional**.`,
      `- **Layered**: presentation, application, domain, data. Simple; the domain tends to leak.
- **Hexagonal / Clean**: the domain in the middle, independent of framework or database, through **ports and adapters**.
- **Modular monolith**: one deploy, modules with clear boundaries. A great starting point.
- **Microservices**: independent deploy and scale, at the price of network, consistency and operations.
- **Event driven**: producers publish facts, consumers react; decoupled, harder to trace.
- **CQRS**: separate models to write and to read.
- **Event sourcing**: state is the sequence of events.
- **Serverless**: pay per use, with cold starts and limits.

Choose by the problem and the team. Microservices mostly solve an **organisational** problem.`), [
      ask(t('No hexagonal, o domínio depende de…', 'In hexagonal architecture the domain depends on…'),
        t('Nada externo: apenas portas que ele define', 'Nothing external: only ports it defines'),
        [t('Do framework web', 'The web framework'), t('Do ORM', 'The ORM'), t('Do provedor de nuvem', 'The cloud provider')],
        t('Os adaptadores implementam as portas.', 'Adapters implement the ports.')),
      ask(t('Time de 5 pessoas começando um produto. Ponto de partida razoável?', 'A team of 5 starting a product. A sensible start?'),
        t('Monólito modular', 'A modular monolith'), [t('30 microsserviços', '30 microservices'), t('Event sourcing em tudo', 'Event sourcing everywhere'), t('Um mainframe', 'A mainframe')],
        t('Fronteiras claras sem o custo da distribuição.', 'Clear boundaries without the cost of distribution.')),
      ask(t('O que o CQRS separa?', 'What does CQRS separate?'),
        t('O modelo de escrita do modelo de leitura', 'The write model from the read model'),
        [t('Front-end de back-end', 'Front end from back end'), t('Teste de produção', 'Test from production'), t('CPU de disco', 'CPU from disk')],
        t('Cada lado pode ser otimizado e escalado.', 'Each side can be optimised and scaled.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'availability', title: t('Disponibilidade composta', 'Composite availability'),
      prompt: t('O sistema é uma cadeia de camadas em **série**. Cada camada é `[disponibilidade, réplicas]`, com réplicas em **paralelo**. Devolva a disponibilidade total arredondada a 6 casas decimais.', 'The system is a chain of tiers in **series**. Each tier is `[availability, replicas]`, with replicas in **parallel**. Return the total availability rounded to 6 decimals.'),
      functionName: 'availability', params: 'tiers: [number, number][]', returns: 'number',
      cases: [{ args: [[[0.999, 1], [0.999, 1]]], expected: 0.998001 }, { args: [[[0.99, 2]]], expected: 0.9999 }, { args: [[[0.9, 3], [0.999, 2]]], expected: 0.998999 }, { args: [[[1, 1]]], expected: 1 }, { args: [[]], expected: 1 }],
      solution: `function availability(tiers) {
  const total = tiers.reduce((product, [a, n]) => product * (1 - (1 - a) ** n), 1);
  return Math.round(total * 1e6) / 1e6;
}`,
    }),
    challenge({
      id: 'decision-matrix', title: t('Matriz de decisão', 'Decision matrix'),
      prompt: t('`weights` dá o peso de cada atributo e `options` as notas de cada alternativa. Devolva os nomes das alternativas da maior para a menor nota ponderada (empate: ordem alfabética). Atributo sem nota vale 0.', '`weights` gives the weight of each attribute and `options` the scores of each alternative. Return the names from highest to lowest weighted score (ties: alphabetical). A missing score counts as 0.'),
      functionName: 'rank', params: 'weights: Record<string, number>, options: Record<string, Record<string, number>>', returns: 'string[]',
      cases: [{ args: [{ cost: 1, speed: 3 }, { a: { cost: 5, speed: 1 }, b: { cost: 1, speed: 4 } }], expected: ['b', 'a'] }, { args: [{ cost: 1 }, { z: { cost: 2 }, a: { cost: 2 } }], expected: ['a', 'z'] }, { args: [{ cost: 2, team: 1 }, { x: { team: 5 }, y: { cost: 3 } }], expected: ['y', 'x'] }, { args: [{}, {}], expected: [] }],
      solution: `function rank(weights, options) {
  const score = (name) => Object.entries(weights).reduce((sum, [key, weight]) => sum + weight * (options[name][key] || 0), 0);
  return Object.keys(options).sort((a, b) => score(b) - score(a) || a.localeCompare(b));
}`,
    }),
  ],
  projects: ['room-booking'],
  designProblems: ['polyglot-marketplace', 'cqrs-orders', 'world-cup-scoreboard', 'video-streaming', 'file-sync'],
};
