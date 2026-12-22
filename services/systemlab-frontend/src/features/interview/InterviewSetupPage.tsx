import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { History, Phone, Search, Shuffle, Trash2 } from 'lucide-react';
import { interviewLengths, type InterviewStyle } from '@shared/interview';
import { localeNames, locales, type Locale } from '@shared/i18n/locale';
import { ai } from '../../api/ai';
import { api } from '../../api';
import { Button, DifficultyBadge, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { relativeTime } from '../../lib/format';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { interviewBrief, hubDataSchemas, type HubItem } from '@shared/hub';
import { hubItems } from '../hub/store';
import { messages as hubText } from '../hub/messages';
import { messages } from './messages';
import { emptyDesign, interviewRecords } from './records';

function Choice({ active, onClick, title, hint }: { active: boolean; onClick: () => void; title: ReactNode; hint?: string }) {
  return (
    <button type="button" role="radio" aria-checked={active} className={`choice${active ? ' active' : ''}`} onClick={onClick}>
      <strong>{title}</strong>
      {hint && <span>{hint}</span>}
    </button>
  );
}

export function InterviewSetupPage() {
  const m = useMessages(messages);
  const hm = useMessages(hubText);
  const [contextId, setContextId] = useState('');
  const { locale, t } = useI18n();
  const navigate = useNavigate();
  const [pick, setPick] = useState(false);
  const [search, setSearch] = useState('');
  const [chosen, setChosen] = useState<string>();
  const [minutes, setMinutes] = useState<number>(30);
  const [style, setStyle] = useState<InterviewStyle>('real');
  const [input, setInput] = useState<'voice' | 'text'>('voice');
  const [interviewLocale, setInterviewLocale] = useState<Locale>(locale);
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useAsync(async () => {
    const [problems, assistant, records, hub] = await Promise.all([api.listProblems(), ai.status().catch(() => null), interviewRecords.list(), hubItems.list().catch(() => [] as HubItem[])]);
    return { problems: problems.items, assistant, records, contexts: hub.filter((item) => item.kind === 'interview') };
  }, [locale]);

  if (loaded.loading) return <PageLoading />;
  if (!loaded.data) return <div className="container page"><ErrorState message={loaded.error ?? ''} onRetry={loaded.reload} /></div>;
  const { problems, assistant, records, contexts } = loaded.data;
  const matches = problems.filter((problem) => `${problem.title} ${problem.tags.join(' ')}`.toLowerCase().includes(search.trim().toLowerCase()));

  async function start() {
    setStarting(true);
    setError(null);
    try {
      const problemId = pick && chosen ? chosen : problems[Math.floor(Math.random() * problems.length)].id;
      const { title, statement, functionalRequirements, nonFunctionalRequirements, scale } = await api.getProblem(problemId);
      const context = contexts.find((item) => item.id === contextId);
      const parsedContext = context ? hubDataSchemas.interview.safeParse(context.data) : null;
      const brief = parsedContext?.success ? interviewBrief(parsedContext.data) : '';
      const now = new Date().toISOString();
      const record = await interviewRecords.put({
        id: crypto.randomUUID(), updatedAt: now, startedAt: now, problemId, minutes, style, input, locale: interviewLocale,
        problem: { title, statement: brief ? `${statement}\n\n${brief}` : statement, functionalRequirements, nonFunctionalRequirements, scale },
        elapsedSeconds: 0, stage: 1, turns: [], design: emptyDesign(),
      });
      navigate(`/interview/${record.id}`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : t.common.couldNotSave);
      setStarting(false);
    }
  }

  return (
    <div className="container page">
      <header className="page-header">
        <p className="eyebrow">{m.eyebrow}</p>
        <h1>{m.title} <span className="gradient-text">{m.titleAccent}</span></h1>
        <p className="hero-lead">{m.lead}</p>
      </header>

      <div className="panel setup">
        <section>
          <h4 className="panel-label">{m.problem}</h4>
          <div className="choice-row" role="radiogroup" aria-label={m.problem}>
            <Choice active={!pick} onClick={() => setPick(false)} title={<><Shuffle size={14} />{m.surprise}</>} />
            <Choice active={pick} onClick={() => setPick(true)} title={<><Search size={14} />{m.pick}</>} />
          </div>
          {pick && (
            <>
              <input className="setup-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder={m.search} aria-label={m.search} />
              <ul className="setup-problems" role="listbox" aria-label={m.problem}>
                {matches.map((problem) => (
                  <li key={problem.id}>
                    <button type="button" role="option" aria-selected={chosen === problem.id} className={chosen === problem.id ? 'active' : ''} onClick={() => setChosen(problem.id)}>
                      <span>{problem.title}</span><DifficultyBadge difficulty={problem.difficulty} />
                    </button>
                  </li>
                ))}
                {!matches.length && <li className="muted small">{m.noMatches}</li>}
              </ul>
            </>
          )}
        </section>
        {contexts.length > 0 && (
          <section>
            <h4 className="panel-label">{hm.interviewContext}</h4>
            <div className="choice-row" role="radiogroup" aria-label={hm.interviewContext}>
              <Choice active={!contextId} onClick={() => setContextId('')} title={hm.interviewContextNone} />
              {contexts.map((item) => <Choice key={item.id} active={contextId === item.id} onClick={() => setContextId(item.id)} title={item.title} />)}
            </div>
            <p className="muted small">{hm.interviewContextHint}</p>
          </section>
        )}
        <section>
          <h4 className="panel-label">{m.length}</h4>
          <div className="choice-row" role="radiogroup" aria-label={m.length}>
            {interviewLengths.map((value) => <Choice key={value} active={minutes === value} onClick={() => setMinutes(value)} title={m.minutes(value)} />)}
          </div>
        </section>
        <section>
          <h4 className="panel-label">{m.style}</h4>
          <div className="choice-row" role="radiogroup" aria-label={m.style}>
            <Choice active={style === 'real'} onClick={() => setStyle('real')} title={m.real} hint={m.realHint} />
            <Choice active={style === 'practice'} onClick={() => setStyle('practice')} title={m.practice} hint={m.practiceHint} />
          </div>
        </section>
        <section>
          <h4 className="panel-label">{m.language}</h4>
          <div className="choice-row" role="radiogroup" aria-label={m.language}>
            {locales.map((value) => <Choice key={value} active={interviewLocale === value} onClick={() => setInterviewLocale(value)} title={localeNames[value]} />)}
          </div>
          <p className="muted small">{m.languageHint}</p>
        </section>
        <section>
          <h4 className="panel-label">{m.input}</h4>
          <div className="choice-row" role="radiogroup" aria-label={m.input}>
            <Choice active={input === 'voice'} onClick={() => setInput('voice')} title={m.voice} hint={m.voiceHint} />
            <Choice active={input === 'text'} onClick={() => setInput('text')} title={m.text} hint={m.textHint} />
          </div>
        </section>
        {!assistant && <p className="hint-box">{m.needsAi} <Link to="/settings">{m.openSettings}</Link></p>}
        {error && <p className="form-error" role="alert">{error}</p>}
        <Button variant="primary" disabled={!assistant || starting || (pick && !chosen)} onClick={() => void start()}><Phone size={15} />{m.start}</Button>
      </div>

      <h2 className="section-title"><History size={17} />{m.history}</h2>
      {!records.length ? <p className="hint-box">{m.noHistory}</p> : (
        <ul className="history-list">
          {[...records].sort((a, b) => b.startedAt.localeCompare(a.startedAt)).map((record) => (
            <li key={record.id} className="panel">
              <strong>{record.problem.title}</strong>
              <span className="mono-dim">{relativeTime(record.startedAt)} · {m.minutes(record.minutes)}</span>
              <span className="history-score">{record.report ? `${record.report.total}/100 · ${m.recommendation[record.report.recommendation]}` : m.inProgress}</span>
              <Link to={`/interview/${record.id}`} className="btn btn-ghost btn-sm">{record.report ? m.report : m.resume}</Link>
              <button type="button" className="icon-btn" aria-label={m.remove} title={m.remove} onClick={() => void interviewRecords.remove(record.id).then(loaded.reload)}><Trash2 size={13} /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
