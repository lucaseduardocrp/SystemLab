// Puts the tracks, labs, projects and algorithm problems of the Hub next to the built-in ones.
// The catalogs are plain arrays read by every screen, so custom entries are spliced in place.
import { dsaProblems } from '../dsa';
import type { DsaProblem } from '../dsa/types';
import { labs } from '../lab';
import type { LabDefinition } from '../lab/types';
import { projectScenarios } from '../projects';
import type { ProjectScenario } from '../projects/types';
import { trackModules } from '../tracks';
import type { TrackModule } from '../tracks/types';
import { dsaFromData, labFromData, projectFromData, trackFromData } from './convert';
import { hubDataSchemas, type HubItem } from './schemas';

const applied = { track: new Set<string>(), lab: new Set<string>(), project: new Set<string>(), dsa: new Set<string>() };

function replace<T>(array: T[], key: (item: T) => string, previous: Set<string>, next: T[]) {
  for (let index = array.length - 1; index >= 0; index--) if (previous.has(key(array[index]))) array.splice(index, 1);
  previous.clear();
  for (const item of next) {
    if (array.some((existing) => key(existing) === key(item))) continue;
    array.push(item);
    previous.add(key(item));
  }
}

export interface AppliedHub {
  tracks: { id: string; category: HubItem['category'] }[];
  projects: { id: string; category: HubItem['category'] }[];
  /** Items that no longer satisfy their schema (an old version, a hand-edited record). */
  skipped: string[];
}

export function applyHubItems(items: HubItem[]): AppliedHub {
  const result: AppliedHub = { tracks: [], projects: [], skipped: [] };
  const tracks: TrackModule[] = [];
  const labList: LabDefinition[] = [];
  const projects: ProjectScenario[] = [];
  const dsa: DsaProblem[] = [];
  for (const item of items) {
    try {
      if (item.kind === 'track') { const data = hubDataSchemas.track.parse(item.data); const track = trackFromData(data); tracks.push(track); result.tracks.push({ id: track.id, category: item.category }); }
      else if (item.kind === 'lab') labList.push(labFromData(hubDataSchemas.lab.parse(item.data)));
      else if (item.kind === 'project') { const project = projectFromData(hubDataSchemas.project.parse(item.data)); projects.push(project); result.projects.push({ id: project.id, category: item.category }); }
      else if (item.kind === 'dsa') dsa.push(dsaFromData(hubDataSchemas.dsa.parse(item.data)));
    } catch {
      result.skipped.push(item.title);
    }
  }
  replace(trackModules, (item) => item.id, applied.track, tracks);
  replace(labs, (item) => item.slug, applied.lab, labList);
  replace(projectScenarios, (item) => item.id, applied.project, projects);
  replace(dsaProblems, (item) => item.id, applied.dsa, dsa);
  const order = { Easy: 0, Medium: 1, Hard: 2 };
  dsaProblems.sort((a, b) => order[a.difficulty] - order[b.difficulty]);
  return result;
}
