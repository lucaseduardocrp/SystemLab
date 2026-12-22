// The Hub's own content: loading it, putting it next to the built-in catalogs, saving and removing.
import { projectScenarios } from '@shared/projects';
import {
  assessHubData, applyHubItems, designRuntimeId, hasErrors, hubItemId, hubSlug, hubTitleOf, personalPack, HUB_PACK_ID,
  type HubCategory, type HubItem, type HubKind, type LabData, type QualityIssue,
} from '@shared/hub';
import { api } from '../../api';
import { recordCollection } from '../../api/records';
import { categories } from '../categories/catalog';
import { verifyHubData } from './verify';

export const hubItems = recordCollection<HubItem>('hub-item');

const pushed = new Map<string, { list: string[]; id: string }>();
function listFor(category: HubCategory, field: 'tracks' | 'projects' | 'design') {
  return categories.find((item) => item.id === category)?.[field];
}

/** Custom tracks, projects and design problems appear under the subject their author chose. */
function placeInCategories(items: HubItem[], applied: ReturnType<typeof applyHubItems>) {
  for (const { list, id } of pushed.values()) { const at = list.indexOf(id); if (at >= 0) list.splice(at, 1); }
  pushed.clear();
  const place = (field: 'tracks' | 'projects' | 'design', category: HubCategory, id: string) => {
    const list = listFor(category, field) as string[] | undefined;
    if (!list || list.includes(id)) return;
    list.push(id);
    pushed.set(`${field}:${id}`, { list, id });
  };
  for (const entry of applied.tracks) place('tracks', entry.category, entry.id);
  for (const entry of applied.projects) place('projects', entry.category, entry.id);
  for (const item of items.filter((entry) => entry.kind === 'design')) place('design', item.category, designRuntimeId(hubSlug('design', item.data)));
}

export function applyToCatalog(items: HubItem[]) {
  const applied = applyHubItems(items);
  placeInCategories(items, applied);
  return applied;
}

/** Called before the app renders. A slow or absent API must not keep the app from opening. */
export async function bootHub(): Promise<void> {
  try {
    const items = await Promise.race([hubItems.list(), new Promise<never>((_, reject) => setTimeout(() => reject(new Error('timeout')), 2500))]);
    applyToCatalog(items);
  } catch { /* custom content simply is not there */ }
}

export async function syncPersonalPack(items: HubItem[]) {
  const bundle = personalPack(items);
  if (bundle) await api.importPack(bundle);
  else await api.removePack(HUB_PACK_ID, true).catch(() => undefined);
}

export async function qualityContext() {
  const problems = await api.listProblems().then((response) => response.items.map((item) => item.id)).catch(() => [] as string[]);
  return { projectIds: projectScenarios.map((item) => item.id), designIds: problems };
}

export const labCategory = (lab: Pick<LabData, 'category'>): HubCategory =>
  lab.category === 'devsecops' ? 'devsecops' : lab.category === 'offensive' || lab.category === 'defensive' ? 'cybersecurity' : 'infrastructure';

/** Every check an item has to pass: the schema, the structure, and the code that must run. */
export async function inspect(kind: HubKind, data: unknown): Promise<QualityIssue[]> {
  const issues = assessHubData(kind, data, await qualityContext());
  if (hasErrors(issues)) return issues;
  return [...issues, ...await verifyHubData(kind, data)];
}

export interface SaveInput { kind: HubKind; category: HubCategory; data: unknown; origin: HubItem['origin']; existing?: HubItem }
export type SaveResult = { ok: true; item: HubItem; issues: QualityIssue[] } | { ok: false; issues: QualityIssue[] };

export async function saveHubItem({ kind, category, data, origin, existing }: SaveInput): Promise<SaveResult> {
  const issues = await inspect(kind, data);
  if (hasErrors(issues)) return { ok: false, issues };
  const slug = hubSlug(kind, data);
  const id = hubItemId(kind, slug);
  const all = await hubItems.list();
  if (!existing || existing.id !== id) {
    if (all.some((item) => item.id === id)) return { ok: false, issues: [{ level: 'error', path: 'id', message: `there is already a ${kind} called "${slug}"` }] };
  }
  const now = new Date().toISOString();
  const item = await hubItems.put({ id, updatedAt: now, kind, category, title: hubTitleOf(kind, data), origin, createdAt: existing?.createdAt ?? now, data });
  // Renaming an item is saving a new one and dropping the old.
  if (existing && existing.id !== id) await hubItems.remove(existing.id);
  const next = [...all.filter((entry) => entry.id !== id && entry.id !== existing?.id), item];
  applyToCatalog(next);
  if (kind === 'design' || kind === 'article') await syncPersonalPack(next);
  return { ok: true, item, issues };
}

export async function removeHubItem(item: HubItem) {
  await hubItems.remove(item.id);
  const rest = (await hubItems.list()).filter((entry) => entry.id !== item.id);
  applyToCatalog(rest);
  if (item.kind === 'design' || item.kind === 'article') await syncPersonalPack(rest);
}
