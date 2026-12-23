import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import { TopBar } from './components/TopBar';
import { DsaListPage } from './features/dsa/DsaListPage';
import { CategoriesPage } from './features/categories/CategoriesPage';
import { CategoryPage } from './features/categories/CategoryPage';
import { LabRoomPage } from './features/lab/LabRoomPage';
import { LabsPage } from './features/lab/LabsPage';
import { SandboxPage } from './features/lab/SandboxPage';
import { useLabSession } from './features/lab/store';
import { DsaProblemPage } from './features/dsa/DsaProblemPage';
import { JourneyPage } from './features/journey/JourneyPage';
import { useJourney } from './features/journey/JourneyProvider';
import { SetupPage } from './features/journey/SetupPage';
import { InterviewRoomPage } from './features/interview/InterviewRoomPage';
import { InterviewSetupPage } from './features/interview/InterviewSetupPage';
import { ProjectRoomPage } from './features/projects/ProjectRoomPage';
import { ProjectsPage } from './features/projects/ProjectsPage';
import { TransitionPage } from './features/career/TransitionPage';
import { ChallengeBriefPage, ChallengesPage } from './features/challenges/ChallengesPage';
import { ChallengeRunPage } from './features/challenges/ChallengeRunPage';
import { SkillsPage } from './features/skills/SkillsPage';
import { CampaignPage } from './features/study/CampaignPage';
import { DiagnosticPage } from './features/study/DiagnosticPage';
import { ExamPage } from './features/study/ExamPage';
import { PortfolioPage } from './features/study/PortfolioPage';
import { ReviewPage } from './features/study/ReviewPage';
import { ChallengePage } from './features/tracks/ChallengePage';
import { TrackModulePage } from './features/tracks/TrackModulePage';
import { TracksPage } from './features/tracks/TracksPage';
import { buttonClass, EmptyState } from './components/ui';
import { useI18n } from './i18n';
import { EvaluationPage } from './pages/EvaluationPage';
import { HubPage } from './pages/HubPage';
import { SettingsPage } from './pages/SettingsPage';
import { ArticlePage, LearnPage } from './pages/LearnPages';
import { ProblemPage } from './pages/ProblemPage';
import { SessionsPage } from './pages/SessionsPage';
import { WorkspacePage } from './workspace/WorkspacePage';

function App() {
  const { t } = useI18n();
  const { pathname } = useLocation();
  // These screens fill the window and scroll inside their own panes.
  const lab = useLabSession();
  const journey = useJourney().state;
  // A lab page is a workspace only once its machines run; before that it is a normal page.
  const inLabRoom = lab?.phase === 'running' && pathname === `/labs/${lab.lab.slug}`;
  const inWorkspace = inLabRoom || /^\/(sessions|dsa|projects|interview)\/[^/]+$/.test(pathname) || /^\/tracks\/[^/]+\/challenges\//.test(pathname);
  // Top-level list pages have no header; give them a way back home. Detail pages carry their own back link.
  const listPage = /^\/(sessions|dsa|projects|interview|skills|journey|journey\/setup|tracks|learn|hub|settings|labs|categories\/[^/]+)$/.test(pathname);
  // Someone who has not chosen goals yet starts there.
  if (journey && !journey.profile.onboarded && !['/journey/setup', '/diagnostic'].includes(pathname)) return <Navigate to="/journey/setup" replace />;
  return (
    <div className={`app${inWorkspace ? ' app-workspace' : ''}`}>
      <TopBar />
      {listPage && <div className="container page-back"><Link to="/" className="back-link"><ArrowLeft size={14} />{t.topbar.home}</Link></div>}
      <Routes>
        <Route path="/" element={<CategoriesPage />} />
        <Route path="/categories/:categoryId" element={<CategoryPage />} />
        <Route path="/problems/:problemId" element={<ProblemPage />} />
        <Route path="/sessions" element={<SessionsPage />} />
        <Route path="/sessions/:sessionId" element={<WorkspacePage />} />
        <Route path="/evaluations/:evaluationId" element={<EvaluationPage />} />
        <Route path="/dsa" element={<DsaListPage />} />
        <Route path="/dsa/:problemId" element={<DsaProblemPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:roundId" element={<ProjectRoomPage />} />
        <Route path="/interview" element={<InterviewSetupPage />} />
        <Route path="/interview/:interviewId" element={<InterviewRoomPage />} />
        <Route path="/journey" element={<JourneyPage />} />
        <Route path="/journey/setup" element={<SetupPage />} />
        <Route path="/journey/transition" element={<TransitionPage />} />
        <Route path="/challenges" element={<ChallengesPage />} />
        <Route path="/challenges/runs/:runId" element={<ChallengeRunPage />} />
        <Route path="/challenges/:challengeId" element={<ChallengeBriefPage />} />
        <Route path="/skills" element={<SkillsPage />} />
        <Route path="/review" element={<ReviewPage />} />
        <Route path="/exams" element={<ExamPage />} />
        <Route path="/diagnostic" element={<DiagnosticPage />} />
        <Route path="/campaigns" element={<CampaignPage />} />
        <Route path="/portfolio" element={<PortfolioPage />} />
        <Route path="/labs" element={<LabsPage />} />
        <Route path="/labs/sandbox" element={<SandboxPage />} />
        <Route path="/labs/:slug" element={<LabRoomPage />} />
        <Route path="/tracks" element={<TracksPage />} />
        <Route path="/tracks/:moduleId" element={<TrackModulePage />} />
        <Route path="/tracks/:moduleId/challenges/:challengeId" element={<ChallengePage />} />
        <Route path="/learn" element={<LearnPage />} />
        <Route path="/learn/:slug" element={<ArticlePage />} />
        <Route path="/hub" element={<HubPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="*" element={<div className="container page"><EmptyState icon={<Compass size={22} />} title={t.app.notFoundTitle} body={t.app.notFoundBody} action={<Link to="/" className={buttonClass({ variant: 'primary' })}>{t.common.goToLibrary}</Link>} /></div>} />
      </Routes>
      {!inWorkspace && (
        <footer className="footer container">
          <span>SystemLab · {t.app.footerTagline}</span>
          <span className="mono-dim">{t.app.footerFeatures}</span>
        </footer>
      )}
    </div>
  );
}

export default App;
