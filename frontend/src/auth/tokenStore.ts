export type UserRole = 'Student' | 'Admin';

export interface StoredAuth {
  token: string;
  expiresAt: string;
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  studentId: number | null;
}

const STORAGE_KEY = 'courseRegistration.auth';

function loadFromStorage(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return null;
    }

    const value: unknown = JSON.parse(raw);
    if (typeof value !== 'object' || value === null) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    const auth = value as Partial<StoredAuth>;
    const expiresAt = Date.parse(auth.expiresAt ?? '');
    const isValid =
      typeof auth.token === 'string' &&
      auth.token.length > 0 &&
      Number.isFinite(expiresAt) &&
      expiresAt > Date.now() &&
      typeof auth.userId === 'number' &&
      typeof auth.name === 'string' &&
      typeof auth.email === 'string' &&
      (auth.role === 'Student' || auth.role === 'Admin') &&
      (auth.studentId === null || typeof auth.studentId === 'number');

    if (!isValid) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }

    return auth as StoredAuth;
  } catch {
    return null;
  }
}

let current: StoredAuth | null = loadFromStorage();

export function getAuth(): StoredAuth | null {
  return current;
}

export function setAuth(auth: StoredAuth): void {
  current = auth;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(auth));
}

export function clearAuth(): void {
  current = null;
  localStorage.removeItem(STORAGE_KEY);
}

export function homePathForRole(role: UserRole): string {
  return role === 'Admin' ? '/admin' : '/';
}
