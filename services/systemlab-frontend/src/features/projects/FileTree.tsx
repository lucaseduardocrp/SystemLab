import { FileCode2, FileText, Folder } from 'lucide-react';

/** A flat list of paths shown as folders and files. */
export function FileTree({ paths, selected, onSelect, label }: { paths: string[]; selected: string; onSelect: (path: string) => void; label: string }) {
  const folders = new Map<string, string[]>();
  for (const path of [...paths].sort()) {
    const folder = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    folders.set(folder, [...folders.get(folder) ?? [], path]);
  }
  return (
    <nav className="file-tree" aria-label={label}>
      {[...folders].sort(([a], [b]) => a.localeCompare(b)).map(([folder, files]) => (
        <div key={folder}>
          {folder && <span className="file-folder"><Folder size={13} />{folder}</span>}
          {files.map((path) => (
            <button key={path} type="button" className={`file-item${path === selected ? ' active' : ''}${folder ? ' nested' : ''}`} aria-current={path === selected} title={path} onClick={() => onSelect(path)}>
              {path.endsWith('.md') ? <FileText size={13} /> : <FileCode2 size={13} />}{path.slice(folder ? folder.length + 1 : 0)}
            </button>
          ))}
        </div>
      ))}
    </nav>
  );
}
