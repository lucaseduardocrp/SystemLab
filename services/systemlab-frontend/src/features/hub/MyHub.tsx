import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Pencil, Plus, Sparkles, Trash2, Package, TriangleAlert, ExternalLink } from 'lucide-react';
import { designRuntimeId, hubKinds, hubRuntimeId, hubSlug, type HubItem, type HubKind } from '@shared/hub';
import { Button, buttonClass, EmptyState, ErrorState, PageLoading, TagChip } from '../../components/ui';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { Composer } from './Composer';
import { messages } from './messages';
import { applyToCatalog, hubItems, removeHubItem } from './store';
import './hub.css';

function openPath(item: HubItem): string {
  const slug = hubSlug(item.kind, item.data);
  switch (item.kind) {
    case 'track': return `/tracks/${hubRuntimeId(slug)}`;
    case 'lab': return `/labs/${hubRuntimeId(slug)}`;
    case 'project': return `/projects/${hubRuntimeId(slug)}`;
    case 'dsa': return `/dsa/${hubRuntimeId(slug)}`;
    case 'design': return `/problems/${designRuntimeId(slug)}`;
    case 'article': return `/learn/${designRuntimeId(slug)}`;
    default: return '/interview';
  }
}

function download(item: HubItem) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(item.data, null, 2)], { type: 'application/json' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: `${item.id}.json` });
  link.click();
  URL.revokeObjectURL(url);
}

export function MyHub() {
  const m = useMessages(messages);
  const [view, setView] = useState<{ type: 'list' } | { type: 'new'; kind?: HubKind } | { type: 'edit'; item: HubItem }>({ type: 'list' });
  const [filter, setFilter] = useState<HubKind | 'all'>('all');
  const [error, setError] = useState<string | null>(null);
  const items = useAsync(async () => {
    const list = await hubItems.list();
    const applied = applyToCatalog(list);
    return { list: list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)), skipped: applied.skipped };
  }, []);

  if (view.type !== 'list') {
    return (
      <div className="container page">
        <Composer existing={view.type === 'edit' ? view.item : undefined} initialKind={view.type === 'new' ? view.kind : undefined} onDone={() => { setView({ type: 'list' }); items.reload(); }} />
      </div>
    );
  }
  if (items.loading && !items.data) return <PageLoading />;
  if (!items.data) return <div className="container page"><ErrorState message={items.error ?? m.loadFailed} onRetry={items.reload} /></div>;
  const { list, skipped } = items.data;
  const shown = list.filter((item) => filter === 'all' || item.kind === filter);

  async function remove(item: HubItem) {
    if (!window.confirm(m.confirmRemove(item.title))) return;
    try { await removeHubItem(item); items.reload(); } catch (reason) { setError(reason instanceof Error ? reason.message : m.loadFailed); }
  }

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>
      {skipped.length > 0 && <div className="banner banner-error"><TriangleAlert size={18} /><p>{m.skipped(skipped.join(', '))}</p></div>}
      {error && <div className="banner banner-error"><TriangleAlert size={18} /><p>{error}</p></div>}
      <div className="toolbar">
        <div className="hub-kinds" role="group">
          <Button size="sm" active={filter === 'all'} onClick={() => setFilter('all')}>{m.all} · {list.length}</Button>
          {hubKinds.map((kind) => <Button key={kind} size="sm" active={filter === kind} onClick={() => setFilter(kind)}>{m.kinds[kind].plural} · {list.filter((item) => item.kind === kind).length}</Button>)}
        </div>
        <Button variant="primary" onClick={() => setView({ type: 'new', kind: filter === 'all' ? undefined : filter })}><Plus size={14} />{m.newItem}</Button>
      </div>
      {!shown.length ? (
        <EmptyState icon={<Package size={22} />} title={list.length ? m.emptyFiltered : m.empty} body={list.length ? '' : m.emptyBody} />
      ) : (
        <div className="hub-grid">
          {shown.map((item) => (
            <article key={item.id} className="hub-card">
              <div className="hub-card-top">
                <TagChip>{m.kinds[item.kind].title}</TagChip>
                {item.origin === 'ai' && <span className="pack-status installed"><Sparkles size={12} />{m.aiBadge}</span>}
              </div>
              <h3>{item.title}</h3>
              <p>{m.categories[item.category]}</p>
              <div className="hub-card-meta"><span>{m.updated(relativeTime(item.updatedAt))}</span></div>
              <div className="hub-card-actions">
                <Link className={buttonClass({ size: 'sm', variant: 'primary' })} to={openPath(item)}><ExternalLink size={14} />{m.open}</Link>
                <Button size="sm" onClick={() => setView({ type: 'edit', item })}><Pencil size={14} />{m.edit}</Button>
                <Button size="sm" onClick={() => download(item)} aria-label={m.exportJson} title={m.exportJson}><Download size={14} /></Button>
                <Button size="sm" variant="danger" onClick={() => void remove(item)} aria-label={m.remove} title={m.remove}><Trash2 size={14} /></Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
