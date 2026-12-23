// Contracts of the Cyber Lab, shared by the runtime, the assessment engine, the UI and the API.
import type { Localized } from '../i18n/locale';
import type { Random } from './variation';

export type LabDriver = 'wasm' | 'qemu';
export type LabDifficulty = 'beginner' | 'intermediate' | 'advanced';
export type LabCategory = 'linux' | 'network' | 'devsecops' | 'offensive' | 'defensive';

export interface LabNetwork { id: string; cidr: string }
/** Interfaces are eth0, eth1… in array order. Without an address the student configures it. */
export interface LabInterface { network: string; address?: string }
export interface LabNode {
  name: string;
  role: Localized;
  ramMb: number;
  interfaces: LabInterface[];
  /** Shell commands run once, in order, before the lab is handed to the student. */
  setup: string[];
}

interface CheckBase {
  /** Unique inside the lab; also the reason code of a failure. */
  id: string;
  title: Localized;
  /** What to tell the student when it fails (never reveals the solution command). */
  failure: Localized;
  weight: number;
}
export type LabCheck = CheckBase & (
  /** `outputMatches` / `outputExcludes` are regular expression sources, multiline. */
  | { kind: 'exec'; node: string; run: string; exitCode?: number; outputMatches?: string; outputExcludes?: string }
  | { kind: 'file'; node: string; path: string; exists?: boolean; contains?: string; mode?: string }
  /** TCP connection attempted from `node` to `host:port`. */
  | { kind: 'service'; node: string; host: string; port: number; reachable: boolean }
  /** Frames on a virtual network, observed outside the guests while `stimulus` runs. */
  | { kind: 'traffic'; network: string; match: FrameMatch; stimulus?: { node: string; run: string }; expect: 'seen' | 'absent' }
);
export interface FrameMatch { protocol: 'arp' | 'icmp' | 'tcp' | 'udp' | 'gre'; srcIp?: string; dstIp?: string; dstPort?: number }

export interface LabMission {
  id: string;
  title: Localized;
  /** Markdown. */
  instructions: Localized;
  hints: Localized[];
  checks: LabCheck[];
  /** Commands that complete the mission, used by the integration tests. Never shown to the student. */
  solution: { node: string; run: string }[];
}

export interface LabDefinition {
  slug: string;
  version: number;
  category: LabCategory;
  difficulty: LabDifficulty;
  minutes: number;
  driver: LabDriver;
  title: Localized;
  summary: Localized;
  objectives: Localized[];
  prerequisites: Localized[];
  /** Ids of the skills of the existing skill graph that completing the lab exercises. */
  skills: string[];
  networks: LabNetwork[];
  nodes: LabNode[];
  missions: LabMission[];
  /** Rebuilds the parts that change between attempts (see ./variation). */
  vary?: (random: Random) => Partial<Pick<LabDefinition, 'nodes' | 'missions' | 'summary'>>;
}

export interface LabPath { id: string; title: Localized; summary: Localized; labs: string[] }

export interface CheckResult {
  checkId: string;
  passed: boolean;
  weight: number;
  /** Raw, untranslated output backing the verdict. */
  evidence: string;
  /** Set when the check could not run: 'timeout' | 'error'. */
  error?: 'timeout' | 'error';
}

export type EnvironmentState = 'creating' | 'running' | 'resetting' | 'destroyed' | 'failed';

export interface LabEnvironmentRecord {
  id: string;
  labSlug: string;
  labVersion: number;
  driver: LabDriver;
  state: EnvironmentState;
  ramMb: number;
  createdAt: string;
  updatedAt: string;
  completedMissions: string[];
}

export interface LabAttempt {
  id: string;
  environmentId: string;
  labSlug: string;
  /** 0–100, weighted by the checks that passed. */
  score: number;
  results: CheckResult[];
  report: string;
  startedAt: string;
  finishedAt: string;
  /** Help taken during the attempt; it lowers what the attempt says about a skill, not its score. */
  hintsUsed?: number;
  solutionsRevealed?: number;
}
