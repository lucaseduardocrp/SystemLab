import { localized as t } from '../../i18n/locale';
import type { LabDefinition } from '../types';

const ADMIN = 'Administrator%Lab.Admin.2026';
const listShare = (user: string) => `smbclient //dc.lab.internal/finance -U '${user}' -c ls`;

export const activeDirectory: LabDefinition = {
  slug: 'samba-active-directory',
  version: 1,
  category: 'defensive',
  difficulty: 'advanced',
  minutes: 50,
  driver: 'qemu',
  title: t('Active Directory com Samba', 'Active Directory with Samba'),
  summary: t(
    'Administre um domínio Active Directory servido pelo Samba (não é Windows Server): ingresso, identidades, política de senha e acesso por grupo.',
    'Run an Active Directory domain served by Samba (not Windows Server): join, identities, password policy and group-based access.',
  ),
  objectives: [
    t('Ingressar uma máquina Linux no domínio', 'Join a Linux machine to the domain'),
    t('Criar unidades organizacionais, usuários e grupos', 'Create organizational units, users and groups'),
    t('Endurecer a política de senha e desativar contas que sobraram', 'Harden the password policy and disable leftover accounts'),
    t('Liberar um compartilhamento só para um grupo', 'Open a share to one group only'),
  ],
  prerequisites: [t('Shell Linux e noções de redes', 'Linux shell and networking basics')],
  skills: ['crypto-authentication', 'blue-team-forensics'],
  networks: [{ id: 'corp', cidr: '10.0.50.0/24' }],
  nodes: [
    {
      name: 'dc',
      role: t('Controlador de domínio (Samba AD)', 'Domain controller (Samba AD)'),
      ramMb: 2048,
      interfaces: [{ network: 'corp', address: '10.0.50.10/24' }],
      setup: [
        'lab-samba-dc 10.0.50.10',
        'samba-tool user create bob Bob.Lab.2026 && samba-tool user create contractor Temp.Lab.2026',
        'mkdir -p /srv/finance && echo budget-2026 > /srv/finance/budget.txt && chmod 777 /srv/finance',
      ],
    },
    {
      name: 'client',
      role: t('Estação Linux', 'Linux workstation'),
      ramMb: 1536,
      interfaces: [{ network: 'corp', address: '10.0.50.20/24' }],
      setup: ['lab-samba-client 10.0.50.20 10.0.50.10'],
    },
  ],
  missions: [
    {
      id: 'join',
      title: t('Ingresse a estação no domínio', 'Join the workstation to the domain'),
      instructions: t(
        'O domínio é `LAB.INTERNAL` e a senha de `Administrator` é `Lab.Admin.2026`. Em **client**, que já tem o `smb.conf` preparado, ingresse a máquina no domínio (sem atualização de DNS).',
        'The domain is `LAB.INTERNAL` and the `Administrator` password is `Lab.Admin.2026`. On **client**, which already has its `smb.conf`, join the machine to the domain (without DNS updates).',
      ),
      hints: [t('O comando é `net ads join`, com `-U` e `--no-dns-updates`.', 'The command is `net ads join`, with `-U` and `--no-dns-updates`.')],
      checks: [
        { kind: 'exec', id: 'joined', title: t('client confia no domínio', 'client trusts the domain'), failure: t('net ads testjoin falha em client.', 'net ads testjoin fails on client.'), weight: 15, node: 'client', run: 'net ads testjoin' },
        { kind: 'exec', id: 'computer-object', title: t('Há uma conta de computador', 'There is a computer account'), failure: t('O controlador não tem a conta de computador de client.', 'The controller has no computer account for client.'), weight: 5, node: 'dc', run: 'samba-tool computer list', outputMatches: '^CLIENT\\$$' },
      ],
      solution: [{ node: 'client', run: `net ads join -U '${ADMIN}' --no-dns-updates` }],
    },
    {
      id: 'identities',
      title: t('Identidades do financeiro', 'Finance identities'),
      instructions: t(
        'Em **dc**, crie a unidade organizacional `Finance`, o usuário `ana` (senha `Ana.Lab.2026`) e o grupo `finance`, com `ana` como membro.',
        'On **dc**, create the organizational unit `Finance`, the user `ana` (password `Ana.Lab.2026`) and the group `finance`, with `ana` as a member.',
      ),
      hints: [t('Tudo com `samba-tool`: `ou add "OU=Finance"`, `user create`, `group add` e `group addmembers`.', 'All with `samba-tool`: `ou add "OU=Finance"`, `user create`, `group add` and `group addmembers`.')],
      checks: [
        { kind: 'exec', id: 'ou', title: t('A OU Finance existe', 'The Finance OU exists'), failure: t('A unidade organizacional Finance não existe.', 'The Finance organizational unit does not exist.'), weight: 5, node: 'dc', run: 'samba-tool ou list', outputMatches: '^OU=Finance$' },
        { kind: 'exec', id: 'member', title: t('ana está em finance', 'ana is in finance'), failure: t('O grupo finance não existe ou não tem ana.', 'The group finance does not exist or lacks ana.'), weight: 10, node: 'dc', run: 'samba-tool group listmembers finance', outputMatches: '^ana$' },
        { kind: 'exec', id: 'ana-ticket', title: t('ana autentica a partir de client', 'ana authenticates from client'), failure: t('client não obtém um ticket Kerberos para ana com a senha pedida.', 'client cannot get a Kerberos ticket for ana with the requested password.'), weight: 10, node: 'client', run: 'echo Ana.Lab.2026 | kinit -c /tmp/check.cc ana@LAB.INTERNAL && kdestroy -c /tmp/check.cc' },
      ],
      solution: [{ node: 'dc', run: 'samba-tool ou add "OU=Finance" && samba-tool user create ana Ana.Lab.2026 && samba-tool group add finance && samba-tool group addmembers finance ana' }],
    },
    {
      id: 'policy',
      title: t('Política de senha e contas antigas', 'Password policy and old accounts'),
      instructions: t(
        'Exija senhas de no mínimo 12 caracteres e bloqueie a conta após 5 tentativas erradas. A conta `contractor` é de alguém que já saiu: desative-a, sem apagar.',
        'Require passwords of at least 12 characters and lock an account after 5 bad attempts. The `contractor` account belongs to someone who left: disable it, without deleting it.',
      ),
      hints: [t('Veja `samba-tool domain passwordsettings` e `samba-tool user disable`.', 'See `samba-tool domain passwordsettings` and `samba-tool user disable`.')],
      checks: [
        { kind: 'exec', id: 'min-length', title: t('Mínimo de 12 caracteres', 'At least 12 characters'), failure: t('O tamanho mínimo de senha do domínio ainda é menor que 12.', 'The domain minimum password length is still below 12.'), weight: 10, node: 'dc', run: 'samba-tool domain passwordsettings show', outputMatches: '^Minimum password length: (1[2-9]|[2-9][0-9])$' },
        { kind: 'exec', id: 'lockout', title: t('Bloqueio após 5 tentativas', 'Lockout after 5 attempts'), failure: t('O limite de bloqueio não está em 5.', 'The lockout threshold is not 5.'), weight: 10, node: 'dc', run: 'samba-tool domain passwordsettings show', outputMatches: '^Account lockout threshold \\(attempts\\): 5$' },
        { kind: 'exec', id: 'contractor-off', title: t('contractor desativado', 'contractor disabled'), failure: t('A conta contractor foi apagada ou continua ativa.', 'The contractor account was deleted or is still enabled.'), weight: 10, node: 'dc', run: 'samba-tool user show contractor --attributes=userAccountControl', outputMatches: '^userAccountControl: (514|66050)$' },
      ],
      solution: [{ node: 'dc', run: 'samba-tool domain passwordsettings set --min-pwd-length=12 --account-lockout-threshold=5 && samba-tool user disable contractor' }],
    },
    {
      id: 'share',
      title: t('Acesso por grupo', 'Access by group'),
      instructions: t(
        'Em **dc**, compartilhe `/srv/finance` com o nome `finance`, de forma que só o grupo `finance` tenha acesso, e recarregue a configuração do Samba.',
        'On **dc**, share `/srv/finance` as `finance` so that only the group `finance` has access, then reload the Samba configuration.',
      ),
      hints: [
        t('Acrescente uma seção `[finance]` ao `/etc/samba/smb.conf` com `path` e `valid users = @LAB\\finance`.', 'Add a `[finance]` section to `/etc/samba/smb.conf` with `path` and `valid users = @LAB\\finance`.'),
        t('`smbcontrol all reload-config` aplica a mudança.', '`smbcontrol all reload-config` applies the change.'),
      ],
      checks: [
        { kind: 'exec', id: 'ana-reads', title: t('ana acessa o compartilhamento', 'ana can open the share'), failure: t('ana não consegue listar o compartilhamento finance a partir de client.', 'ana cannot list the finance share from client.'), weight: 15, node: 'client', run: listShare('ana%Ana.Lab.2026'), outputMatches: 'budget\\.txt' },
        { kind: 'exec', id: 'bob-denied', title: t('Só o grupo finance entra', 'Only the finance group gets in'), failure: t('O compartilhamento não existe ou um usuário fora do grupo finance consegue acessá-lo.', 'The share does not exist or a user outside the finance group can open it.'), weight: 10, node: 'client', run: `${listShare('bob%Bob.Lab.2026')} 2>&1 || true`, outputMatches: 'NT_STATUS_ACCESS_DENIED' },
      ],
      solution: [{ node: 'dc', run: "printf '\\n[finance]\\n  path = /srv/finance\\n  read only = yes\\n  valid users = @LAB\\\\finance\\n' >> /etc/samba/smb.conf && smbcontrol all reload-config && sleep 3" }],
    },
  ],
};
