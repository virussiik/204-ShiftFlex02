import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AppProvider, useApp } from './context/AppContext';
import { Navbar } from './components/ui/Navbar';
import { Footer } from './components/ui/Footer';
import { ToastContainer } from './components/ui/ToastContainer';
import { HomePage } from './pages/HomePage';
import { AuthPage } from './pages/AuthPage';
import { JobsPage } from './pages/JobsPage';
import { JobDetailsPage } from './pages/JobDetailsPage';
import { ShiftRadarPage } from './pages/ShiftRadarPage';
import { ShiftQuestsPage } from './pages/ShiftQuestsPage';
import { WorkerDashboardPage } from './pages/worker/WorkerDashboardPage';
import { WorkerProfilePage } from './pages/worker/WorkerProfilePage';
import { WorkerApplicationsPage } from './pages/worker/WorkerApplicationsPage';
import { EmployerDashboardPage } from './pages/employer/EmployerDashboardPage';
import { EmployerJobsPage } from './pages/employer/EmployerJobsPage';
import { EmployerJobFormPage } from './pages/employer/EmployerJobFormPage';
import { EmployerApplicantsPage } from './pages/employer/EmployerApplicantsPage';
import { EmployerProfilePage } from './pages/employer/EmployerProfilePage';
import { EmployerBillingPage } from './pages/employer/EmployerBillingPage';
import { PricingPage } from './pages/PricingPage';
import { MessagesPage } from './pages/MessagesPage';
import { PublicProfilePage } from './pages/PublicProfilePage';
import { SettingsPage } from './pages/SettingsPage';
import { AdminPage } from './pages/AdminPage';
import { UserRole } from './types';

function ProtectedRoute({ roles, children }: { roles?: UserRole[]; children: React.ReactNode }) {
  const { user, authLoading } = useApp();
  if (authLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12">
        <div className="sf-surface rounded-3xl h-64 animate-pulse" />
      </div>
    );
  }
  if (!user) return <Navigate to="/auth?mode=login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function AnimatedRoutes() {
  const location = useLocation();

  return (
    <AnimatePresence mode="wait">
      <motion.main
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -4 }}
        transition={{ duration: 0.18 }}
        className="flex-1"
      >
        <Routes location={location}>
          <Route path="/" element={<HomePage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/jobs" element={<JobsPage />} />
          <Route path="/jobs/:id" element={<JobDetailsPage />} />
          <Route path="/radar" element={<ShiftRadarPage />} />
          <Route path="/pricing" element={<PricingPage />} />
          <Route path="/profile/:id" element={<PublicProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />

          {/* Worker routes */}
          <Route path="/worker/quests" element={<ShiftQuestsPage />} />
          <Route
            path="/worker/dashboard"
            element={
              <ProtectedRoute roles={['worker']}>
                <WorkerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/worker/profile"
            element={
              <ProtectedRoute roles={['worker']}>
                <WorkerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/worker/applications"
            element={
              <ProtectedRoute roles={['worker']}>
                <WorkerApplicationsPage />
              </ProtectedRoute>
            }
          />

          {/* Employer routes */}
          <Route
            path="/employer/dashboard"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/jobs"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerJobsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/jobs/new"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerJobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/jobs/:id/edit"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerJobFormPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/jobs/:jobId/applicants"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerApplicantsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/profile"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employer/billing"
            element={
              <ProtectedRoute roles={['employer', 'admin']}>
                <EmployerBillingPage />
              </ProtectedRoute>
            }
          />

          {/* Shared authenticated */}
          <Route
            path="/messages"
            element={
              <ProtectedRoute>
                <MessagesPage />
              </ProtectedRoute>
            }
          />

          {/* Admin only */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['admin']}>
                <AdminPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </motion.main>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
          <Navbar />
          <AnimatedRoutes />
          <Footer />
          <ToastContainer />
        </div>
      </AppProvider>
    </MotionConfig>
  );
}
