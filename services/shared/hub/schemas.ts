// What a person writes in the Hub, one schema per kind of content. Texts are single-language (`language`);
// `convert.ts` turns them into the runtime types the rest of the app already uses.
import { z } from 'zod';
import { packArticleSchema, packProblemSchema, slugSchema } from '../schemas/content';

export const hubKinds = ['design', 'article', 'track', 'lab', 'project', 'dsa', 'interview'] as const;
export type HubKind = (typeof hubKinds)[number];
export const hubCategories = ['system-design', 'programming', 'infrastructure', 'devsecops', 'cybersecurity'] as const;
export type HubCategory = (typeof hubCategories)[number];

/** Id of the personal pack that carries custom system design problems and articles. */
export const HUB_PACK_ID = 'my-hub';
/** Runtime ids of custom tracks, labs, projects and algorithm problems start with this. */
export const HUB_PREFIX = 'hub-';

const text = (max: number, min = 1) => z.string().trim().min(min).max(max);
const list = (max: number, itemMax: number, min = 0) => z.array(text(itemMax)).min(min).max(max);
const language = z.enum(['pt-BR', 'en']);
const identifier = z.string().regex(/^[A-Za-z_$][\w$]*$/, 'must be a valid function or parameter name').max(60);
const fileSchema = z.object({ path: z.string().trim().regex(/^[\w./-]+$/, 'letters, digits, dot, dash, slash').max(120), content: z.string().max(40_000) }).strict();
const paramSchema = z.object({ name: identifier, type: text(80) }).strict();
const caseSchema = z.object({ args: z.array(z.unknown()).max(8), expected: z.unknown() }).strict();

export const trackQuestionSchema = z.object({
  prompt: text(500),
  correct: text(300),
  wrong: z.array(text(300)).length(3),
  explanation: text(800),
}).strict();
export const trackLessonSchema = z.object({
  id: slugSchema,
  title: text(120),
  body: text(20_000),
  quiz: z.array(trackQuestionSchema).min(3).max(10),
}).strict();
export const trackChallengeSchema = z.object({
  id: slugSchema,
  title: text(120),
  prompt: text(6000),
  functionName: identifier,
  params: z.array(paramSchema).max(8),
  returns: text(80),
  cases: z.array(caseSchema).min(4).max(30),
  solution: text(8000),
  async: z.boolean().optional(),
}).strict();
export const trackSchema = z.object({
  language,
  id: slugSchema,
  area: z.enum(['systems', 'security']),
  level: z.enum(['junior', 'mid', 'senior']),
  title: text(120),
  summary: text(400),
  certifications: list(5, 60),
  lessons: z.array(trackLessonSchema).min(2).max(12),
  challenges: z.array(trackChallengeSchema).min(2).max(10),
  projects: list(10, 80),
  designProblems: list(10, 80),
}).strict();

export const labCheckSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('exec'), node: text(40), run: text(1000), exitCode: z.number().int().optional(), outputMatches: text(400).optional(), outputExcludes: text(400).optional() }),
  z.object({ kind: z.literal('file'), node: text(40), path: text(300), exists: z.boolean().optional(), contains: text(400).optional(), mode: text(8).optional() }),
  z.object({ kind: z.literal('service'), node: text(40), host: text(100), port: z.number().int().min(1).max(65535), reachable: z.boolean() }),
  z.object({
    kind: z.literal('traffic'), network: text(40), expect: z.enum(['seen', 'absent']),
    match: z.object({ protocol: z.enum(['arp', 'icmp', 'tcp', 'udp', 'gre']), srcIp: text(45).optional(), dstIp: text(45).optional(), dstPort: z.number().int().min(1).max(65535).optional() }).strict(),
    stimulus: z.object({ node: text(40), run: text(1000) }).strict().optional(),
  }),
]);
const labCheckBase = z.object({ id: slugSchema, title: text(160), failure: text(400), weight: z.number().int().min(1).max(10) });
export const labMissionSchema = z.object({
  id: slugSchema,
  title: text(120),
  instructions: text(8000),
  hints: list(6, 500, 1),
  checks: z.array(labCheckBase.and(labCheckSchema)).min(1).max(12),
  solution: z.array(z.object({ node: text(40), run: text(1000) }).strict()).min(1).max(30),
}).strict();
export const labSchema = z.object({
  language,
  slug: slugSchema,
  category: z.enum(['linux', 'network', 'devsecops', 'offensive', 'defensive']),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  minutes: z.number().int().min(5).max(240),
  driver: z.enum(['wasm', 'qemu']),
  title: text(120),
  summary: text(400),
  objectives: list(10, 300, 1),
  prerequisites: list(10, 300),
  skills: list(10, 40),
  networks: z.array(z.object({ id: text(40), cidr: z.string().regex(/^\d{1,3}(\.\d{1,3}){3}\/\d{1,2}$/, 'use CIDR, e.g. 10.0.0.0/24') }).strict()).max(6),
  nodes: z.array(z.object({
    name: z.string().regex(/^[a-z][a-z0-9-]{0,30}$/, 'lowercase host name'),
    role: text(120),
    ramMb: z.number().int().min(32).max(6144),
    interfaces: z.array(z.object({ network: text(40), address: text(45).optional() }).strict()).max(4),
    setup: list(40, 1000),
  }).strict()).min(1).max(4),
  missions: z.array(labMissionSchema).min(1).max(8),
}).strict();

export const projectPhaseSchema = z.object({ orientation: text(600), fix: text(600), extend: text(600), twist: text(600), debrief: text(600) }).strict();
export const projectSchema = z.object({
  language,
  id: slugSchema,
  title: text(120),
  company: text(80),
  summary: text(400),
  difficulty: z.enum(['Easy', 'Medium']),
  minutes: z.object({ orientation: z.number().int().min(1).max(30), fix: z.number().int().min(1).max(60), extend: z.number().int().min(1).max(60), twist: z.number().int().min(1).max(60), debrief: z.number().int().min(1).max(30) }).strict(),
  tickets: z.object({ fix: text(4000), extend: text(4000), twist: text(4000) }).strict(),
  files: z.array(fileSchema).min(2).max(20),
  addedExtend: z.array(fileSchema).max(10),
  addedTwist: z.array(fileSchema).max(10),
  hiddenTests: z.array(fileSchema).min(1).max(6),
  reference: z.array(fileSchema).min(1).max(20),
  questions: projectPhaseSchema,
}).strict();

export const dsaSchema = z.object({
  language,
  id: slugSchema,
  title: text(120),
  difficulty: z.enum(['Easy', 'Medium', 'Hard']),
  topics: list(6, 40, 1),
  summary: text(300),
  statement: text(6000),
  constraints: list(10, 300),
  functionName: identifier,
  params: z.array(paramSchema).max(8),
  returns: text(80),
  cases: z.array(caseSchema).min(4).max(40),
  unordered: z.boolean().optional(),
  hints: list(6, 500),
  writeup: text(12_000),
  solution: text(8000),
}).strict();

export const interviewContextSchema = z.object({
  language,
  id: slugSchema,
  title: text(120),
  role: text(120),
  company: text(120).optional(),
  seniority: z.enum(['junior', 'mid', 'senior', 'staff']),
  summary: text(600),
  jobDescription: text(12_000),
  focusAreas: list(10, 200, 1),
  likelyQuestions: list(20, 400),
  evaluationCriteria: list(10, 300),
  interviewerNotes: text(1500).optional(),
}).strict();

export const hubDataSchemas = {
  design: packProblemSchema,
  article: packArticleSchema,
  track: trackSchema,
  lab: labSchema,
  project: projectSchema,
  dsa: dsaSchema,
  interview: interviewContextSchema,
} as const;

export type TrackData = z.infer<typeof trackSchema>;
export type LabData = z.infer<typeof labSchema>;
export type ProjectData = z.infer<typeof projectSchema>;
export type DsaData = z.infer<typeof dsaSchema>;
export type InterviewContextData = z.infer<typeof interviewContextSchema>;
export type DesignData = z.infer<typeof packProblemSchema>;
export type ArticleData = z.infer<typeof packArticleSchema>;

/** One thing the user registered in the Hub. Stored as a `hub-item` record. */
export interface HubItem {
  id: string;
  updatedAt: string;
  kind: HubKind;
  /** Where it is listed. Labs are placed by their own category. */
  category: HubCategory;
  title: string;
  origin: 'manual' | 'ai';
  createdAt: string;
  data: unknown;
}

/** The slug of an item, whatever its kind calls it. */
export function hubSlug(kind: HubKind, data: unknown): string {
  const value = data as { id?: string; slug?: string } | null;
  return (kind === 'lab' || kind === 'article' ? value?.slug : value?.id) ?? '';
}
export const hubItemId = (kind: HubKind, slug: string) => `${kind}_${slug}`;
export const hubTitleOf = (kind: HubKind, data: unknown): string => (data as { title?: string } | null)?.title ?? hubSlug(kind, data);
