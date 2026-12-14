import { lazy, Suspense } from 'react';
import { Center, Loader, Stack, Text } from '@mantine/core';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/AppLayout';
import { GuestRoute } from './auth/GuestRoute';
import { ProtectedRoute } from './auth/ProtectedRoute';

const LoginPage = lazy(() => import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })));
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((module) => ({ default: module.RegisterPage })));
const StudentDashboardPage = lazy(() => import('./pages/StudentDashboardPage').then((module) => ({ default: module.StudentDashboardPage })));
const CourseCatalogPage = lazy(() => import('./pages/CourseCatalogPage').then((module) => ({ default: module.CourseCatalogPage })));
const CourseRegistrationPage = lazy(() => import('./pages/CourseRegistrationPage').then((module) => ({ default: module.CourseRegistrationPage })));
const CourseDetailPage = lazy(() => import('./pages/CourseDetailPage').then((module) => ({ default: module.CourseDetailPage })));
const MySchedulePage = lazy(() => import('./pages/MySchedulePage').then((module) => ({ default: module.MySchedulePage })));
const StudentProfilePage = lazy(() => import('./pages/StudentProfilePage').then((module) => ({ default: module.StudentProfilePage })));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage').then((module) => ({ default: module.AdminDashboardPage })));
const ManageCoursesPage = lazy(() => import('./pages/admin/ManageCoursesPage').then((module) => ({ default: module.ManageCoursesPage })));
const ManageSectionsPage = lazy(() => import('./pages/admin/ManageSectionsPage').then((module) => ({ default: module.ManageSectionsPage })));
const EnrollmentReportPage = lazy(() => import('./pages/admin/EnrollmentReportPage').then((module) => ({ default: module.EnrollmentReportPage })));

function App() {
  return (
    <Suspense
      fallback={
        <Center mih="60vh" role="status" aria-live="polite">
          <Stack align="center" gap="xs">
            <Loader size="sm" />
            <Text size="sm" c="dimmed">Đang tải trang...</Text>
          </Stack>
        </Center>
      }
    >
      <Routes>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route element={<ProtectedRoute roles={['Student']} />}>
              <Route path="/" element={<StudentDashboardPage />} />
              <Route path="/registration" element={<CourseRegistrationPage />} />
              <Route path="/schedule" element={<MySchedulePage />} />
              <Route path="/profile" element={<StudentProfilePage />} />
            </Route>

            <Route path="/courses" element={<CourseCatalogPage />} />
            <Route path="/courses/:id" element={<CourseDetailPage />} />

            <Route element={<ProtectedRoute roles={['Admin']} />}>
              <Route path="/admin" element={<AdminDashboardPage />} />
              <Route path="/admin/courses" element={<ManageCoursesPage />} />
              <Route path="/admin/sections" element={<ManageSectionsPage />} />
              <Route path="/admin/reports" element={<EnrollmentReportPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}

export default App;
