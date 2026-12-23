import type { RoleGroup, Seniority } from '@shared/career/roles';
import type { PhaseId } from './plan';

const pt = {
  from: 'Onde você está hoje', level: 'Senioridade nessa área', to: 'Para onde quer ir', choose: 'Escolha…', pick: 'Escolha a área atual e a área de destino.',
  groups: { engineering: 'Engenharia de software', cloud: 'DevOps e nuvem', security: 'Cibersegurança', infrastructure: 'Infraestrutura', other: 'Outros' } as Record<RoleGroup, string>,
  levels: { junior: 'Júnior', mid: 'Pleno', senior: 'Sênior' } as Record<Seniority, string>,
  title: 'Plano de transição', back: 'Jornada', none: 'Você ainda não tem um plano de transição.', create: 'Criar plano', change: 'Alterar', recalc: 'Recalcular com o que já mostrei',
  readiness: 'Prontidão', readinessHint: 'Quanto do que o cargo costuma pedir você já cobre, pelas suas evidências no app ou pela sua experiência declarada.',
  time: 'Tempo de estudo', weeks: (n: number) => `${n} ${n === 1 ? 'semana' : 'semanas'}`, hours: (n: number) => `${n} h`, perDay: (n: number) => `${n} min por dia`, yourPace: 'seu ritmo',
  estimate: 'Estimativa do conteúdo e dos projetos deste plano, com seis dias de estudo por semana. Não é prazo de contratação, que depende do mercado e da sua região.',
  transfers: 'O que você já leva', transfersHint: 'Pulamos isto para você ganhar tempo.', transfersNone: 'Pouco se transfere direto: o plano começa pela base.', gaps: 'O que falta', of: (have: number, need: number) => `${have} de ${need}`,
  phases: { foundation: ['Base', 'O mínimo que sustenta o resto.'], core: ['Núcleo do cargo', 'O que o cargo mais usa primeiro, com prática logo depois da teoria.'], proof: ['Provar com projetos', 'Projetos reais defendidos em entrevista: é o que convence quem contrata.'], market: ['Entrar no mercado', 'Certificação, simulado, portfólio e entrevistas.'] } as Record<PhaseId, [string, string]>,
  prove: 'Só provar: faça o teste do módulo. Se passar, siga em frente.', done: 'Concluído', next: 'Próximo passo', proofTitle: 'O que mostrar para ser contratado',
  exams: 'Simulados', portfolio: 'Portfólio', interview: 'Entrevistas',
  coach: 'Conselho personalizado', coachLead: 'Conte sua experiência e a IA aponta o que se transfere, os riscos e como contar sua história.', background: 'Sua experiência (projetos, tecnologias, tempo)', ask: 'Pedir conselho', noAi: 'Configure uma IA assistente em Configurações.', transferable: 'O que se transfere', focus: 'Onde focar', risks: 'Cuidados', story: 'Como contar sua história',
  goalTitle: 'Transição de carreira', goalSummary: 'Saia de uma área e chegue a outra pelo caminho mais curto, aproveitando o que você já sabe.',
};
export const messages: Record<'pt-BR' | 'en', typeof pt> = {
  'pt-BR': pt,
  en: {
    from: 'Where you are today', level: 'Seniority in that area', to: 'Where you want to go', choose: 'Choose…', pick: 'Choose your current area and the destination.',
    groups: { engineering: 'Software engineering', cloud: 'DevOps and cloud', security: 'Cybersecurity', infrastructure: 'Infrastructure', other: 'Other' },
    levels: { junior: 'Junior', mid: 'Mid', senior: 'Senior' },
    title: 'Transition plan', back: 'Journey', none: 'You do not have a transition plan yet.', create: 'Create plan', change: 'Change', recalc: 'Recalculate with what I have shown',
    readiness: 'Readiness', readinessHint: 'How much of what the role usually asks for you already cover, from your evidence in the app or your stated experience.',
    time: 'Study time', weeks: (n) => `${n} ${n === 1 ? 'week' : 'weeks'}`, hours: (n) => `${n} h`, perDay: (n) => `${n} min a day`, yourPace: 'your pace',
    estimate: 'Estimate for the content and projects of this plan, studying six days a week. It is not a hiring deadline, which depends on the market and your region.',
    transfers: 'What you bring', transfersHint: 'We skip this to save you time.', transfersNone: 'Little transfers directly: the plan starts from the basics.', gaps: 'What is missing', of: (have, need) => `${have} of ${need}`,
    phases: { foundation: ['Foundation', 'The minimum that holds up the rest.'], core: ['Core of the role', 'What the role uses most comes first, with practice right after theory.'], proof: ['Prove it with projects', 'Real projects defended in an interview: that is what convinces employers.'], market: ['Enter the market', 'Certification, mock exam, portfolio and interviews.'] },
    prove: 'Just prove it: take the module test. If you pass, move on.', done: 'Done', next: 'Next step', proofTitle: 'What to show to get hired',
    exams: 'Mock exams', portfolio: 'Portfolio', interview: 'Interviews',
    coach: 'Personal advice', coachLead: 'Describe your experience and the AI points out what transfers, the risks and how to tell your story.', background: 'Your experience (projects, technologies, time)', ask: 'Ask for advice', noAi: 'Set up an assistant AI in Settings.', transferable: 'What transfers', focus: 'Where to focus', risks: 'Watch out for', story: 'How to tell your story',
    goalTitle: 'Career transition', goalSummary: 'Leave one area and reach another by the shortest path, using what you already know.',
  },
};
