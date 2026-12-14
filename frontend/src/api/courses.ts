import { apiClient } from './client';

export interface CourseResponse {
  id: number;
  code: string;
  title: string;
  credits: number;
  description: string;
  departmentId: number;
  departmentName: string;
}

export interface CourseSectionSummary {
  id: number;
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

export interface CourseDetailResponse extends CourseResponse {
  prerequisiteCodes: string[];
  sections: CourseSectionSummary[];
}

export interface CourseFilters {
  search?: string;
  departmentId?: number;
  credits?: number;
  semester?: string;
}

export async function getCourses(filters: CourseFilters = {}): Promise<CourseResponse[]> {
  const { data } = await apiClient.get<CourseResponse[]>('/courses', { params: filters });
  return data;
}

export async function getCourse(id: number): Promise<CourseDetailResponse> {
  const { data } = await apiClient.get<CourseDetailResponse>(`/courses/${id}`);
  return data;
}

export interface CoursePayload {
  code: string;
  title: string;
  credits: number;
  description: string;
  departmentId: number;
}

export async function createCourse(payload: CoursePayload): Promise<CourseResponse> {
  const { data } = await apiClient.post<CourseResponse>('/courses', payload);
  return data;
}

export async function updateCourse(id: number, payload: CoursePayload): Promise<void> {
  await apiClient.put(`/courses/${id}`, payload);
}

export async function deleteCourse(id: number): Promise<void> {
  await apiClient.delete(`/courses/${id}`);
}
