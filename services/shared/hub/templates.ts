// One complete, valid example per kind: the template a person edits, and the shape the AI must follow.
import type { HubCategory, HubKind } from './schemas';

type Lang = 'pt-BR' | 'en';

const design = () => ({
  id: 'example-url-preview',
  title: 'Link preview service',
  difficulty: 'Medium',
  summary: 'Given a URL shared in a chat, return a title, description and image fast, without hammering the target site.',
  tags: ['caching', 'crawling', 'api'],
  estimatedMinutes: 45,
  statement: 'A messaging product wants rich previews for every link a user pastes. When a URL is sent, the recipient should see a title, a short description and a thumbnail within a second. Links are shared unevenly: a viral link can be pasted millions of times in an hour, while most links are seen once. Target sites can be slow, can block crawlers, and can change their content. Design the service that fetches, stores and serves previews. Discuss freshness, abuse (the fetcher must not become a way to attack internal networks) and cost.',
  functionalRequirements: ['Return title, description and image for a URL', 'Refresh a preview when the page changes', 'Let the sender hide a preview'],
  nonFunctionalRequirements: ['p99 under 800 ms for cached links', 'Never fetch private or internal addresses', 'Respect robots.txt and per-site rate limits'],
  scale: [{ label: 'Links per day', value: '500M' }, { label: 'Unique links', value: '20%' }],
  peakRps: 40000,
  latencyBudgetMs: 800,
  expectedKinds: ['client', 'api-gateway', 'service', 'worker', 'cache', 'nosql', 'object-storage', 'queue'],
  hints: ['Most traffic hits few links: what does that say about caching?', 'Who should wait for a slow target site: the user or a worker?'],
  relatedArticles: [],
  keyPoints: [
    { id: 'cache-by-url', point: 'Caches previews keyed by a normalised URL, with a TTL, so repeated links never refetch', weight: 5 },
    { id: 'async-fetch', point: 'Fetches pages in background workers fed by a queue instead of in the request path', weight: 4 },
    { id: 'ssrf', point: 'Blocks private, loopback and link-local addresses and re-checks after redirects (SSRF)', weight: 5 },
    { id: 'politeness', point: 'Applies per-domain rate limits and honours robots.txt', weight: 3 },
    { id: 'image-storage', point: 'Stores resized thumbnails in object storage behind a CDN rather than hotlinking', weight: 3 },
    { id: 'viral-links', point: 'Handles a viral link with request coalescing so one fetch serves all concurrent requests', weight: 4 },
  ],
});

const article = () => ({
  slug: 'example-idempotency-keys',
  title: 'Idempotency keys in practice',
  category: 'Confiabilidade',
  summary: 'How to make retried requests safe: where the key comes from, where it is stored and what to return on a replay.',
  readingMinutes: 6,
  body: `## Why retries are dangerous

Networks fail in the middle. A client that does not receive a response cannot know whether the server did the work, so it retries. Without protection a payment is charged twice, an email is sent twice, an order is created twice.

## The idea

The client generates a unique **idempotency key** for each logical operation and sends it with every attempt. The server remembers the key together with the result of the first attempt and, on a replay, returns that stored result instead of running the operation again.

- The key is generated once per user intention, never per attempt.
- The key is stored with the request fingerprint, so a reused key with a different body is rejected.
- The record is written in the **same transaction** as the side effect, otherwise a crash between the two reopens the hole.

## What to return on a replay

Return the original status and body. If the first attempt is still running, answer \`409\` or wait, never start a second execution.

## Pitfalls

1. Keys without an expiry grow forever: keep them for the longest retry window, such as 24 hours.
2. Using a database unique constraint is the simplest correct lock.
3. Idempotency is per operation; reads are already idempotent and need no key.
`,
  relatedProblems: [],
});

const track = () => ({
  language: 'en',
  id: 'example-api-basics',
  area: 'systems',
  level: 'junior',
  title: 'HTTP API basics',
  summary: 'Status codes, idempotency and pagination: the vocabulary of a well-behaved API.',
  certifications: [],
  lessons: [
    {
      id: 'status-codes',
      title: 'Status codes that tell the truth',
      body: `## Why codes matter

A client decides what to do next from the status code alone: retry, fix its request, or give up. A server that answers \`200\` with an error message hides that decision inside the body and breaks every generic tool, from retry middleware to monitoring.

## The families

- **2xx** the work was done: \`200\` OK, \`201\` created, \`204\` done with nothing to return.
- **4xx** the client is at fault and a retry will not help unless it changes the request: \`400\`, \`401\`, \`403\`, \`404\`, \`409\`, \`422\`.
- **5xx** the server is at fault and a retry may help: \`500\`, \`502\`, \`503\`.

## Example

Creating an order returns \`201 Created\` with a \`Location\` header. Sending a malformed body returns \`400\`. Asking for an order that does not exist returns \`404\`. A database outage returns \`503\` with a \`Retry-After\` header.
`,
      quiz: [
        { prompt: 'Which status code fits a request for a resource that does not exist?', correct: '404 Not Found', wrong: ['200 OK with an empty body', '500 Internal Server Error', '204 No Content'], explanation: '404 tells the client the resource is missing; 200 would hide the failure and 500 would blame the server.' },
        { prompt: 'A client sends a valid request but the database is down. What should the API return?', correct: '503 Service Unavailable', wrong: ['400 Bad Request', '404 Not Found', '201 Created'], explanation: 'The request is fine; the server is temporarily unable to serve it, so 5xx tells clients a retry may work.' },
        { prompt: 'Which family signals that retrying the same request will not help?', correct: '4xx', wrong: ['2xx', '5xx', '1xx'], explanation: '4xx means the request itself is wrong; only changing it can succeed, unlike transient 5xx errors.' },
      ],
    },
    {
      id: 'pagination',
      title: 'Pagination without surprises',
      body: `## Offset versus cursor

Offset pagination (\`?page=3&size=20\`) is simple but slows down on deep pages, and rows inserted while the user pages cause duplicates or gaps. **Cursor pagination** returns an opaque token that points at the last item seen; the next page starts right after it, which stays fast and stable.

## What a page returns

- the items,
- the cursor of the next page, or null on the last page,
- optionally a total count, which is expensive on large tables.

## Pitfalls

Sort by a unique, stable column. Sorting by a timestamp alone breaks when two rows share it: add the id as a tie-breaker.
`,
      quiz: [
        { prompt: 'Why does cursor pagination stay stable when rows are inserted while paging?', correct: 'The next page starts after the last seen item, not after a position number', wrong: ['It copies the table first', 'It locks the table', 'It sorts randomly'], explanation: 'A cursor anchors on a specific item, so inserts before it do not shift the following pages.' },
        { prompt: 'What makes a good sort key for cursor pagination?', correct: 'A unique, stable column, or a timestamp plus the id', wrong: ['A random value', 'The row count', 'Any text column'], explanation: 'Ties would make rows repeat or vanish across pages; the id breaks them.' },
        { prompt: 'What happens to offset pagination on very deep pages?', correct: 'The database still scans and discards all earlier rows, so it gets slower', wrong: ['It gets faster', 'It returns an error', 'It switches to cursors'], explanation: 'OFFSET N reads N rows before returning anything, so cost grows with depth.' },
      ],
    },
  ],
  challenges: [
    {
      id: 'clamp', title: 'Clamp a page size',
      prompt: 'APIs cap the page size a client may ask for.\n\nWrite `clampPageSize(requested, max)`: return `requested` limited to the range `1..max`. A page size below 1 becomes 1 and one above `max` becomes `max`.\n\n```\nclampPageSize(500, 100) // 100\nclampPageSize(0, 100)   // 1\nclampPageSize(20, 100)  // 20\n```',
      functionName: 'clampPageSize', params: [{ name: 'requested', type: 'number' }, { name: 'max', type: 'number' }], returns: 'number',
      cases: [
        { args: [500, 100], expected: 100 }, { args: [0, 100], expected: 1 }, { args: [20, 100], expected: 20 },
        { args: [-5, 50], expected: 1 }, { args: [100, 100], expected: 100 },
      ],
      solution: 'function clampPageSize(requested, max) { return Math.min(Math.max(requested, 1), max); }',
    },
    {
      id: 'next-cursor', title: 'Compute the next cursor',
      prompt: 'Given the ids of the items on the current page (in order) and the page size, return the cursor for the next page: the id of the last item, or `null` if the page is not full (it was the last one).\n\n```\nnextCursor([1, 2, 3], 3) // 3\nnextCursor([1, 2], 3)    // null\n```',
      functionName: 'nextCursor', params: [{ name: 'ids', type: 'number[]' }, { name: 'size', type: 'number' }], returns: 'number | null',
      cases: [
        { args: [[1, 2, 3], 3], expected: 3 }, { args: [[1, 2], 3], expected: null }, { args: [[], 3], expected: null },
        { args: [[7], 1], expected: 7 },
      ],
      solution: 'function nextCursor(ids, size) { return ids.length === size && size > 0 ? ids[ids.length - 1] : null; }',
    },
  ],
  projects: [],
  designProblems: [],
});

const lab = () => ({
  language: 'en',
  slug: 'example-file-permissions',
  category: 'linux',
  difficulty: 'beginner',
  minutes: 15,
  driver: 'wasm',
  title: 'File permissions',
  summary: 'Create a shared directory and set the permissions so the owner can write and everyone else can only read.',
  objectives: ['Read and set permissions with chmod', 'Understand owner, group and others'],
  prerequisites: ['Basic shell navigation'],
  skills: [],
  networks: [],
  nodes: [{ name: 'box', role: 'Practice machine', ramMb: 256, interfaces: [], setup: ['mkdir -p /srv/data', 'echo "quarterly numbers" > /srv/data/report.txt', 'chmod 777 /srv/data/report.txt'] }],
  missions: [{
    id: 'lock-down',
    title: 'Lock the report down',
    instructions: 'The file `/srv/data/report.txt` is writable by everyone, which is a problem.\n\n1. Change its permissions so the **owner can read and write**, while **group and others can only read**.\n2. Create `/srv/data/NOTES` containing the word `reviewed`.\n\nThe mission is done when `ls -l` shows `-rw-r--r--` for the report and the notes file exists.',
    hints: ['`ls -l` shows the permissions of a file.', 'In octal, read is 4, write is 2 and execute is 1.', 'The mode you want is 644.'],
    checks: [
      { id: 'report-mode', kind: 'file', node: 'box', path: '/srv/data/report.txt', exists: true, mode: '644', title: 'The report is 644', failure: 'The report still has the wrong permissions.', weight: 3 },
      { id: 'notes-file', kind: 'file', node: 'box', path: '/srv/data/NOTES', exists: true, contains: 'reviewed', title: 'The notes file exists', failure: 'The notes file is missing or does not say "reviewed".', weight: 1 },
    ],
    solution: [{ node: 'box', run: 'chmod 644 /srv/data/report.txt' }, { node: 'box', run: 'echo reviewed > /srv/data/NOTES' }],
  }],
});

const project = () => ({
  language: 'en',
  id: 'example-word-count',
  title: 'Word counter',
  company: 'Papyrus Press',
  summary: 'The word count on the editor is wrong for messy text. Fix it, then extend it.',
  difficulty: 'Easy',
  minutes: { orientation: 3, fix: 10, extend: 10, twist: 8, debrief: 4 },
  tickets: {
    fix: '**Bug.** Writers report that `wordCount("hello   world")` returns 4 instead of 2, and that an empty text returns 1. Words are separated by any amount of whitespace; leading and trailing whitespace must not count. Make the visible tests pass.',
    extend: '**Request.** Add `topWords(text, n)`: the `n` most frequent words, lowercased, as `{ word, count }`, most frequent first and alphabetical on ties. Add tests of your own for the ties.',
    twist: '**Change.** Marketing wants punctuation ignored: `"Hello, world!"` counts as two words and `hello` is the same word as `Hello.`. Update both functions without breaking the earlier behaviour.',
  },
  files: [
    { path: 'README.md', content: '# Papyrus Press · text tools\n\n- `src/words.ts`: counting words\n- run the tests of the repository to see what is expected\n' },
    { path: 'src/words.ts', content: 'export function wordCount(text: string): number {\n  return text.split(" ").length;\n}\n' },
    { path: 'src/words.test.ts', content: 'import { wordCount } from "./words";\n\ntest("counts simple words", () => {\n  expect(wordCount("hello world")).toBe(2);\n});\n\ntest("ignores repeated spaces", () => {\n  expect(wordCount("hello   world")).toBe(2);\n});\n\ntest("an empty text has no words", () => {\n  expect(wordCount("")).toBe(0);\n});\n\ntest("ignores surrounding whitespace", () => {\n  expect(wordCount("  a b  ")).toBe(2);\n});\n' },
  ],
  addedExtend: [
    { path: 'src/top.test.ts', content: 'import { topWords } from "./words";\n\ntest("orders by frequency", () => {\n  expect(topWords("a b b", 1)).toEqual([{ word: "b", count: 2 }]);\n});\n\ntest("breaks ties alphabetically", () => {\n  expect(topWords("b a", 2)).toEqual([{ word: "a", count: 1 }, { word: "b", count: 1 }]);\n});\n' },
  ],
  addedTwist: [
    { path: 'src/punctuation.test.ts', content: 'import { wordCount, topWords } from "./words";\n\ntest("ignores punctuation", () => {\n  expect(wordCount("Hello, world!")).toBe(2);\n});\n\ntest("merges case and punctuation", () => {\n  expect(topWords("Hello hello. HELLO!", 1)).toEqual([{ word: "hello", count: 3 }]);\n});\n' },
  ],
  hiddenTests: [
    { path: 'src/hidden.test.ts', content: 'import { wordCount, topWords } from "./words";\n\ntest("tabs and newlines separate words", () => {\n  expect(wordCount("a\\tb\\nc")).toBe(3);\n});\n\ntest("whitespace only is empty", () => {\n  expect(wordCount("   \\n ")).toBe(0);\n});\n\ntest("topWords limits the result", () => {\n  expect(topWords("a a b c", 2)).toEqual([{ word: "a", count: 2 }, { word: "b", count: 1 }]);\n});\n' },
  ],
  reference: [
    { path: 'src/words.ts', content: 'const split = (text: string): string[] =>\n  text.toLowerCase().split(/[^\\p{L}\\p{N}]+/u).filter(Boolean);\n\nexport function wordCount(text: string): number {\n  return split(text).length;\n}\n\nexport function topWords(text: string, n: number): { word: string; count: number }[] {\n  const counts = new Map<string, number>();\n  for (const word of split(text)) counts.set(word, (counts.get(word) ?? 0) + 1);\n  return [...counts.entries()]\n    .map(([word, count]) => ({ word, count }))\n    .sort((a, b) => b.count - a.count || a.word.localeCompare(b.word))\n    .slice(0, n);\n}\n' },
  ],
  questions: {
    orientation: 'Take a minute to read the repository. What does it do, and what would you run first to see what is broken?',
    fix: 'Before you change anything: what do you think is wrong with the current implementation, and what inputs would you test?',
    extend: 'You added topWords. How did you decide the order of ties, and what is the cost of your approach on a very long text?',
    twist: 'The rules changed. How did you keep the earlier behaviour safe while adding punctuation handling?',
    debrief: 'Looking back: what would you do differently, and what would you test next if you had another hour?',
  },
});

const dsa = () => ({
  language: 'en',
  id: 'example-first-unique',
  title: 'First unique character',
  difficulty: 'Easy',
  topics: ['hash map', 'strings'],
  summary: 'Return the index of the first character that appears exactly once.',
  statement: 'Given a string `s`, return the **index of the first character that does not repeat** anywhere in the string, or `-1` if every character repeats.\n\n```\nfirstUnique("leetcode")     // 0\nfirstUnique("loveleetcode") // 2\nfirstUnique("aabb")         // -1\n```',
  constraints: ['0 <= s.length <= 100000', 's contains lowercase letters only'],
  functionName: 'firstUnique',
  params: [{ name: 's', type: 'string' }],
  returns: 'number',
  cases: [
    { args: ['leetcode'], expected: 0 }, { args: ['loveleetcode'], expected: 2 }, { args: ['aabb'], expected: -1 },
    { args: [''], expected: -1 }, { args: ['z'], expected: 0 }, { args: ['abcabcd'], expected: 6 },
  ],
  hints: ['How would you know, in one pass, how many times each character appears?', 'A second pass can then find the first one with a count of one.'],
  writeup: '## Intuition\n\nA character is unique when it appears once, so counting comes first and picking second.\n\n## Approach\n\n1. Walk the string once and count each character in a map.\n2. Walk it again and return the first index whose count is 1.\n\n## Complexity\n\nTime O(n), space O(k) where k is the alphabet size (at most 26 here).\n\n## Pitfalls\n\nReturning the first character with the smallest count is wrong: the answer is the first one in **string order** that has count 1.',
  solution: 'function firstUnique(s) {\n  const counts = new Map();\n  for (const c of s) counts.set(c, (counts.get(c) || 0) + 1);\n  for (let i = 0; i < s.length; i++) if (counts.get(s[i]) === 1) return i;\n  return -1;\n}',
});

const interview = () => ({
  language: 'en',
  id: 'example-backend-senior',
  title: 'Senior backend engineer, payments',
  role: 'Senior Backend Engineer',
  company: 'Acme Pay',
  seniority: 'senior',
  summary: 'A payments company hiring for a team that owns the checkout API and the ledger.',
  jobDescription: 'We are looking for a senior backend engineer to own our checkout API and the ledger behind it. You will design for correctness first: idempotent payment flows, double-entry bookkeeping, reconciliation with banks and card networks. We run on Kotlin and PostgreSQL with Kafka for events, on AWS with Kubernetes. You will lead technical design reviews, mentor two mid-level engineers and join an on-call rotation. Requirements: 6+ years building distributed systems, experience with transactions and consistency trade-offs, comfort debugging production incidents, clear written communication.',
  focusAreas: ['Idempotency and exactly-once effects', 'Ledger and double-entry data modelling', 'Consistency versus availability under failure', 'Incident handling and observability'],
  likelyQuestions: ['Design a payment flow that never charges twice', 'How would you reconcile our ledger with a bank statement?', 'Tell me about a production incident you led'],
  evaluationCriteria: ['Reasons about failure modes unprompted', 'Names trade-offs and picks one with justification', 'Communicates clearly and structures the answer'],
  interviewerNotes: 'Probe for what happens when a step fails halfway. Be sceptical of "we would use a distributed transaction".',
});

const templates: Record<HubKind, () => unknown> = { design, article, track, lab, project, dsa, interview };

export function hubTemplate(kind: HubKind, language: Lang = 'en'): unknown {
  const value = templates[kind]() as Record<string, unknown>;
  return 'language' in value ? { ...value, language } : value;
}

export const hubTemplateText = (kind: HubKind, language: Lang = 'en') => JSON.stringify(hubTemplate(kind, language), null, 2);

/** The default subject for each kind when the person does not choose one. */
export const defaultCategory = (kind: HubKind): HubCategory => (kind === 'dsa' ? 'programming' : kind === 'lab' ? 'infrastructure' : 'system-design');
