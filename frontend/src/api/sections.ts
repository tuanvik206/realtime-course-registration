import { apiClient } from './client';
import type { EnrollmentStatus } from './enrollments';

export interface SectionResponse {
  id: number;
  courseId: number;
  courseCode: string;
  courseTitle: string;
  credits: number;
  instructorId: number;
  instructorName: string;
  semester: string;
  capacity: number;
  seatsTaken: number;
  seatsAvailable: number;
  scheduleDays: string;
  startTime: string;
  endTime: string;
  examDate: string | null;
  examStartTime: string | null;
  examEndTime: string | null;
  examRoom: string | null;
}

export interface SectionFilters {
  courseId?: number;
  semester?: string;
}

export async function getSections(filters: SectionFilters = {}): Promise<SectionResponse[]> {
  const { data } = await apiClient.get<SectionResponse[]>('/sections', { params: filters });
  return data;
}

export interface SectionCreatePayload {
  courseId: number;
  instructorId: number;
  semester: string;
  capacity: number;
  scheduleDays: string;
  startTime: string;
  endTime: string;
  examDate: string | null;
  examStartTime: string | null;
  examEndTime: string | null;
  examRoom: string | null;
}

export type SectionUpdatePayload = Omit<SectionCreatePayload, 'courseId'>;

export async function createSection(payload: SectionCreatePayload): Promise<SectionResponse> {
  const { data } = await apiClient.post<SectionResponse>('/sections', payload);
  return data;
}

export async function updateSection(id: number, payload: SectionUpdatePayload): Promise<void> {
  await apiClient.put(`/sections/${id}`, payload);
}

export async function deleteSection(id: number): Promise<void> {
  await apiClient.delete(`/sections/${id}`);
}

export interface SectionEnrollmentResponse {
  enrollmentId: number;
  studentId: number;
  studentName: string;
  rollNo: string;
  status: EnrollmentStatus;
  registeredOn: string;
}

export async function getSectionEnrollments(sectionId: number): Promise<SectionEnrollmentResponse[]> {
  const { data } = await apiClient.get<SectionEnrollmentResponse[]>(`/sections/${sectionId}/enrollments`);
  return data;
}
