import { apiClient } from './client';

export interface EnrollmentTrendPoint {
  date: string;
  count: number;
}

export interface AdminStatsResponse {
  totalStudents: number;
  totalCourses: number;
  totalSections: number;
  activeEnrollments: number;
  enrollmentTrend: EnrollmentTrendPoint[];
}

export async function getAdminStats(): Promise<AdminStatsResponse> {
  const { data } = await apiClient.get<AdminStatsResponse>('/admin/stats');
  return data;
}
