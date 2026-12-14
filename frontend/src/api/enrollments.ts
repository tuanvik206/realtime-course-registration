import { apiClient } from './client';

export type EnrollmentStatus = 'Enrolled' | 'Waitlisted' | 'Dropped';

export interface EnrollmentResponse {
  id: number;
  sectionId: number;
  courseCode: string;
  courseTitle: string;
  status: EnrollmentStatus;
  registeredOn: string;
}

export async function enrollInSection(sectionId: number): Promise<EnrollmentResponse> {
  const { data } = await apiClient.post<EnrollmentResponse>('/enrollments', { sectionId });
  return data;
}

export async function dropEnrollment(enrollmentId: number): Promise<EnrollmentResponse> {
  const { data } = await apiClient.delete<EnrollmentResponse>(`/enrollments/${enrollmentId}`);
  return data;
}
