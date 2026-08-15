import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Tenant } from '../types';
import { api, getStoredToken, setStoredToken } from '../services/api';

export type AppView =
  | 'dashboard'
  | 'billing'
  | 'crm'
  | 'inventory'
  | 'reports'
  | 'ai-assistant'
  | 'settings';

interface AuthContextType {
  user: User | null;
  tenant: Tenant | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  isAiDrawerOpen: boolean;
  setIsAiDrawerOpen: (open: boolean) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (data: any) => Promise<void>;
  demoLogin: (demoKey: string) => Promise<void>;
  logout: () => void;
  updateTenantProfile: (updates: Partial<Tenant>) => Promise<void>;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);

  const refreshAuth = async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setTenant(null);
      setIsLoading(false);
      return;
    }

    try {
      const data = await api.getMe();
      setUser(data.user);
      setTenant(data.tenant);
    } catch (err) {
      console.warn('Session expired or invalid:', err);
      setStoredToken(null);
      setUser(null);
      setTenant(null);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    // If no token exists on first load, auto demo login as default Shyam Electronics
    const token = getStoredToken();
    if (!token) {
      api.demoLogin('shyam_electronics')
        .then((res) => {
          setStoredToken(res.token);
          setUser(res.user);
          setTenant(res.tenant);
        })
        .catch((e) => console.error('Auto demo login failed:', e))
        .finally(() => setIsLoading(false));
    } else {
      refreshAuth();
    }
  }, []);

  const login = async (email: string, password: string) => {
    setIsLoading(true);
    try {
      const res = await api.login(email, password);
      setStoredToken(res.token);
      setUser(res.user);
      setTenant(res.tenant);
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (formData: any) => {
    setIsLoading(true);
    try {
      const res = await api.register(formData);
      setStoredToken(res.token);
      setUser(res.user);
      setTenant(res.tenant);
    } finally {
      setIsLoading(false);
    }
  };

  const demoLogin = async (demoKey: string) => {
    setIsLoading(true);
    try {
      const res = await api.demoLogin(demoKey);
      setStoredToken(res.token);
      setUser(res.user);
      setTenant(res.tenant);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    setStoredToken(null);
    setUser(null);
    setTenant(null);
  };

  const updateTenantProfile = async (updates: Partial<Tenant>) => {
    const res = await api.updateTenant(updates);
    setTenant(res.tenant);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        tenant,
        isAuthenticated: Boolean(user && tenant),
        isLoading,
        activeView,
        setActiveView,
        isAiDrawerOpen,
        setIsAiDrawerOpen,
        login,
        register,
        demoLogin,
        logout,
        updateTenantProfile,
        refreshAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
