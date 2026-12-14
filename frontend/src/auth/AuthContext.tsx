import { useCallback, useState, type ReactNode } from 'react';
import { loginRequest, registerRequest, type LoginPayload, type RegisterPayload } from '../api/auth';
import { clearAuth, getAuth, setAuth, type StoredAuth } from './tokenStore';
import { AuthContext } from './context';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<StoredAuth | null>(() => getAuth());

  const login = useCallback(async (payload: LoginPayload) => {
    const auth = await loginRequest(payload);
    setAuth(auth);
    setUser(auth);
    return auth;
  }, []);

  const register = useCallback(async (payload: RegisterPayload) => {
    const auth = await registerRequest(payload);
    setAuth(auth);
    setUser(auth);
    return auth;
  }, []);

  const logout = useCallback(() => {
    clearAuth();
    setUser(null);
  }, []);

  const updateName = useCallback((name: string) => {
    if (!user) return;
    const updatedUser = { ...user, name };
    setAuth(updatedUser);
    setUser(updatedUser);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: user !== null, login, register, updateName, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
