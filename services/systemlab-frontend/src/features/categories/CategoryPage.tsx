import { useParams, useSearchParams } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { EmptyState } from '../../components/ui';
import { Tabs } from '../../components/Tabs';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { LearnPage } from '../../pages/LearnPages';
import { DesignProblems } from '../../pages/LibraryPage';
import { DsaListPage } from '../dsa/DsaListPage';
import { LabsPage } from '../lab/LabsPage';
import { ProjectsPage } from '../projects/ProjectsPage';
import { TracksPage } from '../tracks/TracksPage';
import { category, categoryOf } from './catalog';
import { kindsOf } from './CategoriesPage';
import { messages } from './messages';

export function CategoryPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const { categoryId = '' } = useParams();
  const [params, setParams] = useSearchParams();
  const item = category(categoryId);
  if (!item) return <div className="container page"><EmptyState icon={<Compass size={22} />} title={m.notFound} body={categoryId} /></div>;
  const kinds = kindsOf(item);
  const tab = kinds.find((kind) => kind === params.get('tab')) ?? kinds[0];

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{item.title[locale]}</h1>
        <p className="hero-lead">{item.summary[locale]}</p>
      </header>
      <div className="category-tabs">
        <Tabs label={m.contents} value={tab} onChange={(next) => setParams({ tab: next }, { replace: true })} items={kinds.map((kind) => ({ id: kind, label: m.kinds[kind] }))} />
      </div>
      {tab === 'tracks' && <TracksPage only={item.tracks} />}
      {tab === 'labs' && <LabsPage only={item.labs} />}
      {tab === 'design' && <DesignProblems matches={(id) => categoryOf('design', id) === item.id} />}
      {tab === 'projects' && <ProjectsPage only={item.projects} />}
      {tab === 'dsa' && <DsaListPage embedded />}
      {tab === 'learn' && <LearnPage embedded />}
    </div>
  );
}
