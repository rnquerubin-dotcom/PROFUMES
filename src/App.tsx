import { lazy, Suspense, type ReactNode } from 'react';
import { HashRouter, BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { WorkspaceProvider } from './contexts/WorkspaceContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { AppShell } from './components/layout/AppShell';
import { Spinner } from './components/ui';
import { DATA_MODE } from './shared/constants';

/* Pages are split per route: the landing page no longer downloads both portals. */
const LandingPage = lazy(() => import('./pages/Landing'));
const LoginPage = lazy(() => import('./pages/Login'));
const RegisterPage = lazy(() => import('./pages/Register'));
const PublicPortfolioPage = lazy(() => import('./pages/PublicPortfolio'));
const AboutPage = lazy(() => import('./pages/About'));
const PlatformPage = lazy(() => import('./pages/Platform'));
const JourneyPage = lazy(() => import('./pages/Journey'));
const DeploymentPage = lazy(() => import('./pages/Deployment'));
const NotFoundPage = lazy(() => import('./pages/NotFound'));

const StudentDashboard = lazy(() => import('./pages/student/Dashboard'));
const StudentProfile = lazy(() => import('./pages/student/Profile'));
const StudentAcademics = lazy(() => import('./pages/student/Academics'));
const StudentAssessment = lazy(() => import('./pages/student/Assessment'));
const StudentProjects = lazy(() => import('./pages/student/Projects'));
const StudentCertifications = lazy(() => import('./pages/student/Certifications'));
const StudentExperience = lazy(() => import('./pages/student/Experience'));
const StudentCareers = lazy(() => import('./pages/student/CareerExplorer'));
const StudentCareerValidation = lazy(() => import('./pages/student/CareerValidation'));
const StudentDevelopment = lazy(() => import('./pages/student/Development'));
const StudentResume = lazy(() => import('./pages/student/Resume'));
const StudentPortfolio = lazy(() => import('./pages/student/Portfolio'));
const StudentSupport = lazy(() => import('./pages/student/Support'));

const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));
const AdminStudents = lazy(() => import('./pages/admin/Students'));
const AdminAcademics = lazy(() => import('./pages/admin/Academics'));
const AdminQuestionnaires = lazy(() => import('./pages/admin/Questionnaires'));
const AdminCompetencies = lazy(() => import('./pages/admin/Competencies'));
const AdminCareers = lazy(() => import('./pages/admin/Careers'));
const AdminCertifications = lazy(() => import('./pages/admin/Certifications'));
const AdminDevelopment = lazy(() => import('./pages/admin/Development'));
const AdminReports = lazy(() => import('./pages/admin/Reports'));
const AdminSupport = lazy(() => import('./pages/admin/Support'));
const AdminLogs = lazy(() => import('./pages/admin/Logs'));
const AdminSettings = lazy(() => import('./pages/admin/Settings'));

function RequireRole({ role, children }: { role: 'student' | 'admin'; children: ReactNode }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner label="Restoring your session" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.role !== role) return <Navigate to={user.role === 'admin' ? '/admin' : '/app'} replace />;
  return <>{children}</>;
}

function AppRoutes() {
  return (
    <Suspense fallback={<Spinner label="Loading workspace" />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/portfolio/:slug" element={<PublicPortfolioPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/platform" element={<PlatformPage />} />
        <Route path="/journey" element={<JourneyPage />} />
        <Route path="/deployment" element={<DeploymentPage />} />

        <Route
          path="/app"
          element={
            <RequireRole role="student">
              <WorkspaceProvider>
                <AppShell variant="student" />
              </WorkspaceProvider>
            </RequireRole>
          }
        >
          <Route index element={<StudentDashboard />} />
          <Route path="profile" element={<StudentProfile />} />
          <Route path="academics" element={<StudentAcademics />} />
          <Route path="assessment" element={<StudentAssessment />} />
          <Route path="projects" element={<StudentProjects />} />
          <Route path="certifications" element={<StudentCertifications />} />
          <Route path="experience" element={<StudentExperience />} />
          <Route path="careers" element={<StudentCareers />} />
          <Route path="career-validation" element={<StudentCareerValidation />} />
          <Route path="development" element={<StudentDevelopment />} />
          <Route path="resume" element={<StudentResume />} />
          <Route path="portfolio" element={<StudentPortfolio />} />
          <Route path="support" element={<StudentSupport />} />
        </Route>

        <Route
          path="/admin"
          element={
            <RequireRole role="admin">
              <AppShell variant="admin" />
            </RequireRole>
          }
        >
          <Route index element={<AdminDashboard />} />
          <Route path="students" element={<AdminStudents />} />
          <Route path="academics" element={<AdminAcademics />} />
          <Route path="questionnaires" element={<AdminQuestionnaires />} />
          <Route path="competencies" element={<AdminCompetencies />} />
          <Route path="careers" element={<AdminCareers />} />
          <Route path="certifications" element={<AdminCertifications />} />
          <Route path="development" element={<AdminDevelopment />} />
          <Route path="reports" element={<AdminReports />} />
          <Route path="support" element={<AdminSupport />} />
          <Route path="logs" element={<AdminLogs />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}

export default function App() {
  const Router = DATA_MODE === 'static' ? HashRouter : BrowserRouter;
  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <Router>
            <AppRoutes />
          </Router>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
