# Cyber Lab: laboratório de infraestrutura e cibersegurança

Status: **fases 0 a 5 implementadas; restam verificações que exigem outra máquina e decisões de distribuição**. O estado verificado de cada item está em [Andamento](#11-andamento).

Decisões já tomadas:

- **Só app desktop.** A versão web está sendo removida; o Cyber Lab é projetado para o Electron.
- **Emulador do driver A: v86** (código aberto, licença BSD-2).
- **Idiomas: pt-BR e en**, como o resto do sistema (ver [Idiomas](#idiomas)).

## 0. Restrição central

> O usuário não instala nada e não abre vários apps. Todo o laboratório (máquinas, rede, terminais, topologia, validação) acontece dentro do SystemLab.

Isso muda a arquitetura do prompt original. Proxmox, KVM e Kubernetes em hosts dedicados exigem infraestrutura que o usuário não tem. A plataforma precisa de um **runtime embutido**, escolhido por camadas. Como o produto é só desktop, o runtime pode usar o processo principal do Electron, o disco local e processos filhos, o que a versão web nunca permitiria.

## 1. Arquitetura de produto

**Posicionamento.** O SystemLab hoje treina design (canvas, juízes, trilhas). O Cyber Lab adiciona o lado *operar*: construir, quebrar, proteger e depurar sistemas reais. Reaproveita o que já existe:

| Já existe | Uso no Cyber Lab |
|---|---|
| Trilhas de cibersegurança e DevSecOps (18 módulos) | Cada módulo ganha labs práticos ligados às aulas |
| Canvas React Flow | Editor de topologia (nós = máquinas, arestas = links de rede) |
| Juízes de IA | Revisão do relatório técnico final e do incidente |
| Grafo de habilidades | Labs concluídos alimentam as habilidades |
| Redimensionadores e painéis do workspace | Layout terminal + topologia + missão |
| App desktop (Electron) | Hospeda o runtime pesado, como já faz com a voz |

**O que é um lab.** Um pacote declarativo: topologia, imagens, missões, validadores, dicas, relatório. Pacotes são conteúdo (como os packs do hub), não código da plataforma.

**Personas e trilhas.** As oito trilhas do prompt (Systems, DevOps, Platform, DevSecOps, Analyst, Pentester, Security Engineer, Cloud Security) são listas ordenadas de labs. Nenhuma tem lab próprio. Isso permite começar por poucos labs e crescer sem mexer na plataforma.

**Seções de UI.** Fase 1: Labs, Meus ambientes, Topologia, Terminal, Progresso. As demais seções do prompt (SOC, Red Team, Blue Team, Kubernetes) são *visões* sobre o mesmo ambiente, ativadas por tipo de lab.

**Fora de escopo declarado.** Videoaulas, multiple-choice como avaliação principal, e simulação com respostas pré-programadas. A validação lê o estado real da máquina.

## 2. Arquitetura técnica

```
┌──────────────────────── SystemLab (um app) ────────────────────────┐
│ Renderer (React, dentro do Electron)                               │
│  Topologia · Terminais (xterm.js) · Missões · Relatório            │
│        │ WebSocket 127.0.0.1 (terminal, eventos) │ REST (ciclo de vida) │
│ API local (NestJS) ─ LabService ─ Scheduler ─ AssessmentEngine           │
│        │                                                           │
│  ┌─────┴──────────── LabRuntime (interface) ─────────────┐         │
│  │ Driver A: WASM (v86)   Driver B: QEMU local   Driver C: remoto  │
│  │ no renderer, Workers   processo filho         opcional, depois  │
│  └────────────────────────────────────────────────────────┘        │
│ Persistência: PostgreSQL / PGlite (já existente)                   │
└────────────────────────────────────────────────────────────────────┘
```

**Interface `LabRuntime`** é a decisão mais importante. A plataforma nunca fala com um hipervisor; fala com a interface:

```ts
interface LabRuntime {
  capabilities(): RuntimeCaps;                       // SO, arquiteturas, snapshots, CPU/RAM máx.
  create(spec: LabSpec): Promise<EnvironmentId>;     // rede + nós, parados
  start(env, node?) / stop(env, node?) / destroy(env): Promise<void>;
  exec(env, node, cmd, opts): Promise<ExecResult>;   // usado pelo validador
  attachTerminal(env, node): DuplexStream;           // console serial / pty
  snapshot(env, node, name) / restore(env, node, name): Promise<void>;
  capture(env, link): AsyncIterable<Frame>;          // tráfego da rede, para análise
  stats(env, node): Promise<NodeStats>;
}
```

Nada fora do driver conhece QEMU, WASM ou o host. O validador usa só `exec`, o terminal só `attachTerminal`.

### Os três drivers

| | A. WASM (v86, no renderer) | B. QEMU local | C. Remoto (opcional) |
|---|---|---|---|
| Como roda | v86 (emulador x86 em WebAssembly) dentro de Web Workers do renderer | QEMU baixado sob demanda pelo app desktop, com aceleração do SO (WHPX/HVF/KVM) ou TCG | Hosts KVM/Proxmox operados pelo produto |
| Instalação do usuário | Nenhuma, o v86 vai junto com o app | Um clique, uma vez (mesmo padrão da voz: pasta `SystemLab-labs`, tamanho informado antes) | Nenhuma |
| Funciona offline | Sim, após cache | Sim | Não |
| SOs | Linux 32-bit leve (Alpine, Debian mínimo, Buildroot) | Linux 64-bit completo, Kali; Windows com licença de avaliação | Tudo, inclusive Windows Server/AD |
| Desempenho | Baixo; bom para shell, rede e firewall | Bom com aceleração | Bom |
| Custo para o produto | Zero | Zero | Alto (infra, abuso, suporte) |
| Isolamento | Sandbox do Chromium (Web Worker, sem Node) | Processo QEMU sem acesso ao host além do que é mapeado | Rede e hosts dedicados |

**Regra de produto.** Cada lab declara o menor driver que o atende. Labs de shell, permissões, rede, firewall, SSH, tcpdump e análise de logs rodam no **driver A**, ou seja, funcionam logo ao abrir, sem instalar nada. Labs de Kubernetes, pilhas pesadas, Kali com ferramentas grandes e Windows pedem **B** (ou **C**, se um dia existir). O app escolhe o melhor disponível e explica o motivo quando um lab precisa de mais.

**Por que não só containers.** Docker não é requisito aceitável (instalação) e não isola o suficiente para labs ofensivos. Containers continuam úteis *dentro* de uma VM (Docker e k3s rodando no guest), que é como o aluno de DevOps os usa.

### Rede virtual

Switch L2 virtual implementado pela plataforma, por ambiente:

- Driver A: o v86 expõe o adaptador ethernet de cada VM ao JS (eventos de envio e recepção de frames); um `VirtualSwitch` em TypeScript encaminha frames entre portas (aprendizado de MAC, VLAN tag/untag, mirror port para captura).
- Driver B: QEMU com `-netdev socket`/`stream` apontando para o mesmo `VirtualSwitch` no processo da API.
- Roteamento, NAT e firewall **não são simulados pela plataforma**: ficam em uma VM de roteador do lab (Alpine com nftables). Assim o aluno configura o roteador de verdade, e o `capture` mostra o resultado real.
- Saída para a internet: **desligada por padrão**; um nó "uplink" opt-in, com allowlist por lab.

A captura vem do `VirtualSwitch`, sem agente no guest. O app exibe os frames em uma visão tipo Wireshark simplificada e exporta `.pcap`.

### Terminal

xterm.js no renderer. Driver A: console serial do v86 direto no Worker. Driver B/C: WebSocket autenticado (token que só a janela tem, 127.0.0.1) para a API, que faz bridge com o console serial do guest. Sem SSH exposto ao host; SSH dentro da rede virtual é parte do lab. Vários terminais por nó, troca de nó sem perder sessão. Transferência de arquivos: upload/download pela API usando `exec` (base64 em chunks) ou disco virtual temporário.

### Persistência de estado

Snapshot de disco por nó. No driver A, o estado serializado do v86 vai para um arquivo na pasta de dados do app, não para o IndexedDB (cota instável). No B, qcow2 com backing file e overlay por ambiente. "Resetar lab" restaura o snapshot inicial; "voltar um passo" restaura o snapshot automático feito a cada missão concluída.

### Validação e avaliação

Motor de avaliação separado do runtime, com validadores declarativos:

```yaml
- id: fw-blocks-db-from-web
  weight: 15
  check:
    from: web          # nó de origem
    run: "nc -z -w2 10.0.2.10 5432; echo $?"
    expect: { stdout: "1" }     # porta bloqueada
  also:
    from: app
    run: "nc -z -w2 10.0.2.10 5432; echo $?"
    expect: { stdout: "0" }     # mas o app ainda alcança
```

Tipos: `exec` (saída e código de saída), `file` (existência, conteúdo, permissões), `service` (porta aberta, HTTP 200), `traffic` (frame esperado ou proibido no switch), `alert` (evento no SIEM do lab), `state-diff` (mudou em relação ao snapshot). Cada validador é **idempotente e somente leitura**. Resultado = lista de critérios com evidência (comando, saída), usada na nota e no relatório. Os critérios do prompt (correção, disponibilidade, postura de segurança, qualidade, automação, eficiência, documentação, tempo) viram pesos por lab, calculados a partir desses checks mais métricas do `stats`. O relatório técnico escrito pelo aluno é avaliado pelos juízes de IA já existentes, usando as evidências como contexto.

## 3. Arquitetura de infraestrutura

- **Local-first.** Versão desktop: API + PGlite + driver B no mesmo processo Electron/Node. Nenhum serviço externo.
- **Imagens.** Catálogo versionado e assinado (hash SHA-256 verificado antes de usar). Imagens base pequenas e derivadas por camadas (overlay) para que um lab de 4 nós não custe 4 discos completos. Download sob demanda, cache em pasta escolhida pelo usuário, como a voz.
- **Driver C (opcional, só se houver modelo de negócio).** Sem versão web, ele deixa de ser necessário para alcançar usuários; serviria apenas a quem não tem máquina para o driver B. Pool de hosts KVM atrás de um serviço `lab-agent` que implementa o mesmo `LabRuntime` por gRPC. A API principal nunca expõe a API do hipervisor ao renderer. Scheduler por cota (CPU/RAM/ambientes simultâneos por conta), TTL por ambiente, destruição automática.
- **Observabilidade.** Métricas do próprio runtime (ambientes ativos, tempo de boot, falhas de validação) e log de auditoria de ações administrativas.
- **Windows/AD.** Só nos drivers B e C, e só com mídia de avaliação oficial baixada pelo usuário ou hospedada pelo produto. Não redistribuir imagens Windows. Decisão de licenciamento pendente.
- **Kubernetes.** Labs de K8s rodam k3s dentro de 1 a 3 VMs Linux (driver B/C). O modo "Kubernetes simulado" para o driver A é um *fallback didático* que usa o simulador de manifests existente nas trilhas; deve ser rotulado como simulação, nunca como cluster real.
- **Nuvem simulada.** AWS/Azure/GCP por emulador local (ex.: LocalStack-like em uma VM) para IAM, buckets e redes. Rotulado como emulação.

## 4. Threat model

Ativos: máquina do usuário, dados do SystemLab (chaves de IA, progresso), host do driver C, outros usuários.

| # | Ameaça | Vetor | Mitigação |
|---|---|---|---|
| T1 | Escape do guest para o host | Bug no emulador, dispositivo mapeado | Driver A: sandbox do Chromium (Worker sem acesso a Node; `contextIsolation` ligado e o renderer sem `nodeIntegration`). Driver B: QEMU sem `-virtfs`, sem USB/clipboard, usuário sem privilégios, binário com hash fixado, atualizações assinadas |
| T2 | Lab ofensivo atacando a rede real do usuário | Guest com saída para a LAN/internet | Sem rede do host por padrão; `uplink` opt-in com allowlist; bloqueio de RFC1918, link-local e metadata (`169.254.169.254`) mesmo quando há uplink |
| T3 | Lab usado como plataforma de ataque a terceiros | Uplink aberto, Kali com ferramentas | Sem uplink em labs ofensivos; alvos vulneráveis só dentro do ambiente; termos de uso e escopo exibidos na abertura do lab |
| T4 | Acesso entre ambientes de usuários (driver C) | Rede compartilhada | Switch virtual por ambiente, sem ponte entre ambientes, namespaces de rede por host, sem rota entre bridges |
| T5 | Abuso de recursos | Fork bomb, mineração | Cotas de CPU/RAM/disco/ambientes, TTL, teto de tempo de CPU, matança por inatividade |
| T6 | Fuga de segredos da plataforma | Guest lê a API pelo localhost | A API do desktop já exige token que só a janela tem e escuta só em 127.0.0.1; guests não alcançam o loopback do host |
| T7 | Imagem adulterada ou maliciosa | Download comprometido | Catálogo assinado, hash verificado, imagens construídas por pipeline reproduzível (Packer) |
| T8 | Validador manipulado pelo aluno | Aluno faz o `exec` do validador mentir (por exemplo, substitui `nc`) | Validadores usam binários e scripts injetados pelo runtime no momento da checagem, não os do guest, e comparam com estado observado fora do guest (switch, portas, hash de arquivos) |
| T9 | Conteúdo de lab malicioso (packs da comunidade) | Pack com spec que abre uplink ou monta pasta do host | Specs são dados validados por schema; capacidades perigosas (`uplink`, mapeamento de disco) proibidas em packs da comunidade ou exigem consentimento explícito na UI |
| T10 | Desligamento de emergência | Abuso, bug | Botão "destruir tudo" local; no driver C, kill switch administrativo e auditoria |

Princípios: negar por padrão, cada ambiente em seu domínio de rede, nada da API do hipervisor no renderer, ações sensíveis registradas.

## 5. Modelo de dados

Mesmas tabelas e SQL no PGlite e no PostgreSQL, como o resto do app.

```
lab_definition   id, slug, version, title, difficulty, est_minutes, driver_min, spec_json, pack_id
lab_path         id, slug, title, persona;  lab_path_item(path_id, lab_id, position)
environment      id, user_id, lab_id, lab_version, driver, state, created_at, expires_at, destroyed_at
env_node         id, environment_id, name, image_id, cpu, ram_mb, disk_mb, state, snapshot_ref
env_network      id, environment_id, name, cidr, vlan, kind(private|isolated|uplink)
env_link         node_id, network_id, mac, ip
snapshot         id, node_id, name, kind(auto|manual|baseline), size_bytes, created_at
mission_state    environment_id, mission_id, status, started_at, done_at
check_result     id, environment_id, check_id, passed, score, evidence_json, ran_at
lab_attempt      id, user_id, lab_id, environment_id, score, score_breakdown_json, report_md, judged_at
image            id, name, os, arch, version, sha256, size_bytes, source_url
audit_event      id, user_id, environment_id, action, detail_json, at
quota            user_id, max_envs, max_cpu, max_ram_mb, max_disk_mb
```

`environment.state`: `creating | stopped | running | resetting | destroying | destroyed | failed`. Progresso e habilidades continuam nas tabelas atuais; `lab_attempt` apenas alimenta o grafo existente.

## 6. API

Prefixo `/api/labs`. Zod nos corpos, como o resto da API.

```
GET    /labs                          catálogo (filtros: path, difficulty, driver)
GET    /labs/:slug                    definição, missões, pré-requisitos
GET    /runtime                       drivers disponíveis, imagens instaladas, cotas
POST   /runtime/images/:id/install    baixa imagem (progresso por SSE)

POST   /environments                  { labSlug, driver? } → cria ambiente
GET    /environments                  meus ambientes
GET    /environments/:id              estado, nós, redes, missões
POST   /environments/:id/nodes/:n/{start|stop|restart}
POST   /environments/:id/nodes/:n/snapshots        { name }
POST   /environments/:id/nodes/:n/restore          { snapshot }
POST   /environments/:id/reset        volta ao baseline
DELETE /environments/:id              destrói e libera recursos

WS     /environments/:id/nodes/:n/terminal         bytes do console serial
WS     /environments/:id/events                    estado, métricas, resultado de checks
GET    /environments/:id/capture?link=…            stream de frames / .pcap

POST   /environments/:id/missions/:m/validate      roda os checks da missão
POST   /environments/:id/finish                    nota final + relatório
POST   /environments/:id/report                    { markdown } → julgamento por IA
GET    /attempts, /attempts/:id                    histórico e portfólio
```

Construção de topologia pelo usuário (labs livres): `POST /environments/:id/nodes`, `/networks`, `/links`, com validação de cota e de capacidades do driver. No driver A, parte dessa API roda no cliente; o contrato é o mesmo.

## 7. Ciclo de vida de um lab

```
escolher lab → checar driver e imagens → [baixar imagens] → criar ambiente
   → criar redes e switch → criar nós (overlay sobre imagem) → boot → provisionar
   (cloud-init/script de seed: IPs, usuários, serviços vulneráveis)
   → snapshot "baseline" → missões (a cada missão: validar → snapshot automático)
   → finalizar → nota + relatório → destruir (ou manter até o TTL)
```

Regras:

- **Falha em qualquer passo** leva a `failed` e dispara limpeza: processos mortos, overlays e rede apagados, entrada no audit. Nenhum estado fica "meio criado".
- **Destruição é idempotente.** Chamar duas vezes é seguro. Ao abrir o app, um reconciliador destrói ambientes órfãos (processo QEMU sem ambiente, overlay sem registro).
- **TTL e inatividade** pausam e depois destroem; o estado persistido permite retomar enquanto o snapshot existir.
- **Cotas** verificadas em `create`, não só na UI.

## 8. Plano de entrega

| Fase | Entrega | Pronto quando |
|---|---|---|
| 0 | Spike do driver A com v86: 2 VMs Alpine em Workers do renderer ligadas por `VirtualSwitch`, ping entre elas, terminal xterm.js | Medidos tempo de boot, RAM e tamanho de snapshot; confirma que o v86 aguenta SSH, nftables e tcpdump, ou aponta o que migra para o driver B |
| 1 | **MVP**: `LabRuntime` + driver A + lab "Build Your First Network" (2 VMs, sub-rede, SSH, firewall, captura, validação, destruição) | O aluno completa o lab sem instalar nada; testes cobrem ciclo de vida, limpeza, validadores e cotas |
| 2 | Editor de topologia (reusa o canvas), snapshots, mais labs de Linux e redes, 3 trilhas | Aluno monta topologia própria e valida |
| 3 | Driver B (QEMU embutido, instalação sob demanda), labs de DevOps e DevSecOps (Docker e k3s no guest) | Lab de K8s real roda no desktop |
| 4 | Labs ofensivos e defensivos (alvos vulneráveis, Suricata/Wazuh em VM), Red vs Blue | Alertas gerados e verificados pelo motor |
| 5 | Driver C, Windows/AD, nuvem emulada | Decisão de negócio, ver abaixo |

Definição de pronto de cada feature segue o prompt: backend, operação real, interação, validação, tratamento de falhas, limpeza, fronteiras de segurança e testes.

## 9. Riscos e limites honestos

- **WASM x86 é lento e 32-bit.** Serve para shell, rede, firewall, logs e serviços leves. Não serve para K8s, Windows, Kali completo, Elastic/Wazuh. Por isso os drivers B e C existem; o MVP não deve prometer o resto.
- **Zero instalação e VMs reais pesadas são incompatíveis no limite.** O que o produto consegue prometer é "nada para instalar *além de um download de imagens dentro do próprio SystemLab*". Labs pesados exigem o driver B, ou seja, uma máquina com RAM e aceleração suficientes; o app deve checar isso antes de oferecer o lab.
- **Driver C é um negócio de infraestrutura**: custo, abuso, suporte, moderação. Só vale se houver modelo de cobrança.
- **QEMU embutido** pesa dezenas de MB e tem ciclo próprio de CVEs; precisa de pipeline de atualização assinada.
- **Windows** depende de licenciamento; sem solução jurídica, AD fica fora.
- **Conteúdo ofensivo** segue a regra já adotada nas trilhas: foco educacional, escopo e autorização explícitos, alvos só dentro do lab, sem exploits armados contra sistemas reais.
- **Validação por `exec` no guest é manipulável** (T8); parte dos checks precisa ser observada fora do guest.

## 10. Perguntas em aberto

1. **Driver C existe?** Sem versão web, só vale para quem não aguenta o driver B. Recomendação: não construir agora.
2. **Windows/AD**: há caminho de licenciamento aceitável? Sem ele, fica fora.
3. **Packs de labs da comunidade**: permitir desde a fase 2 (o hub já suporta packs) ou só conteúdo próprio até o T9 estar implementado.
4. **Requisitos mínimos de hardware** para o driver B (RAM, virtualização habilitada na BIOS/Hyper-V): definir após medir na fase 3.

## Idiomas

Tudo que o aluno lê existe em **pt-BR e en**, seguindo o mecanismo que as trilhas já usam (`services/shared/i18n`, `request-locale` na API):

- **Definição do lab**: título, objetivos, missões, dicas, documentação e texto do relatório como `{ 'pt-BR': …, en: … }`. O schema do lab rejeita pack com idioma faltando (o CI do hub já valida packs).
- **Validadores** não têm texto de interface: devolvem códigos de motivo (`fw.port_still_open`) que a UI traduz. Assim a evidência bruta (saída de comando) fica intacta e o feedback sai no idioma do usuário.
- **Imagens das VMs** têm locale do guest em `C.UTF-8` por padrão; o teclado e o idioma do shell do guest não são traduzidos (faz parte do aprendizado). A UI da plataforma e os enunciados são.
- **Relatório e juízes de IA**: o prompt recebe o idioma ativo e o aluno escreve no idioma que preferir; o feedback volta no idioma da interface.
- **Teste**: um teste de catálogo falha se qualquer lab, missão, dica ou código de motivo não tiver as duas traduções.

## 11. Andamento

Só é marcado o que foi implementado **e verificado** (teste ou execução real).

### Fase 0: spike do driver A
- [x] Imagem Linux 32-bit montada por script reproduzível, com hashes fixados (`npm run lab-image`, Alpine 3.25.1)
- [x] v86 dá boot na imagem com console serial
- [x] Duas VMs ligadas pelo `VirtualSwitch` trocam ping
- [x] nftables, tcpdump e SSH funcionam no guest
- [x] Medidos tempo de boot, RAM e tamanho de snapshot: 2 VMs prontas em ~10 s, 128 MB por VM, snapshot de 77 MB por VM

### Fase 1: MVP
- [x] Schema de lab e catálogo bilíngue com teste de traduções
- [x] `VirtualSwitch` (MAC, VLAN, captura, export `.pcap`)
- [x] Interface `LabRuntime` e driver A
- [x] Motor de avaliação (`exec`, `file`, `service`, `traffic`) com códigos de motivo
- [x] Lab "Build Your First Network"
- [x] API e persistência (ambientes, resultados, tentativas, auditoria, cotas)
- [x] UI: catálogo, ambiente, terminais, missões, captura, destruição
- [x] Ciclo de vida: limpeza em falha, destruição idempotente, órfãos
- [x] Testes de ciclo de vida, limpeza, validadores e cotas
- [x] Lab completado de ponta a ponta no app (app Electron e app empacotado, nota 100)

### Fase 2: topologia e conteúdo
- [x] Snapshots e reset (em memória)
- [x] Editor de topologia (reusa o canvas)
- [x] Mais labs de Linux e redes
- [x] Três trilhas (4 trilhas, 13 labs)
- [x] Progresso alimenta o grafo de habilidades
- [x] Relatório julgado pelos juízes de IA (testado com provedor simulado e, no app, com o Claude CLI)

### Fase 3: driver B e DevOps
- [x] Driver B (QEMU) com instalação sob demanda (593 MB de download, exige WHPX; sem snapshots nem reset)
- [x] Labs de DevOps e DevSecOps (Docker e k3s no guest) (`docker-build-and-harden`, `kubernetes-first-cluster`)

### Fase 4: ofensivo e defensivo
- [x] Labs ofensivos com alvos vulneráveis isolados
- [x] Labs defensivos com alertas verificados pelo motor
- [x] Red vs Blue (atacante roteirizado)

### Fase 5
- [x] Driver C (host remoto opcional, `docs/LAB-AGENT.md`): host Windows com Hipervisor, executado a partir do repositório, testado só em loopback
- [x] Active Directory com Samba AD (`samba-active-directory`, driver B). Não é Windows Server; verificado em VMs reais, ainda não pela interface; Group Policy não é coberto
- [ ] Windows Server (segue fora por licenciamento)
- [x] Nuvem emulada (`emulated-cloud-security`): emulador didático próprio (IAM, buckets, security group), completado no app

### Desvios e limites conhecidos
- O motor de avaliação é TypeScript compartilhado e roda no renderer (onde estão as VMs), não na API como na seção 2.
- O v86 tem uma só placa de rede: nós com várias interfaces usam subinterfaces VLAN chamadas `eth0`, `eth1` sobre `trunk`.
- Snapshots ficam só em memória; fechar o app encerra o ambiente.
- T8 segue aberto: `exec`, `file` e `service` usam binários do guest, que um aluno root pode forjar. Só `traffic` é observado fora da VM.
- Os tipos de check `alert` e `state-diff` não foram criados; alertas são verificados por `exec`/`file`.
- A imagem do guest contém software GPL/LGPL (Alpine, SeaBIOS): revisar as obrigações de redistribuição antes de publicar o instalador.
- Driver B: os canais são sockets em loopback (named pipes travavam no Windows), aceitos só depois de confirmar que o processo do QEMU é o dono. Sem WHPX os labs não sobem (TCG passou de 300 s).
- Driver B: o Alpine remove versões antigas de pacotes; `lab-qemu/lock.json` precisa de `--update` periódico ou a primeira instalação falha.
- Cota: 1024 MB para labs v86, 6144 MB para labs QEMU.
- Driver B: o sistema da VM fica em memória; abaixo de 1536 MB por máquina ela não sobe (o teste de catálogo exige o mínimo).
- O lab Samba AD precisa de 4 GB de memória livre no momento do boot.
- O download do motor QEMU é de cerca de 632 MB.

### Pendências
- [x] Testar o relatório com um provedor de IA real (Claude CLI)
- [x] Testar o instalador NSIS nesta máquina (instalar, completar o primeiro lab, desinstalar)
- [ ] Testar o instalador e o driver C a partir de uma segunda máquina
- [x] Testar "cancelar" e "escolher pasta" da instalação do driver B (diálogos nativos simulados no teste)
- [x] Corrigir o teste de packs do hub na API (número esperado estava fixo)
- [ ] Completar o lab Samba AD pela interface em uma máquina com 4 GB livres
- [ ] Revisar obrigações GPL/LGPL antes de distribuir o instalador
