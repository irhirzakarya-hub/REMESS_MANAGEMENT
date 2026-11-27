import { motion } from 'framer-motion';
import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/modules/auth/context/AuthContext';
import { Plus, Download, RefreshCw, Globe, Sun, Moon, LayoutDashboard, Briefcase, Tags, WalletCards, ArrowRightLeft, PieChart, LogOut, Users as UsersIcon, Activity, Landmark, Building } from 'lucide-react';
import Users from '@/modules/users/pages/Users';
import { useTranslation } from 'react-i18next';
import api from '@/core/api/client';
import { hasModuleAccess } from '@/core/utils/permissions';

import Login from '@/modules/auth/pages/Login';
import Dashboard from '@/modules/dashboard/pages/Dashboard';
import Projects from '@/modules/projects/pages/Projects';
import Categories from '@/modules/categories/pages/Categories';
import Beneficiaries from '@/modules/beneficiaries/pages/Beneficiaries';
import BankAccounts from '@/modules/bankAccounts/pages/BankAccounts';
import BudgetLines from '@/modules/finance/pages/BudgetLines';
import Operations from '@/modules/finance/pages/Operations';
import Tranches from '@/modules/finance/pages/Tranches';
import Reports from '@/modules/reports/pages/Reports';
import ProjectDetails from '@/modules/projects/pages/ProjectDetails';
import ActivityLogs from '@/modules/logs/pages/ActivityLogs';
import AssistantChat from '@/modules/assistant/components/AssistantChat';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();
  const [availableLanguages, setAvailableLanguages] = React.useState(['en', 'fr', 'ar']);

  useEffect(() => {
    api.get('/user/language/available').then(res => {
      if (res.data.success && res.data.data) {
        setAvailableLanguages(res.data.data);
      }
    }).catch(err => console.error("Failed to load languages"));
  }, []);

  const changeLanguage = async (lng) => {
    i18n.changeLanguage(lng);
    document.dir = lng === 'ar' ? 'rtl' : 'ltr';
    try {
      await api.put('/user/language', { language: lng }); // Sync with backend
    } catch (err) {
      console.error('Failed to sync language with server');
    }
  };

  useEffect(() => {
    document.dir = i18n.language === 'ar' ? 'rtl' : 'ltr';
  }, [i18n.language]);

  const langNames = {
    'en': 'English',
    'fr': 'Français',
    'ar': 'العربية'
  };

  return (
    <div style={{ display: 'flex', gap: '8px', padding: '12px 16px', border: '1px solid var(--border-color)', borderRadius: '8px', width: '100%', boxSizing: 'border-box' }}>
      <Globe size={18} color="var(--text-secondary)" />
      <select
        value={i18n.language}
        onChange={(e) => changeLanguage(e.target.value)}
        style={{ background: 'transparent', color: 'var(--text-main)', border: 'none', outline: 'none', cursor: 'pointer', width: '100%' }}
      >
        {availableLanguages.map(lng => (
          <option key={lng} value={lng}>{langNames[lng] || lng}</option>
        ))}
      </select>
    </div>
  );
};

const ThemeSwitcher = () => {
  const [theme, setTheme] = React.useState(localStorage.getItem('app-theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('app-theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} onClick={toggleTheme} className="icon-btn" style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '8px', marginLeft: '8px' }}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </motion.button>
  );
};

const ZoomControl = () => {
  const [zoom, setZoom] = React.useState(() => {
    return parseInt(localStorage.getItem('app-zoom')) || 100;
  });

  useEffect(() => {
    document.body.style.zoom = `${zoom}%`;
    localStorage.setItem('app-zoom', zoom);
  }, [zoom]);

  return (
    <div style={{ display: 'flex', gap: '8px', alignItems: 'center', padding: '6px', border: '1px solid var(--border-color)', borderRadius: '8px', background: 'var(--bg-secondary)' }}>
      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} onClick={() => setZoom(z => Math.max(70, z - 10))} className="icon-btn" style={{ padding: '2px 8px', fontSize: '1.2rem' }} title="Réduire la taille">-</motion.button>
      <span style={{ fontSize: '0.85rem', fontWeight: 600, minWidth: '40px', textAlign: 'center', color: 'var(--text-main)' }}>{zoom}%</span>
      <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} onClick={() => setZoom(z => Math.min(130, z + 10))} className="icon-btn" style={{ padding: '2px 8px', fontSize: '1.1rem' }} title="Agrandir la taille">+</motion.button>
    </div>
  );
};

const Layout = ({ children }) => {
  const { user, logout } = useAuth();
  const { t } = useTranslation();

  const navLinkStyle = ({ isActive }) => ({
    display: 'flex', alignItems: 'center', gap: '8px',
    padding: '10px 20px', borderRadius: '8px',
    textDecoration: 'none', fontWeight: 500,
    color: isActive ? 'white' : 'var(--text-secondary)',
    background: isActive ? 'var(--accent-primary)' : 'transparent',
    transition: 'all 0.2s'
  });

  return (
    <div className="app-container">
      <div className="sidebar glass-panel" style={{ borderRadius: 0, borderTop: 0, borderBottom: 0, borderLeft: 0, padding: 0, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '24px 16px 0 16px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
          <img src="/logoREMESS.gif" alt="REMESS Logo" style={{ display: 'block', maxWidth: '100%', maxHeight: '130px', height: 'auto', objectFit: 'contain' }} />
        </div>

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '8px', padding: '0 16px', marginTop: '-16px' }}>
          <NavLink to="/" style={navLinkStyle}>
            <LayoutDashboard size={18} />
            {t('app.dashboard')}
          </NavLink>
          {hasModuleAccess(user, 'projects') && (
            <NavLink to="/projects" style={navLinkStyle}>
              <Briefcase size={18} />
              {t('app.projects')}
            </NavLink>
          )}
          {/* 
          <NavLink to="/categories" style={navLinkStyle}>
            <Tags size={18} />
            {t('app.categories')}
          </NavLink>
          */}
          {hasModuleAccess(user, 'bailleurs') && (
            <NavLink to="/beneficiaries" style={navLinkStyle}>
              <Building size={18} />
              {t('app.Bailleurs', 'Bailleurs de fonds')}
            </NavLink>
          )}
          {hasModuleAccess(user, 'bankAccounts') && (
            <NavLink to="/bank-accounts" style={navLinkStyle}>
              <Landmark size={18} />
              {t('app.bankAccounts', 'Comptes Bancaires')}
            </NavLink>
          )}
          {hasModuleAccess(user, 'budget') && (
            <NavLink to="/budget" style={navLinkStyle}>
              <WalletCards size={18} />
              {t('app.budget_lines')}
            </NavLink>
          )}
          {hasModuleAccess(user, 'operations') && (
            <NavLink to="/operations" style={navLinkStyle}>
              <ArrowRightLeft size={18} />
              {t('app.operations')}
            </NavLink>
          )}
          {hasModuleAccess(user, 'tranches') && (
            <NavLink to="/tranches" style={navLinkStyle}>
              <WalletCards size={18} />
              Tranches
            </NavLink>
          )}
          {hasModuleAccess(user, 'reports') && (
            <NavLink to="/reports" style={navLinkStyle}>
              <PieChart size={18} />
              {t('app.reports')}
            </NavLink>
          )}
          {user?.role === 'owner' && (
            <>
              <NavLink to="/users" style={navLinkStyle}>
                <UsersIcon size={18} />
                {t('app.users', 'Users')}
              </NavLink>
              <NavLink to="/activity-logs" style={navLinkStyle}>
                <Activity size={18} />
                {t('app.activity_logs', 'Activity Logs')}
              </NavLink>
            </>
          )}
        </div>

        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{user.fullName}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{user.role}</div>
          </div>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} onClick={logout} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)' }}>
            <LogOut size={18} />
            {t('app.logout')}
          </motion.button>
        </div>
      </div>
      <div className="main-content" style={{ padding: 0, overflowY: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <div style={{
          background: 'var(--bg-main)',
          padding: '16px 32px',
          display: 'flex',
          justifyContent: 'flex-end',
          alignItems: 'center',
          gap: '12px',
          borderBottom: '1px solid var(--border-color)',
          zIndex: 1000
        }}>
          <ZoomControl />
          <div style={{ width: '150px' }}>
            <LanguageSwitcher />
          </div>
          <ThemeSwitcher />
        </div>
        <div style={{ flex: 1, overflowY: 'auto', padding: '32px', position: 'relative' }}>
          {children}
        </div>
      </div>
      <AssistantChat />
    </div>
  );
};

import { SocketProvider } from '@/core/providers/SocketProvider';
import { Toaster } from 'sonner';

import { AnimatePresence } from 'framer-motion';
import { useLocation } from 'react-router-dom';
import PageTransition from '@/shared/components/PageTransition';

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route path="/login" element={<PageTransition><Login /></PageTransition>} />
        <Route path="/" element={<ProtectedRoute><Layout><PageTransition><Dashboard /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/projects" element={<ProtectedRoute><Layout><PageTransition><Projects /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/projects/:id" element={<ProtectedRoute><Layout><PageTransition><ProjectDetails /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/categories" element={<ProtectedRoute><Layout><PageTransition><Categories /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/beneficiaries" element={<ProtectedRoute><Layout><PageTransition><Beneficiaries /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/bank-accounts" element={<ProtectedRoute><Layout><PageTransition><BankAccounts /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/budget" element={<ProtectedRoute><Layout><PageTransition><BudgetLines /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/operations" element={<ProtectedRoute><Layout><PageTransition><Operations /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/tranches" element={<ProtectedRoute><Layout><PageTransition><Tranches /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/reports" element={<ProtectedRoute><Layout><PageTransition><Reports /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><Layout><PageTransition><Users /></PageTransition></Layout></ProtectedRoute>} />
        <Route path="/activity-logs" element={<ProtectedRoute><Layout><PageTransition><ActivityLogs /></PageTransition></Layout></ProtectedRoute>} />
      </Routes>
    </AnimatePresence>
  );
}

function App() {
  return (
    <AuthProvider>
      <SocketProvider>
        <Toaster position="top-center" theme="dark" richColors />
        <BrowserRouter>
          <AnimatedRoutes />
        </BrowserRouter>
      </SocketProvider>
    </AuthProvider>
  );
}

export default App;
