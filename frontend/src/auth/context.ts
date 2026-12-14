import { createContext } from 'react';
import type { LoginPayload, RegisterPayload } from '../api/auth';
import type { StoredAuth } from './tokenStore';

export interface AuthContextValue {
  user: StoredAuth | null;
  isAuthenticated: boolean;
  login: (payload: LoginPayload) => Promise<StoredAuth>;
  register: (payload: RegisterPayload) => Promise<StoredAuth>;
  updateName: (name: string) => void;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);
