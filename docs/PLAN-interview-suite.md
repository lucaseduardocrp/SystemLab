# Plano: suíte de preparação para entrevistas

Branch: `feat/interview-suite`. Cada item é marcado quando está implementado **e** verificado.

## O que as imagens pedem

| Imagem | Recurso | Onde fica no SystemLab |
|---|---|---|
| 5, 8–11 | Problema de algoritmo: descrição, solução escrita, meu código, testes, visualização passo a passo, assistente de IA | `/dsa` |
| 6 | Rodada de projeto: árvore de arquivos, fases (Orientação, Correção, Extensão, Reviravolta, Debrief), entrevistador, assistente, relatório | `/projects` |
| 7, 12–14 | Entrevista simulada por voz com quadro de arquitetura, estágios, transcrição, nota por estágio | `/interview` |
| 15 | Grafo de habilidades que evolui a cada rodada | `/skills` |

Conteúdo, textos e identidade são próprios (nada é copiado dos sites das imagens).

## Decisões

- **IA**: um único `LlmProvider` com `completeJson` e `streamText`. Chave de API (OpenAI, Anthropic, Gemini, xAI, Ollama, Azure) e CLI (Claude Code, Codex, Gemini CLI), com o isolamento usado no adk (ambiente por lista permitida, sem chaves de API, pasta temporária vazia, árvore de processos encerrada).
- **Voz**: o mesmo desenho do LinguoDeck (VAD, segmentação por pausa, fala frase a frase, interrupção). Ordem: serviços locais (Kokoro em `127.0.0.1:8880`, Whisper em `8081`) → OpenAI por chave → navegador → digitação.
- **Código do usuário**: JavaScript e TypeScript, executados num Web Worker no navegador (com tempo limite). O servidor nunca executa código do usuário.
- **Registros**: entrevistas, rodadas e progresso de DSA usam uma API genérica de documentos; no modo offline, `localStorage`.
- **Testes**: unitários (vitest e `node --test`) e E2E com Playwright usando um servidor de IA/voz falso e uma CLI falsa.

## Fase 1: IA por chave de API e por CLI

- [x] 1.1 Adaptador de CLI (`systemlab-api/src/ai/cli`): processo, specs de Claude/Codex/Gemini, parsers
- [x] 1.2 Provedores `claude-cli`, `codex-cli`, `gemini-cli` (com detecção de instalação)
- [x] 1.3 `streamText` em todos os provedores de API
- [x] 1.4 Papel "assistente" nas configurações (provedor e modelo usados por entrevistador, assistente e correções)
- [x] 1.5 Endpoints `POST /api/ai/chat` (NDJSON), `POST /api/ai/json`, `GET /api/ai/status`
- [x] 1.6 Tela de configurações: CLIs e assistente
- [x] 1.7 Testes da API (CLI, streaming, endpoints)

## Fase 2: base comum no web

- [x] 2.1 API de registros (`/api/records/:kind`) e `practiceStore` (HTTP e local)
- [x] 2.2 Cliente de IA com streaming
- [x] 2.3 Componentes reutilizáveis: editor de código, abas, contagem regressiva, chat do assistente
- [x] 2.4 Executor de código em Web Worker (JS/TS, módulos virtuais, mini framework de testes)
- [x] 2.5 Navegação: DSA, Projetos, Entrevista, Habilidades

## Fase 3: preparação DSA

- [x] 3.1 Catálogo de 12 problemas (enunciado pt-BR/en, exemplos, dicas, solução escrita, código, testes)
- [x] 3.2 Testes do catálogo: a solução de referência passa em todos os casos
- [x] 3.3 Lista de problemas com filtros e progresso
- [x] 3.4 Página do problema: descrição, solução (revelável), meu código, notas
- [x] 3.5 Executar, enviar, casos de teste personalizados, histórico de envios
- [x] 3.6 Visualização passo a passo com controles e entrada personalizada
- [x] 3.7 Assistente de IA (dica, explicar, depurar)

## Fase 4: rodadas de projeto

- [x] 4.1 Três cenários fictícios (arquivos, bug inicial, extensão, reviravolta, testes ocultos, perguntas)
- [x] 4.2 Testes dos cenários: o código inicial falha, a referência passa
- [x] 4.3 Lista de cenários e histórico
- [x] 4.4 Sala da rodada: árvore de arquivos, editor, fases, cronômetro, testes
- [x] 4.5 Entrevistador e assistente de IA (aplicar trecho sugerido no arquivo)
- [x] 4.6 Relatório: testes ocultos + rubrica avaliada pela IA (ou pré-avaliação sem IA)

## Fase 5: voz

- [x] 5.1 Motor de áudio (VAD, segmentador, WAV, reamostragem, frases, fila de fala)
- [x] 5.2 Controlador da chamada (turnos, interrupção, mudo, erros), com testes
- [x] 5.3 Proxy de voz na API (`/api/voice/*`) para Kokoro, Whisper, Smart Turn e OpenAI
- [x] 5.4 Adaptadores do navegador (microfone, reprodução, reconhecimento e síntese nativos)
- [x] 5.5 Configurações de voz

## Fase 6: entrevista simulada

- [x] 6.1 Extrair o estado do canvas para um hook reutilizável (workspace continua igual)
- [x] 6.2 Tela de preparação: problema (surpresa ou escolhido), duração, estilo, voz ou texto
- [x] 6.3 Prompts do entrevistador e da avaliação (`shared/interview`), com testes
- [x] 6.4 Sala da chamada: estágios, quadro, cronômetro, "mostrar meu quadro", transcrição, estado da voz
- [x] 6.5 Relatório com nota por estágio e histórico

## Fase 7: grafo de habilidades

- [x] 7.1 Cálculo das habilidades a partir dos registros (com testes)
- [x] 7.2 Grafo radial em SVG, legenda e painel da habilidade

## Fase 8: E2E, acabamento e entrega

- [x] 8.1 Playwright: infraestrutura (servidor falso de IA e voz, CLI falsa, banco temporário)
- [x] 8.2 E2E: DSA
- [x] 8.3 E2E: rodada de projeto
- [x] 8.4 E2E: entrevista por texto e por voz (microfone falso)
- [x] 8.5 E2E: habilidades, configurações (CLI) e regressão do workspace
- [x] 8.6 Modo offline e app desktop (microfone, bundle) verificados
- [x] 8.7 Verificação com a CLI real do Claude
- [x] 8.8 README atualizado
- [x] 8.9 Revisão final, suíte completa e commit
