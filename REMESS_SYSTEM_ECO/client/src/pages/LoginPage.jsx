import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { ROLE_COLORS, ROLE_LABELS } from '../utils/formatters';

export default function LoginPage() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const { login } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api.getUsers().then(data => { setUsers(data); setLoading(false); }).catch(() => setLoading(false));
  }, []);

  const handleLogin = async (userId) => {
    try {
      const { user } = await api.login(userId);
      login(user);
      navigate('/dashboard');
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container animate-fade-in">
        <div className="login-logo"><span>REMESS</span></div>
        <p className="login-subtitle">Système de Gestion Financière des Associations</p>

        <h3 style={{ color: 'var(--text-secondary)', marginBottom: '1.5rem', fontWeight: 500, fontSize: '1rem' }}>
          Connexion Rapide — Sélectionnez votre profil
        </h3>

        {loading ? (
          <p style={{ color: 'var(--text-muted)' }}>Chargement...</p>
        ) : (
          <div className="login-grid">
            {users.map((u, i) => (
              <div key={u.id} className="user-card" onClick={() => handleLogin(u.id)}
                   style={{ animationDelay: `${i * 0.08}s`, animation: `slideUp 0.4s ease ${i * 0.08}s both` }}>
                <div className="user-avatar" style={{ background: ROLE_COLORS[u.role] || '#64748b' }}>
                  {u.avatar}
                </div>
                <div className="user-name">{u.nom}</div>
                <div className="user-role">{ROLE_LABELS[u.role] || u.role}</div>
              </div>
            ))}
          </div>
        )}

        <div className="login-badge">⚡ Prototype — Version Démonstration</div>
      </div>
    </div>
  );
}
