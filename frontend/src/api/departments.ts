import { apiClient } from './client';

export interface DepartmentResponse {
  id: number;
  name: string;
}

export async function getDepartments(): Promise<DepartmentResponse[]> {
  const { data } = await apiClient.get<DepartmentResponse[]>('/departments');
  return data;
}
