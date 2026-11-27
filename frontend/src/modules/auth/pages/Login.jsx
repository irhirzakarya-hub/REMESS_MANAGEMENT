import { motion } from 'framer-motion';
import React, { useState } from 'react';
import { useAuth } from '@/modules/auth/context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';

export default function Login() {
  const [email, setEmail] = useState('admin01@example.com');
  const [password, setPassword] = useState('Password123');
  const { login } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    console.log('Login button clicked!', email, password);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      const serverMsg = err.response?.data?.message || err.response?.data?.error?.message;
      if (err.response?.status === 429) {
        toast.error(serverMsg || 'Trop de tentatives de connexion (Blocage IP). Veuillez patienter 15 minutes.');
      } else {
        toast.error(serverMsg || t('login.failed'));
      }
    }
  };

  return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '100vh', width: '100%' }}>
      <div className="glass-panel animate-fade-in" style={{ padding: '40px', width: '100%', maxWidth: '400px' }}>
        <h2>{t('login.title')}</h2>
        <p className="subtitle" style={{ marginBottom: '24px' }}>{t('login.subtitle')}</p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>{t('login.email')}</label>
            <input
              type="email"
              className="input-field"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="input-group" style={{ marginBottom: '24px' }}>
            <label>{t('login.password')}</label>
            <input
              type="password"
              className="input-field"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
          </div>
          <motion.button whileHover={{ scale: 1.1, y: -2 }} whileTap={{ scale: 0.95 }} type="submit" className="btn btn-primary" style={{ width: '100%' }}>
            {t('login.btn')}
          </motion.button>
        </form>
      </div>
    </div>
  );
}
