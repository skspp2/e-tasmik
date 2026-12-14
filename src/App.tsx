import { useState } from 'react';
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { LoginPage } from './components/auth/LoginPage';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppShell } from './components/layout/AppShell';
import { QuickTasmikModal } from './components/tasmik/QuickTasmikModal';
import { TasmikProvider, useTasmik } from './context/TasmikContext';
import { AcademicSessionsPage } from './pages/AcademicSessionsPage';
import { AuditLogsPage } from './pages/AuditLogsPage';
import { ClassesPage } from './pages/ClassesPage';
import { DashboardPage } from './pages/DashboardPage';
import { EvaluationsPage } from './pages/EvaluationsPage';
import { ReportsPage } from './pages/ReportsPage';
import { SettingsPage } from './pages/SettingsPage';
import { StudentsPage } from './pages/StudentsPage';
import { TasmikHistoryPage } from './pages/TasmikHistoryPage';
import { TasmikRecordsPage } from './pages/TasmikRecordsPage';
import { TeachersPage } from './pages/TeachersPage';
import { UsersPage } from './pages/UsersPage';
import { Role } from './types/tasmik';

function ProtectedRoutes() {
  const { authReady, currentUser, loadingData } = useTasmik();
  const [quickModalOpen, setQuickModalOpen] = useState(false);
  const [defaultStudentId, setDefaultStudentId] = useState<string | undefined>(undefined);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F8F7] text-sm font-medium text-[#0B3B2E]">
        Memulakan SISTEM e-TASMIK...
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  const role = currentUser.role;

  const openQuickAdd = (studentId?: string) => {
    setDefaultStudentId(studentId);
    setQuickModalOpen(true);
  };

  return (
    <>
      <AppShell onQuickAddTasmik={() => openQuickAdd()}>
        {loadingData && (
          <div className="mb-4 rounded-lg border border-[#DCE5E0] bg-white px-4 py-2.5 text-xs text-[#4C6159]">
            Menyelaras data dari pangkalan awan...
          </div>
        )}
        <Routes>
          <Route path="/" element={<DashboardPage onQuickAddTasmik={openQuickAdd} />} />
          <Route
            path="/guru"
            element={role === Role.ADMIN ? <TeachersPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/murid"
            element={<StudentsPage onQuickAddTasmik={openQuickAdd} />}
          />
          <Route
            path="/kelas"
            element={
              role === Role.ADMIN || role === Role.TEACHER ? (
                <ClassesPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/rekod-tasmik"
            element={<TasmikRecordsPage onQuickAddTasmik={openQuickAdd} />}
          />
          <Route path="/sejarah-tasmik" element={<TasmikHistoryPage />} />
          <Route path="/penilaian" element={<EvaluationsPage />} />
          <Route
            path="/laporan"
            element={
              role === Role.ADMIN || role === Role.TEACHER ? (
                <ReportsPage />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/sesi-akademik"
            element={role === Role.ADMIN ? <AcademicSessionsPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/pengguna"
            element={role === Role.ADMIN ? <UsersPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/log-audit"
            element={role === Role.ADMIN ? <AuditLogsPage /> : <Navigate to="/" replace />}
          />
          <Route
            path="/tetapan"
            element={role === Role.ADMIN ? <SettingsPage /> : <Navigate to="/" replace />}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>

      {role !== Role.STUDENT && (
        <QuickTasmikModal
          open={quickModalOpen}
          onClose={() => setQuickModalOpen(false)}
          defaultStudentId={defaultStudentId}
        />
      )}
    </>
  );
}

export default function App() {
  const isGitHubPages =
    import.meta.env.VITE_GITHUB_PAGES === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io'));
  const Router = isGitHubPages ? HashRouter : BrowserRouter;

  return (
    <ErrorBoundary>
      <TasmikProvider>
        <Router>
          <ProtectedRoutes />
        </Router>
      </TasmikProvider>
    </ErrorBoundary>
  );
}
