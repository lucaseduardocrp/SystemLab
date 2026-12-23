import type { ProjectLevel, ReportSection, Verdict } from '@shared/challenges';

const pt = {
  title: 'Projetos reais', lead: 'Construa fora do app, como no trabalho. Depois entregue um relatório e defenda suas decisões em uma entrevista com a IA.', back: 'Projetos reais',
  tiers: ['Iniciante', 'Intermediário', 'Avançado'], hours: (n: number) => `~${n} h`, open: 'Ver desafio', mine: 'Seus projetos', none: 'Você ainda não começou nenhum projeto.', remove: 'Excluir',
  status: { writing: 'Em andamento', defending: 'Entrevista em andamento', ended: 'Aguardando avaliação', done: 'Avaliado' }, resume: 'Continuar', result: 'Ver resultado', removeConfirm: 'Excluir este projeto, o relatório e a avaliação?',
  context: 'Contexto', requirements: 'O que precisa fazer', constraints: 'Restrições', deliverables: 'O que entregar', start: 'Começar projeto', notFound: 'Desafio não encontrado',
  how: 'Construa no seu próprio repositório, no seu tempo. O relatório abaixo é salvo automaticamente.', report: 'Relatório do projeto',
  sections: {
    summary: ['Resumo *', 'O problema, para quem é, o que você construiu e o que deixou de fora.'], architecture: ['Arquitetura *', 'Componentes, fluxo de dados e por que essa forma.'],
    decisions: ['Decisões e alternativas *', 'Para cada decisão importante: o que escolheu, o que descartou e o custo.'], security: ['Segurança', 'Ameaças consideradas e controles.'],
    testing: ['Testes', 'O que testou, como e o que os resultados mostraram.'], operations: ['Operação', 'Deploy, monitoramento, falhas, rollback e custo.'],
    retrospective: ['O que faria diferente', 'O que deu errado e o que aprendeu.'], links: ['Links', 'Repositório ou demonstração. A IA não abre links: anexe ou descreva o que importa.'],
  } as Record<ReportSection, [string, string]>,
  files: 'Anexar arquivos de texto (README, código, configurações)', filesHint: 'Até 10 arquivos e 60 mil caracteres. O conteúdo vai para a IA que você configurou: retire senhas, chaves e dados da empresa.', fileSkipped: (names: string) => `Não anexado (grande demais, binário ou repetido): ${names}`, removeFile: 'Remover',
  minutes: (n: number) => `${n} min`, length: 'Duração', input: 'Formato', text: 'Texto', voice: 'Voz', submit: 'Entregar e ir para a entrevista', submitHint: 'Preencha as seções com * antes. Depois de entregar, o relatório não muda mais.', noAi: 'A entrevista e a avaliação precisam de uma IA assistente.', settings: 'Configurar',
  lobby: 'Defesa do projeto', lobbyLead: 'A IA leu seu relatório e vai perguntar o porquê das suas decisões. Não dá para saber na hora se acertou: a avaliação vem no final.', join: 'Entrar na entrevista', rejoin: 'Voltar à entrevista', joining: 'Conectando…', end: 'Encerrar e avaliar', endConfirm: 'Encerrar a entrevista e pedir a avaliação?', yourReport: 'Seu relatório',
  grading: 'Avaliando o projeto e a entrevista…', grade: 'Avaliar', gradeFailed: 'A avaliação falhou:', nothing: 'Você não respondeu nada na entrevista, então não há o que avaliar.',
  level: 'Nível demonstrado', levels: { entry: 'Iniciante', junior: 'Júnior', mid: 'Pleno', senior: 'Sênior', staff: 'Staff' } as Record<ProjectLevel, string>, score: 'vs. barra sênior',
  disclaimer: 'Estimativa da IA para este projeto, com critérios comuns em entrevistas de grandes empresas de tecnologia. Não é o nivelamento oficial de nenhuma empresa. Projetos menores têm um teto de nível.',
  byDimension: 'Por critério', scale: '1 júnior · 2 pleno · 3 sênior · 4 staff', decisions: 'Suas decisões', verdicts: { right: 'Certa', debatable: 'Discutível', wrong: 'Problemática' } as Record<Verdict, string>, practice: 'No mercado', strengths: 'O que você acertou', improvements: 'O que melhorar', nextLevel: 'Para o próximo nível', signals: 'O que uma resposta sênior traria (em inglês)', transcript: 'Transcrição', again: 'Fazer de novo',
};
export const messages: Record<'pt-BR' | 'en', typeof pt> = {
  'pt-BR': pt,
  en: {
    title: 'Real projects', lead: 'Build outside the app, as you would at work. Then hand in a report and defend your decisions in an interview with the AI.', back: 'Real projects',
    tiers: ['Beginner', 'Intermediate', 'Advanced'], hours: (n) => `~${n} h`, open: 'See challenge', mine: 'Your projects', none: 'You have not started a project yet.', remove: 'Delete',
    status: { writing: 'In progress', defending: 'Interview in progress', ended: 'Waiting for assessment', done: 'Assessed' }, resume: 'Continue', result: 'See result', removeConfirm: 'Delete this project, its report and its assessment?',
    context: 'Context', requirements: 'What it must do', constraints: 'Constraints', deliverables: 'What to deliver', start: 'Start project', notFound: 'Challenge not found',
    how: 'Build in your own repository, at your own pace. The report below saves by itself.', report: 'Project report',
    sections: {
      summary: ['Summary *', 'The problem, who it is for, what you built and what you left out.'], architecture: ['Architecture *', 'Components, data flow and why this shape.'],
      decisions: ['Decisions and alternatives *', 'For each important decision: what you chose, what you rejected and the cost.'], security: ['Security', 'Threats considered and controls.'],
      testing: ['Testing', 'What you tested, how, and what the results showed.'], operations: ['Operation', 'Deployment, monitoring, failures, rollback and cost.'],
      retrospective: ['What you would do differently', 'What went wrong and what you learned.'], links: ['Links', 'Repository or demo. The AI does not open links: attach or describe what matters.'],
    },
    files: 'Attach text files (README, code, configuration)', filesHint: 'Up to 10 files and 60 thousand characters. The content goes to the AI you configured: remove passwords, keys and company data.', fileSkipped: (names) => `Not attached (too large, binary or repeated): ${names}`, removeFile: 'Remove',
    minutes: (n) => `${n} min`, length: 'Length', input: 'Format', text: 'Text', voice: 'Voice', submit: 'Hand in and go to the interview', submitHint: 'Fill in the sections marked * first. Once handed in, the report no longer changes.', noAi: 'The interview and the assessment need an assistant AI.', settings: 'Set up',
    lobby: 'Project defence', lobbyLead: 'The AI has read your report and will ask why you decided what you did. You will not know on the spot whether you are right: the assessment comes at the end.', join: 'Join the interview', rejoin: 'Back to the interview', joining: 'Connecting…', end: 'End and assess', endConfirm: 'End the interview and ask for the assessment?', yourReport: 'Your report',
    grading: 'Assessing the project and the interview…', grade: 'Assess', gradeFailed: 'The assessment failed:', nothing: 'You did not answer anything in the interview, so there is nothing to assess.',
    level: 'Level shown', levels: { entry: 'Entry', junior: 'Junior', mid: 'Mid', senior: 'Senior', staff: 'Staff' }, score: 'vs. senior bar',
    disclaimer: "The AI's estimate for this project, using criteria common in interviews at large technology companies. It is not any company's official levelling. Smaller projects have a level ceiling.",
    byDimension: 'By criterion', scale: '1 junior · 2 mid · 3 senior · 4 staff', decisions: 'Your decisions', verdicts: { right: 'Right', debatable: 'Debatable', wrong: 'Problematic' }, practice: 'In the market', strengths: 'What you got right', improvements: 'What to improve', nextLevel: 'For the next level', signals: 'What a senior answer would bring', transcript: 'Transcript', again: 'Do it again',
  },
};
