import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { authApi, LoginPayload, RegisterPayload } from '../api/auth';
import { User, UserUpdatePayload } from '../types';
import { toast } from 'sonner';

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
  updateProfile: (payload: UserUpdatePayload) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(() =>
    localStorage.getItem('access_token')
  );
  const [refreshToken, setRefreshToken] = useState<string | null>(() =>
    localStorage.getItem('refresh_token')
  );
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Fetch current user from /api/v1/auth/me/
  const refreshProfile = useCallback(async () => {
    try {
      const userData = await authApi.getMe();
      setUser(userData);
    } catch {
      // If profile fetch fails, clean up tokens
      setUser(null);
      setAccessToken(null);
      setRefreshToken(null);
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');
    }
  }, []);

  // Initialize auth state on app start
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('access_token');
      if (storedToken) {
        await refreshProfile();
      }
      setIsLoading(false);
    };

    initAuth();
  }, [refreshProfile]);

  // Login handler
  const login = useCallback(async (payload: LoginPayload) => {
    const tokens = await authApi.login(payload);
    localStorage.setItem('access_token', tokens.access);
    localStorage.setItem('refresh_token', tokens.refresh);
    setAccessToken(tokens.access);
    setRefreshToken(tokens.refresh);

    // Fetch user details immediately
    const userData = await authApi.getMe();
    setUser(userData);
    toast.success(`Xush kelibsiz, ${userData.first_name || userData.email}!`);
  }, []);

  // Register handler
  const register = useCallback(async (payload: RegisterPayload) => {
    await authApi.register(payload);
    toast.success("Ro'yxatdan muvaffaqiyatli o'tdingiz! Endi tizimga kiring.");
  }, []);

  // Logout handler
  const logout = useCallback(() => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    setAccessToken(null);
    setRefreshToken(null);
    setUser(null);
    toast.info('Tizimdan chiqildi.');
  }, []);

  // Update profile handler
  const updateProfile = useCallback(async (payload: UserUpdatePayload) => {
    const updated = await authApi.updateMe(payload);
    setUser(updated);
    toast.success('Profil ma’lumotlari yangilandi.');
  }, []);

  const value: AuthContextType = useMemo(
    () => ({
      user,
      accessToken,
      refreshToken,
      isLoading,
      isAuthenticated: !!user && !!accessToken,
      isAdmin: user?.role === 'admin',
      login,
      register,
      logout,
      updateProfile,
      refreshProfile,
    }),
    [user, accessToken, refreshToken, isLoading, login, register, logout, updateProfile, refreshProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
