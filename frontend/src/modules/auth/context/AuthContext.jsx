import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '@/core/api/client';
import i18next from 'i18next';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem('token');
      if (token) {
        try {
          const res = await api.get('/auth/me'); // Assuming you have a /me route
          setUser(res.data.data);
          if (res.data.data && res.data.data.language) {
            i18next.changeLanguage(res.data.data.language);
            document.dir = res.data.data.language === 'ar' ? 'rtl' : 'ltr';
          }
        } catch (error) {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          setUser(null);
        }
      }
      setLoading(false);
    };
    checkAuth();
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', res.data.data.accessToken);
    if (res.data.data.refreshToken) {
      localStorage.setItem('refreshToken', res.data.data.refreshToken);
    }
    setUser(res.data.data.user);
    if (res.data.data.user && res.data.data.user.language) {
      i18next.changeLanguage(res.data.data.user.language);
      document.dir = res.data.data.user.language === 'ar' ? 'rtl' : 'ltr';
    }
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('refreshToken');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
