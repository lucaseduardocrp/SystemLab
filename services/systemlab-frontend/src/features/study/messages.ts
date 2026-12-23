const pt = {
  back: 'Voltar',
  tools: 'Ferramentas de estudo',
  review: { title: 'Revisão', lead: 'As questões que você errou voltam em 1, 3, 7, 16 e 35 dias, até fixar.', card: (due: number) => due ? `${due} para revisar hoje` : 'Nada vencido hoje', empty: 'Nada para revisar agora.', next: (count: number) => `${count} questão(ões) na fila para os próximos dias.`, never: 'Os erros dos quizzes e simulados aparecem aqui.', more: 'Revisar as próximas' },
  exams: { title: 'Simulados', lead: 'Prova cronometrada com temas misturados e resultado por domínio. Material de estudo próprio, não são questões reais de exame.', card: 'Prova cronometrada por certificação', start: 'Começar', size: (q: number, m: number) => `${q} questões · ${m} min`, submit: 'Entregar', left: (time: string) => `Tempo restante ${time}`, answered: (a: number, t: number) => `${a} de ${t} respondidas`, result: 'Resultado', domains: 'Por domínio (piores primeiro)', wrong: 'O que você errou', right: 'Resposta certa', again: 'Outro simulado', history: 'Histórico', leave: 'A prova em andamento será perdida.' },
  diagnostic: { title: 'Diagnóstico', lead: 'Duas questões por módulo para descobrir por onde começar. Se não souber, deixe em branco.', card: 'Descubra por onde começar', security: 'Cibersegurança', systems: 'Sistemas e arquitetura', start: 'Começar', submit: 'Ver resultado', result: 'Comece por aqui', known: 'Você já demonstrou base', allKnown: 'Você acertou tudo. Vá direto aos laboratórios.', again: 'Refazer' },
  campaign: { title: 'Campanhas', lead: 'Um incidente em capítulos, do reconhecimento ao relatório para a diretoria.', card: 'Um incidente do começo ao fim', chapter: (n: number) => `Capítulo ${n}`, done: 'Concluído', locked: 'Conclua o capítulo anterior', open: 'Abrir laboratório', report: 'Relatório para a diretoria', reportLocked: 'Libera quando todos os capítulos forem concluídos (nota 70 ou mais).', save: 'Entregar relatório', saved: 'Relatório salvo.', review: 'Avaliação da IA' },
  portfolio: { title: 'Portfólio', lead: 'Seus laboratórios, relatórios, simulados e habilidades em Markdown, para mostrar em entrevistas.', card: 'Exporte o que você já fez', download: 'Baixar .md', copy: 'Copiar', copied: 'Copiado' },
  challenges: { title: 'Projetos reais', card: 'Construa, entregue e defenda em entrevista' },
  next: { title: 'Próximos passos', lead: (score: number) => `Habilidade em ${score}/100`, lab: 'Laboratório', track: 'Módulo' },
};

export const messages: Record<'pt-BR' | 'en', typeof pt> = {
  'pt-BR': pt,
  en: {
    back: 'Back',
    tools: 'Study tools',
    review: { title: 'Review', lead: 'Questions you missed come back after 1, 3, 7, 16 and 35 days, until they stick.', card: (due) => due ? `${due} to review today` : 'Nothing due today', empty: 'Nothing to review now.', next: (count) => `${count} question(s) queued for the coming days.`, never: 'Misses from quizzes and mock exams show up here.', more: 'Review the next ones' },
    exams: { title: 'Mock exams', lead: 'A timed test with mixed topics and a result per domain. Original study material, not real exam questions.', card: 'Timed test per certification', start: 'Start', size: (q, m) => `${q} questions · ${m} min`, submit: 'Hand in', left: (time) => `Time left ${time}`, answered: (a, t) => `${a} of ${t} answered`, result: 'Result', domains: 'By domain (weakest first)', wrong: 'What you missed', right: 'Right answer', again: 'Another exam', history: 'History', leave: 'The exam in progress will be lost.' },
    diagnostic: { title: 'Placement test', lead: 'Two questions per module to find where to start. Leave blank what you do not know.', card: 'Find where to start', security: 'Cybersecurity', systems: 'Systems and architecture', start: 'Start', submit: 'See result', result: 'Start here', known: 'You already showed a base', allKnown: 'You got everything right. Go straight to the labs.', again: 'Take again' },
    campaign: { title: 'Campaigns', lead: 'One incident in chapters, from reconnaissance to the report for the board.', card: 'An incident from start to finish', chapter: (n) => `Chapter ${n}`, done: 'Done', locked: 'Finish the previous chapter', open: 'Open lab', report: 'Report for the board', reportLocked: 'Unlocks once every chapter is done (score 70 or more).', save: 'Hand in report', saved: 'Report saved.', review: 'AI review' },
    portfolio: { title: 'Portfolio', lead: 'Your labs, reports, mock exams and skills as Markdown, to show in interviews.', card: 'Export what you have done', download: 'Download .md', copy: 'Copy', copied: 'Copied' },
    challenges: { title: 'Real projects', card: 'Build, hand in and defend in an interview' },
    next: { title: 'Next steps', lead: (score) => `Skill at ${score}/100`, lab: 'Lab', track: 'Module' },
  },
};
