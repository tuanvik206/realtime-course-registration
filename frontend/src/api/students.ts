import { apiClient } from './client';
import type { EnrollmentStatus } from './enrollments';

export interface ScheduleItem {
  enrollmentId: number;
  sectionId: number;
  courseCode: string;
  courseTitle: string;
  credits: number;
  instructorName: string;
  semester: string;
  scheduleDays: string;
  startTime: string;
  endTime: string;
  examDate: string | null;
  examStartTime: string | null;
  examEndTime: string | null;
  examRoom: string | null;
  status: EnrollmentStatus;
}

export interface StudentProfile {
  name: string;
  email: string;
  rollNo: string;
  departmentName: string;
}

export async function getMyStudentProfile(): Promise<StudentProfile> {
  const { data } = await apiClient.get<StudentProfile>('/students/me');
  return data;
}

export async function updateMyStudentProfile(name: string): Promise<void> {
  await apiClient.put('/students/me', { name });
}

export async function changeMyPassword(currentPassword: string, newPassword: string): Promise<void> {
  await apiClient.post('/students/me/password', { currentPassword, newPassword });
}

export async function getStudentSchedule(studentId: number): Promise<ScheduleItem[]> {
  const { data } = await apiClient.get<ScheduleItem[]>(`/students/${studentId}/schedule`);
  return data;
}
