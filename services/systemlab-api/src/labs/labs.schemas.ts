import { z } from 'zod';
import { recordIdSchema } from '../../../shared/schemas/validation';

const slug = z.string().regex(/^[a-z0-9-]{1,80}$/);
const state = z.enum(['creating', 'running', 'resetting', 'destroyed', 'failed']);
const time = z.string().datetime();

export const newEnvironmentSchema = z.object({
  labSlug: slug,
  labVersion: z.number().int().positive(),
  driver: z.enum(['wasm', 'qemu']),
  ramMb: z.number().int().positive(),
}).strict();

export const environmentUpdateSchema = z.object({
  state: state.optional(),
  completedMissions: z.array(recordIdSchema).max(100).optional(),
}).strict();

export const newAttemptSchema = z.object({
  environmentId: recordIdSchema,
  labSlug: slug,
  score: z.number().min(0).max(100),
  results: z.array(z.object({
    checkId: z.string().min(1).max(80),
    passed: z.boolean(),
    weight: z.number().min(0),
    evidence: z.string().max(40_000),
    error: z.enum(['timeout', 'error']).optional(),
  }).strict()).max(200),
  report: z.string().max(20_000),
  startedAt: time,
  finishedAt: time,
  hintsUsed: z.number().int().min(0).max(1000).optional(),
  solutionsRevealed: z.number().int().min(0).max(100).optional(),
}).strict();

export const auditSchema = z.object({
  environmentId: recordIdSchema.nullable(),
  action: z.string().regex(/^[a-z0-9._-]{1,60}$/),
  detail: z.record(z.unknown()).default({}).refine((value) => JSON.stringify(value).length <= 4000, 'detail is too large'),
}).strict();

export type NewEnvironmentInput = z.infer<typeof newEnvironmentSchema>;
export type EnvironmentUpdateInput = z.infer<typeof environmentUpdateSchema>;
export type NewAttemptInput = z.infer<typeof newAttemptSchema>;
export type AuditInput = z.input<typeof auditSchema>;
