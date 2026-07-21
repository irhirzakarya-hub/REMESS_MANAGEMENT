import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem('remess_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = (userData) => {
    setUser(userData);
    sessionStorage.setItem('remess_user', JSON.stringify(userData));
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem('remess_user');
  };

  const hasPermission = (action, projetId = null) => {
    if (!user) return false;
    const role = user.role;
    if (role === 'administrateur') return true;

    const permissions = {
      directeur_financier: ['view_all', 'create_project', 'edit_project', 'create_operation', 'validate_operation', 'upload_document', 'view_reports', 'export_reports', 'view_comptabilite', 'view_audit'],
      comptable: ['create_operation', 'edit_operation_draft', 'upload_document', 'view_reports', 'export_reports', 'view_comptabilite_read'],
      chef_projet: ['edit_own_project', 'upload_document', 'view_own_reports', 'export_own_reports'],
      observateur: ['view_reports'],
    };

    return (permissions[role] || []).includes(action);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
