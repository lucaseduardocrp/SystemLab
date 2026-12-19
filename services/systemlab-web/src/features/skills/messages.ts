const en = {
  eyebrow: 'Skills graph',
  title: 'What your practice',
  titleAccent: 'says about you',
  lead: 'Updated after every interview, project round and solved problem.',
  you: 'You',
  overall: 'Overall',
  status: { strong: 'Strong', slipping: 'Slipping', hidden: 'Hidden strength', developing: 'Developing', untested: 'Not tested yet' },
  thisRound: (delta: number) => `${delta > 0 ? '+' : ''}${delta} this round`,
  sentence: {
    strong: 'Consistently good. Keep it warm with a round now and then.',
    slipping: 'The latest round was weaker than before. Worth practising next.',
    hidden: 'It went well the one time it came up. Confirm it with another round.',
    developing: 'Not there yet. Practise it on purpose in your next round.',
    untested: 'Nothing you have done so far shows this skill.',
  },
  tested: (count: number, total: number) => `${count} of ${total} skills tested`,
  history: 'Where this comes from',
  sources: { interview: 'Interview', project: 'Project', dsa: 'Algorithm', track: 'Track' },
  empty: 'Nothing to show yet. Do an interview, a project round or a problem and the graph fills in.',
  interview: 'Start an interview',
  graph: 'Skills graph',
};

const pt: typeof en = {
  eyebrow: 'Grafo de habilidades',
  title: 'O que sua prática',
  titleAccent: 'diz sobre você',
  lead: 'Atualizado depois de cada entrevista, rodada de projeto e problema resolvido.',
  you: 'Você',
  overall: 'Geral',
  status: { strong: 'Forte', slipping: 'Caindo', hidden: 'Força escondida', developing: 'Em desenvolvimento', untested: 'Ainda não testada' },
  thisRound: (delta) => `${delta > 0 ? '+' : ''}${delta} nesta rodada`,
  sentence: {
    strong: 'Consistentemente boa. Mantenha com uma rodada de vez em quando.',
    slipping: 'A última rodada foi mais fraca que antes. Vale praticar em seguida.',
    hidden: 'Foi bem na única vez que apareceu. Confirme em outra rodada.',
    developing: 'Ainda não chegou lá. Pratique de propósito na próxima rodada.',
    untested: 'Nada do que você fez até agora mostra essa habilidade.',
  },
  tested: (count, total) => `${count} de ${total} habilidades testadas`,
  history: 'De onde vem',
  sources: { interview: 'Entrevista', project: 'Projeto', dsa: 'Algoritmo', track: 'Trilha' },
  empty: 'Nada para mostrar ainda. Faça uma entrevista, uma rodada de projeto ou um problema e o grafo se preenche.',
  interview: 'Começar uma entrevista',
  graph: 'Grafo de habilidades',
};

export const messages = { en, 'pt-BR': pt };
