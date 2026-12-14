import type { StoredAuth, UserRole } from '../auth/tokenStore';
import { apiClient } from './client';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  rollNo: string;
  departmentId: number;
}

interface AuthResponseDto {
  token: string;
  expiresAt: string;
  userId: number;
  name: string;
  email: string;
  role: UserRole;
  studentId: number | null;
}

function toStoredAuth(dto: AuthResponseDto): StoredAuth {
  return {
    token: dto.token,
    expiresAt: dto.expiresAt,
    userId: dto.userId,
    name: dto.name,
    email: dto.email,
    role: dto.role,
    studentId: dto.studentId,
  };
}

export async function loginRequest(payload: LoginPayload): Promise<StoredAuth> {
  const { data } = await apiClient.post<AuthResponseDto>('/auth/login', payload);
  return toStoredAuth(data);
}

export async function registerRequest(payload: RegisterPayload): Promise<StoredAuth> {
  const { data } = await apiClient.post<AuthResponseDto>('/auth/register', payload);
  return toStoredAuth(data);
}
