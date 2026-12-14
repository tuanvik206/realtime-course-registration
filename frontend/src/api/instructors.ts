import { apiClient } from './client';

export interface InstructorResponse {
  id: number;
  name: string;
  departmentName: string;
}

export async function getInstructors(): Promise<InstructorResponse[]> {
  const { data } = await apiClient.get<InstructorResponse[]>('/instructors');
  return data;
}
