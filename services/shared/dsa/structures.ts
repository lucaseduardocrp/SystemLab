import { localized as l } from '../i18n/locale';
import type { DsaProblem, VizStep } from './types';

const entries = (map: Map<unknown, unknown>): [string, string][] => [...map].map(([key, value]) => [String(key), String(value)]);
const std = l('Padrão', 'Standard');

const brackets: DsaProblem = {
  id: 'balanced-brackets',
  title: l('Parênteses balanceados', 'Balanced brackets'),
  difficulty: 'Easy',
  topics: ['string', 'stack'],
  summary: l('Verifique se cada símbolo aberto é fechado na ordem certa.', 'Check that every bracket is closed in the right order.'),
  statement: l(
    'Dada uma string com `()[]{}`, devolva `true` se cada abertura é fechada pelo mesmo tipo e na ordem correta.',
    'Given a string of `()[]{}`, return `true` when every opening bracket is closed by the same type in the right order.',
  ),
  constraints: ['1 ≤ text.length ≤ 10⁴'],
  functionName: 'isBalanced',
  params: [{ name: 'text', type: 'string' }],
  returns: 'boolean',
  cases: [
    { args: ['()[]{}'], expected: true },
    { args: ['(]'], expected: false },
    { args: ['([{}])'], expected: true },
    { args: ['('], expected: false },
    { args: [']'], expected: false },
    { args: ['([)]'], expected: false },
  ],
  hints: [
    l('O último a abrir é o primeiro a fechar. Que estrutura faz isso?', 'The last to open is the first to close. Which structure does that?'),
    l('Empilhe aberturas; a cada fechamento, o topo precisa combinar.', 'Push openings; on each closing one, the top must match.'),
  ],
  writeup: l(
    '## Intuição\nAninhamento é uma pilha.\n\n## Abordagem\nEmpilhe o fechamento esperado a cada abertura. Ao fechar, o topo deve ser ele.\n\n## Complexidade\nTempo O(n), memória O(n).\n\n## Armadilhas\n- Esquecer de checar se a pilha terminou vazia.',
    '## Intuition\nNesting is a stack.\n\n## Approach\nPush the expected closer for every opener. A closer must equal the top.\n\n## Complexity\nO(n) time, O(n) memory.\n\n## Pitfalls\n- Forgetting to check the stack ends empty.',
  ),
  solution: `function isBalanced(text) {
  const closers = { '(': ')', '[': ']', '{': '}' };
  const stack = [];
  for (const char of text) {
    if (closers[char]) stack.push(closers[char]);
    else if (stack.pop() !== char) return false;
  }
  return stack.length === 0;
}`,
  inputs: [
    { label: std, args: ['([{}])'] },
    { label: l('Cruzado', 'Crossed'), args: ['([)]'] },
    { label: l('Aberto', 'Unclosed'), args: ['(('] },
  ],
  trace(args) {
    const [text] = args as [string];
    const closers: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
    const chars = [...text];
    const stack: string[] = [];
    const steps: VizStep[] = [];
    const frame = (i: number) => ({ arrays: [{ name: 'text', values: chars, pointers: { i } }], stack: { name: 'stack', items: [...stack] } });
    for (let i = 0; i < chars.length; i++) {
      const char = chars[i];
      if (closers[char]) {
        stack.push(closers[char]);
        steps.push({ ...frame(i), note: l(`Abre ${char}: esperar ${closers[char]}.`, `Opens ${char}: expect ${closers[char]}.`) });
        continue;
      }
      const top = stack.pop();
      if (top !== char) {
        steps.push({ ...frame(i), note: l(`Esperava ${top ?? 'nada'}, veio ${char}.`, `Expected ${top ?? 'nothing'}, got ${char}.`), result: 'false' });
        return steps;
      }
      steps.push({ ...frame(i), note: l(`${char} fecha o topo.`, `${char} closes the top.`) });
    }
    steps.push({ stack: { name: 'stack', items: [...stack] }, note: stack.length ? l('Sobraram aberturas.', 'Openers were left over.') : l('Pilha vazia.', 'The stack is empty.'), result: String(stack.length === 0) });
    return steps;
  },
};

const reverseList: DsaProblem = {
  id: 'reverse-list',
  title: l('Inverter uma lista no lugar', 'Reverse a list in place'),
  difficulty: 'Easy',
  topics: ['array', 'two-pointers'],
  summary: l('Inverta a lista usando memória constante.', 'Reverse the list with constant extra memory.'),
  statement: l(
    'Inverta a lista `items` usando apenas memória extra O(1) e devolva a própria lista.',
    'Reverse the list `items` using only O(1) extra memory and return that same list.',
  ),
  constraints: ['0 ≤ items.length ≤ 5000'],
  functionName: 'reverseList',
  params: [{ name: 'items', type: 'number[]' }],
  returns: 'number[]',
  cases: [
    { args: [[1, 2, 3, 4, 5]], expected: [5, 4, 3, 2, 1] },
    { args: [[1, 2]], expected: [2, 1] },
    { args: [[]], expected: [] },
    { args: [[7]], expected: [7] },
    { args: [[1, 1, 2, 2]], expected: [2, 2, 1, 1] },
  ],
  hints: [l('Troque as pontas e caminhe para o centro.', 'Swap the ends and walk towards the middle.')],
  writeup: l(
    '## Intuição\nO primeiro vira o último, o segundo o penúltimo.\n\n## Abordagem\nDois ponteiros trocam elementos até se cruzarem.\n\n## Complexidade\nTempo O(n), memória O(1).\n\n## Armadilhas\n- Percorrer a lista inteira desfaz a inversão.',
    '## Intuition\nThe first becomes the last, the second the one before it.\n\n## Approach\nTwo pointers swap elements until they cross.\n\n## Complexity\nO(n) time, O(1) memory.\n\n## Pitfalls\n- Walking the whole list undoes the reversal.',
  ),
  solution: `function reverseList(items) {
  for (let left = 0, right = items.length - 1; left < right; left++, right--) {
    [items[left], items[right]] = [items[right], items[left]];
  }
  return items;
}`,
  inputs: [
    { label: std, args: [[1, 2, 3, 4, 5]] },
    { label: l('Par', 'Even length'), args: [[8, 6, 4, 2]] },
  ],
  trace(args) {
    const items = [...(args as [number[]])[0]];
    const steps: VizStep[] = [];
    for (let left = 0, right = items.length - 1; left < right; left++, right--) {
      [items[left], items[right]] = [items[right], items[left]];
      steps.push({ arrays: [{ name: 'items', values: [...items], pointers: { left, right }, highlight: [left, right] }], note: l(`Trocar as posições ${left} e ${right}.`, `Swap positions ${left} and ${right}.`) });
    }
    steps.push({ arrays: [{ name: 'items', values: [...items] }], note: l('Os ponteiros se cruzaram.', 'The pointers crossed.'), result: JSON.stringify(items) });
    return steps;
  },
};

const topFrequent: DsaProblem = {
  id: 'top-k-frequent',
  title: l('Os k mais frequentes', 'Top k frequent'),
  difficulty: 'Medium',
  topics: ['array', 'hash-table', 'sorting'],
  summary: l('Os k valores que mais aparecem.', 'The k values that appear most often.'),
  statement: l(
    'Dada `nums` e um inteiro `k`, devolva os `k` valores mais frequentes, em qualquer ordem. A resposta é única.',
    'Given `nums` and an integer `k`, return the `k` most frequent values in any order. The answer is unique.',
  ),
  constraints: ['1 ≤ nums.length ≤ 10⁵', '1 ≤ k ≤ valores distintos / distinct values'],
  functionName: 'topFrequent',
  params: [{ name: 'nums', type: 'number[]' }, { name: 'k', type: 'number' }],
  returns: 'number[]',
  unordered: true,
  cases: [
    { args: [[1, 1, 1, 2, 2, 3], 2], expected: [1, 2] },
    { args: [[1], 1], expected: [1] },
    { args: [[4, 4, 5, 5, 5, 6], 1], expected: [5] },
    { args: [[-1, -1, 2, 2, 2, 3, 3, 3, 3], 3], expected: [3, 2, -1] },
  ],
  hints: [
    l('Primeiro conte.', 'Count first.'),
    l('A frequência vai de 1 a n: dá para usar baldes em vez de ordenar.', 'Frequencies range from 1 to n: buckets can replace sorting.'),
  ],
  writeup: l(
    '## Intuição\nContar resolve metade; o resto é escolher os maiores.\n\n## Abordagem\nColoque cada valor no balde da sua frequência e leia os baldes do maior para o menor.\n\n## Complexidade\nTempo O(n), memória O(n).\n\n## Armadilhas\n- Ordenar tudo custa O(n log n).',
    '## Intuition\nCounting solves half; the rest is picking the largest.\n\n## Approach\nPut each value in the bucket of its frequency and read buckets from the largest.\n\n## Complexity\nO(n) time, O(n) memory.\n\n## Pitfalls\n- Sorting everything costs O(n log n).',
  ),
  solution: `function topFrequent(nums, k) {
  const counts = new Map();
  for (const value of nums) counts.set(value, (counts.get(value) ?? 0) + 1);
  const buckets = [];
  for (const [value, count] of counts) (buckets[count] ??= []).push(value);
  const result = [];
  for (let count = buckets.length - 1; count > 0 && result.length < k; count--) {
    if (buckets[count]) result.push(...buckets[count]);
  }
  return result.slice(0, k);
}`,
  inputs: [{ label: std, args: [[1, 1, 1, 2, 2, 3], 2] }, { label: l('Um só', 'Single'), args: [[4, 4, 5, 5, 5, 6], 1] }],
  trace(args) {
    const [nums, k] = args as [number[], number];
    const counts = new Map<number, number>();
    const steps: VizStep[] = [];
    nums.forEach((value, i) => {
      counts.set(value, (counts.get(value) ?? 0) + 1);
      steps.push({ arrays: [{ name: 'nums', values: nums, pointers: { i } }], map: { name: 'counts', entries: entries(counts) }, note: l(`Contar ${value}.`, `Count ${value}.`) });
    });
    const result: number[] = [];
    const buckets: number[][] = [];
    for (const [value, count] of counts) (buckets[count] ??= []).push(value);
    for (let count = buckets.length - 1; count > 0 && result.length < k; count--) {
      if (!buckets[count]) continue;
      result.push(...buckets[count]);
      steps.push({ map: { name: 'counts', entries: entries(counts) }, arrays: [{ name: 'result', values: result.slice(0, k) }], note: l(`Balde ${count}: ${buckets[count].join(', ')}.`, `Bucket ${count}: ${buckets[count].join(', ')}.`) });
    }
    steps.push({ arrays: [{ name: 'result', values: result.slice(0, k) }], note: l('Temos k valores.', 'We have k values.'), result: JSON.stringify(result.slice(0, k)) });
    return steps;
  },
};

const stairs: DsaProblem = {
  id: 'climbing-stairs',
  title: l('Subindo a escada', 'Climbing stairs'),
  difficulty: 'Easy',
  topics: ['dynamic-programming'],
  summary: l('De quantas formas dá para subir n degraus, de 1 ou 2 por vez.', 'How many ways to climb n steps, taking 1 or 2 at a time.'),
  statement: l(
    'Você sobe uma escada de `n` degraus, um ou dois por vez. De quantas maneiras diferentes dá para chegar ao topo?',
    'You climb a staircase of `n` steps, one or two at a time. In how many distinct ways can you reach the top?',
  ),
  constraints: ['1 ≤ n ≤ 45'],
  functionName: 'climbStairs',
  params: [{ name: 'n', type: 'number' }],
  returns: 'number',
  cases: [
    { args: [2], expected: 2 },
    { args: [3], expected: 3 },
    { args: [5], expected: 8 },
    { args: [1], expected: 1 },
    { args: [45], expected: 1836311903 },
  ],
  hints: [
    l('O último passo veio do degrau n-1 ou n-2.', 'The last move came from step n-1 or n-2.'),
    l('Só os dois valores anteriores importam.', 'Only the previous two values matter.'),
  ],
  writeup: l(
    '## Intuição\n`formas(n) = formas(n-1) + formas(n-2)`.\n\n## Abordagem\nCalcule de baixo para cima guardando dois valores.\n\n## Complexidade\nTempo O(n), memória O(1).\n\n## Armadilhas\n- A recursão sem memo é exponencial.',
    '## Intuition\n`ways(n) = ways(n-1) + ways(n-2)`.\n\n## Approach\nBuild bottom-up keeping two values.\n\n## Complexity\nO(n) time, O(1) memory.\n\n## Pitfalls\n- Recursion without memoisation is exponential.',
  ),
  solution: `function climbStairs(n) {
  let previous = 1;
  let current = 1;
  for (let step = 2; step <= n; step++) {
    [previous, current] = [current, previous + current];
  }
  return current;
}`,
  inputs: [{ label: std, args: [5] }, { label: l('Maior', 'Larger'), args: [9] }],
  trace(args) {
    const n = Math.min(45, Math.max(1, (args as [number])[0]));
    const ways = [1, 1];
    const steps: VizStep[] = [{ arrays: [{ name: 'ways', values: [...ways] }], note: l('Degraus 0 e 1: uma forma.', 'Steps 0 and 1: one way.') }];
    for (let step = 2; step <= n; step++) {
      ways.push(ways[step - 1] + ways[step - 2]);
      steps.push({ arrays: [{ name: 'ways', values: [...ways], pointers: { step }, highlight: [step - 1, step - 2] }], note: l(`${ways[step - 1]} + ${ways[step - 2]} = ${ways[step]}`, `${ways[step - 1]} + ${ways[step - 2]} = ${ways[step]}`) });
    }
    steps.push({ arrays: [{ name: 'ways', values: ways }], note: l('Chegamos ao topo.', 'Reached the top.'), result: String(ways[n]) });
    return steps;
  },
};

const coins: DsaProblem = {
  id: 'coin-change',
  title: l('Troco mínimo', 'Fewest coins'),
  difficulty: 'Medium',
  topics: ['dynamic-programming'],
  summary: l('O menor número de moedas que soma o valor.', 'The smallest number of coins that adds up to the amount.'),
  statement: l(
    'Com moedas ilimitadas dos valores em `coins`, devolva o menor número de moedas que soma `amount`, ou `-1` se for impossível.',
    'With unlimited coins of the values in `coins`, return the fewest coins that add up to `amount`, or `-1` when it cannot be done.',
  ),
  constraints: ['1 ≤ coins.length ≤ 12', '0 ≤ amount ≤ 10⁴'],
  functionName: 'coinChange',
  params: [{ name: 'coins', type: 'number[]' }, { name: 'amount', type: 'number' }],
  returns: 'number',
  cases: [
    { args: [[1, 2, 5], 11], expected: 3 },
    { args: [[2], 3], expected: -1 },
    { args: [[1], 0], expected: 0 },
    { args: [[1, 3, 4], 6], expected: 2 },
    { args: [[186, 419, 83, 408], 6249], expected: 20 },
  ],
  hints: [
    l('Pegar sempre a maior moeda falha: tente `[1,3,4]` e 6.', 'Always taking the largest coin fails: try `[1,3,4]` and 6.'),
    l('A melhor resposta para `a` usa a melhor resposta para `a - moeda`.', 'The best answer for `a` uses the best answer for `a - coin`.'),
  ],
  writeup: l(
    '## Intuição\nSubproblemas: o melhor troco para cada valor até `amount`.\n\n## Abordagem\n`best[a] = 1 + min(best[a - c])` para cada moeda `c`.\n\n## Complexidade\nTempo O(amount × moedas), memória O(amount).\n\n## Armadilhas\n- A estratégia gulosa não é ótima em geral.',
    '## Intuition\nSubproblems: the best change for every value up to `amount`.\n\n## Approach\n`best[a] = 1 + min(best[a - c])` over every coin `c`.\n\n## Complexity\nO(amount × coins) time, O(amount) memory.\n\n## Pitfalls\n- The greedy strategy is not optimal in general.',
  ),
  solution: `function coinChange(coins, amount) {
  const best = new Array(amount + 1).fill(Infinity);
  best[0] = 0;
  for (let value = 1; value <= amount; value++) {
    for (const coin of coins) {
      if (coin <= value) best[value] = Math.min(best[value], best[value - coin] + 1);
    }
  }
  return best[amount] === Infinity ? -1 : best[amount];
}`,
  inputs: [{ label: std, args: [[1, 2, 5], 11] }, { label: l('Impossível', 'Impossible'), args: [[2], 3] }, { label: l('Guloso erra', 'Greedy fails'), args: [[1, 3, 4], 6] }],
  trace(args) {
    const [coinList, rawAmount] = args as [number[], number];
    // The picture stops being readable long before the algorithm does.
    const amount = Math.min(30, Math.max(0, rawAmount));
    const best = new Array<number>(amount + 1).fill(Infinity);
    best[0] = 0;
    const show = () => best.map((value) => (value === Infinity ? '∞' : value));
    const steps: VizStep[] = [{ arrays: [{ name: 'coins', values: coinList }, { name: 'best', values: show() }], note: l('Valor 0 precisa de 0 moedas.', 'Amount 0 needs 0 coins.') }];
    for (let value = 1; value <= amount; value++) {
      for (const coin of coinList) if (coin <= value) best[value] = Math.min(best[value], best[value - coin] + 1);
      steps.push({ arrays: [{ name: 'coins', values: coinList }, { name: 'best', values: show(), pointers: { value }, highlight: coinList.filter((coin) => coin <= value).map((coin) => value - coin) }], note: best[value] === Infinity ? l(`Não há como formar ${value}.`, `${value} cannot be formed.`) : l(`${value} usa ${best[value]} moeda(s).`, `${value} takes ${best[value]} coin(s).`) });
    }
    const result = best[amount] === Infinity ? -1 : best[amount];
    steps.push({ arrays: [{ name: 'best', values: show() }], note: l('Tabela completa.', 'The table is complete.'), result: String(result) });
    return steps;
  },
};

const islands: DsaProblem = {
  id: 'count-islands',
  title: l('Contar ilhas', 'Count the islands'),
  difficulty: 'Medium',
  topics: ['graph', 'depth-first-search', 'matrix'],
  summary: l('Quantos blocos de terra conectados há no mapa.', 'How many connected blocks of land are on the map.'),
  statement: l(
    'Cada string de `rows` é uma linha do mapa: `1` é terra e `0` é água. Devolva o número de ilhas, ligando terra apenas na horizontal e vertical.',
    'Each string in `rows` is a line of the map: `1` is land and `0` is water. Return the number of islands, connecting land only horizontally and vertically.',
  ),
  constraints: ['1 ≤ rows.length, rows[i].length ≤ 300'],
  functionName: 'countIslands',
  params: [{ name: 'rows', type: 'string[]' }],
  returns: 'number',
  cases: [
    { args: [['11110', '11010', '11000', '00000']], expected: 1 },
    { args: [['11000', '11000', '00100', '00011']], expected: 3 },
    { args: [['0']], expected: 0 },
    { args: [['101', '010', '101']], expected: 5 },
    { args: [['111', '101', '111']], expected: 1 },
  ],
  hints: [
    l('Pense no mapa como um grafo.', 'Think of the map as a graph.'),
    l('Ao achar terra não visitada, conte uma ilha e marque tudo que se alcança dali.', 'On unvisited land, count one island and mark everything reachable from it.'),
  ],
  writeup: l(
    '## Intuição\nIlhas são componentes conexos.\n\n## Abordagem\nVarra as células; em cada terra nova faça uma busca (DFS) marcando a ilha inteira.\n\n## Complexidade\nTempo O(linhas × colunas).\n\n## Armadilhas\n- Recursão profunda em mapas grandes: use uma pilha explícita.',
    '## Intuition\nIslands are connected components.\n\n## Approach\nScan the cells; on each new piece of land run a DFS marking the whole island.\n\n## Complexity\nO(rows × columns) time.\n\n## Pitfalls\n- Deep recursion on large maps: use an explicit stack.',
  ),
  solution: `function countIslands(rows) {
  const seen = new Set();
  let islands = 0;
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      if (rows[r][c] !== '1' || seen.has(r + ',' + c)) continue;
      islands++;
      const stack = [[r, c]];
      while (stack.length) {
        const [y, x] = stack.pop();
        if (rows[y]?.[x] !== '1' || seen.has(y + ',' + x)) continue;
        seen.add(y + ',' + x);
        stack.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
      }
    }
  }
  return islands;
}`,
  inputs: [{ label: std, args: [['11000', '11000', '00100', '00011']] }, { label: l('Diagonais', 'Diagonals'), args: [['101', '010', '101']] }],
  trace(args) {
    const [rows] = args as [string[]];
    const values = rows.map((row) => [...row]);
    const seen: [number, number][] = [];
    const visited = new Set<string>();
    const steps: VizStep[] = [{ grid: { values, highlight: [] }, note: l('Varrer o mapa.', 'Scan the map.') }];
    let count = 0;
    values.forEach((row, r) => row.forEach((cell, c) => {
      if (cell !== '1' || visited.has(`${r},${c}`)) return;
      count++;
      const stack: [number, number][] = [[r, c]];
      while (stack.length) {
        const [y, x] = stack.pop()!;
        if (values[y]?.[x] !== '1' || visited.has(`${y},${x}`)) continue;
        visited.add(`${y},${x}`);
        seen.push([y, x]);
        stack.push([y + 1, x], [y - 1, x], [y, x + 1], [y, x - 1]);
      }
      steps.push({ grid: { values, highlight: [...seen] }, note: l(`Ilha ${count}, a partir de (${r}, ${c}).`, `Island ${count}, from (${r}, ${c}).`) });
    }));
    steps.push({ grid: { values, highlight: seen }, note: l('Mapa varrido.', 'Map scanned.'), result: String(count) });
    return steps;
  },
};

export const structureProblems: DsaProblem[] = [brackets, reverseList, topFrequent, stairs, coins, islands];
