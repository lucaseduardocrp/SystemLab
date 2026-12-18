import { localized as l } from '../i18n/locale';
import type { DsaProblem, VizStep } from './types';

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from) }, (_, index) => from + index);
const entries = (map: Map<unknown, unknown>): [string, string][] => [...map].map(([key, value]) => [String(key), String(value)]);
const std = l('Padrão', 'Standard');

const pairSum: DsaProblem = {
  id: 'pair-sum',
  title: l('Par com soma alvo', 'Pair with a target sum'),
  difficulty: 'Easy',
  topics: ['array', 'hash-table'],
  summary: l('Encontre os índices de dois números que somam o alvo.', 'Find the indices of two numbers that add up to the target.'),
  statement: l(
    'Dada uma lista de inteiros `nums` e um inteiro `target`, devolva os índices de dois elementos cuja soma é `target`. Cada entrada tem exatamente uma resposta e o mesmo elemento não pode ser usado duas vezes.',
    'Given a list of integers `nums` and an integer `target`, return the indices of the two elements that add up to `target`. Each input has exactly one answer and an element cannot be used twice.',
  ),
  constraints: ['2 ≤ nums.length ≤ 10⁴', '-10⁹ ≤ nums[i], target ≤ 10⁹'],
  functionName: 'pairSum',
  params: [{ name: 'nums', type: 'number[]' }, { name: 'target', type: 'number' }],
  returns: 'number[]',
  unordered: true,
  cases: [
    { args: [[2, 7, 11, 15], 9], expected: [0, 1] },
    { args: [[3, 2, 4], 6], expected: [1, 2] },
    { args: [[3, 3], 6], expected: [0, 1] },
    { args: [[-1, -2, -3, -4, -5], -8], expected: [2, 4] },
    { args: [[0, 4, 3, 0], 0], expected: [0, 3] },
    { args: [[1000000000, 5, -1000000000, 7], 0], expected: [0, 2] },
  ],
  hints: [
    l('A força bruta testa todos os pares: O(n²). O que você recalcula a cada passo?', 'Brute force tries every pair: O(n²). What do you recompute at each step?'),
    l('Para cada número, o par é `target - número`. Como saber rápido se ele já apareceu?', 'For each number the partner is `target - number`. How can you tell quickly whether it has appeared?'),
    l('Guarde valor → índice num mapa enquanto percorre a lista uma vez.', 'Keep value → index in a map while you walk the list once.'),
  ],
  writeup: l(
    '## Intuição\nPara cada elemento `x` só existe um parceiro possível: `target - x`. A pergunta vira "já vi esse valor?".\n\n## Abordagem\nPercorra a lista guardando cada valor e seu índice num mapa. Antes de guardar, consulte o parceiro.\n\n## Complexidade\nTempo O(n), memória O(n).\n\n## Armadilhas\n- Consultar depois de inserir faz um elemento parear consigo mesmo.\n- Ordenar para usar dois ponteiros perde os índices originais.',
    '## Intuition\nFor each element `x` there is only one possible partner: `target - x`. The question becomes "have I seen that value?".\n\n## Approach\nWalk the list keeping each value and its index in a map. Look the partner up before inserting.\n\n## Complexity\nO(n) time, O(n) memory.\n\n## Pitfalls\n- Looking up after inserting lets an element pair with itself.\n- Sorting to use two pointers loses the original indices.',
  ),
  solution: `function pairSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const partner = target - nums[i];
    if (seen.has(partner)) return [seen.get(partner), i];
    seen.set(nums[i], i);
  }
  return [];
}`,
  inputs: [
    { label: std, args: [[2, 7, 11, 15], 9] },
    { label: l('No fim', 'At the end'), args: [[5, 1, 8, 3, 6], 9] },
    { label: l('Repetidos', 'Duplicates'), args: [[3, 3], 6] },
  ],
  trace(args) {
    const [nums, target] = args as [number[], number];
    const seen = new Map<number, number>();
    const steps: VizStep[] = [];
    for (let i = 0; i < nums.length; i++) {
      const partner = target - nums[i];
      const frame = { arrays: [{ name: 'nums', values: nums, pointers: { i } }], map: { name: 'seen', entries: entries(seen) } };
      if (seen.has(partner)) {
        steps.push({ ...frame, arrays: [{ ...frame.arrays[0], highlight: [seen.get(partner)!, i] }], note: l(`${partner} já está no mapa: achamos o par.`, `${partner} is in the map: found the pair.`), result: JSON.stringify([seen.get(partner), i]) });
        return steps;
      }
      steps.push({ ...frame, note: l(`Precisamos de ${partner}. Ainda não vimos: guardar ${nums[i]} → ${i}.`, `We need ${partner}. Not seen yet: store ${nums[i]} → ${i}.`) });
      seen.set(nums[i], i);
    }
    steps.push({ note: l('Nenhum par.', 'No pair.'), arrays: [{ name: 'nums', values: nums }], result: '[]' });
    return steps;
  },
};

const binarySearch: DsaProblem = {
  id: 'binary-search',
  title: l('Busca binária', 'Binary search'),
  difficulty: 'Easy',
  topics: ['array', 'binary-search'],
  summary: l('Ache um valor numa lista ordenada em O(log n).', 'Find a value in a sorted list in O(log n).'),
  statement: l(
    'Dada `nums`, ordenada em ordem crescente e sem repetidos, e um inteiro `target`, devolva o índice de `target` ou `-1` se ele não existir. A solução deve ser O(log n).',
    'Given `nums`, sorted in ascending order without duplicates, and an integer `target`, return the index of `target`, or `-1` if it is not there. The solution must be O(log n).',
  ),
  constraints: ['1 ≤ nums.length ≤ 10⁴', '-10⁴ < nums[i], target < 10⁴'],
  functionName: 'binarySearch',
  params: [{ name: 'nums', type: 'number[]' }, { name: 'target', type: 'number' }],
  returns: 'number',
  cases: [
    { args: [[-1, 0, 3, 5, 9, 12], 9], expected: 4 },
    { args: [[-1, 0, 3, 5, 9, 12], 2], expected: -1 },
    { args: [[5], 5], expected: 0 },
    { args: [[1, 2], 2], expected: 1 },
    { args: [[1, 2, 3, 4, 5], 1], expected: 0 },
    { args: [[2, 4, 6], 7], expected: -1 },
  ],
  hints: [
    l('A lista está ordenada: comparar com um único elemento descarta metade dela.', 'The list is sorted: comparing with one element discards half of it.'),
    l('Mantenha `low` e `high` inclusivos e pare quando se cruzarem.', 'Keep `low` and `high` inclusive and stop when they cross.'),
  ],
  writeup: l(
    '## Intuição\nOlhar o meio diz em qual metade o alvo pode estar.\n\n## Abordagem\nCom o intervalo `[low, high]`, compare o meio e mova um dos limites para além dele.\n\n## Complexidade\nTempo O(log n), memória O(1).\n\n## Armadilhas\n- `while (low < high)` com limites inclusivos pula o último candidato.\n- Mover o limite para `mid` em vez de `mid ± 1` pode não terminar.',
    '## Intuition\nLooking at the middle tells which half can hold the target.\n\n## Approach\nWith the range `[low, high]`, compare the middle and move one bound past it.\n\n## Complexity\nO(log n) time, O(1) memory.\n\n## Pitfalls\n- `while (low < high)` with inclusive bounds skips the last candidate.\n- Moving a bound to `mid` instead of `mid ± 1` may never end.',
  ),
  solution: `function binarySearch(nums, target) {
  let low = 0;
  let high = nums.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (nums[mid] === target) return mid;
    if (nums[mid] < target) low = mid + 1;
    else high = mid - 1;
  }
  return -1;
}`,
  inputs: [
    { label: std, args: [[-1, 0, 3, 5, 9, 12], 9] },
    { label: l('Não existe', 'Not found'), args: [[-1, 0, 3, 5, 9, 12], 2] },
    { label: l('Um elemento', 'Single'), args: [[5], 5] },
  ],
  trace(args) {
    const [nums, target] = args as [number[], number];
    const steps: VizStep[] = [];
    let low = 0;
    let high = nums.length - 1;
    const frame = (pointers: Record<string, number>, highlight: number[] = []) => [{ name: 'nums', values: nums, pointers, highlight, dim: [...range(0, low), ...range(high + 1, nums.length)] }];
    while (low <= high) {
      const mid = (low + high) >> 1;
      if (nums[mid] === target) {
        steps.push({ arrays: frame({ low, mid, high }, [mid]), note: l(`nums[${mid}] = ${target}: encontrado.`, `nums[${mid}] = ${target}: found.`), result: String(mid) });
        return steps;
      }
      const goRight = nums[mid] < target;
      steps.push({ arrays: frame({ low, mid, high }, [mid]), note: goRight ? l(`${nums[mid]} < ${target}: descartar a esquerda.`, `${nums[mid]} < ${target}: drop the left half.`) : l(`${nums[mid]} > ${target}: descartar a direita.`, `${nums[mid]} > ${target}: drop the right half.`) });
      if (goRight) low = mid + 1;
      else high = mid - 1;
    }
    steps.push({ arrays: frame({}), note: l('O intervalo ficou vazio.', 'The range is empty.'), result: '-1' });
    return steps;
  },
};

const bestTrade: DsaProblem = {
  id: 'best-trade',
  title: l('Melhor compra e venda', 'Best single trade'),
  difficulty: 'Easy',
  topics: ['array', 'sliding-window'],
  summary: l('Maior lucro comprando uma vez e vendendo depois.', 'Largest profit from buying once and selling later.'),
  statement: l(
    '`prices[i]` é o preço de um ativo no dia `i`. Compre em um dia e venda em um dia posterior. Devolva o maior lucro possível, ou `0` se não houver lucro.',
    '`prices[i]` is the price of an asset on day `i`. Buy on one day and sell on a later one. Return the largest possible profit, or `0` when there is none.',
  ),
  constraints: ['1 ≤ prices.length ≤ 10⁵', '0 ≤ prices[i] ≤ 10⁴'],
  functionName: 'bestTrade',
  params: [{ name: 'prices', type: 'number[]' }],
  returns: 'number',
  cases: [
    { args: [[7, 1, 5, 3, 6, 4]], expected: 5 },
    { args: [[7, 6, 4, 3, 1]], expected: 0 },
    { args: [[2, 4, 1]], expected: 2 },
    { args: [[1]], expected: 0 },
    { args: [[3, 2, 6, 5, 0, 3]], expected: 4 },
  ],
  hints: [
    l('Fixe o dia da venda: qual seria o melhor dia de compra?', 'Fix the selling day: what would be the best buying day?'),
    l('Basta lembrar o menor preço visto até agora.', 'Remembering the lowest price so far is enough.'),
  ],
  writeup: l(
    '## Intuição\nPara vender no dia `i`, o ideal é ter comprado no menor preço anterior.\n\n## Abordagem\nPercorra guardando o menor preço e o melhor lucro.\n\n## Complexidade\nTempo O(n), memória O(1).\n\n## Armadilhas\n- Pegar o mínimo e o máximo globais ignora a ordem dos dias.',
    '## Intuition\nTo sell on day `i` you want to have bought at the lowest price before it.\n\n## Approach\nWalk the list keeping the lowest price and the best profit.\n\n## Complexity\nO(n) time, O(1) memory.\n\n## Pitfalls\n- Taking the global minimum and maximum ignores the order of days.',
  ),
  solution: `function bestTrade(prices) {
  let lowest = Infinity;
  let best = 0;
  for (const price of prices) {
    lowest = Math.min(lowest, price);
    best = Math.max(best, price - lowest);
  }
  return best;
}`,
  inputs: [
    { label: std, args: [[7, 1, 5, 3, 6, 4]] },
    { label: l('Só cai', 'Only falling'), args: [[7, 6, 4, 3, 1]] },
  ],
  trace(args) {
    const [prices] = args as [number[]];
    const steps: VizStep[] = [];
    let buy = 0;
    let best = 0;
    prices.forEach((price, day) => {
      if (price < prices[buy]) buy = day;
      best = Math.max(best, price - prices[buy]);
      steps.push({ arrays: [{ name: 'prices', values: prices, pointers: { buy, sell: day } }], note: l(`Vendendo a ${price}, comprado a ${prices[buy]}. Melhor lucro: ${best}.`, `Selling at ${price}, bought at ${prices[buy]}. Best profit: ${best}.`) });
    });
    steps.push({ arrays: [{ name: 'prices', values: prices }], note: l('Fim da lista.', 'End of the list.'), result: String(best) });
    return steps;
  },
};

const productExcept: DsaProblem = {
  id: 'product-except-self',
  title: l('Produto dos outros', 'Product of the others'),
  difficulty: 'Medium',
  topics: ['array', 'prefix-sum'],
  summary: l('Para cada posição, o produto de todos os outros elementos, sem divisão.', 'For each position, the product of every other element, without division.'),
  statement: l(
    'Dada `nums`, devolva `answer` onde `answer[i]` é o produto de todos os elementos exceto `nums[i]`. Não use divisão e resolva em O(n).',
    'Given `nums`, return `answer` where `answer[i]` is the product of every element except `nums[i]`. Do not use division and run in O(n).',
  ),
  constraints: ['2 ≤ nums.length ≤ 10⁵', '-30 ≤ nums[i] ≤ 30'],
  functionName: 'productExceptSelf',
  params: [{ name: 'nums', type: 'number[]' }],
  returns: 'number[]',
  cases: [
    { args: [[1, 2, 3, 4]], expected: [24, 12, 8, 6] },
    { args: [[-1, 1, 0, -3, 3]], expected: [0, 0, 9, 0, 0] },
    { args: [[2, 3]], expected: [3, 2] },
    { args: [[0, 0]], expected: [0, 0] },
    { args: [[5, 1, 1, 2]], expected: [2, 10, 10, 5] },
  ],
  hints: [
    l('O resultado de uma posição é (produto à esquerda) × (produto à direita).', 'The result for a position is (product to the left) × (product to the right).'),
    l('Faça uma passada da esquerda para a direita e outra ao contrário, acumulando.', 'Make one pass left to right and another backwards, accumulating.'),
  ],
  writeup: l(
    '## Intuição\nTirar o próprio elemento é juntar o que está antes com o que está depois.\n\n## Abordagem\nA primeira passada grava o produto dos anteriores; a segunda multiplica pelo produto dos posteriores.\n\n## Complexidade\nTempo O(n), memória extra O(1) além da resposta.\n\n## Armadilhas\n- Dividir o produto total falha com zeros.',
    '## Intuition\nLeaving the element out means joining what comes before with what comes after.\n\n## Approach\nThe first pass writes the product of the previous elements; the second multiplies by the product of the following ones.\n\n## Complexity\nO(n) time, O(1) extra memory besides the answer.\n\n## Pitfalls\n- Dividing the total product fails with zeros.',
  ),
  // `+ 0` turns -0 into 0, so a negative times zero compares equal to zero.
  solution: `function productExceptSelf(nums) {
  const answer = new Array(nums.length).fill(1);
  let left = 1;
  for (let i = 0; i < nums.length; i++) {
    answer[i] = left;
    left *= nums[i];
  }
  let right = 1;
  for (let i = nums.length - 1; i >= 0; i--) {
    answer[i] = answer[i] * right + 0;
    right *= nums[i];
  }
  return answer;
}`,
  inputs: [
    { label: std, args: [[1, 2, 3, 4]] },
    { label: l('Com zero', 'With a zero'), args: [[-1, 1, 0, -3, 3]] },
  ],
  trace(args) {
    const [nums] = args as [number[]];
    const answer = nums.map(() => 1);
    const steps: VizStep[] = [];
    const frame = (i: number) => [{ name: 'nums', values: nums, pointers: { i } }, { name: 'answer', values: [...answer], highlight: [i] }];
    let left = 1;
    nums.forEach((value, i) => {
      answer[i] = left;
      steps.push({ arrays: frame(i), note: l(`Produto à esquerda: ${left}.`, `Product to the left: ${left}.`) });
      left *= value;
    });
    let right = 1;
    for (let i = nums.length - 1; i >= 0; i--) {
      answer[i] = answer[i] * right + 0;
      steps.push({ arrays: frame(i), note: l(`Multiplicar pelo produto à direita: ${right + 0}.`, `Multiply by the product to the right: ${right + 0}.`) });
      right *= nums[i];
    }
    steps.push({ arrays: [{ name: 'answer', values: answer }], note: l('Pronto.', 'Done.'), result: JSON.stringify(answer) });
    return steps;
  },
};

const longestUnique: DsaProblem = {
  id: 'longest-unique-substring',
  title: l('Maior trecho sem repetição', 'Longest run without repeats'),
  difficulty: 'Medium',
  topics: ['string', 'sliding-window', 'hash-table'],
  summary: l('Tamanho do maior trecho sem caracteres repetidos.', 'Length of the longest substring with no repeated character.'),
  statement: l(
    'Dada uma string `text`, devolva o tamanho do maior trecho contínuo sem caracteres repetidos.',
    'Given a string `text`, return the length of the longest contiguous substring without repeated characters.',
  ),
  constraints: ['0 ≤ text.length ≤ 5·10⁴'],
  functionName: 'longestUnique',
  params: [{ name: 'text', type: 'string' }],
  returns: 'number',
  cases: [
    { args: ['abcabcbb'], expected: 3 },
    { args: ['bbbbb'], expected: 1 },
    { args: ['pwwkew'], expected: 3 },
    { args: [''], expected: 0 },
    { args: ['abba'], expected: 2 },
    { args: ['dvdf'], expected: 3 },
  ],
  hints: [
    l('Mantenha uma janela que nunca contém repetidos.', 'Keep a window that never contains repeats.'),
    l('Ao ver um caractere de novo, o início salta para depois da posição anterior dele.', 'On seeing a character again, the start jumps past its previous position.'),
  ],
  writeup: l(
    '## Intuição\nUma janela deslizante cresce à direita e encolhe só quando há repetição.\n\n## Abordagem\nGuarde a última posição de cada caractere; o início é o máximo entre o atual e essa posição + 1.\n\n## Complexidade\nTempo O(n), memória O(alfabeto).\n\n## Armadilhas\n- Esquecer o `max`: em `abba` o início voltaria para trás.',
    '## Intuition\nA sliding window grows on the right and shrinks only on a repeat.\n\n## Approach\nKeep the last position of each character; the start is the larger of itself and that position + 1.\n\n## Complexity\nO(n) time, O(alphabet) memory.\n\n## Pitfalls\n- Forgetting the `max`: in `abba` the start would move backwards.',
  ),
  solution: `function longestUnique(text) {
  const last = new Map();
  let start = 0;
  let best = 0;
  for (let end = 0; end < text.length; end++) {
    const char = text[end];
    if (last.has(char)) start = Math.max(start, last.get(char) + 1);
    last.set(char, end);
    best = Math.max(best, end - start + 1);
  }
  return best;
}`,
  inputs: [
    { label: std, args: ['abcabcbb'] },
    { label: l('Volta', 'Backwards trap'), args: ['abba'] },
    { label: l('Repetido', 'All same'), args: ['bbbbb'] },
  ],
  trace(args) {
    const [text] = args as [string];
    const chars = [...text];
    const last = new Map<string, number>();
    const steps: VizStep[] = [];
    let start = 0;
    let best = 0;
    chars.forEach((char, end) => {
      if (last.has(char)) start = Math.max(start, last.get(char)! + 1);
      last.set(char, end);
      best = Math.max(best, end - start + 1);
      steps.push({ arrays: [{ name: 'text', values: chars, pointers: { start, end }, highlight: range(start, end + 1) }], map: { name: 'last', entries: entries(last) }, note: l(`Janela "${text.slice(start, end + 1)}". Melhor: ${best}.`, `Window "${text.slice(start, end + 1)}". Best: ${best}.`) });
    });
    steps.push({ arrays: [{ name: 'text', values: chars }], note: l('Fim do texto.', 'End of the text.'), result: String(best) });
    return steps;
  },
};

const mergeIntervals: DsaProblem = {
  id: 'merge-intervals',
  title: l('Unir intervalos', 'Merge intervals'),
  difficulty: 'Medium',
  topics: ['array', 'sorting'],
  summary: l('Junte os intervalos que se sobrepõem.', 'Merge the intervals that overlap.'),
  statement: l(
    'Dada uma lista de intervalos `[início, fim]`, una todos os que se sobrepõem ou se tocam e devolva o resultado ordenado pelo início.',
    'Given a list of `[start, end]` intervals, merge all that overlap or touch and return the result ordered by start.',
  ),
  constraints: ['1 ≤ intervals.length ≤ 10⁴', '0 ≤ start ≤ end ≤ 10⁴'],
  functionName: 'mergeIntervals',
  params: [{ name: 'intervals', type: 'number[][]' }],
  returns: 'number[][]',
  cases: [
    { args: [[[1, 3], [2, 6], [8, 10], [15, 18]]], expected: [[1, 6], [8, 10], [15, 18]] },
    { args: [[[1, 4], [4, 5]]], expected: [[1, 5]] },
    { args: [[[5, 6], [1, 2]]], expected: [[1, 2], [5, 6]] },
    { args: [[[1, 10], [2, 3]]], expected: [[1, 10]] },
    { args: [[[1, 1]]], expected: [[1, 1]] },
  ],
  hints: [
    l('Depois de ordenar pelo início, quem pode se sobrepor está vizinho.', 'After sorting by start, whatever can overlap is adjacent.'),
    l('Compare cada intervalo com o último da resposta.', 'Compare each interval with the last one of the answer.'),
  ],
  writeup: l(
    '## Intuição\nOrdenados pelo início, só o último bloco aberto pode receber o próximo.\n\n## Abordagem\nSe o início ≤ fim do último, estenda o fim; senão, abra um novo bloco.\n\n## Complexidade\nTempo O(n log n), memória O(n).\n\n## Armadilhas\n- Estender com o fim do novo sem `max` encolhe quando ele está contido.',
    '## Intuition\nSorted by start, only the last open block can absorb the next one.\n\n## Approach\nIf the start ≤ the last end, extend it; otherwise open a new block.\n\n## Complexity\nO(n log n) time, O(n) memory.\n\n## Pitfalls\n- Assigning the new end without `max` shrinks the block when it is contained.',
  ),
  solution: `function mergeIntervals(intervals) {
  const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
  const merged = [];
  for (const [start, end] of sorted) {
    const last = merged[merged.length - 1];
    if (last && start <= last[1]) last[1] = Math.max(last[1], end);
    else merged.push([start, end]);
  }
  return merged;
}`,
  inputs: [
    { label: std, args: [[[1, 3], [2, 6], [8, 10], [15, 18]]] },
    { label: l('Encostados', 'Touching'), args: [[[1, 4], [4, 5]]] },
  ],
  trace(args) {
    const [intervals] = args as [number[][]];
    const sorted = [...intervals].sort((a, b) => a[0] - b[0]);
    const labels = sorted.map(([a, b]) => `${a}-${b}`);
    const merged: number[][] = [];
    const steps: VizStep[] = [{ arrays: [{ name: 'sorted', values: labels }], note: l('Ordenar pelo início.', 'Sort by start.') }];
    sorted.forEach(([start, end], i) => {
      const last = merged[merged.length - 1];
      const overlaps = last !== undefined && start <= last[1];
      if (overlaps) last[1] = Math.max(last[1], end);
      else merged.push([start, end]);
      steps.push({ arrays: [{ name: 'sorted', values: labels, pointers: { i } }, { name: 'merged', values: merged.map(([a, b]) => `${a}-${b}`), highlight: [merged.length - 1] }], note: overlaps ? l(`${start}-${end} se sobrepõe: estender o último.`, `${start}-${end} overlaps: extend the last one.`) : l(`${start}-${end} abre um novo bloco.`, `${start}-${end} opens a new block.`) });
    });
    steps.push({ arrays: [{ name: 'merged', values: merged.map(([a, b]) => `${a}-${b}`) }], note: l('Pronto.', 'Done.'), result: JSON.stringify(merged) });
    return steps;
  },
};

export const arrayProblems: DsaProblem[] = [pairSum, binarySearch, bestTrade, productExcept, longestUnique, mergeIntervals];
