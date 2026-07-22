import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate, NavLink } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LayoutDashboard, LogOut, Briefcase, Tags, WalletCards, ArrowRightLeft, PieChart, Globe, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from './api/axios';

import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Projects from './pages/Projects';
import Categories from './pages/Categories';
import BudgetLines from './pages/BudgetLines';
import Operations from './pages/Operations';
import Reports from './pages/Reports';
import ProjectDetails from './pages/ProjectDetails';

const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return children;
};

const LanguageSwitcher = () => {
  const { i18n } = useTranslation();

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

  return (
    <div style={{ display: 'flex', gap: '8px', padding: '12px 16px', border: '1px solid var(--border-color)', borderRadius: '8px', width: '100%', boxSizing: 'border-box' }}>
      <Globe size={18} color="var(--text-secondary)" />
      <select 
        value={i18n.language} 
        onChange={(e) => changeLanguage(e.target.value)}
        style={{ background: 'transparent', color: 'var(--text-main)', border: 'none', outline: 'none', cursor: 'pointer', width: '100%' }}
      >
        <option value="en">English</option>
        <option value="fr">Français</option>
        <option value="ar">العربية</option>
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
    <button onClick={toggleTheme} className="icon-btn" style={{ padding: '8px', border: '1px solid var(--border-color)', borderRadius: '8px', marginLeft: '8px' }}>
      {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
    </button>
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
          <NavLink to="/projects" style={navLinkStyle}>
            <Briefcase size={18} />
            {t('app.projects')}
          </NavLink>
          <NavLink to="/categories" style={navLinkStyle}>
            <Tags size={18} />
            {t('app.categories')}
          </NavLink>
          <NavLink to="/budget" style={navLinkStyle}>
            <WalletCards size={18} />
            {t('app.budget_lines')}
          </NavLink>
          <NavLink to="/operations" style={navLinkStyle}>
            <ArrowRightLeft size={18} />
            {t('app.operations')}
          </NavLink>
          <NavLink to="/reports" style={navLinkStyle}>
            <PieChart size={18} />
            {t('app.reports')}
          </NavLink>
        </div>

        <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ padding: '12px', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
            <div style={{ fontSize: '0.9rem', fontWeight: 500 }}>{user.fullName}</div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{user.role}</div>
          </div>
          <button onClick={logout} className="btn btn-ghost" style={{ width: '100%', justifyContent: 'flex-start', color: 'var(--danger)' }}>
            <LogOut size={18} />
            {t('app.logout')}
          </button>
        </div>
      </div>
      <div className="main-content">
        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px', marginBottom: '24px' }}>
          <div style={{ width: '150px' }}>
            <LanguageSwitcher />
          </div>
          <ThemeSwitcher />
        </div>
        {children}
      </div>
    </div>
  );
};

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Layout><Dashboard /></Layout></ProtectedRoute>} />
          <Route path="/projects" element={<ProtectedRoute><Layout><Projects /></Layout></ProtectedRoute>} />
          <Route path="/projects/:id" element={<ProtectedRoute><Layout><ProjectDetails /></Layout></ProtectedRoute>} />
          <Route path="/categories" element={<ProtectedRoute><Layout><Categories /></Layout></ProtectedRoute>} />
          <Route path="/budget" element={<ProtectedRoute><Layout><BudgetLines /></Layout></ProtectedRoute>} />
          <Route path="/operations" element={<ProtectedRoute><Layout><Operations /></Layout></ProtectedRoute>} />
          <Route path="/reports" element={<ProtectedRoute><Layout><Reports /></Layout></ProtectedRoute>} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
