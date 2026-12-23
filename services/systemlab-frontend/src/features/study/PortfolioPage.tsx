import { useState } from 'react';
import { realChallenge } from '@shared/challenges';
import { computeSkills } from '@shared/interview/compute';
import { campaigns } from '@shared/study/campaigns';
import { useAuth } from '../../auth/AuthProvider';
import { Button, ErrorState, PageLoading } from '../../components/ui';
import { useI18n } from '../../i18n';
import { useMessages } from '../../lib/messages';
import { useAsync } from '../../lib/useAsync';
import { messages as challengeMessages } from '../challenges/messages';
import { challengeRecords } from '../challenges/records';
import { labApi } from '../lab/api';
import { loadSkillRounds } from '../skills/rounds';
import { portfolioMarkdown } from './logic';
import { messages } from './messages';
import { campaignRecords, examRecords } from './records';
import { StudyPage } from './StudyPage';

export function PortfolioPage() {
  const m = useMessages(messages);
  const { locale } = useI18n();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const text = useAsync(async () => {
    const [attempts, rounds, exams, reports, runs] = await Promise.all([labApi.listAttempts(), loadSkillRounds(locale), examRecords.list(), campaignRecords.list(), challengeRecords.list()]);
    const projects = runs.filter((run) => run.assessment).map((run) => ({ title: realChallenge(run.challengeId)?.title[locale] ?? run.challengeId, level: challengeMessages[locale].levels[run.assessment!.level], summary: run.report.sections.summary ?? '', at: run.finishedAt ?? run.startedAt }));
    const campaignReports = reports.map((item) => ({ title: campaigns.find((campaign) => campaign.id === item.id)?.title[locale] ?? item.id, report: item.report, at: item.at }));
    return portfolioMarkdown({ attempts, states: computeSkills(rounds), exams, campaignReports, projects }, locale, user.name ?? user.login);
  }, [locale]);

  function download() {
    const url = URL.createObjectURL(new Blob([text.data!], { type: 'text/markdown' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: 'systemlab-portfolio.md' });
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <StudyPage title={m.portfolio.title} lead={m.portfolio.lead}>
      {text.error && <ErrorState message={text.error} onRetry={text.reload} />}
      {text.loading ? <PageLoading /> : text.data && (
        <>
          <Button variant="primary" onClick={download}>{m.portfolio.download}</Button>{' '}
          <Button onClick={() => void navigator.clipboard.writeText(text.data!).then(() => setCopied(true))}>{copied ? m.portfolio.copied : m.portfolio.copy}</Button>
          <pre className="panel study-portfolio" data-testid="portfolio">{text.data}</pre>
        </>
      )}
    </StudyPage>
  );
}
