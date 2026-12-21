# Agente de laboratórios (driver C)

Opcional e desligado por padrão. Permite rodar os laboratórios avançados (QEMU) em outro computador seu, enquanto o SystemLab continua neste.

## Requisitos do host

- Windows com a "Plataforma do Hipervisor do Windows" ativada, como no driver B. Linux e macOS não são suportados.
- Uma cópia deste repositório com Node 24 e `npm install` executado.

## Rodar

Só no próprio computador (padrão, escuta em `127.0.0.1:47620`):

```
node services/systemlab-desktop/scripts/lab-agent.cjs --install
```

`--install` autoriza o download do motor (cerca de 600 MB) caso ainda não esteja em `%LOCALAPPDATA%\SystemLab-labs`; `--dir` escolhe outra pasta.

Na primeira execução o token é gerado no arquivo `agent-token` dessa pasta. Copie o conteúdo para o app em **Labs → Host remoto de laboratórios**. A variável de ambiente `LAB_AGENT_TOKEN` (mínimo 32 caracteres) substitui o arquivo. Quem tem o token executa comandos nas máquinas virtuais e consome os recursos do host: trate-o como uma senha.

## A partir de outro computador

**Por túnel SSH (recomendado).** O agente continua só em `127.0.0.1`; no computador do app:

```
ssh -L 47620:127.0.0.1:47620 usuario@host
```

No app, use o endereço `127.0.0.1` e a porta `47620`, sem certificado.

**Direto, com TLS.** Fora do loopback o agente só inicia com certificado. Exemplo com certificado próprio:

```
openssl req -x509 -newkey rsa:2048 -nodes -days 365 -subj "/CN=lab-host" -keyout lab-agent.key -out lab-agent.crt
node services/systemlab-desktop/scripts/lab-agent.cjs --host 0.0.0.0 --cert lab-agent.crt --key lab-agent.key
```

No app, informe o endereço do host e cole o conteúdo de `lab-agent.crt` no campo do certificado: a conexão passa a aceitar somente esse certificado. A chave `lab-agent.key` fica no host. Sem certificado colado, o app exige um certificado emitido por uma autoridade reconhecida.

Liberar a porta no firewall é uma decisão sua; o agente não altera o firewall. Não o exponha à internet.

## O que o agente garante

- Um app autenticado por vez é dono de um laboratório; só existe um laboratório por host.
- Fechar a conexão, ficar 60 s sem responder ou atingir `--ttl-minutes` (padrão 240) destrói as máquinas.
- Máximo de 4 máquinas, 6144 MB no total, e recusa quando não há memória livre.
- As máquinas não têm saída para a rede do host: só o switch virtual do laboratório.
- 10 falhas de autenticação em um minuto bloqueiam novas conexões por até um minuto.

Sem TLS, outro programa do próprio computador que ocupe a porta antes do agente receberia o token; com o certificado fixado isso não acontece.
