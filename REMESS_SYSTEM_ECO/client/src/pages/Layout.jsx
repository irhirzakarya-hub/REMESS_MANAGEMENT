import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_COLORS, ROLE_LABELS } from '../utils/formatters';
import { useState, useEffect } from 'react';
import api from '../services/api';
import {
  LayoutDashboard, FolderKanban, Landmark, Wallet, FileText,
  Calculator, Bell, Search, Settings, LogOut, ClipboardList,
  FileBarChart, ShieldCheck
} from 'lucide-react';

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    api.getUnresolvedAlerts().then(a => setAlertCount(a.length)).catch(() => {});
  }, []);

  const handleLogout = () => { logout(); navigate('/'); };

  const navItems = [
    { section: 'Principal' },
    { to: '/dashboard', icon: <LayoutDashboard size={18} />, label: 'Tableau de Bord' },
    { to: '/projects', icon: <FolderKanban size={18} />, label: 'Projets' },
    { section: 'Comptabilité' },
    { to: '/comptabilite', icon: <Calculator size={18} />, label: 'Comptabilité' },
    { section: 'Suivi' },
    { to: '/alerts', icon: <Bell size={18} />, label: 'Alertes', badge: alertCount || null },
    { to: '/audit', icon: <ShieldCheck size={18} />, label: 'Audit Trail' },
    { to: '/search', icon: <Search size={18} />, label: 'Recherche' },
    { section: 'Système' },
    { to: '/settings', icon: <Settings size={18} />, label: 'Paramètres' },
  ];

  return (
    <div style={{ display: 'flex' }}>
      <aside className="sidebar">
        <div className="sidebar-brand">
          <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--gradient-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 14 }}>R</div>
          <div className="sidebar-brand-text"><span>REMESS</span></div>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item, i) =>
            item.section ? (
              <div key={i} className="sidebar-section"><div className="sidebar-section-title">{item.section}</div></div>
            ) : (
              <NavLink key={item.to} to={item.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                {item.icon}
                <span>{item.label}</span>
                {item.badge && <span className="link-badge">{item.badge}</span>}
              </NavLink>
            )
          )}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user" onClick={handleLogout} title="Se déconnecter">
            <div className="user-avatar" style={{ width: 36, height: 36, fontSize: '0.75rem', background: ROLE_COLORS[user?.role] || '#64748b' }}>
              {user?.avatar}
            </div>
            <div className="sidebar-user-info">
              <div className="sidebar-user-name">{user?.nom}</div>
              <div className="sidebar-user-role">{ROLE_LABELS[user?.role]}</div>
            </div>
            <LogOut size={16} style={{ color: 'var(--text-muted)' }} />
          </div>
        </div>
      </aside>

      <div className="main-layout">
        <header className="navbar">
          <div className="navbar-left">
            <div className="breadcrumb">
              <span style={{ color: 'var(--text-muted)' }}>REMESS</span>
            </div>
          </div>
          <div className="navbar-right">
            <button className="notification-btn" onClick={() => navigate('/alerts')}>
              <Bell size={20} />
              {alertCount > 0 && <span className="notification-badge">{alertCount}</span>}
            </button>
            <button className="notification-btn" onClick={() => navigate('/search')}>
              <Search size={20} />
            </button>
          </div>
        </header>
        <main className="main-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
