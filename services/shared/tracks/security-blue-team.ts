import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const blueTeam: TrackModule = {
  id: 'blue-team-forensics', area: 'security', level: 'senior',
  title: t('Blue team, resposta a incidentes e forense', 'Blue team, incident response and forensics'),
  summary: t('Monitoramento e SIEM, resposta a incidentes, forense digital, análise básica de malware e caça a ameaças.', 'Monitoring and SIEM, incident response, digital forensics, basic malware analysis and threat hunting.'),
  lessons: [
    lesson('security-monitoring', t('Monitoramento de segurança e detecção', 'Security monitoring and detection'), t(
      `## Logs e SIEM
Não se detecta o que não se registra. Colete logs de autenticação, servidores, rede, nuvem e aplicações, com **horário sincronizado (NTP)** e retenção adequada. Um **SIEM** centraliza, normaliza e correlaciona esses eventos e gera **alertas**.

## O SOC
- **Nível 1**: triagem de alertas, descarta falsos positivos, escala.
- **Nível 2**: investigação e resposta inicial.
- **Nível 3**: caça a ameaças, engenharia de detecção, casos complexos.

## Triagem de alertas
Para cada alerta: o que disparou? o ativo é crítico? há contexto (usuário, IP, horário)? é **verdadeiro positivo**, **falso positivo** ou **benigno**? Alertas demais causam **fadiga**; ajuste regras com base nos falsos positivos.

## MITRE ATT&CK
Base de conhecimento de **táticas** (o objetivo: acesso inicial, persistência, movimento lateral, exfiltração) e **técnicas** (o como). Serve de vocabulário comum e para medir a **cobertura** das suas detecções.

## Engenharia de detecção
Detecções são código: versionadas, testadas e revisadas. **Sigma** é um formato aberto e neutro para descrever regras de log:
\`\`\`yaml
title: Muitas falhas de login SSH
logsource: { product: linux, service: auth }
detection:
  selection: { message|contains: 'Failed password' }
  condition: selection | count() by src_ip > 10
\`\`\`

## Inteligência de ameaças
**IOCs** (IPs, domínios, hashes) são úteis, mas perecem rápido; **TTPs** (comportamento) duram mais. Valide a fonte e a data antes de bloquear.`,
      `## Logs and SIEM
You cannot detect what you do not record. Collect authentication, server, network, cloud and application logs, with **synchronised time (NTP)** and proper retention. A **SIEM** centralises, normalises and correlates those events and raises **alerts**.

## The SOC
- **Tier 1**: alert triage, discards false positives, escalates.
- **Tier 2**: investigation and first response.
- **Tier 3**: threat hunting, detection engineering, complex cases.

## Alert triage
For each alert: what fired? is the asset critical? is there context (user, IP, time)? is it a **true positive**, a **false positive** or **benign**? Too many alerts cause **fatigue**; tune rules based on false positives.

## MITRE ATT&CK
A knowledge base of **tactics** (the goal: initial access, persistence, lateral movement, exfiltration) and **techniques** (the how). It is a shared vocabulary and a way to measure the **coverage** of your detections.

## Detection engineering
Detections are code: versioned, tested and reviewed. **Sigma** is an open, vendor-neutral format for describing log rules:
\`\`\`yaml
title: Many SSH login failures
logsource: { product: linux, service: auth }
detection:
  selection: { message|contains: 'Failed password' }
  condition: selection | count() by src_ip > 10
\`\`\`

## Threat intelligence
**IOCs** (IPs, domains, hashes) are useful but perish fast; **TTPs** (behaviour) last longer. Validate the source and date before blocking.`), [
      ask(t('Qual a função principal de um SIEM?', 'What is the main role of a SIEM?'),
        t('Centralizar, normalizar e correlacionar eventos para gerar alertas', 'Centralising, normalising and correlating events to raise alerts'),
        [t('Cifrar os discos dos servidores', 'Encrypting server disks'), t('Substituir o firewall', 'Replacing the firewall'), t('Distribuir patches automaticamente', 'Distributing patches automatically')],
        t('Sem correlação, cada log é só um registro isolado.', 'Without correlation each log is just an isolated record.')),
      ask(t('O que é o MITRE ATT&CK?', 'What is MITRE ATT&CK?'),
        t('Uma base de táticas e técnicas de adversários observadas no mundo real', 'A knowledge base of adversary tactics and techniques observed in the real world'),
        [t('Um antivírus de código aberto', 'An open-source antivirus'), t('Um protocolo de criptografia', 'An encryption protocol'), t('Uma certificação de auditoria', 'An audit certification')],
        t('Ajuda a mapear detecções e a falar a mesma língua entre times.', 'It helps map detections and speak the same language across teams.')),
      ask(t('Por que TTPs costumam ser mais valiosos que IOCs isolados?', 'Why are TTPs usually more valuable than isolated IOCs?'),
        t('O comportamento muda menos que IPs, domínios e hashes', 'Behaviour changes less than IPs, domains and hashes'),
        [t('Eles nunca geram falsos positivos', 'They never cause false positives'), t('São sempre públicos e gratuitos', 'They are always public and free'), t('Dispensam logs', 'They need no logs')],
        t('O atacante troca a infraestrutura com facilidade, mas não o jeito de operar.', 'The attacker swaps infrastructure easily, but not the way of operating.')),
    ]),
    lesson('incident-response', t('Resposta a incidentes', 'Incident response'), t(
      `## As fases (NIST SP 800-61 / SANS)
1. **Preparação**: equipe, contatos, playbooks, ferramentas, backups testados, exercícios.
2. **Detecção e análise**: confirmar o incidente, escopo, severidade, linha do tempo.
3. **Contenção**: curto prazo (isolar o host, desabilitar a conta) e longo prazo (reconstruir segmentos).
4. **Erradicação**: remover a causa (malware, contas, vulnerabilidade).
5. **Recuperação**: restaurar de backups limpos, monitorar de perto.
6. **Lições aprendidas**: *post-mortem* sem culpados, com ações e donos.

## Playbooks
Roteiros por tipo de incidente (phishing, credencial vazada, ransomware) que reduzem improviso e tempo de resposta.

## Ransomware
- **Isole** hosts afetados da rede, mas **não desligue** sem pensar: a memória pode guardar evidências.
- Identifique o **paciente zero** e o vetor de entrada.
- Restaure de **backups imutáveis/offline** testados. Pagar não garante recuperação e pode ser ilegal.
- Avalie obrigações legais (LGPD/GDPR: notificar a autoridade e os titulares).

## Comunicação
Defina quem fala com direção, jurídico, clientes e imprensa. Registre **todas** as decisões com horário. Use um canal alternativo caso o e-mail esteja comprometido.

## Cadeia de custódia
Documente quem coletou, quando, onde está e quem acessou cada evidência, com **hash** na coleta. Sem isso a prova perde valor legal.`,
      `## The phases (NIST SP 800-61 / SANS)
1. **Preparation**: team, contacts, playbooks, tools, tested backups, exercises.
2. **Detection and analysis**: confirm the incident, scope, severity, timeline.
3. **Containment**: short term (isolate the host, disable the account) and long term (rebuild segments).
4. **Eradication**: remove the cause (malware, accounts, vulnerability).
5. **Recovery**: restore from clean backups, monitor closely.
6. **Lessons learned**: blameless *post-mortem* with actions and owners.

## Playbooks
Scripts per incident type (phishing, leaked credential, ransomware) that cut improvisation and response time.

## Ransomware
- **Isolate** affected hosts from the network, but **do not power off** without thought: memory may hold evidence.
- Identify **patient zero** and the entry vector.
- Restore from tested **immutable/offline backups**. Paying does not guarantee recovery and may be illegal.
- Assess legal duties (GDPR/LGPD: notify the authority and data subjects).

## Communication
Define who talks to leadership, legal, customers and press. Record **every** decision with a timestamp. Use an alternative channel if email is compromised.

## Chain of custody
Document who collected each piece of evidence, when, where it is and who accessed it, with a **hash** at collection. Without it the evidence loses legal value.`), [
      ask(t('Qual a ordem correta das fases de resposta a incidentes?', 'What is the correct order of incident response phases?'),
        t('Preparação, detecção, contenção, erradicação, recuperação, lições aprendidas', 'Preparation, detection, containment, eradication, recovery, lessons learned'),
        [t('Detecção, recuperação, contenção, preparação, erradicação, lições aprendidas', 'Detection, recovery, containment, preparation, eradication, lessons learned'), t('Contenção, preparação, detecção, recuperação, erradicação, lições aprendidas', 'Containment, preparation, detection, recovery, eradication, lessons learned'), t('Erradicação, contenção, detecção, preparação, recuperação, lições aprendidas', 'Eradication, containment, detection, preparation, recovery, lessons learned')],
        t('Contenção vem antes de erradicação; sem preparação nada funciona bem.', 'Containment comes before eradication; without preparation nothing works well.')),
      ask(t('Por que isolar em vez de simplesmente desligar um host com ransomware?', 'Why isolate rather than simply power off a ransomware-infected host?'),
        t('A memória pode conter evidências e chaves úteis à análise', 'Memory may hold evidence and keys useful to the analysis'),
        [t('Desligar é sempre proibido por lei', 'Powering off is always forbidden by law'), t('O isolamento remove o malware sozinho', 'Isolation removes the malware by itself'), t('Hosts desligados infectam outros', 'Powered-off hosts infect others')],
        t('Isolar contém a propagação e preserva a volatilidade para a forense.', 'Isolating stops the spread and preserves volatile data for forensics.')),
      ask(t('O que a cadeia de custódia garante?', 'What does the chain of custody guarantee?'),
        t('Que a evidência é rastreável e íntegra desde a coleta', 'That evidence is traceable and intact since collection'),
        [t('Que o atacante será identificado', 'That the attacker will be identified'), t('Que o incidente não se repetirá', 'That the incident will not happen again'), t('Que o backup está criptografado', 'That the backup is encrypted')],
        t('Registro de quem, quando e hash tornam a evidência defensável.', 'Records of who, when and a hash make the evidence defensible.')),
    ]),
    lesson('digital-forensics', t('Forense digital', 'Digital forensics'), t(
      `## Princípios
Preserve, não altere, documente. Trabalhe em **cópias** com bloqueio de escrita, nunca no original. Só analise sistemas com **autorização** (da empresa ou ordem legal).

## Ordem de volatilidade
Colete primeiro o que some primeiro:
1. Registradores e cache
2. **Memória RAM**
3. Conexões de rede, processos em execução
4. **Disco**
5. Logs remotos e backups
6. Mídia de arquivamento

## Tipos de forense
- **Disco**: imagem bit a bit; analisa sistema de arquivos, arquivos apagados, artefatos (**Autopsy**, *The Sleuth Kit*).
- **Memória**: processos, conexões, código injetado, chaves (**Volatility**).
- **Rede**: capturas de pacotes e fluxos (**Wireshark**, Zeek).
- **Logs**: autenticação, aplicações, nuvem.

## Integridade com hash
\`\`\`
sha256sum disk.img > disk.img.sha256
sha256sum -c disk.img.sha256
\`\`\`
Se o hash coincide, a cópia é idêntica. Registre-o na cadeia de custódia.

## Linha do tempo
Una eventos de diversas fontes em **UTC**, ordenados por horário: login, execução de processo, arquivo criado, conexão externa. A sequência conta a história e mostra o ponto de entrada. Atenção a **fusos** e a relógios desajustados.

## Análise de logs
Procure o anormal: horários fora do padrão, muitas falhas seguidas de sucesso, contas novas, comandos raros, volume de saída incomum.`,
      `## Principles
Preserve, do not alter, document. Work on **copies** with write blocking, never on the original. Only analyse systems with **authorisation** (from the company or a legal order).

## Order of volatility
Collect first what disappears first:
1. Registers and cache
2. **RAM**
3. Network connections, running processes
4. **Disk**
5. Remote logs and backups
6. Archival media

## Kinds of forensics
- **Disk**: bit-for-bit image; analyses the file system, deleted files, artefacts (**Autopsy**, *The Sleuth Kit*).
- **Memory**: processes, connections, injected code, keys (**Volatility**).
- **Network**: packet captures and flows (**Wireshark**, Zeek).
- **Logs**: authentication, applications, cloud.

## Integrity with hashes
\`\`\`
sha256sum disk.img > disk.img.sha256
sha256sum -c disk.img.sha256
\`\`\`
If the hash matches, the copy is identical. Record it in the chain of custody.

## Timeline
Merge events from several sources in **UTC**, ordered by time: login, process execution, file created, outbound connection. The sequence tells the story and shows the entry point. Beware of **time zones** and skewed clocks.

## Log analysis
Look for the abnormal: off-hours activity, many failures followed by a success, new accounts, rare commands, unusual outbound volume.`), [
      ask(t('Qual evidência deve ser coletada primeiro, segundo a ordem de volatilidade?', 'Which evidence should be collected first, according to the order of volatility?'),
        t('A memória RAM e o estado de rede/processos', 'RAM and network/process state'),
        [t('O disco rígido', 'The hard disk'), t('Os backups em fita', 'Tape backups'), t('A documentação impressa', 'Printed documentation')],
        t('Ao desligar a máquina, a memória se perde.', 'When the machine powers off, memory is lost.')),
      ask(t('Para que serve calcular o hash de uma imagem de disco?', 'What is hashing a disk image for?'),
        t('Provar que a cópia analisada é idêntica à coletada', 'Proving the analysed copy is identical to the collected one'),
        [t('Comprimir o arquivo', 'Compressing the file'), t('Descobrir a senha do usuário', 'Discovering the user password'), t('Apagar arquivos duplicados', 'Deleting duplicate files')],
        t('Qualquer alteração de um bit muda o hash.', 'Any one-bit change alters the hash.')),
      ask(t('Por que montar linhas do tempo em UTC?', 'Why build timelines in UTC?'),
        t('Para ordenar corretamente eventos de fontes em fusos diferentes', 'To order events from sources in different time zones correctly'),
        [t('Porque UTC é mais rápido', 'Because UTC is faster'), t('Porque o UTC cifra os logs', 'Because UTC encrypts logs'), t('Porque a lei exige o fuso local', 'Because the law requires local time')],
        t('Misturar fusos gera sequências erradas e conclusões erradas.', 'Mixing time zones produces wrong sequences and wrong conclusions.')),
    ]),
    lesson('malware-hunting', t('Análise de malware e caça a ameaças', 'Malware analysis and threat hunting'), t(
      `> Analise amostras apenas em **ambiente isolado** (VM sem rede ou rede simulada, sem dados reais). Nunca execute malware na sua máquina de trabalho.

## Análise estática
Examina o arquivo **sem executar**: hashes (consulte-os em bases públicas), *strings* (URLs, comandos), cabeçalhos PE/ELF, imports suspeitos, empacotamento/ofuscação.

## Análise dinâmica
Executa em um **sandbox** e observa: processos criados, arquivos e chaves de registro alterados, tráfego de rede, tentativas de persistência. Malware pode detectar sandboxes e se comportar diferente.

## YARA
Regras de texto que descrevem padrões em arquivos ou memória:
\`\`\`
rule Suspicious_Downloader {
  strings:
    $a = "powershell -enc" nocase
    $b = "http://" ascii
  condition:
    all of them
}
\`\`\`

## Persistência (o que procurar)
Chaves *Run* do registro, tarefas agendadas, serviços novos, *cron*, pasta de inicialização, contas criadas, *WMI subscriptions*, chaves SSH adicionadas.

## Threat hunting
Busca **proativa**, partindo de uma **hipótese**: "se um atacante usa PowerShell codificado para persistir, veremos processos filhos incomuns do Office". Consulte os dados, valide, e **transforme o achado em detecção permanente**.

## Honeypots e purple team
- **Honeypot/honeytoken**: isca sem uso legítimo; qualquer acesso é suspeito.
- **Purple team**: red e blue trabalham juntos; o red executa uma técnica ATT&CK combinada e o blue verifica se detectou, melhorando as regras.`,
      `> Analyse samples only in an **isolated environment** (VM with no network or a simulated one, no real data). Never run malware on your work machine.

## Static analysis
Examines the file **without running it**: hashes (look them up in public databases), *strings* (URLs, commands), PE/ELF headers, suspicious imports, packing/obfuscation.

## Dynamic analysis
Runs it in a **sandbox** and observes: processes created, files and registry keys changed, network traffic, persistence attempts. Malware may detect sandboxes and behave differently.

## YARA
Text rules that describe patterns in files or memory:
\`\`\`
rule Suspicious_Downloader {
  strings:
    $a = "powershell -enc" nocase
    $b = "http://" ascii
  condition:
    all of them
}
\`\`\`

## Persistence (what to look for)
Registry *Run* keys, scheduled tasks, new services, *cron*, startup folder, created accounts, *WMI subscriptions*, added SSH keys.

## Threat hunting
**Proactive** search starting from a **hypothesis**: "if an attacker uses encoded PowerShell to persist, we will see unusual child processes of Office". Query the data, validate, and **turn the finding into a permanent detection**.

## Honeypots and purple team
- **Honeypot/honeytoken**: a decoy with no legitimate use; any access is suspect.
- **Purple team**: red and blue work together; red runs an agreed ATT&CK technique and blue checks whether it was detected, improving the rules.`), [
      ask(t('Qual a diferença entre análise estática e dinâmica?', 'What is the difference between static and dynamic analysis?'),
        t('A estática examina o arquivo sem executá-lo; a dinâmica observa a execução em sandbox', 'Static examines the file without running it; dynamic observes execution in a sandbox'),
        [t('A estática usa rede; a dinâmica não', 'Static uses the network; dynamic does not'), t('A dinâmica só vale para Linux', 'Dynamic only applies to Linux'), t('Não há diferença prática', 'There is no practical difference')],
        t('Elas se complementam: a estática é segura e rápida, a dinâmica revela comportamento.', 'They complement each other: static is safe and fast, dynamic reveals behaviour.')),
      ask(t('Como começa uma caça a ameaças bem feita?', 'How does a good threat hunt start?'),
        t('Com uma hipótese baseada em técnicas de adversários', 'With a hypothesis based on adversary techniques'),
        [t('Esperando um alerta do SIEM', 'Waiting for a SIEM alert'), t('Apagando logs antigos', 'Deleting old logs'), t('Executando a amostra na máquina do analista', 'Running the sample on the analyst machine')],
        t('Hunting é proativo e termina em novas detecções.', 'Hunting is proactive and ends in new detections.')),
      ask(t('Qual é um mecanismo comum de persistência no Windows?', 'What is a common persistence mechanism on Windows?'),
        t('Chaves Run do registro e tarefas agendadas', 'Registry Run keys and scheduled tasks'),
        [t('Aumentar o brilho da tela', 'Raising screen brightness'), t('Desfragmentar o disco', 'Defragmenting the disk'), t('Atualizar o relógio', 'Updating the clock')],
        t('Ambos fazem o código rodar de novo após o reinício.', 'Both make the code run again after a reboot.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'ssh-brute-force', title: t('Detectar força bruta em logs de SSH', 'Detect brute force in SSH logs'),
      prompt: t('Cada linha é `"epoch Failed|Accepted password for usuario from ip"` (ex.: `"100 Failed password for root from 1.1.1.1"`). Devolva, em ordem alfabética, os IPs com **pelo menos `threshold` falhas** dentro de uma janela de `windowSeconds` (diferença entre a primeira e a última falha ≤ janela). As linhas podem vir fora de ordem; `Accepted` é ignorado.', 'Each line is `"epoch Failed|Accepted password for user from ip"` (e.g. `"100 Failed password for root from 1.1.1.1"`). Return, in alphabetical order, the IPs with **at least `threshold` failures** inside a window of `windowSeconds` (difference between the first and last failure ≤ window). Lines may be out of order; `Accepted` is ignored.'),
      functionName: 'findBruteForce', params: 'lines: string[], threshold: number, windowSeconds: number', returns: 'string[]',
      cases: [
        { args: [['100 Failed password for root from 1.1.1.1', '110 Failed password for root from 1.1.1.1', '120 Failed password for admin from 1.1.1.1', '500 Failed password for bob from 2.2.2.2', '900 Accepted password for bob from 2.2.2.2'], 3, 60], expected: ['1.1.1.1'] },
        { args: [['100 Failed password for root from 1.1.1.1', '110 Failed password for root from 1.1.1.1', '120 Failed password for admin from 1.1.1.1'], 3, 10], expected: [] },
        { args: [['100 Failed password for root from 1.1.1.1', '110 Failed password for root from 1.1.1.1', '120 Failed password for admin from 1.1.1.1'], 3, 20], expected: ['1.1.1.1'] },
        { args: [['100 Failed password for a from 3.3.3.3', '200 Failed password for a from 3.3.3.3', '300 Failed password for a from 3.3.3.3'], 3, 150], expected: [] },
        { args: [['120 Failed password for a from 4.4.4.4', '100 Failed password for a from 4.4.4.4'], 2, 20], expected: ['4.4.4.4'] },
        { args: [['1 Accepted password for a from 5.5.5.5', '2 Accepted password for a from 5.5.5.5'], 1, 60], expected: [] },
        { args: [[], 2, 60], expected: [] },
      ],
      solution: `function findBruteForce(lines, threshold, windowSeconds) {
  const byIp = {};
  for (const line of lines) {
    const p = line.split(' ');
    if (p.length !== 7 || p[1] !== 'Failed') continue;
    if (!byIp[p[6]]) byIp[p[6]] = [];
    byIp[p[6]].push(Number(p[0]));
  }
  const found = [];
  for (const ip of Object.keys(byIp)) {
    const times = byIp[ip].sort((a, b) => a - b);
    for (let i = 0; i + threshold - 1 < times.length; i++) {
      if (times[i + threshold - 1] - times[i] <= windowSeconds) {
        found.push(ip);
        break;
      }
    }
  }
  return found.sort();
}`,
    }),
    challenge({
      id: 'password-spraying', title: t('Detectar password spraying', 'Detect password spraying'),
      prompt: t('Mesmo formato de log. *Password spraying* é um IP que tenta poucas senhas em **muitos usuários diferentes**. Devolva, em ordem alfabética, os IPs com falhas em **pelo menos `minUsers` usuários distintos**. Só linhas `Failed` contam.', 'Same log format. *Password spraying* is one IP trying few passwords against **many different users**. Return, in alphabetical order, the IPs with failures on **at least `minUsers` distinct users**. Only `Failed` lines count.'),
      functionName: 'detectSpraying', params: 'lines: string[], minUsers: number', returns: 'string[]',
      cases: [
        { args: [['1 Failed password for alice from 5.5.5.5', '2 Failed password for bob from 5.5.5.5', '3 Failed password for carol from 5.5.5.5', '4 Failed password for root from 6.6.6.6', '5 Failed password for root from 6.6.6.6', '6 Failed password for root from 6.6.6.6'], 3], expected: ['5.5.5.5'] },
        { args: [['1 Failed password for alice from 5.5.5.5', '2 Failed password for bob from 5.5.5.5', '4 Failed password for root from 6.6.6.6', '5 Failed password for root from 6.6.6.6'], 1], expected: ['5.5.5.5', '6.6.6.6'] },
        { args: [['1 Failed password for alice from 5.5.5.5', '2 Failed password for bob from 5.5.5.5'], 4], expected: [] },
        { args: [['1 Accepted password for a from 7.7.7.7', '2 Accepted password for b from 7.7.7.7'], 2], expected: [] },
        { args: [[], 2], expected: [] },
      ],
      solution: `function detectSpraying(lines, minUsers) {
  const users = {};
  for (const line of lines) {
    const p = line.split(' ');
    if (p.length !== 7 || p[1] !== 'Failed') continue;
    if (!users[p[6]]) users[p[6]] = new Set();
    users[p[6]].add(p[4]);
  }
  return Object.keys(users).filter((ip) => users[ip].size >= minUsers).sort();
}`,
    }),
    challenge({
      id: 'incident-timeline', title: t('Montar a linha do tempo do incidente', 'Build the incident timeline'),
      prompt: t('Cada evento é `"epoch|host|mensagem"` (a mensagem pode conter `|`). Ordene por horário (empates mantêm a ordem original) e agrupe em intervalos de `bucketSeconds`. Devolva uma lista de `{ start, events }`, onde `start = floor(epoch / bucketSeconds) * bucketSeconds` e cada evento vira `"host: mensagem"`. Intervalos sem eventos não aparecem.', 'Each event is `"epoch|host|message"` (the message may contain `|`). Sort by time (ties keep the original order) and group into buckets of `bucketSeconds`. Return a list of `{ start, events }`, where `start = floor(epoch / bucketSeconds) * bucketSeconds` and each event becomes `"host: message"`. Empty buckets are omitted.'),
      functionName: 'buildTimeline', params: 'events: string[], bucketSeconds: number', returns: '{ start: number; events: string[] }[]',
      cases: [
        { args: [['125|web1|login', '110|web1|scan', '305|db1|dump'], 100], expected: [{ start: 100, events: ['web1: scan', 'web1: login'] }, { start: 300, events: ['db1: dump'] }] },
        { args: [['125|web1|login', '110|web1|scan', '305|db1|dump'], 60], expected: [{ start: 60, events: ['web1: scan'] }, { start: 120, events: ['web1: login'] }, { start: 300, events: ['db1: dump'] }] },
        { args: [[], 60], expected: [] },
        { args: [['10|a|x', '10|b|y'], 10], expected: [{ start: 10, events: ['a: x', 'b: y'] }] },
        { args: [['5|h|a|b'], 10], expected: [{ start: 0, events: ['h: a|b'] }] },
      ],
      solution: `function buildTimeline(events, bucketSeconds) {
  const parsed = events.map((event, index) => {
    const parts = event.split('|');
    return { time: Number(parts[0]), text: parts[1] + ': ' + parts.slice(2).join('|'), index: index };
  });
  parsed.sort((a, b) => a.time - b.time || a.index - b.index);
  const result = [];
  for (const item of parsed) {
    const start = Math.floor(item.time / bucketSeconds) * bucketSeconds;
    const last = result[result.length - 1];
    if (last && last.start === start) last.events.push(item.text);
    else result.push({ start: start, events: [item.text] });
  }
  return result;
}`,
    }),
    challenge({
      id: 'ioc-match', title: t('Cruzar logs com IOCs', 'Match logs against IOCs'),
      prompt: t('Para cada linha de log (índice a partir de 0) e cada indicador de `iocs`, na ordem, se a linha contém o indicador (sem diferenciar maiúsculas) devolva `"índice:indicador"`. Ignore indicadores vazios. Atenção: a busca é por trecho, então `10.0.0.1` também casa dentro de `10.0.0.10`.', 'For each log line (index from 0) and each indicator in `iocs`, in order, if the line contains the indicator (case-insensitive) return `"index:indicator"`. Ignore empty indicators. Note: the search is by substring, so `10.0.0.1` also matches inside `10.0.0.10`.'),
      functionName: 'matchIocs', params: 'logs: string[], iocs: string[]', returns: 'string[]',
      cases: [
        { args: [['GET /a from 203.0.113.9', 'ok', 'dns evil.example.com'], ['203.0.113.9', 'evil.example.com']], expected: ['0:203.0.113.9', '2:evil.example.com'] },
        { args: [['Visit EVIL.example.com now'], ['evil.example.com']], expected: ['0:evil.example.com'] },
        { args: [['10.0.0.1 and 10.0.0.10'], ['10.0.0.1', '10.0.0.10']], expected: ['0:10.0.0.1', '0:10.0.0.10'] },
        { args: [[], ['x']], expected: [] },
        { args: [['abc'], []], expected: [] },
        { args: [['abc'], ['']], expected: [] },
      ],
      solution: `function matchIocs(logs, iocs) {
  const found = [];
  logs.forEach((line, index) => {
    const lower = line.toLowerCase();
    for (const ioc of iocs) {
      if (ioc !== '' && lower.indexOf(ioc.toLowerCase()) !== -1) found.push(index + ':' + ioc);
    }
  });
  return found;
}`,
    }),
  ],
  projects: ['log-hunter'], designProblems: ['security-telemetry-pipeline'],
};
