const pt = {
  eyebrow: '// LABS',
  title: 'Escolha uma',
  titleAccent: 'categoria.',
  lead: 'Cada categoria reúne trilhas, labs, system design, projetos, algoritmos e leituras do assunto.',
  done: (percent: number) => `${percent}% concluído`,
  items: (done: number, total: number) => `${done} de ${total} itens`,
  kinds: { tracks: 'Trilhas', labs: 'Labs', design: 'System Design', projects: 'Projetos', dsa: 'DSA', learn: 'Aprender' },
  contents: 'Conteúdo da categoria',
  notFound: 'Categoria não encontrada',
  back: 'Voltar às categorias',
};

const en: typeof pt = {
  eyebrow: '// LABS',
  title: 'Pick a',
  titleAccent: 'category.',
  lead: 'Each category gathers the tracks, labs, system design, projects, algorithms and reading of its subject.',
  done: (percent) => `${percent}% done`,
  items: (done, total) => `${done} of ${total} items`,
  kinds: { tracks: 'Tracks', labs: 'Labs', design: 'System Design', projects: 'Projects', dsa: 'DSA', learn: 'Learn' },
  contents: 'Category content',
  notFound: 'Category not found',
  back: 'Back to the categories',
};

export const messages = { 'pt-BR': pt, en };
