import type { Locale } from '@shared/i18n/locale';

const pt = {
  title: 'Host remoto de laboratórios (opcional)',
  lead: 'Rode os laboratórios avançados em outro computador seu que esteja executando o agente de laboratórios. Desligado, eles rodam aqui.',
  enabled: 'Usar o host remoto',
  host: 'Endereço',
  port: 'Porta',
  token: 'Token',
  tokenSaved: 'Salvo. Preencha só para trocar.',
  certificate: 'Certificado do host (PEM, opcional)',
  certificateHint: 'Fixa a conexão neste certificado. Fora deste computador a conexão sempre usa TLS.',
  save: 'Salvar',
  test: 'Testar conexão',
  remove: 'Remover',
  saved: 'Configuração salva.',
  ok: 'O host aceitou a conexão.',
  removed: 'Host remoto removido.',
};

const en: typeof pt = {
  title: 'Remote lab host (optional)',
  lead: 'Run the advanced labs on another computer of yours that is running the lab agent. When off, they run here.',
  enabled: 'Use the remote host',
  host: 'Address',
  port: 'Port',
  token: 'Token',
  tokenSaved: 'Saved. Fill in only to replace it.',
  certificate: 'Host certificate (PEM, optional)',
  certificateHint: 'Pins the connection to this certificate. Outside this computer the connection always uses TLS.',
  save: 'Save',
  test: 'Test connection',
  remove: 'Remove',
  saved: 'Settings saved.',
  ok: 'The host accepted the connection.',
  removed: 'Remote host removed.',
};

export const remoteMessages: Record<Locale, typeof pt> = { 'pt-BR': pt, en };
