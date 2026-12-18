import { localized as l } from '../i18n/locale';
import type { ProjectScenario } from './types';

const types = `export type ParcelStatus = 'posted' | 'in-transit' | 'delivered';

export interface Parcel {
  code: string;
  recipient: string;
  city: string;
  status: ParcelStatus;
  /** ISO date of the last movement. */
  updatedAt: string;
  archived?: boolean;
}
`;

const data = `import type { Parcel } from './types';

export const parcels: Parcel[] = [
  { code: 'PE1001', recipient: 'Maria Silva', city: 'Santos', status: 'delivered', updatedAt: '2026-03-02' },
  { code: 'PE1002', recipient: 'João Pereira', city: 'Recife', status: 'in-transit', updatedAt: '2026-03-05' },
  { code: 'PE1003', recipient: 'Mariana Costa', city: 'Curitiba', status: 'posted', updatedAt: '2026-03-07' },
  { code: 'PE1004', recipient: 'Ana Souza', city: 'Manaus', status: 'in-transit', updatedAt: '2026-03-01' },
  { code: 'PE1005', recipient: 'Mário Alves', city: 'Santos', status: 'posted', updatedAt: '2026-03-06', archived: true },
];
`;

const paginate = (body: string) => `export interface Page<T> {
  items: T[];
  page: number;
  totalPages: number;
}

/** Pages are numbered from 1. */
export function paginate<T>(items: T[], page: number, size: number): Page<T> {
${body}
}
`;

export const parcelSearch: ProjectScenario = {
  id: 'parcel-search',
  title: l('Busca de encomendas', 'Parcel search'),
  company: 'Porto Envios',
  summary: l('O atendimento não encontra encomendas e a paginação repete itens. Corrija e evolua a busca.', 'Support cannot find parcels and pagination repeats items. Fix the search and grow it.'),
  difficulty: 'Easy',
  minutes: { orientation: 5, fix: 15, extend: 15, twist: 10, debrief: 5 },
  tickets: {
    fix: l(
      '**Chamado #482.** Buscar "maria" não encontra "Maria Silva", e a página 2 repete o último item da página 1.',
      '**Ticket #482.** Searching "maria" does not find "Maria Silva", and page 2 repeats the last item of page 1.',
    ),
    extend: l(
      '**Pedido do produto.** `search` precisa aceitar `status` para filtrar e devolver os resultados do movimento mais recente para o mais antigo.',
      '**Product request.** `search` must accept a `status` filter and return results from the most recent movement to the oldest.',
    ),
    twist: l(
      '**Mudança de última hora.** A busca deve ignorar acentos ("joao" acha "João") e nunca mostrar encomendas arquivadas.',
      '**Late change.** The search must ignore accents ("joao" finds "João") and never show archived parcels.',
    ),
  },
  files: {
    'README.md': `# Porto Envios · parcel search

Used by the support team to find a parcel by tracking code or recipient name.

- \`src/search.ts\`: the search itself
- \`src/paginate.ts\`: shared pagination
- \`tests/\`: run them with **Run tests**
`,
    'src/types.ts': types,
    'src/data.ts': data,
    'src/paginate.ts': paginate(`  const start = (page - 1) * size;
  const end = start + size + (page === 1 ? 1 : 0);
  return { items: items.slice(start, end), page, totalPages: Math.ceil(items.length / size) };`),
    'src/search.ts': `import { parcels } from './data';
import { paginate } from './paginate';
import type { Parcel } from './types';

export interface SearchOptions {
  query?: string;
  page?: number;
  size?: number;
}

export function search({ query = '', page = 1, size = 2 }: SearchOptions = {}, source: Parcel[] = parcels) {
  const matches = source.filter((parcel) => parcel.recipient.includes(query) || parcel.code.includes(query));
  return paginate(matches, page, size);
}
`,
    'tests/search.test.ts': `import { search } from '../src/search';

test('finds a recipient regardless of case', () => {
  const found = search({ query: 'maria', size: 10 }).items.map((p) => p.code);
  expect(found).toContain('PE1001');
  expect(found).toContain('PE1003');
});

test('finds a parcel by its tracking code', () => {
  expect(search({ query: 'PE1004' }).items).toHaveLength(1);
});

test('page 2 does not repeat page 1', () => {
  const first = search({ page: 1, size: 2 }).items.map((p) => p.code);
  const second = search({ page: 2, size: 2 }).items.map((p) => p.code);
  expect(first).toHaveLength(2);
  expect(second.some((code) => first.includes(code))).toBe(false);
});
`,
  },
  added: {
    extend: {
      'tests/extend.test.ts': `import { search } from '../src/search';

test('filters by status', () => {
  const items = search({ status: 'in-transit', size: 10 }).items;
  expect(items).toHaveLength(2);
  expect(items.every((p) => p.status === 'in-transit')).toBe(true);
});

test('orders by the most recent movement', () => {
  const dates = search({ size: 10 }).items.map((p) => p.updatedAt);
  expect(dates).toEqual([...dates].sort().reverse());
});
`,
    },
    twist: {
      'tests/twist.test.ts': `import { search } from '../src/search';

test('ignores accents', () => {
  expect(search({ query: 'joao' }).items.map((p) => p.code)).toEqual(['PE1002']);
});

test('hides archived parcels', () => {
  expect(search({ query: 'mario', size: 10 }).items).toHaveLength(0);
});
`,
    },
  },
  hiddenTests: {
    'tests/hidden.test.ts': `import { paginate } from '../src/paginate';
import { search } from '../src/search';
import type { Parcel } from '../src/types';

const many: Parcel[] = Array.from({ length: 7 }, (_, i) => ({ code: 'X' + i, recipient: 'Élcio ' + i, city: 'x', status: 'posted' as const, updatedAt: '2026-01-0' + (i + 1) }));

test('pages split without overlap or loss', () => {
  const codes = [1, 2, 3].flatMap((page) => paginate(many, page, 3).items.map((p) => p.code));
  expect(codes).toHaveLength(7);
  expect(paginate(many, 1, 3).totalPages).toBe(3);
});
test('a page past the end is empty', () => expect(paginate(many, 9, 3).items).toHaveLength(0));
test('matches the code in any case', () => expect(search({ query: 'pe1002' }).items).toHaveLength(1));
test('ignores accents typed in the query too', () => expect(search({ query: 'JOÃO' }).items).toHaveLength(1));
test('combines query, status and order', () => expect(search({ query: 'elcio', status: 'posted', size: 2 }, many).items.map((p) => p.code)).toEqual(['X6', 'X5']));
test('filtering happens before pagination', () => expect(search({ status: 'posted', size: 10 }).items.map((p) => p.code)).toEqual(['PE1003']));
test('does not reorder the source', () => {
  const copy = many.map((p) => p.code);
  search({}, many);
  expect(many.map((p) => p.code)).toEqual(copy);
});
`,
  },
  reference: {
    'src/paginate.ts': paginate(`  const start = (page - 1) * size;
  return { items: items.slice(start, start + size), page, totalPages: Math.ceil(items.length / size) };`),
    'src/search.ts': `import { parcels } from './data';
import { paginate } from './paginate';
import type { Parcel, ParcelStatus } from './types';

export interface SearchOptions {
  query?: string;
  status?: ParcelStatus;
  page?: number;
  size?: number;
}

const normalise = (text: string) => text.normalize('NFD').replace(/[\\u0300-\\u036f]/g, '').toLowerCase();

export function search({ query = '', status, page = 1, size = 2 }: SearchOptions = {}, source: Parcel[] = parcels) {
  const needle = normalise(query);
  const matches = source
    .filter((parcel) => !parcel.archived && (!status || parcel.status === status))
    .filter((parcel) => normalise(parcel.recipient).includes(needle) || normalise(parcel.code).includes(needle))
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  return paginate(matches, page, size);
}
`,
  },
  questions: {
    orientation: l('Antes de mexer em código: olhando o repositório, onde você começaria a investigar e por quê?', 'Before touching code: looking at the repository, where would you start investigating and why?'),
    fix: l('Quando achar a causa, me diga qual era e como você confirmou que corrigiu.', 'When you find the cause, tell me what it was and how you confirmed the fix.'),
    extend: l('A ordenação e o filtro entram antes ou depois da paginação? Por quê?', 'Do sorting and filtering go before or after pagination? Why?'),
    twist: l('Como você trataria acentos? O que isso custaria com um milhão de encomendas?', 'How would you handle accents? What would that cost with a million parcels?'),
    debrief: l('Resuma o que mudou, o que você deixaria para depois e como validou o que o assistente sugeriu.', 'Summarise what changed, what you would leave for later and how you checked what the assistant suggested.'),
  },
};
