// Reads a project folder the person picked. The page gets read access to that folder only, and nothing is sent anywhere here.
import {
  clip, commitHistory, FILE_CHARS, hideSecrets, ignoreRules, isReadable, isSensitive, MAX_TREE, priority, skipFolder, SNAPSHOT_CHARS, type ProjectSnapshot,
} from '@shared/challenges';

/** The part of the File System Access API used here, so a list of files can stand in for it. */
export interface ReadableFile { kind: 'file'; name: string; getFile(): Promise<File> }
export interface ReadableFolder { kind: 'directory'; name: string; values(): AsyncIterable<ReadableFile | ReadableFolder> | Iterable<ReadableFile | ReadableFolder> }

interface FoundFile { path: string; size: number; file: File }
export interface Scan {
  name: string;
  /** Every file kept, the most telling first. */
  files: FoundFile[];
  readable: FoundFile[];
  sensitive: string[];
  history: string[];
  /** The folder has more files than are listed. */
  truncated: boolean;
}

const MAX_FILES = 6000;
const MAX_DEPTH = 14;

const picker = () => (window as { showDirectoryPicker?: (options: { id: string; mode: 'read' }) => Promise<ReadableFolder> }).showDirectoryPicker;
/** Where it is missing (Firefox, Safari), a folder input does the job. */
export const canPickFolder = () => Boolean(picker());

/** Null when the person closes the dialog. */
export async function pickFolder(): Promise<ReadableFolder | null> {
  try {
    return await picker()!.call(window, { id: 'project', mode: 'read' });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return null;
    throw error;
  }
}

/** The folder behind the files of an `<input webkitdirectory>`. */
export function folderFromFiles(files: File[]): ReadableFolder {
  type Node = ReadableFolder & { children: Map<string, Node | ReadableFile> };
  const folder = (name: string): Node => { const children: Node['children'] = new Map(); return { kind: 'directory', name, children, values: () => children.values() }; };
  const root = folder(files[0]?.webkitRelativePath.split('/')[0] ?? '');
  for (const file of files) {
    const parts = file.webkitRelativePath.split('/').slice(1);
    let node = root;
    for (const part of parts.slice(0, -1)) {
      if (!node.children.has(part)) node.children.set(part, folder(part));
      node = node.children.get(part) as Node;
    }
    node.children.set(parts.at(-1)!, { kind: 'file', name: file.name, getFile: async () => file });
  }
  return root;
}

async function childrenOf(folder: ReadableFolder) {
  const children = new Map<string, ReadableFile | ReadableFolder>();
  for await (const child of folder.values()) children.set(child.name, child);
  return children;
}

async function textAt(folder: ReadableFolder, path: string[]): Promise<string> {
  let node: ReadableFile | ReadableFolder | undefined = folder;
  for (const name of path) node = node?.kind === 'directory' ? (await childrenOf(node)).get(name) : undefined;
  return node?.kind === 'file' ? (await node.getFile()).text() : '';
}

export async function scanFolder(root: ReadableFolder): Promise<Scan> {
  type Rules = { base: string; ignored: ReturnType<typeof ignoreRules> };
  const files: FoundFile[] = [];
  const sensitive: string[] = [];
  let truncated = false;

  async function walk(folder: ReadableFolder, base: string, inherited: Rules[], depth: number): Promise<void> {
    const children = await childrenOf(folder);
    // A Python environment, whatever its name.
    if (children.has('pyvenv.cfg')) return;
    const own = children.get('.gitignore');
    const rules = own?.kind === 'file' ? [...inherited, { base, ignored: ignoreRules(await (await own.getFile()).text()) }] : inherited;
    const ignored = (path: string, isFolder: boolean) => rules.reduce((result, rule) => rule.ignored(path.slice(rule.base.length), isFolder) ?? result, false);
    for (const child of [...children.values()].sort((a, b) => a.name.localeCompare(b.name))) {
      const path = base + child.name;
      if (files.length >= MAX_FILES) { truncated = true; return; }
      if (ignored(path, child.kind === 'directory')) continue;
      if (child.kind === 'directory') {
        // "bin" is build output in .NET, where "obj" sits beside it, and source elsewhere.
        if (skipFolder(child.name) || (child.name === 'bin' && children.has('obj'))) continue;
        if (depth >= MAX_DEPTH) truncated = true;
        else await walk(child, `${path}/`, rules, depth + 1);
      } else if (isSensitive(path)) {
        sensitive.push(path);
      } else {
        try {
          const file = await child.getFile();
          files.push({ path, size: file.size, file });
        } catch {
          // Locked, or removed since it was listed.
        }
      }
    }
  }

  await walk(root, '', [], 0);
  files.sort((a, b) => priority(a.path) - priority(b.path) || a.path.localeCompare(b.path));
  const history = commitHistory(await textAt(root, ['.git', 'logs', 'HEAD']).catch(() => ''));
  return { name: root.name, files, readable: files.filter((file) => isReadable(file.path, file.size)), sensitive, history, truncated };
}

/** Whether everything readable goes to the model, so no choice is needed. */
export const fitsWhole = (scan: Scan) => scan.readable.reduce((sum, file) => sum + Math.min(file.size, FILE_CHARS), 0) <= SNAPSHOT_CHARS;

export const readText = async (file: FoundFile) => hideSecrets(file.path, (await file.file.text()).replace(/\r\n/g, '\n'));

/** Reads the chosen files first, then the most telling of the others, while they fit. */
export async function readProject(scan: Scan, chosen: string[]): Promise<ProjectSnapshot> {
  const byPath = new Map(scan.readable.map((file) => [file.path, file]));
  const order = new Set([...chosen.flatMap((path) => byPath.get(path) ?? []), ...scan.readable]);
  const files: ProjectSnapshot['files'] = [];
  let left = SNAPSHOT_CHARS;
  for (const file of order) {
    if (left < 500) break;
    if (Math.min(file.size, FILE_CHARS) > left) continue;
    const text = await readText(file);
    // A NUL character means a binary file.
    if (text.includes('\0')) continue;
    const content = clip(text, FILE_CHARS);
    files.push({ path: file.path, content });
    left -= content.length;
  }
  return { name: scan.name, readAt: new Date().toISOString(), tree: scan.files.slice(0, MAX_TREE).map((file) => file.path), totalFiles: scan.files.length, files, sensitive: scan.sensitive, history: scan.history };
}
