// A campaign is one incident told in chapters. Each chapter is a lab of the catalog; the last step is a report
// for management, so the technical work ends in communication.
import { localized as t, type Localized } from '../i18n/locale';

export interface CampaignChapter { lab: string; title: Localized; story: Localized }
export interface Campaign {
  id: string;
  title: Localized;
  summary: Localized;
  chapters: CampaignChapter[];
  /** What the closing report has to cover. */
  report: Localized;
}

export const campaigns: Campaign[] = [
  {
    id: 'shop-breach',
    title: t('Operação Loja Aberta', 'Operation Open Shop'),
    summary: t('A loja virtual da empresa fictícia Aurora foi invadida. Entenda como entraram, encontre o que levaram, passe a detectar e explique à diretoria.', 'The online shop of the fictional company Aurora was breached. Work out how they got in, find what they took, start detecting it and explain it to the board.'),
    chapters: [
      { lab: 'offensive-recon', title: t('Reconhecimento', 'Reconnaissance'), story: t('Antes de investigar, olhe a Aurora como o atacante olhou: o que está exposto?', 'Before investigating, look at Aurora the way the attacker did: what is exposed?') },
      { lab: 'web-app-exploit', title: t('A porta de entrada', 'The way in'), story: t('A suspeita recai sobre a aplicação da loja. Reproduza as falhas e corrija o código.', 'The shop application is the suspect. Reproduce the flaws and fix the code.') },
      { lab: 'linux-privesc', title: t('De usuário a root', 'From user to root'), story: t('Quem entrou não parou no usuário da aplicação. Descubra como virou root.', 'Whoever got in did not stop at the application user. Find out how they became root.') },
      { lab: 'pcap-forensics', title: t('O que saiu pela rede', 'What left over the network'), story: t('Há uma captura de tráfego do dia do ataque. Descubra o que vazou.', 'There is a traffic capture from the day of the attack. Find out what leaked.') },
      { lab: 'detection-engineering', title: t('Nunca mais em silêncio', 'Never silent again'), story: t('Escreva detecções que pegariam este ataque sem afogar o time em alarmes falsos.', 'Write detections that would have caught this attack without drowning the team in false alarms.') },
      { lab: 'incident-timeline', title: t('A linha do tempo', 'The timeline'), story: t('A diretoria quer saber o que aconteceu e quando. Monte a sequência com evidências.', 'The board wants to know what happened and when. Build the sequence from evidence.') },
    ],
    report: t(
      'Escreva um relatório para a diretoria, sem jargão: o que aconteceu, qual o impacto para clientes e negócio, o que já foi contido, o que ainda falta e o que você recomenda, em ordem de prioridade.',
      'Write a report for the board, without jargon: what happened, the impact on customers and business, what has been contained, what is still open and what you recommend, in order of priority.',
    ),
  },
];
