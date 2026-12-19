import { ask, challenge, lesson, t } from './define';
import type { TrackModule } from './types';

export const offensive: TrackModule = {
  id: 'offensive-security', area: 'security', level: 'senior',
  title: t('Segurança ofensiva avançada', 'Advanced offensive security'),
  summary: t(
    'Corrupção de memória, engenharia reversa, escalada de privilégio, Active Directory e operações de red team — entendidos para defender e para testar apenas o que você está autorizado a testar.',
    'Memory corruption, reverse engineering, privilege escalation, Active Directory and red team operations — understood in order to defend, and to test only what you are authorised to test.'),
  lessons: [
    lesson('memory-corruption', t('Corrupção de memória e mitigações', 'Memory corruption and mitigations'), t(
      `> **Aviso:** estude estas técnicas apenas em laboratórios, CTFs e sistemas com **autorização escrita**. O objetivo é entender por que o software falha e como impedir.

## Layout da pilha
Em cada chamada de função, a pilha guarda variáveis locais, o **frame pointer** salvo e o **endereço de retorno**. A pilha cresce para endereços menores; buffers são preenchidos para endereços maiores, em direção ao endereço de retorno.

\`\`\`
endereços altos
| endereço de retorno |
| frame pointer salvo |
| buffer[64]          |  <- escrita cresce para cima
endereços baixos
\`\`\`

## Classes de falha
- **Buffer overflow**: copiar mais bytes do que o destino comporta (por exemplo, strcpy sem limite) sobrescreve dados vizinhos, até o endereço de retorno.
- **Format string**: passar entrada do usuário como formato (printf(entrada)) permite ler ou escrever na memória via %x e %n.
- **Use-after-free**: usar um ponteiro depois de liberar o bloco; o atacante pode controlar o que ocupa aquele espaço.
- **Integer overflow**: cálculo de tamanho que dá a volta e gera alocação pequena demais.

## Mitigações
- **Stack canary**: valor aleatório antes do retorno, verificado ao sair da função.
- **DEP/NX**: páginas de dados não são executáveis.
- **ASLR / PIE**: endereços de pilha, heap, bibliotecas e do próprio binário mudam a cada execução.
- **RELRO**: tabela de relocação (GOT) somente leitura após o carregamento.
- **Linguagens seguras** (Rust, Go, Java) removem classes inteiras de falha.

## ROP em nível de conceito
Com NX, injetar código não basta. **Return-Oriented Programming** reaproveita pequenos trechos de código já existente (*gadgets*) encadeados pela pilha. Defesas: ASLR/PIE (gadgets em endereços desconhecidos), CFI e shadow stacks.`,
      `> **Warning:** study these techniques only in labs, CTFs and systems with **written authorisation**. The goal is to understand why software fails and how to prevent it.

## Stack layout
Each function call stores local variables, the saved **frame pointer** and the **return address** on the stack. The stack grows toward lower addresses, while buffers fill toward higher ones, i.e. toward the return address.

\`\`\`
high addresses
| return address |
| saved frame ptr|
| buffer[64]     |  <- writes grow upward
low addresses
\`\`\`

## Classes of flaw
- **Buffer overflow**: copying more bytes than the destination holds (e.g. an unbounded strcpy) overwrites neighbouring data, up to the return address.
- **Format string**: passing user input as the format (printf(input)) lets one read or write memory through %x and %n.
- **Use-after-free**: using a pointer after the block was freed; an attacker may control what now occupies that space.
- **Integer overflow**: a size calculation wraps around and yields an allocation that is too small.

## Mitigations
- **Stack canary**: a random value placed before the return address, checked when the function exits.
- **DEP/NX**: data pages are not executable.
- **ASLR / PIE**: stack, heap, library and binary addresses change on every run.
- **RELRO**: the relocation table (GOT) becomes read-only after loading.
- **Memory-safe languages** (Rust, Go, Java) remove whole classes of flaws.

## ROP at concept level
With NX, injecting code is not enough. **Return-Oriented Programming** reuses small pieces of existing code (*gadgets*) chained through the stack. Defences: ASLR/PIE (gadgets sit at unknown addresses), CFI and shadow stacks.`), [
      ask(t('O que um stack canary detecta?', 'What does a stack canary detect?'),
        t('Sobrescrita da pilha antes do endereço de retorno', 'Stack overwrites before the return address'),
        [t('Vazamento de memória no heap', 'Heap memory leaks'), t('Tráfego de rede malicioso', 'Malicious network traffic'), t('Senhas fracas no sistema', 'Weak system passwords')],
        t('O valor é checado antes de a função retornar; se mudou, o programa aborta.', 'The value is checked before the function returns; if it changed, the program aborts.')),
      ask(t('Qual mitigação torna difícil prever o endereço de gadgets em ROP?', 'Which mitigation makes ROP gadget addresses hard to predict?'),
        t('ASLR combinado com PIE', 'ASLR combined with PIE'),
        [t('DEP/NX', 'DEP/NX'), t('Stack canary', 'Stack canary'), t('Antivírus em tempo real', 'Real-time antivirus')],
        t('NX impede executar dados, mas só a aleatorização esconde onde está o código reutilizável.', 'NX stops executing data, but only randomisation hides where the reusable code lives.')),
      ask(t('Qual é a causa de uma vulnerabilidade de format string?', 'What causes a format string vulnerability?'),
        t('Entrada do usuário usada como string de formato', 'User input used as the format string'),
        [t('Alocação de memória com tamanho zero', 'Allocating memory with size zero'), t('Uso de ponteiros nulos', 'Using null pointers'), t('Falta de TLS na conexão', 'Missing TLS on the connection')],
        t('O formato controlado pelo usuário permite ler/escrever memória; a correção é printf("%s", entrada).', 'A user-controlled format allows reading/writing memory; the fix is printf("%s", input).')),
    ]),
    lesson('reverse-engineering', t('Engenharia reversa e análise de binários', 'Reverse engineering and binary analysis'), t(
      `A **engenharia reversa** reconstrói o comportamento de um programa sem o código-fonte. É usada em análise de malware, auditoria de software, pesquisa de vulnerabilidades e CTFs. Faça-a apenas em binários que você tem direito de analisar (licença, pesquisa autorizada, amostras de laboratório isoladas).

## Ferramentas e conceitos
- **Assembler**: texto assembly vira código de máquina. **Disassembler**: o caminho inverso (objdump, radare2).
- **Decompiladores** (Ghidra, IDA, Binary Ninja) reconstroem pseudo-C a partir do binário.
- **Debuggers** (gdb, x64dbg) executam passo a passo, com breakpoints e inspeção de registradores e memória.
- **Ferramentas rápidas**: strings, file, readelf, ltrace/strace.

## Estática vs dinâmica
- **Estática**: examina o binário sem executá-lo; segura, mas ofuscação atrapalha.
- **Dinâmica**: observa a execução; revela valores em tempo de execução, mas exige **sandbox isolada**.

## Endianness
Um inteiro de vários bytes pode ser gravado com o byte menos significativo primeiro (**little-endian**, x86/ARM comum) ou com o mais significativo primeiro (**big-endian**, protocolos de rede).

\`\`\`
0x12345678 em little-endian: 78 56 34 12
0x12345678 em big-endian:    12 34 56 78
\`\`\`

## Categorias de CTF
- **Crackme/reversing**: descobrir a lógica que valida uma senha ou flag.
- **Pwn**: explorar uma falha de memória em um serviço de laboratório.
- Dica: comece por strings, depois acompanhe o fluxo de controle até a comparação final.`,
      `**Reverse engineering** reconstructs a program's behaviour without its source code. It is used in malware analysis, software audits, vulnerability research and CTFs. Do it only on binaries you have the right to analyse (licence, authorised research, isolated lab samples).

## Tools and concepts
- **Assembler**: assembly text becomes machine code. **Disassembler**: the reverse (objdump, radare2).
- **Decompilers** (Ghidra, IDA, Binary Ninja) rebuild pseudo-C from a binary.
- **Debuggers** (gdb, x64dbg) run step by step, with breakpoints and register/memory inspection.
- **Quick tools**: strings, file, readelf, ltrace/strace.

## Static vs dynamic
- **Static**: inspects the binary without running it; safe, but obfuscation gets in the way.
- **Dynamic**: watches it run; reveals runtime values, but demands an **isolated sandbox**.

## Endianness
A multi-byte integer can be stored least-significant byte first (**little-endian**, common on x86/ARM) or most-significant first (**big-endian**, network protocols).

\`\`\`
0x12345678 little-endian: 78 56 34 12
0x12345678 big-endian:    12 34 56 78
\`\`\`

## CTF categories
- **Crackme/reversing**: find the logic that validates a password or flag.
- **Pwn**: exploit a memory flaw in a lab service.
- Tip: start with strings, then follow the control flow to the final comparison.`), [
      ask(t('Qual a principal diferença entre análise estática e dinâmica?', 'What is the main difference between static and dynamic analysis?'),
        t('A estática não executa o programa; a dinâmica observa a execução', 'Static does not run the program; dynamic observes it running'),
        [t('A estática só funciona em Windows', 'Static only works on Windows'), t('A dinâmica não usa debugger', 'Dynamic never uses a debugger'), t('A estática exige o código-fonte', 'Static requires the source code')],
        t('Por isso a dinâmica pede sandbox: o código analisado realmente roda.', 'That is why dynamic analysis needs a sandbox: the analysed code really runs.')),
      ask(t('Como 0x1234 é gravado em little-endian?', 'How is 0x1234 stored in little-endian?'),
        t('34 12', '34 12'),
        [t('12 34', '12 34'), t('21 43', '21 43'), t('43 21', '43 21')],
        t('O byte menos significativo (0x34) vem primeiro.', 'The least significant byte (0x34) comes first.')),
      ask(t('Qual ferramenta é um decompilador?', 'Which tool is a decompiler?'),
        t('Ghidra', 'Ghidra'),
        [t('strace', 'strace'), t('nmap', 'nmap'), t('Wireshark', 'Wireshark')],
        t('Ghidra (e IDA com Hex-Rays) gera pseudo-C a partir do binário.', 'Ghidra (and IDA with Hex-Rays) produces pseudo-C from the binary.')),
    ]),
    lesson('privesc-active-directory', t('Escalada de privilégio e Active Directory', 'Privilege escalation and Active Directory'), t(
      `**Escalada de privilégio** é passar de um acesso limitado para um mais alto. Em pentests autorizados, ela mostra o impacto real de uma falha inicial. Cada item abaixo vem com a defesa.

## Linux
- **SUID/SGID** em binários que permitem executar comandos → auditar com find por bits especiais; remover os desnecessários.
- **sudo mal configurado** (regras NOPASSWD amplas, editores ou interpretadores permitidos) → mínimo privilégio nas regras do sudoers.
- **Cron e scripts graváveis** executados por root → permissões estritas em scripts e diretórios.
- **Kernel desatualizado** → gestão de patches.

## Windows
- **Serviços** com permissões frouxas ou **caminhos sem aspas** com espaços.
- **Tokens** e privilégios perigosos (SeImpersonate) concedidos a contas de serviço.
- Defesa: contas de serviço dedicadas, aspas em caminhos, ACLs corretas, EDR.

## Active Directory
- **Domínio** centraliza identidades; **controladores de domínio** autenticam.
- **Kerberos**: tickets (TGT/TGS). **Kerberoasting**: qualquer usuário do domínio pede tickets de contas de serviço e tenta quebrar a senha offline → use senhas longas, contas gerenciadas (gMSA), AES.
- **NTLM / pass-the-hash**: o hash serve como credencial sem a senha → desabilite NTLM quando possível, LAPS, Credential Guard.
- **BloodHound** modela relações do AD em um grafo para achar caminhos até administradores — também é usado por defensores para fechar esses caminhos.

## Movimento lateral e living-off-the-land
Invasores usam ferramentas legítimas (PowerShell, WMI, RDP, PsExec) para se misturar ao tráfego normal. Defesas: segmentação, tiering administrativo, MFA, logs de comando e detecções comportamentais.`,
      `**Privilege escalation** is moving from limited access to a higher level. In authorised pentests it shows the real impact of an initial flaw. Each item below comes with its defence.

## Linux
- **SUID/SGID** binaries that can run commands → audit for special bits; remove unneeded ones.
- **Misconfigured sudo** (broad NOPASSWD rules, editors or interpreters allowed) → least privilege in sudoers.
- **Cron jobs and writable scripts** run by root → strict permissions on scripts and directories.
- **Outdated kernel** → patch management.

## Windows
- **Services** with loose permissions or **unquoted paths** containing spaces.
- **Tokens** and dangerous privileges (SeImpersonate) granted to service accounts.
- Defence: dedicated service accounts, quoted paths, correct ACLs, EDR.

## Active Directory
- A **domain** centralises identities; **domain controllers** authenticate.
- **Kerberos**: tickets (TGT/TGS). **Kerberoasting**: any domain user requests service-account tickets and tries to crack the password offline → long passwords, managed accounts (gMSA), AES.
- **NTLM / pass-the-hash**: the hash works as a credential without the password → disable NTLM where possible, LAPS, Credential Guard.
- **BloodHound** models AD relationships as a graph to find paths to administrators — defenders use it too, to close those paths.

## Lateral movement and living-off-the-land
Intruders use legitimate tools (PowerShell, WMI, RDP, PsExec) to blend with normal traffic. Defences: segmentation, administrative tiering, MFA, command logging and behavioural detections.`), [
      ask(t('Qual a melhor defesa contra Kerberoasting?', 'What is the best defence against Kerberoasting?'),
        t('Senhas longas e aleatórias ou gMSA nas contas de serviço', 'Long random passwords or gMSA on service accounts'),
        [t('Desligar o firewall do domínio', 'Turning off the domain firewall'), t('Permitir NTLM em todo lugar', 'Allowing NTLM everywhere'), t('Compartilhar a conta de serviço', 'Sharing the service account')],
        t('O ataque quebra a senha do ticket offline; senhas fortes tornam isso inviável.', 'The attack cracks the ticket password offline; strong passwords make that infeasible.')),
      ask(t('Por que um binário SUID de root é sensível?', 'Why is a root-owned SUID binary sensitive?'),
        t('Ele executa com os privilégios do dono, então falhas nele elevam privilégios', 'It runs with the owner\'s privileges, so flaws in it elevate privileges'),
        [t('Ele não pode ser lido por ninguém', 'Nobody can read it'), t('Ele apaga logs sozinho', 'It deletes logs by itself'), t('Ele só roda em modo seguro', 'It only runs in safe mode')],
        t('Um SUID que permite executar comandos entrega um shell de root.', 'A SUID that can run commands hands out a root shell.')),
      ask(t('O que o BloodHound faz?', 'What does BloodHound do?'),
        t('Mapeia relações do AD em grafo para achar caminhos de privilégio', 'Maps AD relationships in a graph to find privilege paths'),
        [t('Quebra senhas de Wi-Fi', 'Cracks Wi-Fi passwords'), t('Compila drivers de kernel', 'Compiles kernel drivers'), t('Faz backup de controladores de domínio', 'Backs up domain controllers')],
        t('Serve a atacantes autorizados e a defensores.', 'It serves authorised testers and defenders alike.')),
    ]),
    lesson('red-team-operations', t('Operações de red team', 'Red team operations'), t(
      `Um **red team** simula um adversário real contra a organização para testar pessoas, processos e tecnologia — sempre dentro de **regras de engajamento (ROE)** assinadas: escopo, janelas de tempo, alvos proibidos e contato de emergência. Sem autorização, é crime.

## Kill chain e MITRE ATT&CK
A **Cyber Kill Chain** descreve as fases (reconhecimento → entrega → exploração → instalação → comando e controle → ações). O **MITRE ATT&CK** cataloga táticas (Initial Access, Execution, Persistence, Privilege Escalation, Defense Evasion, Credential Access, Discovery, Lateral Movement, Collection, Exfiltration, Impact) e técnicas.

## C2 e evasão — nível de conceito
- Um framework de **comando e controle** mantém comunicação periódica entre o implante e o operador, geralmente misturada a tráfego HTTPS comum.
- Defensores detectam por **beaconing** regular, domínios recém-registrados, DNS anômalo e telemetria de EDR.
- A corrida entre **evasão** e **detecção** é a razão do purple team.

## Engenharia social e física
- **Phishing** é o vetor inicial mais comum → treinamento, simulações, MFA resistente a phishing, DMARC/SPF/DKIM.
- **Segurança física**: crachás, tailgating, dispositivos USB → controle de acesso, câmeras, bloqueio de portas USB.

## Adversary emulation e purple team
Emula-se um grupo real seguindo seu perfil ATT&CK. No **purple team**, red e blue trabalham juntos: cada técnica executada é conferida contra as detecções, e as lacunas viram regras novas.

## Entregáveis
Relatório com narrativa, impacto de negócio, evidências, risco e **recomendações priorizadas** — o valor do red team está na melhoria, não no "ganhar".`,
      `A **red team** simulates a real adversary against the organisation to test people, process and technology — always inside signed **rules of engagement (ROE)**: scope, time windows, off-limits targets and an emergency contact. Without authorisation, it is a crime.

## Kill chain and MITRE ATT&CK
The **Cyber Kill Chain** describes phases (reconnaissance → delivery → exploitation → installation → command and control → actions). **MITRE ATT&CK** catalogues tactics (Initial Access, Execution, Persistence, Privilege Escalation, Defense Evasion, Credential Access, Discovery, Lateral Movement, Collection, Exfiltration, Impact) and techniques.

## C2 and evasion — concept level
- A **command and control** framework keeps periodic communication between implant and operator, usually blended into ordinary HTTPS traffic.
- Defenders detect it through regular **beaconing**, newly registered domains, anomalous DNS and EDR telemetry.
- The race between **evasion** and **detection** is why purple teaming exists.

## Social engineering and physical
- **Phishing** is the most common initial vector → training, simulations, phishing-resistant MFA, DMARC/SPF/DKIM.
- **Physical security**: badges, tailgating, USB devices → access control, cameras, USB port blocking.

## Adversary emulation and purple team
A real group is emulated by following its ATT&CK profile. In a **purple team**, red and blue work together: each executed technique is checked against detections, and gaps become new rules.

## Deliverables
A report with narrative, business impact, evidence, risk and **prioritised recommendations** — the value of a red team is the improvement, not "winning".`), [
      ask(t('O que as regras de engajamento (ROE) definem?', 'What do the rules of engagement (ROE) define?'),
        t('Escopo, janelas de tempo, alvos proibidos e contatos de emergência', 'Scope, time windows, off-limits targets and emergency contacts'),
        [t('Quais vulnerabilidades devem ser escondidas', 'Which vulnerabilities must be hidden'), t('O preço de venda dos exploits', 'The selling price of exploits'), t('A linguagem dos implantes', 'The language of the implants')],
        t('Sem ROE assinadas, a atividade não é um teste autorizado.', 'Without signed ROE the activity is not an authorised test.')),
      ask(t('O que é um purple team?', 'What is a purple team?'),
        t('Red e blue colaborando para testar e melhorar detecções', 'Red and blue collaborating to test and improve detections'),
        [t('Um time que só escreve relatórios', 'A team that only writes reports'), t('Uma equipe de desenvolvimento', 'A development team'), t('Um grupo de ataque real', 'A real attack group')],
        t('A colaboração fecha o ciclo: técnica executada → detecção validada → lacuna corrigida.', 'Collaboration closes the loop: technique run → detection validated → gap fixed.')),
      ask(t('Que sinal ajuda a detectar um canal de C2?', 'Which signal helps detect a C2 channel?'),
        t('Beaconing com intervalos regulares para um mesmo destino', 'Beaconing at regular intervals to the same destination'),
        [t('Tráfego diário de e-mail', 'Daily email traffic'), t('Uso de cores no terminal', 'Colours in the terminal'), t('Atualizações de relógio NTP', 'NTP clock updates')],
        t('Humanos são irregulares; implantes costumam ter periodicidade.', 'Humans are irregular; implants tend to be periodic.')),
    ]),
  ],
  challenges: [
    challenge({
      id: 'endian-read', title: t('Lendo um inteiro do hex dump', 'Reading an integer from a hex dump'),
      prompt: t('Recebe os bytes de um hex dump como texto (`"78 56 34 12"`) e a ordem (`"little"` ou `"big"`). Devolva o valor inteiro sem sinal. Ex.: `"78 56 34 12"`, `"little"` → `305419896`.', 'Receives the bytes of a hex dump as text (`"78 56 34 12"`) and the byte order (`"little"` or `"big"`). Return the unsigned integer value. E.g. `"78 56 34 12"`, `"little"` → `305419896`.'),
      functionName: 'readUint', params: 'hex: string, order: string', returns: 'number',
      cases: [
        { args: ['78 56 34 12', 'little'], expected: 305419896 },
        { args: ['78 56 34 12', 'big'], expected: 2018915346 },
        { args: ['ff', 'big'], expected: 255 },
        { args: ['00 01', 'little'], expected: 256 },
        { args: ['00 01', 'big'], expected: 1 },
        { args: ['FF FF FF FF', 'big'], expected: 4294967295 },
      ],
      solution: `function readUint(hex, order) {
  const bytes = hex.trim().split(/ +/).map((item) => parseInt(item, 16));
  if (order === 'little') bytes.reverse();
  let value = 0;
  for (const byte of bytes) value = value * 256 + byte;
  return value;
}`,
    }),
    challenge({
      id: 'xor-known-plaintext', title: t('CTF: XOR com texto conhecido', 'CTF: XOR with known plaintext'),
      prompt: t('Uma mensagem foi cifrada com XOR usando uma chave que se repete (`keyLen` bytes). Você conhece o começo do texto (`known`, com pelo menos `keyLen` caracteres). Recupere a chave a partir de `known` e devolva a mensagem decifrada. `cipherHex` é uma string hex contínua. Ex.: texto `FLAG{...}` com chave de 3 bytes.', 'A message was encrypted with XOR using a repeating key (`keyLen` bytes). You know the start of the plaintext (`known`, at least `keyLen` characters). Recover the key from `known` and return the decrypted message. `cipherHex` is a continuous hex string. E.g. a `FLAG{...}` text with a 3-byte key.'),
      functionName: 'decryptXor', params: 'cipherHex: string, keyLen: number, known: string', returns: 'string',
      cases: [
        { args: ['0d09180c3e212437062236063c20382038', 3, 'FLAG{'], expected: 'FLAG{xor_is_weak}' },
        { args: ['323f363635', 1, 'h'], expected: 'hello' },
        { args: ['2236774900004c', 4, 'CTF{'], expected: 'CTF{ab}' },
        { args: ['', 2, 'ab'], expected: '' },
      ],
      solution: `function decryptXor(cipherHex, keyLen, known) {
  const bytes = [];
  for (let i = 0; i < cipherHex.length; i += 2) bytes.push(parseInt(cipherHex.slice(i, i + 2), 16));
  const key = [];
  for (let i = 0; i < keyLen; i++) key.push(bytes[i] ^ known.charCodeAt(i));
  return bytes.map((byte, i) => String.fromCharCode(byte ^ key[i % keyLen])).join('');
}`,
    }),
    challenge({
      id: 'risky-file-modes', title: t('Auditoria de permissões de arquivos', 'File permission audit'),
      prompt: t('Cada entrada é `"modo caminho"` com o modo octal (`"4755 /usr/bin/x"`). Devolva, na ordem, os caminhos **arriscados**: com bit **setuid** (4) ou **setgid** (2) no primeiro dígito, ou **graváveis por todos** (último dígito com o bit 2). Exceção: diretório com **sticky bit** (1 no primeiro dígito) e gravável por todos, como `1777 /tmp`, é normal. Modos de 3 dígitos têm 0 como bit especial.', 'Each entry is `"mode path"` with the octal mode (`"4755 /usr/bin/x"`). Return, in order, the **risky** paths: with the **setuid** (4) or **setgid** (2) bit in the first digit, or **world-writable** (last digit has bit 2). Exception: a directory with the **sticky bit** (1 in the first digit) that is world-writable, like `1777 /tmp`, is normal. 3-digit modes have 0 as the special bit.'),
      functionName: 'riskyModes', params: 'entries: string[]', returns: 'string[]',
      cases: [
        { args: [['4755 /usr/bin/find', '0644 /etc/passwd']], expected: ['/usr/bin/find'] },
        { args: [['1777 /tmp', '777 /srv/share']], expected: ['/srv/share'] },
        { args: [['2755 /usr/bin/wall', '755 /bin/ls', '666 /var/log/x']], expected: ['/usr/bin/wall', '/var/log/x'] },
        { args: [[]], expected: [] },
        { args: [['0600 /etc/shadow', '4750 /usr/bin/su']], expected: ['/usr/bin/su'] },
      ],
      solution: `function riskyModes(entries) {
  const result = [];
  for (const entry of entries) {
    const [mode, path] = entry.split(' ');
    const digits = mode.padStart(4, '0');
    const special = Number(digits[0]);
    const other = Number(digits[3]);
    const worldWritable = (other & 2) !== 0 && (special & 1) === 0;
    if ((special & 4) || (special & 2) || worldWritable) result.push(path);
  }
  return result;
}`,
    }),
  ],
  projects: [], designProblems: [],
};
