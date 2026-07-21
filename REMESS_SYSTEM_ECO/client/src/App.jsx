import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LoginPage from './pages/LoginPage';
import Layout from './pages/Layout';
import DashboardPage from './pages/DashboardPage';
import ProjectsPage from './pages/ProjectsPage';
import ProjectDetailPage from './pages/ProjectDetailPage';
import JournalBanquePage from './pages/JournalBanquePage';
import JournalCaissePage from './pages/JournalCaissePage';
import DocumentsPage from './pages/DocumentsPage';
import RapportFinancierPage from './pages/RapportFinancierPage';
import ComptabilitePage from './pages/ComptabilitePage';
import AlertsPage from './pages/AlertsPage';
import AuditTrailPage from './pages/AuditTrailPage';
import SearchPage from './pages/SearchPage';
import SettingsPage from './pages/SettingsPage';

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/" replace />;
  return children;
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/" element={user ? <Navigate to="/dashboard" replace /> : <LoginPage />} />
      <Route element={<ProtectedRoute><Layout /></ProtectedRoute>}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/projects" element={<ProjectsPage />} />
        <Route path="/projects/:id" element={<ProjectDetailPage />} />
        <Route path="/projects/:id/journal-banque" element={<JournalBanquePage />} />
        <Route path="/projects/:id/journal-caisse" element={<JournalCaissePage />} />
        <Route path="/projects/:id/documents" element={<DocumentsPage />} />
        <Route path="/projects/:id/rapport" element={<RapportFinancierPage />} />
        <Route path="/comptabilite" element={<ComptabilitePage />} />
        <Route path="/alerts" element={<AlertsPage />} />
        <Route path="/audit" element={<AuditTrailPage />} />
        <Route path="/search" element={<SearchPage />} />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
